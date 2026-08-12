import 'dotenv/config';
import { execSync } from 'node:child_process';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env and configure it.');
  process.exit(1);
}

if (
  process.env.DATABASE_URL.includes('USER:PASSWORD') ||
  process.env.DATABASE_URL.startsWith('prisma+postgres://')
) {
  console.error('DATABASE_URL still uses a placeholder. Update server/.env with your PostgreSQL credentials.');
  process.exit(1);
}

try {
  execSync('npx prisma db execute --stdin', {
    input: 'SELECT 1 AS connected;',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  console.log('Database connection verified successfully.');
} catch (error) {
  console.error('Database connection failed.');
  if (error.stderr) {
    console.error(String(error.stderr));
  }
  process.exit(1);
}
