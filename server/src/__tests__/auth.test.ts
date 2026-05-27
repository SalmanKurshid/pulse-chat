import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../models/User.js';
import { signToken, verifyToken } from '../utils/jwt.js';

let mem: MongoMemoryServer;

beforeAll(async () => {
  mem = await MongoMemoryServer.create();
  await mongoose.connect(mem.getUri('test'));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mem.stop();
});

describe('User model', () => {
  it('hashes passwords and verifies them', async () => {
    const passwordHash = await User.hashPassword('password123');
    const user = await User.create({
      username: 'tester',
      email: 'tester@example.com',
      passwordHash,
    });

    const reloaded = await User.findById(user.id).select('+passwordHash');
    expect(await reloaded!.comparePassword('password123')).toBe(true);
    expect(await reloaded!.comparePassword('wrong')).toBe(false);
  });

  it('omits the password hash from JSON output', async () => {
    const user = await User.create({
      username: 'safe',
      email: 'safe@example.com',
      passwordHash: await User.hashPassword('password123'),
    });
    const json = user.toJSON() as Record<string, unknown>;
    expect(json.passwordHash).toBeUndefined();
    expect(json.id).toBeDefined();
  });
});

describe('JWT', () => {
  it('round-trips a token payload', () => {
    const token = signToken({ sub: 'abc123', username: 'tester' });
    const payload = verifyToken(token);
    expect(payload.sub).toBe('abc123');
    expect(payload.username).toBe('tester');
  });
});
