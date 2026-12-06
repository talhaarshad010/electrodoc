import app, { ensureDbConnected } from './app.js';
import { config } from './config.js';

async function connectWithRetry() {
  try {
    await ensureDbConnected();
  } catch (err) {
    console.error(
      'MongoDB connection failed (will retry in 10s):',
      err?.message || err,
    );
    setTimeout(connectWithRetry, 10000);
  }
}

app.listen(config.port, '0.0.0.0', () => {
  console.log(`ElectroDoc API listening on http://0.0.0.0:${config.port}`);
});

connectWithRetry();
