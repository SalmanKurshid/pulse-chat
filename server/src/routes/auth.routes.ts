import { Router } from 'express';
import { User } from '../models/User.js';
import { signToken } from '../utils/jwt.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { loginSchema, registerSchema } from '../validation/schemas.js';

const router = Router();

const PALETTE = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6'];

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { username, email, password } = registerSchema.parse(req.body);

    const passwordHash = await User.hashPassword(password);
    const avatarColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const user = await User.create({ username, email, passwordHash, avatarColor });

    const token = signToken({ sub: user.id, username: user.username });
    res.status(201).json({ token, user: user.toJSON() });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await user.comparePassword(password))) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = signToken({ sub: user.id, username: user.username });
    res.json({ token, user: user.toJSON() });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user!.sub);
    if (!user) throw ApiError.notFound('User no longer exists');
    res.json({ user: user.toJSON() });
  })
);

export default router;
