import { Router } from 'express';
import { Channel } from '../models/Channel.js';
import { Message } from '../models/Message.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { createChannelSchema } from '../validation/schemas.js';

const router = Router();
router.use(requireAuth);

// GET /api/channels — all channels, newest first
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const channels = await Channel.find().sort({ createdAt: -1 }).populate('createdBy', 'username');
    res.json({ channels });
  })
);

// POST /api/channels
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, description } = createChannelSchema.parse(req.body);
    const channel = await Channel.create({
      name,
      description: description ?? '',
      createdBy: req.user!.sub,
    });
    res.status(201).json({ channel: channel.toJSON() });
  })
);

// GET /api/channels/:id/messages — paginated history (newest first), cursor via ?before=<ISO date>
router.get(
  '/:id/messages',
  asyncHandler(async (req, res) => {
    const channel = await Channel.findById(req.params.id);
    if (!channel) throw ApiError.notFound('Channel not found');

    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const filter: Record<string, unknown> = { channel: channel.id };
    if (req.query.before) {
      filter.createdAt = { $lt: new Date(String(req.query.before)) };
    }

    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('author', 'username avatarColor');

    // Return chronological order for easy rendering.
    res.json({ messages: messages.reverse() });
  })
);

export default router;
