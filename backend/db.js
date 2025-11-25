const { MongoClient } = require('mongodb');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const client = new MongoClient(process.env.CONNECTION_STRING);

async function start() {
  // connect native Mongo client (keeps existing usage)
  await client.connect();
  console.log('MongoClient connected');

  // connect mongoose (use same connection string)
  await mongoose.connect(process.env.CONNECTION_STRING, {
    dbName: process.env.DB_NAME || undefined
  });
  console.log('Mongoose connected');

  // export native client for modules that rely on it
  module.exports = client;

  const app = require('./app');
  app.listen(process.env.PORT, () => console.log(`Server listening on ${process.env.PORT}`));
}

start().catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});