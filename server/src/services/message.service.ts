import { Channel } from '../models/Channel.js';
import { Message } from '../models/Message.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Persists a message and returns it with the author populated, ready to
 * broadcast. Shared so REST and Socket.IO produce identical payloads.
 */
export async function createMessage(params: {
  channelId: string;
  authorId: string;
  body: string;
}) {
  const channel = await Channel.findById(params.channelId);
  if (!channel) throw ApiError.notFound('Channel not found');

  const message = await Message.create({
    channel: params.channelId,
    author: params.authorId,
    body: params.body,
  });

  await message.populate('author', 'username avatarColor');
  return message.toJSON();
}
