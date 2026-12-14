const path = require('path');
if (!process.env.MONGOMS_DOWNLOAD_DIR) {
  process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
    __dirname,
    '../../node_modules/.cache/mongodb-memory-server'
  );
}
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../app');

const start = async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e_test_secret_key_for_playwright';
  const port = process.env.E2E_PORT || 5001;

  let mongoServer = null;
  const mongoUri = process.env.E2E_MONGODB_URI;

  if (mongoUri) {
    await mongoose.connect(mongoUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }

  const server = app.listen(port, () => {
    console.log(`E2E API server listening on port ${port}`);
  });

  const shutdown = async () => {
    server.closeAllConnections?.();
    server.close();
    await mongoose.disconnect().catch(() => {});
    if (mongoServer) await mongoServer.stop().catch(() => {});
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((err) => {
  console.error('Failed to start E2E server:', err);
  process.exit(1);
});
