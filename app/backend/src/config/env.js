const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const uploadDirSetting = process.env.UPLOAD_DIR || 'uploads';
const uploadDir = path.isAbsolute(uploadDirSetting)
  ? uploadDirSetting
  : path.resolve(__dirname, '../..', uploadDirSetting);

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB || 5);

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'reloop_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  uploadDir,
  maxFileSizeBytes: (Number.isFinite(maxFileSizeMb) && maxFileSizeMb > 0 ? maxFileSizeMb : 5) * 1024 * 1024,
};

function getJwtSecret() {
  if (env.jwtSecret && env.jwtSecret.trim().length > 0) {
    return env.jwtSecret;
  }
  if (env.nodeEnv === 'test') {
    return 'test-only-jwt-secret-do-not-use-in-production';
  }
  const err = new Error('JWT_SECRET environment variable is not configured');
  err.statusCode = 500;
  throw err;
}

module.exports = { ...env, getJwtSecret };
