/* FactoryDesk ERP – server (Express + Neon Postgres)
 * The whole company book is stored as one JSONB document with a version number.
 * Data is NEVER reset automatically: seeding only happens when the table is empty.
 */
process.env.TZ = process.env.TZ || 'Asia/Karachi';
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { Pool } = require('pg');
const core = require('./public/core.js');

const PORT = process.env.PORT || 3000;
const SECRET = process.env.SESSION_SECRET || 'change-me-' + (process.env.DATABASE_URL || 'local');
const USERS = [
  { user: process.env.SUPER_USER || 'pokitbio', pass: process.env.SUPER_PASS || 'pokitbio123', role: 'superadmin', name: 'PokitBio (Super Admin)' },
  { user: process.env.ADMIN_USER || 'admin', pass: process.env.ADMIN_PASS || 'admin123', role: 'admin', name: process.env.ADMIN_NAME || 'Admin' },
];
const DEFAULT_PRESET = core.PRESETS[process.env.DEFAULT_PRESET] ? process.env.DEFAULT_PRESET : 'food';
const SHOW_DEMO_LOGIN = (process.env.SHOW_DEMO_LOGIN || 'true') === 'true';

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 })
  : null;
let memDoc = null; // fallback when no DATABASE_URL (local testing)

async function init() {
  if (!pool) { console.warn('DATABASE_URL not set – using in-memory storage (data is lost on restart)'); return; }
  await pool.query(`CREATE TABLE IF NOT EXISTS app_state (
    id INT PRIMARY KEY,
    version INT NOT NULL DEFAULT 1,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by TEXT
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS app_state_backup (
    id SERIAL PRIMARY KEY,
    taken_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reason TEXT,
    version INT,
    data JSONB NOT NULL
  )`);
}
async function getDoc() {
  if (!pool) return memDoc;
  const r = await pool.query('SELECT version, data, updated_at FROM app_state WHERE id = 1');
  return r.rows[0] || null;
}
async function seedIfEmpty() {
  const d = await getDoc();
  if (d) return;
  core.seed(DEFAULT_PRESET);
  const data = core.S;
  if (!pool) { memDoc = { version: 1, data, updated_at: new Date() }; return; }
  await pool.query('INSERT INTO app_state (id, version, data, updated_by) VALUES (1, 1, $1, $2) ON CONFLICT (id) DO NOTHING', [data, 'seed']);
  console.log('Seeded demo data');
}

/* ---- tiny signed-cookie session (no extra dependencies) ---- */
function sign(v) { return v + '.' + crypto.createHmac('sha256', SECRET).update(v).digest('base64url'); }
function unsign(s) { if (!s) return null; const i = s.lastIndexOf('.'); const v = s.slice(0, i); return sign(v) === s ? v : null; }
function getCookie(req, name) { const m = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '=')); return m ? decodeURIComponent(m.slice(name.length + 1)) : null; }
function currentUser(req) {
  const v = unsign(getCookie(req, 'tw_sess')); if (!v) return null;
  const [u, exp] = v.split('|'); if (+exp < Date.now()) return null;
  return USERS.find(x => x.user === u) || null;
}
function auth(req, res, next) { const u = currentUser(req); if (!u) return res.status(401).json({ error: 'login required' }); req.user = u; next(); }

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/healthz', (req, res) => res.send('ok'));

