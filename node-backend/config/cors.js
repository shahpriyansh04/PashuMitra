const { KEY_HEADERS } = require('../helper/requestKeys');

const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

module.exports = {
  origin: origins.includes('*') ? '*' : origins,
  allowedHeaders: ['Content-Type', 'Authorization', ...KEY_HEADERS]
};
