import mongoose from 'mongoose';
import { env, isProd } from './env.js';

let memoryServer: { stop: () => Promise<unknown> } | null = null;

/**
 * Connects to MongoDB. If MONGODB_URI is not set (and we are not in
 * production) an ephemeral in-memory MongoDB is started so the project runs
 * with zero local setup. Set MONGODB_URI to use a persistent database.
 */
export async function connectDatabase(): Promise<void> {
  let uri = env.mongoUri;

  if (!uri) {
    if (isProd) {
      throw new Error('MONGODB_URI is required in production.');
    }
    // Lazy import keeps mongodb-memory-server out of the production path.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    memoryServer = mem;
    uri = mem.getUri('realtime-chat');
    console.log('🧪 No MONGODB_URI set — started in-memory MongoDB for development.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('✅ MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
