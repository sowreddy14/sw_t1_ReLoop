const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const apiHealth = (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'reloop-backend',
    timestamp: new Date().toISOString(),
  });
};

const dbHealth = asyncHandler(async (_req, res) => {
  try {
    const info = await db.checkConnection();
    res.status(200).json({
      success: true,
      status: 'ok',
      database: 'connected',
      timestamp: info.current_time,
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: 'error',
      database: 'disconnected',
      message: 'Unable to connect to PostgreSQL database.',
      error: process.env.NODE_ENV === 'production' ? undefined : err.message,
    });
  }
});

module.exports = {
  apiHealth,
  dbHealth,
};
