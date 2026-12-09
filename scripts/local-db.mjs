// Starts a local MongoDB on port 27017 for development. Data persists in ./.localdb
import { mkdirSync } from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dbPath = new URL('../.localdb', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
mkdirSync(dbPath, { recursive: true });

const server = await MongoMemoryServer.create({ instance: { port: 27017, dbPath, storageEngine: 'wiredTiger' } });
console.log(`MongoDB running at ${server.getUri()} (data in .localdb). Press Ctrl+C to stop.`);

const stop = async () => {
  await server.stop({ doCleanup: false });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
