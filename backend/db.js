const mongoose = require('mongoose');

// All 3 Atlas shard nodes — Mongoose auto-finds the primary (replicaSet discovered via isMaster)
const MONGODB_URI =
  'mongodb://Harsh_Kumawat:harsh1234@' +
  'harshcluster-shard-00-00.yeqpe.mongodb.net:27017,' +
  'harshcluster-shard-00-01.yeqpe.mongodb.net:27017,' +
  'harshcluster-shard-00-02.yeqpe.mongodb.net:27017' +
  '/ganesh_restaurant?ssl=true&authSource=admin&replicaSet=atlas-yhcbuf-shard-0&retryWrites=true&w=majority';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });

    console.log('✅ MongoDB Atlas connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
