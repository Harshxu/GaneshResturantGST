const mongoose = require('mongoose');

// All 3 Atlas shard nodes — Mongoose auto-finds the primary
const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb://Harsh_Kumawat:harsh1234@' +
  'harshcluster-shard-00-00.yeqpe.mongodb.net:27017,' +
  'harshcluster-shard-00-01.yeqpe.mongodb.net:27017,' +
  'harshcluster-shard-00-02.yeqpe.mongodb.net:27017' +
  '/ganesh_restaurant?ssl=true&authSource=admin&replicaSet=atlas-yhcbuf-shard-0&retryWrites=true&w=majority';

// Global cache for Serverless environments (Vercel)
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
      family: 4, // Force IPv4 to eliminate DNS resolution delay on serverless
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      console.log('✅ MongoDB Atlas connected successfully');
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('❌ MongoDB connection error:', e.message);
    throw e;
  }

  return cached.conn;
};

module.exports = connectDB;

