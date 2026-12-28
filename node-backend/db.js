const http = require('http');
const { MongoClient } = require('mongodb');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

for (const name of ['CONNECTION_STRING', 'JWTSECRET']) {
  if (!process.env[name]) {
    console.error(`${name} is not set. See .env.example`);
    process.exit(1);
  }
}

const DB_NAME = process.env.DB_NAME || undefined;
const PORT = process.env.PORT || 3000;
const client = new MongoClient(process.env.CONNECTION_STRING);

// Models use the native client through `db()`. Both drivers must use the same database.
module.exports = { db: () => client.db(DB_NAME) };

async function start() {
  await client.connect();
  console.log('MongoClient connected');

  await mongoose.connect(process.env.CONNECTION_STRING, { dbName: DB_NAME });
  console.log('Mongoose connected');

  const app = require('./app');
  const server = http.createServer(app);
  require('./helper/cameraSignaling')(server);
  server.listen(PORT, '0.0.0.0', () => console.log(`Server listening on ${PORT}`));
}

start().catch(err => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
