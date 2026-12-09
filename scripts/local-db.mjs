// Starts a single-member replica set for transactions. Data persists in ./.localdb
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const dbPath = fileURLToPath(new URL('../.localdb', import.meta.url));
mkdirSync(dbPath, { recursive: true });

const server = await MongoMemoryReplSet.create({
  instanceOpts: [{ port: 27017, dbPath }],
  replSet: { name: 'bamboe-local', count: 1 },
});
console.log(`MongoDB running at ${server.getUri('bamboe_times')} (data in .localdb). Press Ctrl+C to stop.`);

const stop = async () => {
  await server.stop({ doCleanup: false });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
