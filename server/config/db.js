const os = require('os');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

/**
 * MONGO_URI=local  -> starts a real MongoDB process for you (no install needed).
 *                     Data is kept in your user folder at ~/.resumeiq-data,
 *                     so it survives restarts. For your own computer only.
 * MONGO_URI=mongodb+srv://...  -> connects to MongoDB Atlas (or any server).
 *                     Required when the API is deployed (Vercel, Render...).
 */
const LOCAL_PORT = 27017;

async function startLocalMongo() {
  if (process.env.VERCEL) {
    throw new Error('MONGO_URI=local only works on your own computer. Set MONGO_URI to your MongoDB Atlas connection string.');
  }

  // Built from two parts so the hosting bundler does not pack this
  // development-only package into the deployed function.
  const { MongoMemoryServer } = require(['mongodb-memory', 'server'].join('-'));
  const dbPath = path.join(os.homedir(), '.resumeiq-data');
  fs.mkdirSync(dbPath, { recursive: true });

  console.log('Starting local MongoDB (the first run downloads MongoDB, which can take a few minutes)...');
  const server = await MongoMemoryServer.create({
    // A fixed port, so tools like MongoDB Compass can connect at mongodb://127.0.0.1:27017
    instance: { port: LOCAL_PORT, dbPath, storageEngine: 'wiredTiger', dbName: 'resumeiq' },
  });

  const stop = async () => {
    await mongoose.disconnect().catch(() => {});
    await server.stop({ doCleanup: false }).catch(() => {});
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  console.log(`Local MongoDB is running. Data folder: ${dbPath}`);
  return server.getUri('resumeiq');
}

async function openConnection() {
  let uri = (process.env.MONGO_URI || '').trim();
  if (!uri) {
    throw new Error('MONGO_URI is not set.');
  }
  if (uri === 'local') {
    uri = await startLocalMongo();
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected.');
  return mongoose.connection;
}

// The connection is opened once and then shared. On a normal server that is
// at start-up. On Vercel the same function instance handles many requests, so
// keeping the promise on "global" stops every request opening a new connection.
function connectDB() {
  if (!global.resumeiqDb) {
    global.resumeiqDb = openConnection().catch((error) => {
      global.resumeiqDb = null; // let the next request try again
      throw error;
    });
  }
  return global.resumeiqDb;
}

module.exports = connectDB;
