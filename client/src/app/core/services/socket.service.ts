import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { io, type Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/**
 * Thin wrapper over socket.io-client. Connects lazily with the JWT in the
 * handshake and exposes events as RxJS observables.
 */
@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly auth = inject(AuthService);
  private socket: Socket | null = null;

  connect(): void {
    if (this.socket?.connected) return;
    this.socket = io(environment.socketUrl || undefined, {
      auth: { token: this.auth.token },
      transports: ['websocket'],
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  joinChannel(channelId: string): void {
    this.socket?.emit('channel:join', channelId);
  }

  leaveChannel(channelId: string): void {
    this.socket?.emit('channel:leave', channelId);
  }

  sendMessage(channelId: string, body: string): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      this.socket?.emit('message:send', { channelId, body }, resolve);
    });
  }

  startTyping(channelId: string): void {
    this.socket?.emit('typing:start', channelId);
  }
  stopTyping(channelId: string): void {
    this.socket?.emit('typing:stop', channelId);
  }

  /** Subscribe to a server event; unsubscribes the listener on teardown. */
  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      const handler = (payload: T) => subscriber.next(payload);
      this.socket?.on(event, handler);
      return () => this.socket?.off(event, handler);
    });
  }
}
