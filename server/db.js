const fs = require('node:fs');
const path = require('node:path');
const sqlite3 = require('sqlite3');

let connection;
let queue = Promise.resolve();

const dbPath = () => path.resolve(__dirname, process.env.DB_PATH || 'campuscash.db');

const call = (method, sql, params = []) => new Promise((resolve, reject) => {
  // A regular function: sqlite3 exposes lastID/changes on `this`.
  connection[method](sql, params, function done(err, result) {
    if (err) return reject(err);
    resolve(method === 'run' ? { lastID: this.lastID, changes: this.changes } : result);
  });
});

const raw = {
  run: (sql, params) => call('run', sql, params),
  get: (sql, params) => call('get', sql, params),
  all: (sql, params) => call('all', sql, params),
};

const rawExec = (sql) => new Promise((resolve, reject) => {
  connection.exec(sql, (err) => (err ? reject(err) : resolve()));
});

// One shared connection, so work is queued: otherwise another request's query
// could run inside an open transaction and be rolled back with it.
function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

// Inside `work`, use only the `tx` helpers. The exported ones would deadlock.
const transaction = (work) => enqueue(async () => {
  await rawExec('BEGIN IMMEDIATE TRANSACTION');
  try {
    const result = await work(raw);
    await rawExec('COMMIT');
    return result;
  } catch (err) {
    await rawExec('ROLLBACK').catch(() => {});
    throw err;
  }
});

async function init() {
  connection = await new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath(), (err) => (err ? reject(err) : resolve(db)));
  });
  await rawExec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  await rawExec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
}

const close = () => enqueue(() => new Promise((resolve, reject) => {
  connection.close((err) => (err ? reject(err) : resolve()));
}));

module.exports = {
  init,
  close,
  dbPath,
  transaction,
  exec: (sql) => enqueue(() => rawExec(sql)),
  run: (sql, params) => enqueue(() => raw.run(sql, params)),
  get: (sql, params) => enqueue(() => raw.get(sql, params)),
  all: (sql, params) => enqueue(() => raw.all(sql, params)),
};
