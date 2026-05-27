import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken, type TokenPayload } from '../utils/jwt.js';
import { createMessage } from '../services/message.service.js';
import { sendMessageSchema } from '../validation/schemas.js';

interface SocketData {
  user: TokenPayload;
}

function channelRoom(channelId: string): string {
  return `channel:${channelId}`;
}

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.clientOrigin, credentials: true },
  });

  // Authenticate every socket connection with the JWT from the handshake.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Authentication required'));
    try {
      (socket.data as SocketData).user = verifyToken(token);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const { user } = socket.data as SocketData;

    socket.on('channel:join', (channelId: string) => {
      socket.join(channelRoom(channelId));
      socket
        .to(channelRoom(channelId))
        .emit('presence:joined', { username: user.username });
    });

    socket.on('channel:leave', (channelId: string) => {
      socket.leave(channelRoom(channelId));
    });

    // Broadcast typing indicators to others in the room.
    socket.on('typing:start', (channelId: string) => {
      socket
        .to(channelRoom(channelId))
        .emit('typing:start', { username: user.username });
    });
    socket.on('typing:stop', (channelId: string) => {
      socket
        .to(channelRoom(channelId))
        .emit('typing:stop', { username: user.username });
    });

    socket.on(
      'message:send',
      async (
        payload: { channelId: string; body: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        try {
          const { body } = sendMessageSchema.parse({ body: payload?.body });
          const message = await createMessage({
            channelId: payload.channelId,
            authorId: user.sub,
            body,
          });
          // Emit to everyone in the room, including the sender.
          io.to(channelRoom(payload.channelId)).emit('message:new', message);
          ack?.({ ok: true });
        } catch (err) {
          const error = err instanceof Error ? err.message : 'Failed to send message';
          ack?.({ ok: false, error });
        }
      }
    );
  });

  return io;
}
