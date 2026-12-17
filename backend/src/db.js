const mongoose = require('mongoose');
const dns = require('dns');

async function connectDatabase() {
  const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!mongoUri) {
    throw new Error('MongoDB connection string is missing. Set MONGODB_URI or DATABASE_URL.');
  }

  if (!/^mongodb(\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error('Invalid MongoDB connection string. Expected mongodb:// or mongodb+srv://.');
  }

  try {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  } catch (error) {
    console.warn('Could not set DNS servers:', error.message);
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000
  });

  console.log(`MongoDB connected: ${mongoose.connection.host}`);
  return mongoose.connection;
}

mongoose.connection.on('error', (error) => {
  console.error('MongoDB connection error:', error.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});

module.exports = { connectDatabase };
