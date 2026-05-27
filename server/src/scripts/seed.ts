/**
 * Seeds a few demo users and channels. Run with: npm run seed
 * (Requires a persistent MONGODB_URI — in-memory data does not survive.)
 */
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { Channel } from '../models/Channel.js';
import { Message } from '../models/Message.js';

async function seed(): Promise<void> {
  await connectDatabase();

  await Promise.all([
    User.deleteMany({}),
    Channel.deleteMany({}),
    Message.deleteMany({}),
  ]);

  const passwordHash = await User.hashPassword('password123');
  const [alice, bob] = await User.create([
    { username: 'alice', email: 'alice@example.com', passwordHash, avatarColor: '#6366f1' },
    { username: 'bob', email: 'bob@example.com', passwordHash, avatarColor: '#ec4899' },
  ]);

  const general = await Channel.create({
    name: 'general',
    description: 'Company-wide announcements and chatter',
    createdBy: alice.id,
  });
  await Channel.create({
    name: 'random',
    description: 'Non-work banter',
    createdBy: bob.id,
  });

  await Message.create([
    { channel: general.id, author: alice.id, body: 'Welcome to the team! 👋' },
    { channel: general.id, author: bob.id, body: 'Glad to be here.' },
  ]);

  console.log('✅ Seeded users (alice/bob, password "password123"), channels, and messages.');
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
