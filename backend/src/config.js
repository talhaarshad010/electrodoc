import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const candidateEnvPaths = [
  path.resolve(__dirname, '../../ElectroDoc/.env'),
  path.resolve(__dirname, '../.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    // Also support "MONGO_URL:mongodb+srv://..." format if colon was used instead of "="
    if (!process.env.MONGO_URL) {
      const raw = fs.readFileSync(envPath, 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const match = trimmed.match(/^MONGO_URL\s*[:=]\s*(.+)$/);
        if (match && match[1]) {
          process.env.MONGO_URL = match[1].trim();
          break;
        }
      }
    }
  }
}

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUrl: process.env.MONGO_URL || '',
  dbName: process.env.MONGO_DB_NAME || 'electrodoc',
};
