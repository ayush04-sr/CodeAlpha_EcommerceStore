// Shared server code: database, accounts, sessions, static files
const express = require('express'), crypto = require('crypto'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(path.join(__dirname, 'data.db'));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, hash TEXT, bio TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER REFERENCES users(id));`);
const q = (sql, ...a) => db.prepare(sql).all(...a);
const one = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }); };
const text = (v, max = 500) => (typeof v === 'string' && v.trim() && v.length <= max) ? v.trim() : fail(`Enter 1 to ${max} characters`);
const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));
const hashPw = (p, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(p, salt, 32).toString('hex');
const session = (u) => { const token = crypto.randomBytes(24).toString('hex'); run('INSERT INTO sessions VALUES(?,?)', token, u.id); return { token, user: { id: u.id, name: u.name } }; };
app.post('/api/register', (req, res) => {
  const name = text(req.body.name, 30), pw = text(req.body.password, 100);
  if (pw.length < 6) fail('Password needs at least 6 characters');
  if (one('SELECT 1 FROM users WHERE name=?', name)) fail('That username is taken');
  const id = Number(run('INSERT INTO users(name,hash) VALUES(?,?)', name, hashPw(pw)).lastInsertRowid);
  res.json(session({ id, name }));
});
app.post('/api/login', (req, res) => {
  const u = one('SELECT * FROM users WHERE name=?', String(req.body.name || '').trim());
  if (!u || hashPw(String(req.body.password || ''), u.hash.split(':')[0]) !== u.hash) fail('Wrong username or password', 401);
  res.json(session(u));
});
const user = (req) => one('SELECT u.id,u.name FROM sessions s JOIN users u ON u.id=s.uid WHERE token=?', (req.headers.authorization || '').slice(7));
const auth = (req, res, next) => { req.user = user(req); req.user ? next() : res.status(401).json({ error: 'Log in to continue' }); };
function start() {
  app.use((e, req, res, next) => res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error' }));
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('Open http://localhost:' + port));
}
module.exports = { app, db, q, one, run, fail, text, auth, user, start };
