const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const db = require('./db');

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to reset a production database');
  for (const suffix of ['', '-wal', '-shm']) fs.rmSync(db.dbPath() + suffix, { force: true });
  await db.init();
  await db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
  await db.close();
  console.log(`Database seeded at ${db.dbPath()}`);
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
