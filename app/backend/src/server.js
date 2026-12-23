import 'dotenv/config';
import { createPool, initDb } from './config/db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 5000);
const pool = createPool();

async function start() {
  const maxRetries = 10;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await initDb(pool);
      console.log('[ReLoop Backend] Database initialized');
      break;
    } catch (err) {
      console.error(`[ReLoop Backend] DB connection attempt ${attempt}/${maxRetries} failed: ${err.message}`);
      if (attempt === maxRetries) {
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  const app = createApp(pool);
  app.listen(PORT, () => {
    console.log(`[ReLoop Backend] Server listening on port ${PORT}`);
  });
}

start();