app.get('/login', (req, res) => {
  const err = req.query.e ? '<p class="err">Wrong username or password</p>' : '';
  const hint = SHOW_DEMO_LOGIN ? `<p class="hint">Demo login: <b>${USERS[1].user}</b> / <b>${USERS[1].pass}</b></p>` : '';
  res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FactoryDesk ERP – Login</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#1f2326;display:grid;place-items:center;min-height:100vh}
form{background:#fff;padding:30px;border-radius:14px;width:340px;max-width:92vw;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.logo{width:42px;height:42px;border-radius:9px;background:#c2410c;display:grid;place-items:center;margin-bottom:14px}
h1{font-size:20px;margin:0 0 4px}p{color:#57534e;font-size:13px;margin:0 0 18px}
label{display:block;font-size:12px;font-weight:600;color:#57534e;margin:12px 0 4px}
input{width:100%;box-sizing:border-box;border:1px solid #d6d3d1;border-radius:8px;padding:10px;font:14px Inter}
button{margin-top:18px;width:100%;background:#c2410c;color:#fff;border:0;border-radius:8px;padding:11px;font:600 14px Inter;cursor:pointer}
.err{color:#b91c1c;margin:10px 0 0}.hint{background:#fff3ec;border:1px solid #fbd5bf;color:#7c2d12;padding:8px 10px;border-radius:8px;margin:14px 0 0}
.foot{font-size:11.5px;color:#8a847e;margin:16px 0 0;text-align:center}</style></head><body>
<form method="post" action="/login"><div class="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z"/></svg></div>
<h1>FactoryDesk ERP</h1><p>Manufacturing ERP – sign in</p>
<label>Username</label><input name="user" autocomplete="username" required autofocus>
<label>Password</label><input name="pass" type="password" autocomplete="current-password" required>
<button>Sign in</button>${err}${hint}<p class="foot">Built by PokitBio · pokitbio.com</p></form></body></html>`);
});
app.post('/login', (req, res) => {
  const u = USERS.find(x => x.user === (req.body.user || '').trim() && x.pass === req.body.pass);
  if (!u) return res.redirect('/login?e=1');
  const v = sign(u.user + '|' + (Date.now() + 30 * 86400000));
  res.setHeader('Set-Cookie', `tw_sess=${encodeURIComponent(v)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 86400}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  res.redirect('/');
});
app.get('/logout', (req, res) => { res.setHeader('Set-Cookie', 'tw_sess=; Path=/; Max-Age=0'); res.redirect('/login'); });

/* protect the app page */
app.get(['/', '/index.html'], (req, res) => {
  if (!currentUser(req)) return res.redirect('/login');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/me', auth, (req, res) => res.json({ user: req.user.user, name: req.user.name, role: req.user.role }));

app.get('/api/state', auth, async (req, res) => {
  try { const d = await getDoc(); res.json({ version: d.version, data: d.data, updated_at: d.updated_at }); }
  catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});

app.get('/api/version', auth, async (req, res) => {
  try {
    if (!pool) return res.json({ version: memDoc.version });
    const r = await pool.query('SELECT version FROM app_state WHERE id = 1'); res.json({ version: r.rows[0].version });
  } catch (e) { res.status(500).json({ error: 'database error' }); }
});

/* save with optimistic locking: client sends the version it loaded */
app.put('/api/state', auth, async (req, res) => {
  const { version, data } = req.body || {};
  if (!data || typeof data !== 'object' || !Array.isArray(data.invoices)) return res.status(400).json({ error: 'bad data' });
  try {
    if (!pool) {
      if (memDoc.version !== version) return res.status(409).json({ error: 'conflict', version: memDoc.version });
      memDoc = { version: version + 1, data, updated_at: new Date() }; return res.json({ version: memDoc.version });
    }
    const r = await pool.query('UPDATE app_state SET data = $1, version = version + 1, updated_at = now(), updated_by = $2 WHERE id = 1 AND version = $3 RETURNING version', [data, req.user.user, version]);
    if (!r.rowCount) { const d = await getDoc(); return res.status(409).json({ error: 'conflict', version: d.version }); }
    // keep a backup roughly every 50 saves
    if (r.rows[0].version % 50 === 0) {
      await pool.query('INSERT INTO app_state_backup (reason, version, data) VALUES ($1, $2, $3)', ['auto', r.rows[0].version, data]);
      await pool.query('DELETE FROM app_state_backup WHERE id NOT IN (SELECT id FROM app_state_backup ORDER BY id DESC LIMIT 30)');
    }
    res.json({ version: r.rows[0].version });
  } catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});

/* reset to fresh sample data – super admin only, backup kept first */
app.post('/api/reset', auth, async (req, res) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ error: 'Only the super admin can reset data' });
  try {
    const preset = core.PRESETS[(req.body || {}).preset] ? req.body.preset : DEFAULT_PRESET;
    core.seed(preset); const data = core.S;
    if (!pool) { memDoc = { version: (memDoc ? memDoc.version : 0) + 1, data, updated_at: new Date() }; return res.json({ version: memDoc.version }); }
    const cur = await getDoc();
    if (cur) await pool.query('INSERT INTO app_state_backup (reason, version, data) VALUES ($1, $2, $3)', ['before reset by ' + req.user.user, cur.version, cur.data]);
    const r = await pool.query('UPDATE app_state SET data = $1, version = version + 1, updated_at = now(), updated_by = $2 WHERE id = 1 RETURNING version', [data, req.user.user]);
    res.json({ version: r.rows[0].version });
  } catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});

/* download a full JSON backup */
app.get('/api/export', auth, async (req, res) => {
  const d = await getDoc();
  res.setHeader('Content-Disposition', 'attachment; filename="factorydesk-backup-' + new Date().toISOString().slice(0, 10) + '.json"');
  res.json(d.data);
});

app.use(express.static(path.join(__dirname, 'public'), { index: false }));

init().then(seedIfEmpty).then(() => app.listen(PORT, () => console.log('FactoryDesk ERP running on port ' + PORT)))
  .catch(e => { console.error('Startup failed:', e); process.exit(1); });
