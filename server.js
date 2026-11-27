/* FactoryDesk ERP – server (Express + Neon Postgres)
 * Each industry has its own data document (table industry_state), so prospects from
 * different industries never see or overwrite each other's data.
 * Data is NEVER reset automatically: an industry is seeded only the first time it is opened.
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
const ALIASES = { construction: 'tufftiles' };
const norm = k => ALIASES[k] || k;
const valid = k => !!core.PRESETS[norm(k)];
const LOCK = valid(process.env.INDUSTRY_LOCK) ? norm(process.env.INDUSTRY_LOCK) : null; // set for a real client: one industry, no picker
const DEFAULT_PRESET = LOCK || (valid(process.env.DEFAULT_PRESET) ? norm(process.env.DEFAULT_PRESET) : 'tufftiles');
const SHOW_DEMO_LOGIN = (process.env.SHOW_DEMO_LOGIN || 'true') === 'true';
const INDUSTRIES = Object.entries(core.PRESETS).map(([key, p]) => ({ key, label: p.label, company: p.company }));

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 5 })
  : null;
const memDocs = {}; // fallback when no DATABASE_URL (local testing)

async function init() {
  if (!pool) { console.warn('DATABASE_URL not set – using in-memory storage (data is lost on restart)'); return; }
  await pool.query(`CREATE TABLE IF NOT EXISTS industry_state (
    industry TEXT PRIMARY KEY,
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
  await pool.query('ALTER TABLE app_state_backup ADD COLUMN IF NOT EXISTS industry TEXT');
  // carry over data from the earlier single-document version (table app_state), never deleting it
  const old = await pool.query("SELECT to_regclass('public.app_state') AS t");
  if (old.rows[0].t) {
    const r = await pool.query('SELECT data FROM app_state WHERE id = 1');
    if (r.rows[0]) {
      const ind = valid(r.rows[0].data.preset) ? norm(r.rows[0].data.preset) : 'tufftiles';
      const ins = await pool.query('INSERT INTO industry_state (industry, data, updated_by) VALUES ($1, $2, $3) ON CONFLICT (industry) DO NOTHING', [ind, r.rows[0].data, 'migrated']);
      if (ins.rowCount) console.log('Migrated earlier data into industry "' + ind + '"');
    }
  }
}
async function getDoc(ind) {
  if (!pool) {
    if (!memDocs[ind]) { core.seed(ind); memDocs[ind] = { version: 1, data: core.S, updated_at: new Date() }; }
    return memDocs[ind];
  }
  let r = await pool.query('SELECT version, data, updated_at FROM industry_state WHERE industry = $1', [ind]);
  if (!r.rows[0]) {
    core.seed(ind);
    await pool.query('INSERT INTO industry_state (industry, data, updated_by) VALUES ($1, $2, $3) ON CONFLICT (industry) DO NOTHING', [ind, core.S, 'seed']);
    console.log('Seeded sample data for ' + ind);
    r = await pool.query('SELECT version, data, updated_at FROM industry_state WHERE industry = $1', [ind]);
  }
  return r.rows[0];
}

/* ---- tiny signed-cookie session (no extra dependencies) ---- */
function sign(v) { return v + '.' + crypto.createHmac('sha256', SECRET).update(v).digest('base64url'); }
function unsign(s) { if (!s) return null; const i = s.lastIndexOf('.'); if (i < 0) return null; const v = s.slice(0, i); return sign(v) === s ? v : null; }
function getCookie(req, name) { const m = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '=')); return m ? decodeURIComponent(m.slice(name.length + 1)) : null; }
function cookie(name, val, maxAge) { return `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`; }
function currentUser(req) {
  const v = unsign(getCookie(req, 'tw_sess')); if (!v) return null;
  const [u, exp] = v.split('|'); if (+exp < Date.now()) return null;
  return USERS.find(x => x.user === u) || null;
}
function industryOf(req) { if (LOCK) return LOCK; const k = getCookie(req, 'tw_ind'); return valid(k) ? norm(k) : DEFAULT_PRESET; }
function auth(req, res, next) { const u = currentUser(req); if (!u) return res.status(401).json({ error: 'login required' }); req.user = u; req.ind = industryOf(req); next(); }

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/healthz', (req, res) => res.send('ok'));

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
app.get('/login', (req, res) => {
  const err = req.query.e ? '<p class="err">Wrong username or password</p>' : '';
  const hint = SHOW_DEMO_LOGIN ? `<p class="hint">Demo login: <b>${esc(USERS[1].user)}</b> / <b>${esc(USERS[1].pass)}</b></p>` : '';
  const cur = industryOf(req);
  const picker = LOCK ? '' : `<label>Choose your industry</label><div class="grid">${INDUSTRIES.map(i => `<label class="ind"><input type="radio" name="industry" value="${i.key}"${i.key === cur ? ' checked' : ''}><span><b>${esc(i.label)}</b><small>Sample: ${esc(i.company)}</small></span></label>`).join('')}</div>`;
  res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FactoryDesk ERP – Login</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#1f2326;display:grid;place-items:center;min-height:100vh;padding:24px 0}
form{background:#fff;padding:28px;border-radius:14px;width:${LOCK ? '340px' : '720px'};max-width:92vw;box-shadow:0 20px 50px rgba(0,0,0,.3);box-sizing:border-box}
.logo{width:42px;height:42px;border-radius:9px;background:#c2410c;display:grid;place-items:center;margin-bottom:14px}
h1{font-size:20px;margin:0 0 4px}p{color:#57534e;font-size:13px;margin:0 0 14px}
label{display:block;font-size:12px;font-weight:600;color:#57534e;margin:12px 0 5px}
input[type=text],input[type=password],input:not([type]){width:100%;box-sizing:border-box;border:1px solid #d6d3d1;border-radius:8px;padding:10px;font:14px Inter}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:8px}
.ind{margin:0;cursor:pointer}.ind input{position:absolute;opacity:0}
.ind span{display:block;border:1.5px solid #e7e5e4;border-radius:9px;padding:9px 11px;height:100%;box-sizing:border-box}
.ind b{display:block;color:#1c1917;font-size:13px}.ind small{color:#8a847e;font-weight:400;font-size:11.5px}
.ind input:checked+span{border-color:#c2410c;background:#fff3ec}.ind input:focus-visible+span{outline:2px solid #c2410c}
button{margin-top:18px;width:100%;background:#c2410c;color:#fff;border:0;border-radius:8px;padding:12px;font:600 14px Inter;cursor:pointer}
.err{color:#b91c1c;margin:10px 0 0}.hint{background:#fff3ec;border:1px solid #fbd5bf;color:#7c2d12;padding:8px 10px;border-radius:8px;margin:12px 0 0}
.foot{font-size:11.5px;color:#8a847e;margin:16px 0 0;text-align:center}
@media(max-width:600px){.row{grid-template-columns:1fr}}</style></head><body>
<form method="post" action="/login"><div class="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z"/></svg></div>
<h1>FactoryDesk ERP</h1><p>${LOCK ? esc(core.PRESETS[LOCK].label) + ' – sign in' : 'Manufacturing ERP – production, inventory, sales, accounts and HR in one place.'}</p>
<div class="row"><div><label>Username</label><input name="user" autocomplete="username" required autofocus></div>
<div><label>Password</label><input name="pass" type="password" autocomplete="current-password" required></div></div>
${picker}
<button>Sign in</button>${err}${hint}<p class="foot">Built by PokitBio · pokitbio.com</p></form></body></html>`);
});
app.post('/login', (req, res) => {
  const u = USERS.find(x => x.user === (req.body.user || '').trim() && x.pass === req.body.pass);
  if (!u) return res.redirect('/login?e=1');
  const cookies = [cookie('tw_sess', sign(u.user + '|' + (Date.now() + 30 * 86400000)), 30 * 86400)];
  if (!LOCK && valid(req.body.industry)) cookies.push(cookie('tw_ind', norm(req.body.industry), 365 * 86400));
  res.setHeader('Set-Cookie', cookies);
  res.redirect('/');
});
app.get('/logout', (req, res) => { res.setHeader('Set-Cookie', 'tw_sess=; Path=/; Max-Age=0'); res.redirect('/login'); });

app.get(['/', '/index.html'], (req, res) => {
  if (!currentUser(req)) return res.redirect('/login');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/me', auth, (req, res) => res.json({ user: req.user.user, name: req.user.name, role: req.user.role, industry: req.ind, locked: !!LOCK, industries: LOCK ? [] : INDUSTRIES }));

app.post('/api/industry', auth, (req, res) => {
  if (LOCK) return res.status(403).json({ error: 'Industry is fixed for this installation' });
  const k = (req.body || {}).industry; if (!valid(k)) return res.status(400).json({ error: 'Unknown industry' });
  res.setHeader('Set-Cookie', cookie('tw_ind', norm(k), 365 * 86400)); res.json({ industry: norm(k) });
});

app.get('/api/state', auth, async (req, res) => {
  try { const d = await getDoc(req.ind); res.json({ industry: req.ind, version: d.version, data: d.data, updated_at: d.updated_at }); }
  catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});
app.get('/api/version', auth, async (req, res) => {
  try {
    if (!pool) return res.json({ version: (memDocs[req.ind] || {}).version || 0 });
    const r = await pool.query('SELECT version FROM industry_state WHERE industry = $1', [req.ind]); res.json({ version: r.rows[0] ? r.rows[0].version : 0 });
  } catch (e) { res.status(500).json({ error: 'database error' }); }
});

/* save with optimistic locking: client sends the industry + version it loaded */
app.put('/api/state', auth, async (req, res) => {
  const { version, data, industry } = req.body || {};
  if (!data || typeof data !== 'object' || !Array.isArray(data.invoices)) return res.status(400).json({ error: 'bad data' });
  if (industry && norm(industry) !== req.ind) return res.status(409).json({ error: 'industry changed', version: -1 });
  try {
    if (!pool) {
      const m = memDocs[req.ind]; if (!m || m.version !== version) return res.status(409).json({ error: 'conflict' });
      memDocs[req.ind] = { version: version + 1, data, updated_at: new Date() }; return res.json({ version: version + 1 });
    }
    const r = await pool.query('UPDATE industry_state SET data = $1, version = version + 1, updated_at = now(), updated_by = $2 WHERE industry = $3 AND version = $4 RETURNING version', [data, req.user.user, req.ind, version]);
    if (!r.rowCount) return res.status(409).json({ error: 'conflict' });
    const v = r.rows[0].version;
    if (v % 50 === 0) {
      await pool.query('INSERT INTO app_state_backup (reason, version, data, industry) VALUES ($1, $2, $3, $4)', ['auto', v, data, req.ind]);
      await pool.query('DELETE FROM app_state_backup WHERE id NOT IN (SELECT id FROM app_state_backup ORDER BY id DESC LIMIT 60)');
    }
    res.json({ version: v });
  } catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});

/* reset the current industry to fresh sample data – super admin only, backup kept first */
app.post('/api/reset', auth, async (req, res) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ error: 'Only the super admin can reset data' });
  try {
    core.seed(req.ind); const data = core.S;
    if (!pool) { const v = ((memDocs[req.ind] || {}).version || 0) + 1; memDocs[req.ind] = { version: v, data, updated_at: new Date() }; return res.json({ version: v }); }
    const cur = await getDoc(req.ind);
    await pool.query('INSERT INTO app_state_backup (reason, version, data, industry) VALUES ($1, $2, $3, $4)', ['before reset by ' + req.user.user, cur.version, cur.data, req.ind]);
    const r = await pool.query('UPDATE industry_state SET data = $1, version = version + 1, updated_at = now(), updated_by = $2 WHERE industry = $3 RETURNING version', [data, req.user.user, req.ind]);
    res.json({ version: r.rows[0].version });
  } catch (e) { console.error(e); res.status(500).json({ error: 'database error' }); }
});

app.get('/api/export', auth, async (req, res) => {
  const d = await getDoc(req.ind);
  res.setHeader('Content-Disposition', 'attachment; filename="factorydesk-' + req.ind + '-' + new Date().toISOString().slice(0, 10) + '.json"');
  res.json(d.data);
});

app.use(express.static(path.join(__dirname, 'public'), { index: false }));

init().then(() => app.listen(PORT, () => console.log('FactoryDesk ERP running on port ' + PORT + (LOCK ? ' (locked to ' + LOCK + ')' : ''))))
  .catch(e => { console.error('Startup failed:', e); process.exit(1); });
