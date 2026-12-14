const mongoose = require('mongoose');

const connectDB = async (overrideUri = null) => {
  const uri = overrideUri || process.env.MONGODB_URI;

  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ MONGODB_URI environment variable is required in production.');
      process.exit(1);
    }
  }

  const finalUri = uri || 'mongodb://127.0.0.1:27017/expenseflow';

  try {
    const conn = await mongoose.connect(finalUri, {
      serverSelectionTimeoutMS: 5000,
    });
    if (process.env.NODE_ENV !== 'test') {
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    }
    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    throw error;
  }
};

module.exports = connectDB;
