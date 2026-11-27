/* ===== FactoryDesk ERP — UI ===== */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fd = iso => { if (!iso) return '–'; const d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0'); };
const fds = iso => { if (!iso) return '–'; const d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }); };
const T = () => todayISO();
const sqft = (q, p) => q / p.pcsPerUnit; // stock units -> sale units
const unitLbl = p => p.unit;
const su = p => p.su;
const HOLD = () => (S && S.settings.holdLabel) || 'QC hold';
const REJ = () => (S && S.settings.rejectLabel) || 'Rejected';
const saleVal = (q, p) => q / p.pcsPerUnit * p.rate;

const IC = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  mfg: '<path d="M2 20h20M4 20V9l5 3V9l5 3V9l5 3v8"/>',
  box: '<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/>',
  sale: '<path d="M6 2l1.5 4h11l-2 7H8.5M8.5 13L6 2H3M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z"/>',
  acc: '<path d="M3 6h18v12H3zM3 10h18M7 15h3"/>',
  hr: '<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
  rep: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  care: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.6-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H3a2 2 0 110-4h.1a1.6 1.6 0 001.1-2.6l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z"/>',
};
const svgI = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + '</svg>';

const NAV = [
  ['Overview', [['dashboard', 'Dashboard', 'dash']]],
  ['Manufacturing', [['production', 'Production Batches', 'mfg'], ['curing', 'QC / Hold', 'mfg'], ['recipes', 'Recipes / BOM', 'mfg'], ['machines', 'Machines & Maintenance', 'mfg']]],
  ['Inventory', [['finished', 'Finished Goods', 'box'], ['materials', 'Raw Materials', 'box'], ['purchases', 'Purchases', 'box'], ['adjustments', 'Stock Adjustments', 'box']]],
  ['Sales & Customers', [['quotes', 'Quotations', 'sale'], ['invoices', 'Sales Invoices', 'sale'], ['dispatch', 'Dispatch & Delivery', 'sale'], ['customers', 'Customers', 'sale'], ['care', 'Customer Care', 'care']]],
  ['Accounts', [['cashbank', 'Cash & Bank', 'acc'], ['receivables', 'Receivables', 'acc'], ['payables', 'Suppliers & Payables', 'acc'], ['expenses', 'Expenses', 'acc']]],
  ['HR & Payroll', [['employees', 'Employees', 'hr'], ['attendance', 'Attendance', 'hr'], ['leaves', 'Leave Requests', 'hr'], ['advances', 'Advances & Loans', 'hr'], ['payroll', 'Payroll', 'hr']]],
  ['Insights', [['reports', 'Reports', 'rep']]],
];
let cur = 'dashboard';
function counts() {
  return {
    curing: S.batches.filter(b => b.status === 'Curing' && b.readyOn <= T()).length,
    dispatch: S.invoices.filter(i => i.dispatch !== 'Delivered').length,
    care: S.tickets.filter(t => t.status !== 'Resolved').length,
    leaves: S.leaves.filter(l => l.status === 'Pending').length,
    materials: S.materials.filter(m => m.stock < m.reorder).length,
  };
}
function renderNav() {
  const c = counts();
  document.getElementById('side').innerHTML = '<div class="brand"><div class="logo"><svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z" opacity=".95"/></svg></div><div><b>FactoryDesk ERP</b><small>' + esc(S.settings.industry || 'Manufacturing') + '</small></div></div>' +
    NAV.map(([g, items]) => '<div class="navg"><h6>' + g + '</h6>' + items.map(([id, l, ic]) => '<div class="nav ' + (cur === id ? 'on' : '') + '" onclick="go(\'' + id + '\')">' + svgI(ic) + '<span>' + (id === 'curing' ? esc(HOLD()) : l) + '</span>' + (c[id] ? '<span class="cnt">' + c[id] + '</span>' : '') + '</div>').join('') + '</div>').join('');
  document.getElementById('coName').textContent = S.settings.company;
  document.getElementById('topDate').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function go(v) { if (location.hash !== '#' + v) location.hash = v; else render(); }
window.addEventListener('hashchange', () => render());
function render() {
  const h = location.hash.replace('#', '');
  cur = VIEWS[h] ? h : 'dashboard';
  renderNav();
  document.getElementById('side').classList.remove('open');
  document.getElementById('view').innerHTML = VIEWS[cur]();
  window.scrollTo(0, 0);
}
function refresh() { save(); renderNav(); document.getElementById('view').innerHTML = VIEWS[cur](); }

/* ---------- UI helpers ---------- */
function page(title, sub, actions, body) {
  return '<div class="ph"><div><h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="act">' + (actions || '') + '</div></div>' + body;
}
const kpi = (l, v, s) => '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
const kpis = arr => '<div class="kpis">' + arr.join('') + '</div>';
const tag = (t, k) => '<span class="tag ' + (k || 'n') + '">' + esc(t) + '</span>';
const btn = (l, fn, cls) => '<button class="btn ' + (cls || '') + '" onclick="' + fn + '">' + l + '</button>';
function table(cols, rows, opt = {}) {
  if (!rows.length) return '<div class="empty">' + (opt.empty || 'No records yet') + '</div>';
  let h = '<div class="tw"><table class="t' + (opt.cls ? ' ' + opt.cls : '') + '"><thead><tr>' + cols.map(c => '<th class="' + (c.r ? 'r' : '') + '">' + c.t + '</th>').join('') + '</tr></thead><tbody>';
  h += rows.map(r => '<tr' + (opt.click ? ' class="clk" onclick="' + opt.click(r) + '"' : '') + '>' + cols.map(c => '<td class="' + (c.r ? 'r' : '') + '">' + c.f(r) + '</td>').join('') + '</tr>').join('');
  h += '</tbody>';
  if (opt.foot) h += '<tfoot><tr>' + opt.foot.map((f, i) => '<td class="' + (cols[i] && cols[i].r ? 'r' : '') + '">' + f + '</td>').join('') + '</tr></tfoot>';
  return h + '</table></div>';
}
function card(title, body, act) { return '<div class="card">' + (title ? '<h3>' + title + (act ? '<span class="act">' + act + '</span>' : '') + '</h3>' : '') + body + '</div>'; }
function searchBar(extra) { return '<div class="toolbar"><input class="inp search" placeholder="Search…" oninput="filterRows(this)">' + (extra || '') + '</div>'; }
function filterRows(inp) {
  const q = inp.value.toLowerCase(); const tb = inp.closest('.card').querySelector('tbody'); if (!tb) return;
  tb.querySelectorAll('tr').forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none');
}
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 2600); }
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); toast('Copied – paste it in WhatsApp'); } catch (e) { const ta = document.getElementById('copyArea'); if (ta) { ta.style.display = 'block'; ta.select(); } toast('Select the text and copy it'); } }

/* tooltip */
document.addEventListener('mousemove', e => {
  const el = e.target.closest('[data-tip]'); const tip = document.getElementById('tip');
  if (!el) { tip.style.display = 'none'; return; }
  tip.innerHTML = el.getAttribute('data-tip'); tip.style.display = 'block';
  tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY - 34) + 'px';
});

/* modal & forms */
let MODAL = null;
function openModal(title, body, onSave, opt = {}) {
  MODAL = { onSave };
  document.getElementById('modal').innerHTML = '<div class="ov" onmousedown="if(event.target===this)closeModal()"><div class="md ' + (opt.wide ? 'w' : '') + '"><div class="mh"><b>' + title + '</b><button class="x" onclick="closeModal()">×</button></div><form id="mform" onsubmit="event.preventDefault();submitModal()"><div class="mb">' + body + '</div><div class="mf"><span class="err" id="merr"></span>' + (opt.extra || '') + '<button type="button" class="btn" onclick="closeModal()">' + (onSave ? 'Cancel' : 'Close') + '</button>' + (onSave ? '<button class="btn p" type="submit">' + (opt.saveLbl || 'Save') + '</button>' : '') + '</div></form></div></div>';
  const f = document.querySelector('#mform input:not([type=hidden]),#mform select'); if (f && !opt.noFocus) f.focus();
  if (opt.after) opt.after();
}
function closeModal() { document.getElementById('modal').innerHTML = ''; MODAL = null; }
function submitModal() {
  if (!MODAL || !MODAL.onSave) return closeModal();
  const data = readForm(document.getElementById('mform'));
  const res = MODAL.onSave(data);
  if (typeof res === 'string') { document.getElementById('merr').textContent = res; return; }
  closeModal(); refresh(); if (res && res.msg) toast(res.msg); else toast('Saved');
}
const fel = n => document.querySelector('#mform [name="' + n + '"]');
function readForm(f) {
  const o = {}; f.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'checkbox') { if (!o[el.name]) o[el.name] = []; if (el.checked) o[el.name].push(el.value); }
    else o[el.name] = el.value;
  }); return o;
}
function field(f) {
  const v = f.v == null ? '' : f.v; let inner;
  const ex = f.on ? ' oninput="' + f.on + '" onchange="' + f.on + '"' : '';
  if (f.t === 'select') inner = '<select class="inp" name="' + f.k + '"' + ex + '>' + (f.o || []).map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>';
  else if (f.t === 'textarea') inner = '<textarea class="inp" name="' + f.k + '" rows="3">' + esc(v) + '</textarea>';
  else if (f.t === 'checks') inner = '<div class="checks">' + f.o.map(([val, lab]) => '<label><input type="checkbox" name="' + f.k + '" value="' + val + '"' + ((f.v || []).includes(val) ? ' checked' : '') + '>' + esc(lab) + '</label>').join('') + '</div>';
  else if (f.t === 'html') inner = f.html;
  else inner = '<input class="inp" name="' + f.k + '" type="' + (f.t || 'text') + '" value="' + esc(v) + '"' + (f.t === 'number' ? ' step="any"' : '') + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + ex + '>';
  return '<div class="f' + (f.full ? ' full' : '') + '"><label>' + f.l + '</label>' + inner + '</div>';
}
const fields = arr => '<div class="fg">' + arr.map(field).join('') + '</div>';
const accOpts = () => S.accounts.map(a => [a.id, a.name]);
const custOpts = () => S.customers.map(c => [c.id, c.name]);
const prodOpts = () => S.products.map(p => [p.id, p.name]);
const empOpts = (filter) => S.employees.filter(filter || (() => true)).map(e => [e.id, e.name + ' – ' + e.role]);

/* line item editor (quotes / invoices) */
function linesEditor(lines) {
  lines = lines && lines.length ? lines : [{ productId: S.products[0].id, qty: '', rate: S.products[0].rate }];
  return '<table class="t lines" id="lines"><thead><tr><th>Product</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th><th></th></tr></thead><tbody>' + lines.map(lineRow).join('') + '</tbody></table><button type="button" class="btn s" style="margin-top:8px" onclick="addLine()">+ Add item</button>';
}
function lineRow(l) {
  return '<tr><td style="min-width:220px"><select class="inp lp" onchange="lineProd(this)">' + S.products.map(p => '<option value="' + p.id + '"' + (p.id === l.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select><div class="small muted lstock"></div></td><td style="width:110px"><input class="inp lq r" type="number" step="any" value="' + (l.qty || '') + '" oninput="calcLines()" placeholder="qty"></td><td style="width:95px"><input class="inp lr r" type="number" step="any" value="' + l.rate + '" oninput="calcLines()"></td><td class="r la" style="width:110px">–</td><td style="width:30px"><button type="button" class="btn s d" onclick="this.closest(\'tr\').remove();calcLines()">×</button></td></tr>';
}
function addLine() { const p = S.products[0]; document.querySelector('#lines tbody').insertAdjacentHTML('beforeend', lineRow({ productId: p.id, qty: '', rate: p.rate })); calcLines(); }
function lineProd(sel) { const p = prod(sel.value); sel.closest('tr').querySelector('.lr').value = p.rate; calcLines(); }
function readLines() { return [...document.querySelectorAll('#lines tbody tr')].map(tr => ({ productId: tr.querySelector('.lp').value, qty: +tr.querySelector('.lq').value, rate: +tr.querySelector('.lr').value })); }
function calcLines() {
  let sub = 0;
  document.querySelectorAll('#lines tbody tr').forEach(tr => {
    const p = prod(tr.querySelector('.lp').value); const q = +tr.querySelector('.lq').value || 0, r = +tr.querySelector('.lr').value || 0;
    sub += q * r; tr.querySelector('.la').textContent = rs(q * r);
    const pcs = Math.round(q * p.pcsPerUnit);
    tr.querySelector('.lstock').innerHTML = 'Rate per ' + unitLbl(p) + ' · ready ' + num(sqft(p.ready, p), 1) + ' ' + unitLbl(p) + (q && p.pcsPerUnit !== 1 ? ' · ' + num(pcs) + ' ' + su(p) : '') + (pcs > p.ready ? ' <b style="color:var(--bad)">short</b>' : '');
  });
  const tr = +(fel('transport') && fel('transport').value) || 0, ds = +(fel('discount') && fel('discount').value) || 0;
  const el = document.getElementById('ltot'); if (el) el.innerHTML = 'Subtotal <b>' + rs(sub) + '</b> &nbsp;+ transport ' + rs(tr) + ' &nbsp;− discount ' + rs(ds) + ' &nbsp;= <b style="font-size:15px">' + rs(sub + tr - ds) + '</b>';
}

/* simple bar chart (single series) */
function barChart(data, opt = {}) {
  const W = 640, H = opt.h || 190, padL = 46, padB = 24, padT = 10;
  const max = Math.max(1, ...data.map(d => d.v)) * 1.1;
  const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); const n = Math.ceil(max / p); return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; })();
  const bw = (W - padL - 8) / data.length; const y = v => padT + (H - padT - padB) * (1 - v / nice);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block" role="img" aria-label="' + esc(opt.label || 'chart') + '">';
  for (let i = 0; i <= 4; i++) { const v = nice * i / 4; s += '<line x1="' + padL + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#eeecea"/><text x="' + (padL - 6) + '" y="' + (y(v) + 4) + '" font-size="10.5" fill="#8a847e" text-anchor="end">' + (opt.fmtAxis ? opt.fmtAxis(v) : num(v)) + '</text>'; }
  data.forEach((d, i) => {
    const x = padL + i * bw + bw * 0.18, w = Math.max(2, bw * 0.64), top = y(d.v), h = Math.max(0, H - padB - top);
    const rr = Math.min(4, w / 2, h);
    s += '<g data-tip="' + esc(d.tip || (d.l + ': ' + num(d.v))) + '"><rect x="' + (padL + i * bw) + '" y="' + padT + '" width="' + bw + '" height="' + (H - padT - padB) + '" fill="transparent"/>' + (h > 0 ? '<path d="M' + x + ' ' + (H - padB) + 'V' + (top + rr) + 'Q' + x + ' ' + top + ' ' + (x + rr) + ' ' + top + 'H' + (x + w - rr) + 'Q' + (x + w) + ' ' + top + ' ' + (x + w) + ' ' + (top + rr) + 'V' + (H - padB) + 'Z" fill="' + (opt.color || '#2a6fdb') + '"/>' : '') + '</g>';
    if (data.length <= 16 || i % 2 === 0) s += '<text x="' + (padL + i * bw + bw / 2) + '" y="' + (H - 7) + '" font-size="10.5" fill="#8a847e" text-anchor="middle">' + esc(d.l) + '</text>';
  });
  s += '<line x1="' + padL + '" x2="' + W + '" y1="' + (H - padB) + '" y2="' + (H - padB) + '" stroke="#d6d3d1"/></svg>';
  return s;
}
function hbars(rows, fmt) {
  const max = Math.max(1, ...rows.map(r => r.v));
  return '<div class="pad">' + rows.map(r => '<div style="display:grid;grid-template-columns:170px 1fr 110px;gap:10px;align-items:center;margin:7px 0" data-tip="' + esc(r.l + ': ' + fmt(r.v)) + '"><span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.l) + '</span><div class="bar" style="height:10px"><i style="width:' + (r.v / max * 100) + '%"></i></div><span class="small r b" style="text-align:right">' + fmt(r.v) + '</span></div>').join('') + '</div>';
}

/* ======================= VIEWS ======================= */
const VIEWS = {};

VIEWS.dashboard = () => {
  const t = T(), m = monthOf(t);
  const todayB = S.batches.filter(b => b.date === t);
  const readyV = S.products.reduce((a, p) => a + saleVal(p.ready, p), 0);
  const holdV = S.products.reduce((a, p) => a + saleVal(p.curing, p), 0);
  const mInv = S.invoices.filter(i => i.date.startsWith(m));
  const recv = S.customers.reduce((a, c) => a + Math.max(0, customerBalance(c.id)), 0);
  const pay = S.suppliers.reduce((a, s) => a + Math.max(0, supplierBalance(s.id)), 0);
  const cash = S.accounts.reduce((a, x) => a + acctBalance(x.id), 0);
  const att = S.attendance[t] || {}; const present = Object.values(att).filter(v => v === 'P' || v === 'H').length;
  const openT = S.tickets.filter(x => x.status !== 'Resolved');
  const c = counts();
  // alerts
  const al = [];
  if (c.curing) al.push(['warn', c.curing + ' batch(es) finished curing and can be moved to ready stock', btn('Release all', 'doReleaseAll()', 's p')]);
  S.materials.filter(x => x.stock < x.reorder).forEach(x => al.push(['bad', '<b>' + esc(x.name) + '</b> is low: ' + num(x.stock, 1) + ' ' + x.unit + ' (reorder at ' + num(x.reorder) + ')', btn('Purchase', "purchaseForm('" + x.id + "')", 's')]));
  S.products.filter(p => p.ready < p.minStock).forEach(p => al.push(['warn', '<b>' + esc(p.name) + '</b> ready stock below minimum (' + num(sqft(p.ready, p)) + ' ' + unitLbl(p) + ')', btn('Plan batch', "batchForm('" + p.id + "')", 's')]));
  S.customers.filter(x => x.limit && customerBalance(x.id) > x.limit).forEach(x => al.push(['bad', '<b>' + esc(x.name) + '</b> is over credit limit: ' + rs(customerBalance(x.id)) + ' / ' + rs(x.limit), btn('Ledger', "custLedger('" + x.id + "')", 's')]));
  const pend = S.invoices.filter(i => i.dispatch === 'Pending'); if (pend.length) al.push(['info', pend.length + ' invoice(s) waiting for dispatch', btn('Open', "go('dispatch')", 's')]);
  if (c.leaves) al.push(['info', c.leaves + ' leave request(s) waiting for approval', btn('Review', "go('leaves')", 's')]);
  const hi = openT.filter(x => x.priority === 'High'); if (hi.length) al.push(['bad', hi.length + ' high-priority customer complaint(s) open', btn('Open', "go('care')", 's')]);
  // charts
  const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(t, -i));
  const prodData = days.map(d => { const v = S.batches.filter(b => b.date === d).reduce((a, b) => a + saleVal(b.good, prod(b.productId)), 0); return { l: fds(d).split(' ')[0], v, tip: fd(d) + ': ' + rs(v) + ' produced' }; });
  const saleData = days.map(d => { const v = S.invoices.filter(i => i.date === d).reduce((a, i) => a + i.total, 0); return { l: fds(d).split(' ')[0], v, tip: fd(d) + ': ' + rs(v) }; });
  const mProd = S.batches.filter(b => b.date.startsWith(m));
  const brk = mProd.reduce((a, b) => a + b.broken, 0), tot = mProd.reduce((a, b) => a + b.qty, 0);
  return '<div class="demo-note"><b>Demo</b> Pre-loaded with ~6 weeks of sample data for a ' + esc((S.settings.industry || 'manufacturing').toLowerCase()) + ' factory.'+' Everything works: add batches, invoices, payments, attendance, payroll. ' + (ME && ME.role === 'superadmin' ? btn('Reset demo data', 'resetDemo()', 's') : '') + '</div>' +
    page('Good ' + (new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'), 'What is happening at the factory today', btn('+ Production batch', 'batchForm()', 'p') + btn('+ Sale invoice', 'invoiceForm()') + btn('+ Receive payment', 'receiptForm()'),
      kpis([
        kpi("Today's production", rs(todayB.reduce((a, b) => a + saleVal(b.good, prod(b.productId)), 0)), todayB.length + ' batches · ' + num(todayB.reduce((a, b) => a + b.broken, 0)) + ' ' + REJ().toLowerCase() + ' units'),
        kpi('Ready stock', rs(readyV), 'at selling price · ' + S.products.length + ' products'),
        kpi('In ' + HOLD(), rs(holdV), S.batches.filter(b => b.status === 'Curing').length + ' batches waiting'),
        kpi('Sales this month', rs(mInv.reduce((a, i) => a + i.total, 0)), mInv.length + ' invoices'),
        kpi('Receivables', rs(recv), 'owed by customers'),
        kpi('Payables', rs(pay), 'owed to suppliers'),
        kpi('Cash & bank', rs(cash), S.accounts.map(a => a.name.split(' ')[0] + ' ' + rs(acctBalance(a.id)).replace('Rs ', '')).join(' · ')),
        kpi('Staff present today', present + ' / ' + S.employees.filter(e => e.status === 'Active').length, REJ().toLowerCase() + ' rate this month ' + (tot ? (brk / tot * 100).toFixed(1) : 0) + '%'),
      ]) +
      '<div class="grid3"><div>' +
      card('Production – last 14 days <span class="muted small" style="font-weight:400">value at selling price</span>', '<div class="pad">' + barChart(prodData, { label: 'Production last 14 days', color: '#2a6fdb', fmtAxis: v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1000) + 'k' }) + '</div>') +
      card('Sales – last 14 days <span class="muted small" style="font-weight:400">invoice value</span>', '<div class="pad">' + barChart(saleData, { label: 'Sales last 14 days', color: '#2a6fdb', fmtAxis: v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1000) + 'k' }) + '</div>') +
      '</div><div>' + card('Needs attention <span class="tag n">' + al.length + '</span>', al.length ? '<div class="alerts">' + al.map(a => '<div class="al"><span class="ic" style="background:var(--' + (a[0] === 'info' ? 'info' : a[0]) + ')"></span><div>' + a[1] + '</div><div class="act">' + a[2] + '</div></div>').join('') + '</div>' : '<div class="empty">All clear</div>') +
      card('Finished goods – ready', table([{ t: 'Product', f: p => esc(p.name) }, { t: 'Ready', r: 1, f: p => num(sqft(p.ready, p)) + ' <span class="muted small">' + unitLbl(p) + '</span>' }], S.products)) + '</div></div>' +
      card('Recent invoices', table(invCols(), S.invoices.slice(-6).reverse(), { click: r => "viewInvoice('" + r.id + "')" }), btn('All invoices', "go('invoices')", 's')));
};
function doReleaseAll() { const n = releaseDue(T()); refresh(); toast(n + ' batch(es) moved to ready stock'); }
function resetDemo() { openModal('Reset demo data?', '<p>This clears your changes and reloads fresh sample data.</p>', () => { seed(); return { msg: 'Demo data reset' }; }, { saveLbl: 'Reset' }); }

/* ---------- Manufacturing ---------- */
const batchStatus = b => b.status === 'Ready' ? tag('Ready', 'good') : (b.readyOn <= T() ? tag(HOLD() + ' done', 'warn') : tag('In ' + HOLD(), 'info'));
VIEWS.production = () => {
  const m = monthOf(T()); const mb = S.batches.filter(b => b.date.startsWith(m));
  const q = mb.reduce((a, b) => a + b.qty, 0), br = mb.reduce((a, b) => a + b.broken, 0);
  const cost = mb.reduce((a, b) => a + b.matCost + b.labour, 0);
  return page('Production Batches', 'Every production run: output, ' + REJ().toLowerCase() + ', material used and cost', btn('+ New batch', 'batchForm()', 'p'),
    kpis([kpi('Batches this month', mb.length), kpi('Units produced', num(q)), kpi(REJ() + ' / scrap', num(br), (q ? (br / q * 100).toFixed(2) : 0) + '% of output'), kpi('Production cost', rs(cost), 'materials + piece-rate labour')]) +
    card('', searchBar() + table([
      { t: 'Batch', f: b => '<b>' + b.id + '</b>' }, { t: 'Date', f: b => fd(b.date) }, { t: 'Product', f: b => esc(prod(b.productId).name) },
      { t: 'Machine', f: b => esc(byId(S.machines, b.machineId).name) + ' <span class="muted small">' + b.shift + '</span>' },
      { t: 'Produced', r: 1, f: b => num(b.qty) + ' <span class="muted small">' + su(prod(b.productId)) + '</span>' }, { t: REJ(), r: 1, f: b => num(b.broken) }, { t: 'Good', r: 1, f: b => '<b>' + num(b.good) + '</b>' },
      { t: 'Cost / unit', r: 1, f: b => 'Rs ' + b.unitCost.toFixed(2) }, { t: 'Status', f: batchStatus },
    ], S.batches.slice().reverse(), { click: b => "viewBatch('" + b.id + "')" })));
};
function batchForm(pid) {
  const p0 = pid || S.products[0].id;
  openModal('New production batch', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() },
    { k: 'productId', l: 'Product / design', t: 'select', o: prodOpts(), v: p0, on: 'batchPreview()' },
    { k: 'machineId', l: 'Machine / line', t: 'select', o: S.machines.filter(m => m.capacity > 0).map(m => [m.id, m.name]) },
    { k: 'shift', l: 'Shift', t: 'select', o: ['Day', 'Night'] },
    { k: 'qty', l: 'Quantity produced (' + su(prod(p0)) + ')', t: 'number', v: Math.round((prod(p0).batch[0] + prod(p0).batch[1]) / 20) * 10, on: 'batchPreview()' },
    { k: 'broken', l: REJ() + ' / scrap (' + su(prod(p0)) + ')', t: 'number', v: 0 },
    { k: 'workers', l: 'Piece-rate team (wages split equally)', t: 'checks', full: 1, o: S.employees.filter(e => e.pay === 'Piece-rate' && e.status === 'Active').map(e => [e.id, e.name]), v: S.employees.filter(e => e.pay === 'Piece-rate').map(e => e.id) },
    { k: 'note', l: 'Note', full: 1 },
  ]) + '<div id="bprev" style="margin-top:12px"></div>', d => {
    if (!d.workers || !d.workers.length) return 'Select at least one worker';
    const r = addBatch({ ...d, qty: +d.qty, broken: +d.broken }); if (typeof r === 'string') return r;
    return { msg: r.id + ' saved – ' + num(r.good) + ' ' + su(prod(r.productId)) + ' sent to ' + HOLD() };
  }, { wide: 1, after: batchPreview });
}
function batchPreview() {
  if (!fel('productId')) return; const p = prod(fel('productId').value); const q = +fel('qty').value || 0;
  const need = materialNeed(p.id, q); let cost = 0;
  const rows = Object.keys(need).map(k => { const m = mat(k); cost += need[k] * m.avg; const ok = m.stock >= need[k]; return '<tr><td>' + esc(m.name) + '</td><td class="r">' + num(need[k], 1) + ' ' + m.unit + '</td><td class="r">' + num(m.stock, 1) + '</td><td>' + (ok ? tag('OK', 'good') : tag('Short', 'bad')) + '</td></tr>'; }).join('');
  const lab = p.labour * q / 1000;
  document.getElementById('bprev').innerHTML = '<div class="hint"><b>Material requirement (from recipe)</b><table class="t" style="margin-top:6px"><thead><tr><th>Material</th><th class="r">Needed</th><th class="r">In stock</th><th></th></tr></thead><tbody>' + rows + '</tbody></table><div style="margin-top:8px">Material cost ' + rs(cost) + ' + piece-rate labour ' + rs(lab) + ' (Rs ' + num(p.labour) + ' / 1000 ' + su(p) + ') = <b>' + rs(cost + lab) + '</b> · ≈ Rs ' + (q ? ((cost + lab) / q).toFixed(2) : 0) + ' per ' + su(p).replace(/s$/, '') + ' · ' + HOLD() + ': ' + p.holdDays + ' day(s)</div></div>';
}
function viewBatch(id) {
  const b = byId(S.batches, id); const p = prod(b.productId);
  openModal('Batch ' + b.id, kpis([kpi('Produced', num(b.qty) + ' ' + su(p)), kpi('Good', num(b.good), num(b.broken) + ' ' + REJ().toLowerCase() + ' (' + (b.broken / b.qty * 100).toFixed(1) + '%)'), kpi('Total cost', rs(b.matCost + b.labour), 'Rs ' + b.unitCost.toFixed(2) + ' / unit')]) +
    '<p><b>' + esc(p.name) + '</b> on ' + esc(byId(S.machines, b.machineId).name) + ' · ' + b.shift + ' shift · ' + fd(b.date) + '<br>Status: ' + batchStatus(b) + ' &nbsp;Ready on ' + fd(b.readyOn) + (b.releasedOn ? ' (released ' + fd(b.releasedOn) + ')' : '') + '</p>' +
    '<p class="small"><b>Team:</b> ' + b.workers.map(w => esc(emp(w).name)).join(', ') + ' – ' + rs(b.labour / b.workers.length) + ' each</p>' +
    table([{ t: 'Material consumed', f: r => esc(mat(r[0]).name) }, { t: 'Qty', r: 1, f: r => num(r[1], 1) + ' ' + mat(r[0]).unit }], Object.entries(b.consumed)),
    null, { wide: 1, extra: b.status === 'Curing' ? '<button type="button" class="btn g" onclick="releaseBatch(\'' + b.id + '\',T());closeModal();refresh();toast(\'Moved to ready stock\')">Release to ready stock</button>' : '' });
}
VIEWS.curing = () => {
  const cb = S.batches.filter(b => b.status === 'Curing').sort((a, b) => a.readyOn < b.readyOn ? -1 : 1);
  const due = cb.filter(b => b.readyOn <= T());
  const bv = b => saleVal(b.good, prod(b.productId));
  const stages = [['Produced today', rs(S.batches.filter(b => b.date === T()).reduce((a, b) => a + bv(b), 0))], ['In ' + HOLD(), rs(cb.filter(b => b.readyOn > T()).reduce((a, b) => a + bv(b), 0))], [HOLD() + ' complete', rs(due.reduce((a, b) => a + bv(b), 0))], ['Ready in warehouse', rs(S.products.reduce((a, p) => a + saleVal(p.ready, p), 0))]];
  return page(esc(HOLD()), 'Finished batches wait here for ' + esc(HOLD().toLowerCase()) + ' before they can be sold', due.length ? btn('Release ' + due.length + ' completed batch(es)', 'doReleaseAll()', 'p') : '',
    card('Production flow (value at selling price)', '<div class="pipeline">' + stages.map(s => '<div class="stage"><div class="l">' + esc(s[0]) + '</div><div class="n">' + s[1] + '</div></div>').join('') + '</div>') +
    card('Batches in ' + esc(HOLD()), table([
      { t: 'Batch', f: b => '<b>' + b.id + '</b>' }, { t: 'Product', f: b => esc(prod(b.productId).name) }, { t: 'Produced on', f: b => fd(b.date) },
      { t: 'Progress', f: b => { const tot = Math.max(1, daysBetween(b.date, b.readyOn)); const p = Math.min(1, daysBetween(b.date, T()) / tot); return '<div style="display:flex;gap:8px;align-items:center"><div class="bar" style="width:110px"><i style="width:' + p * 100 + '%;background:' + (p >= 1 ? 'var(--good)' : 'var(--blue)') + '"></i></div><span class="small muted">day ' + Math.min(tot, daysBetween(b.date, T())) + '/' + tot + '</span></div>'; } },
      { t: 'Ready on', f: b => fd(b.readyOn) }, { t: 'Good qty', r: 1, f: b => num(b.good) + ' ' + su(prod(b.productId)) }, { t: 'Status', f: batchStatus },
      { t: '', f: b => b.readyOn <= T() ? btn('Release', "event.stopPropagation();releaseBatch('" + b.id + "',T());refresh();toast('Released')", 's g') : btn('Release early', "event.stopPropagation();releaseBatch('" + b.id + "',T());refresh();toast('Released early')", 's') },
    ], cb, { empty: 'No batches waiting', click: b => "viewBatch('" + b.id + "')" })) +
    card(esc(HOLD()) + ' stock by product', table([{ t: 'Product', f: p => esc(p.name) }, { t: 'In ' + HOLD(), r: 1, f: p => num(p.curing) + ' ' + su(p) }, { t: 'In sale units', r: 1, f: p => num(sqft(p.curing, p), 1) + ' ' + unitLbl(p) }, { t: 'Ready', r: 1, f: p => num(p.ready) + ' ' + su(p) }, { t: 'Hold period', r: 1, f: p => p.holdDays + ' day(s)' }], S.products)));
};
VIEWS.recipes = () => page('Recipes / Bill of Materials', 'Material requirement per 1,000 units, labour rates and standard cost', '',
  S.products.map(p => {
    const rec = S.recipes[p.id]; let c = 0; Object.keys(rec).forEach(k => c += rec[k] * mat(k).avg);
    const per = (c + p.labour) / 1000;
    return card(esc(p.name) + ' <span class="muted small" style="font-weight:400">' + (p.pcsPerUnit !== 1 ? p.pcsPerUnit + ' ' + su(p) + ' per ' + unitLbl(p) + ' · ' : 'stocked in ' + su(p) + ' · ') + 'sells Rs ' + p.rate + ' / ' + unitLbl(p) + '</span>',
      table([{ t: 'Material', f: k => esc(mat(k).name) }, { t: 'Qty / 1000 ' + su(p), r: 1, f: k => num(rec[k], 2) + ' ' + mat(k).unit }, { t: 'Current avg rate', r: 1, f: k => rs(mat(k).avg) + ' / ' + mat(k).unit }, { t: 'Cost / 1000 ' + su(p), r: 1, f: k => rs(rec[k] * mat(k).avg) }], Object.keys(rec),
        { foot: ['Material ' + rs(c) + ' + labour ' + rs(p.labour) + ' per 1000 ' + su(p), '', 'Cost / ' + unitLbl(p), 'Rs ' + (per * p.pcsPerUnit).toFixed(2) + ' <span class="muted small">margin ' + ((1 - per * p.pcsPerUnit / p.rate) * 100).toFixed(0) + '%</span>'] }),
      btn('Edit recipe', "recipeForm('" + p.id + "')", 's'));
  }).join(''));
function recipeForm(pid) {
  const p = prod(pid); const rec = S.recipes[pid];
  openModal('Edit recipe – ' + esc(p.name), fields([
    ...S.materials.map(m => ({ k: 'm_' + m.id, l: m.name + ' (' + m.unit + ' / 1000 ' + su(p) + ')', t: 'number', v: rec[m.id] || '' })),
    { k: 'labour', l: 'Piece-rate labour (Rs / 1000 ' + su(p) + ')', t: 'number', v: p.labour }, { k: 'rate', l: 'Selling rate (Rs / ' + unitLbl(p) + ')', t: 'number', v: p.rate },
    { k: 'minStock', l: 'Minimum ready stock (' + su(p) + ')', t: 'number', v: p.minStock }, { k: 'holdDays', l: HOLD() + ' period (days)', t: 'number', v: p.holdDays },
  ]), d => { const r = {}; S.materials.forEach(m => { if (+d['m_' + m.id] > 0) r[m.id] = +d['m_' + m.id]; }); S.recipes[pid] = r; p.labour = +d.labour; p.rate = +d.rate; p.minStock = +d.minStock; p.holdDays = +d.holdDays; }, { wide: 1 });
}
VIEWS.machines = () => page('Machines & Maintenance', 'Machine status, service history and downtime', btn('+ Log maintenance', 'maintForm()', 'p'),
  card('Machines', table([
    { t: 'Machine', f: m => '<b>' + esc(m.name) + '</b>' }, { t: 'Type', f: m => esc(m.type) }, { t: 'Capacity / shift', r: 1, f: m => m.capacity ? num(m.capacity) + ' units' : '–' },
    { t: 'This month output', r: 1, f: m => num(S.batches.filter(b => b.machineId === m.id && b.date.startsWith(monthOf(T()))).reduce((a, b) => a + b.qty, 0)) },
    { t: 'Last service', f: m => fd(m.lastService) }, { t: 'Status', f: m => tag(m.status, m.status === 'Running' ? 'good' : 'bad') },
    { t: '', f: m => btn(m.status === 'Running' ? 'Mark down' : 'Mark running', "toggleMachine('" + m.id + "')", 's') },
  ], S.machines)) +
  card('Maintenance log', table([
    { t: 'Date', f: r => fd(r.date) }, { t: 'Machine', f: r => esc(byId(S.machines, r.machineId).name) }, { t: 'Type', f: r => tag(r.type, r.type === 'Breakdown' ? 'bad' : 'n') },
    { t: 'Work done', f: r => esc(r.desc) }, { t: 'Downtime', r: 1, f: r => r.downtime + ' hrs' }, { t: 'Cost', r: 1, f: r => rs(r.cost) },
  ], S.maint.slice().reverse())));
function toggleMachine(id) { const m = byId(S.machines, id); m.status = m.status === 'Running' ? 'Down' : 'Running'; refresh(); }
function maintForm() {
  openModal('Log maintenance', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'machineId', l: 'Machine', t: 'select', o: S.machines.map(m => [m.id, m.name]) }, { k: 'type', l: 'Type', t: 'select', o: ['Preventive', 'Breakdown', 'Mould change', 'Inspection'] }, { k: 'downtime', l: 'Downtime (hours)', t: 'number', v: 0 }, { k: 'desc', l: 'Work done', full: 1 }, { k: 'cost', l: 'Cost (Rs)', t: 'number', v: 0 }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts() }]),
    d => { if (!d.desc) return 'Describe the work done'; addMaint(d); });
}

/* ---------- Inventory ---------- */
VIEWS.finished = () => {
  const val = S.products.reduce((a, p) => a + (p.ready + p.curing) * p.avgCost, 0);
  return page('Finished Goods', 'Stock ready to sell and still in ' + esc(HOLD().toLowerCase()), btn('Record damage / correction', "adjForm('product')") + btn('+ Product', 'productForm()', 'p'),
    kpis([kpi('Products', S.products.length, S.products.filter(p => p.ready < p.minStock).length + ' below minimum'), kpi('In ' + HOLD() + ' (sale value)', rs(S.products.reduce((a, p) => a + saleVal(p.curing, p), 0))), kpi('Stock value (at cost)', rs(val)), kpi('Sale value of ready stock', rs(S.products.reduce((a, p) => a + sqft(p.ready, p) * p.rate, 0)))]) +
    card('', table([
      { t: 'Product', f: p => '<b>' + esc(p.name) + '</b><div class="small muted">' + p.id + '</div>' }, { t: 'Ready (stock units)', r: 1, f: p => num(p.ready) + ' ' + su(p) },
      { t: 'Ready qty', r: 1, f: p => '<b>' + num(sqft(p.ready, p)) + '</b> ' + unitLbl(p) }, { t: 'In ' + HOLD(), r: 1, f: p => num(sqft(p.curing, p)) + ' ' + unitLbl(p) },
      { t: 'Avg cost / ' + 'unit', r: 1, f: p => 'Rs ' + p.avgCost.toFixed(2) }, { t: 'Rate', r: 1, f: p => 'Rs ' + p.rate + ' / ' + unitLbl(p) },
      { t: 'Value at cost', r: 1, f: p => rs((p.ready + p.curing) * p.avgCost) },
      { t: 'Level', f: p => p.ready < p.minStock ? tag('Low', 'warn') : tag('OK', 'good') },
    ], S.products)));
};
VIEWS.materials = () => page('Raw Materials', 'Raw materials, packaging and consumables – weighted average costing', btn('+ Purchase', 'purchaseForm()', 'p') + btn('+ Material', 'materialForm()') + btn('Adjust stock', "adjForm('material')"),
  kpis([kpi('Stock value', rs(S.materials.reduce((a, m) => a + m.stock * m.avg, 0))), kpi('Items below reorder', S.materials.filter(m => m.stock < m.reorder).length), (() => { const m0 = S.materials[0]; const used = S.batches.filter(b => b.date > addDays(T(), -14)).reduce((a, b) => a + (b.consumed[m0.id] || 0), 0) / 12; return kpi(esc(m0.name) + ' in store', num(m0.stock) + ' ' + m0.unit, used ? '≈ ' + Math.floor(m0.stock / used) + ' days at current usage' : ''); })()]) +
  card('', table([
    { t: 'Material', f: m => '<b>' + esc(m.name) + '</b>' }, { t: 'In stock', r: 1, f: m => num(m.stock, 1) + ' ' + m.unit },
    { t: 'Reorder level', r: 1, f: m => num(m.reorder) + ' ' + m.unit }, { t: 'Level', f: m => '<div class="bar" style="width:100px"><i style="width:' + Math.min(100, m.stock / (m.reorder * 3) * 100) + '%;background:' + (m.stock < m.reorder ? 'var(--bad)' : 'var(--good)') + '"></i></div>' },
    { t: 'Avg cost', r: 1, f: m => rs(m.avg) + ' / ' + m.unit }, { t: 'Value', r: 1, f: m => rs(m.stock * m.avg) },
    { t: 'Used this month', r: 1, f: m => num(S.batches.filter(b => b.date.startsWith(monthOf(T()))).reduce((a, b) => a + (b.consumed[m.id] || 0), 0), 1) },
    { t: '', f: m => btn('Buy', "purchaseForm('" + m.id + "')", 's') },
  ], S.materials)));
function materialForm() {
  openModal('Add raw material', fields([{ k: 'name', l: 'Material name' }, { k: 'unit', l: 'Unit', ph: 'kg, ltr, pcs, meter, bag' }, { k: 'avg', l: 'Current rate (Rs / unit)', t: 'number' }, { k: 'reorder', l: 'Reorder level', t: 'number', v: 0 }]),
    d => { if (!d.name || !d.unit) return 'Name and unit required'; S.materials.push({ id: nextId('MAT'), name: d.name, unit: d.unit, stock: 0, avg: +d.avg || 0, base: +d.avg || 0, reorder: +d.reorder || 0 }); });
}
function purchaseForm(mid) {
  const m0 = mat(mid || 'CEM');
  openModal('Record purchase (GRN)', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'supplierId', l: 'Supplier', t: 'select', o: S.suppliers.map(s => [s.id, s.name]) },
    { k: 'matId', l: 'Material', t: 'select', o: S.materials.map(m => [m.id, m.name + ' (' + m.unit + ')']), v: m0.id },
    { k: 'qty', l: 'Quantity', t: 'number' }, { k: 'rate', l: 'Rate (Rs per unit)', t: 'number', v: Math.round(m0.avg) },
    { k: 'paid', l: 'Paid now (Rs)', t: 'number', v: 0 }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts() }, { k: 'note', l: 'Vehicle / bilty no.', ph: 'e.g. Truck LHR-2231' },
  ]), d => { const r = addPurchase(d); if (typeof r === 'string') return r; return { msg: r.id + ' – stock updated' }; });
}
VIEWS.purchases = () => page('Purchases', 'Goods received from suppliers', btn('+ Purchase', 'purchaseForm()', 'p'),
  card('', searchBar() + table([
    { t: 'GRN', f: p => '<b>' + p.id + '</b>' }, { t: 'Date', f: p => fd(p.date) }, { t: 'Supplier', f: p => esc(supp(p.supplierId).name) }, { t: 'Material', f: p => esc(mat(p.matId).name) },
    { t: 'Qty', r: 1, f: p => num(p.qty) + ' ' + mat(p.matId).unit }, { t: 'Rate', r: 1, f: p => rs(p.rate) }, { t: 'Amount', r: 1, f: p => '<b>' + rs(p.amount) + '</b>' },
  ], S.purchases.slice().reverse())));
function adjForm(type) {
  openModal('Stock adjustment', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'itemType', l: 'Stock type', t: 'select', o: [['product', 'Finished goods (ready stock units)'], ['material', 'Raw material']], v: type, on: 'adjItems()' },
    { k: 'itemId', l: 'Item', t: 'select', o: type === 'material' ? S.materials.map(m => [m.id, m.name]) : prodOpts() },
    { k: 'kind', l: 'Adjustment', t: 'select', o: ['Damage / scrap', 'Expired / spoiled', 'Count correction -', 'Count correction +'] },
    { k: 'qty', l: 'Quantity (stock units)', t: 'number' }, { k: 'reason', l: 'Reason', ph: 'e.g. damaged in handling, physical count' },
  ]), d => { const r = addAdjustment(d); if (typeof r === 'string') return r; });
}
function adjItems() { const t = fel('itemType').value; fel('itemId').innerHTML = (t === 'material' ? S.materials.map(m => [m.id, m.name]) : prodOpts()).map(o => '<option value="' + o[0] + '">' + esc(o[1]) + '</option>').join(''); }
VIEWS.adjustments = () => page('Stock Adjustments', 'Damage, scrap, replacements and physical count corrections', btn('+ Adjustment', "adjForm('product')", 'p'),
  card('', table([
    { t: 'Ref', f: a => a.id }, { t: 'Date', f: a => fd(a.date) }, { t: 'Type', f: a => tag(a.kind, a.qty < 0 ? 'warn' : 'good') },
    { t: 'Item', f: a => esc(a.itemType === 'product' ? prod(a.itemId).name : mat(a.itemId).name) }, { t: 'Qty', r: 1, f: a => (a.qty > 0 ? '+' : '') + num(a.qty) },
    { t: 'Value', r: 1, f: a => rs(Math.abs(a.qty) * (a.itemType === 'product' ? prod(a.itemId).avgCost : mat(a.itemId).avg)) }, { t: 'Reason', f: a => esc(a.reason) },
  ], S.adjustments.slice().reverse())));

/* ---------- Sales ---------- */
function invCols() {
  const out = invoiceOutstanding();
  return [
    { t: 'Invoice', f: i => '<b>' + i.id + '</b>' }, { t: 'Date', f: i => fd(i.date) }, { t: 'Customer', f: i => esc(cust(i.customerId).name) + (i.site ? '<div class="small muted">' + esc(i.site) + '</div>' : '') },
    { t: 'Items', f: i => i.lines.map(l => esc(prod(l.productId).name.split(' –')[0]) + ' ' + num(l.qty)).join(', ') },
    { t: 'Total', r: 1, f: i => '<b>' + rs(i.total) + '</b>' }, { t: 'Balance', r: 1, f: i => out[i.id] > 0.5 ? rs(out[i.id]) : '–' },
    { t: 'Payment', f: i => { const s = invStatus(i, out); return tag(s, s === 'Paid' ? 'good' : s === 'Partial' ? 'warn' : 'bad'); } },
    { t: 'Delivery', f: i => tag(i.dispatch, i.dispatch === 'Delivered' ? 'good' : i.dispatch === 'Dispatched' ? 'info' : 'warn') },
  ];
}
VIEWS.invoices = () => {
  const m = monthOf(T()); const mi = S.invoices.filter(i => i.date.startsWith(m));
  return page('Sales Invoices', 'Stock leaves the ready yard when an invoice is made', btn('+ New invoice', 'invoiceForm()', 'p'),
    kpis([kpi('Invoiced this month', rs(mi.reduce((a, i) => a + i.total, 0)), mi.length + ' invoices'), kpi('Average invoice', rs(mi.length ? mi.reduce((a, i) => a + i.total, 0) / mi.length : 0)), kpi('Gross margin this month', mi.length ? ((1 - mi.reduce((a, i) => a + i.cogs, 0) / mi.reduce((a, i) => a + i.sub, 0)) * 100).toFixed(1) + '%' : '–', 'sales vs production cost')]) +
    card('', searchBar() + table(invCols(), S.invoices.slice().reverse(), { click: r => "viewInvoice('" + r.id + "')" })));
};
function invoiceForm(fromQuote) {
  const q = fromQuote ? byId(S.quotes, fromQuote) : null;
  openModal(q ? 'Convert ' + q.id + ' to invoice' : 'New sales invoice', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'customerId', l: 'Customer', t: 'select', o: custOpts(), v: q ? q.customerId : '', on: 'custHint()' },
    { k: 'site', l: 'Delivery address / site', v: q ? q.site : '', ph: 'e.g. main warehouse' }, { k: 'vehicle', l: 'Vehicle', t: 'select', o: S.vehicles },
    { k: 'lines', l: 'Items', t: 'html', full: 1, html: linesEditor(q ? q.lines : null) },
    { k: 'transport', l: 'Transport / carriage (Rs)', t: 'number', v: q ? q.transport : 0, on: 'calcLines()' }, { k: 'discount', l: 'Discount (Rs)', t: 'number', v: q ? q.discount : 0, on: 'calcLines()' },
    { k: 'x', l: '', t: 'html', full: 1, html: '<div class="hint" id="ltot"></div><div class="small" id="chint" style="margin-top:6px"></div>' },
    { k: 'paid', l: 'Received now (Rs)', t: 'number', v: 0 }, { k: 'acct', l: 'Received in', t: 'select', o: accOpts() },
  ]), d => {
    const r = addInvoice({ ...d, items: readLines(), quoteId: q ? q.id : '' }); if (typeof r === 'string') return r;
    if (q) q.status = 'Converted';
    setTimeout(() => viewInvoice(r.id), 50); return { msg: r.id + ' created' };
  }, { wide: 1, after: () => { calcLines(); custHint(); } });
}
function custHint() { const c = cust(fel('customerId').value); const b = customerBalance(c.id); document.getElementById('chint').innerHTML = 'Current balance of <b>' + esc(c.name) + '</b>: ' + rs(b) + (c.limit ? ' · credit limit ' + rs(c.limit) + (b > c.limit ? ' <span class="tag bad">over limit</span>' : '') : ''); }
function invText(i) {
  const c = cust(i.customerId); const out = invoiceOutstanding()[i.id];
  return '*' + S.settings.company + '*\nInvoice ' + i.id + ' – ' + fd(i.date) + '\nCustomer: ' + c.name + (i.site ? '\nSite: ' + i.site : '') + '\n\n' +
    i.lines.map(l => prod(l.productId).name + '\n  ' + num(l.qty) + ' ' + unitLbl(prod(l.productId)) + ' × Rs ' + l.rate + ' = ' + rs(l.amount)).join('\n') +
    (i.transport ? '\nTransport: ' + rs(i.transport) : '') + (i.discount ? '\nDiscount: -' + rs(i.discount) : '') + '\n*Total: ' + rs(i.total) + '*\nBalance on this invoice: ' + rs(out) + '\nTotal account balance: ' + rs(customerBalance(c.id)) + '\n\nThank you! ' + S.settings.phone;
}
function viewInvoice(id) {
  const i = byId(S.invoices, id); const c = cust(i.customerId); const out = invoiceOutstanding()[i.id];
  const body = '<div class="doc"><div class="dh"><div><div style="font-size:18px;font-weight:700">' + esc(S.settings.company) + '</div><div class="small muted">' + esc(S.settings.address) + '<br>' + esc(S.settings.phone) + ' · NTN ' + esc(S.settings.ntn) + '</div></div><div style="text-align:right"><div style="font-size:16px;font-weight:700">SALES INVOICE</div><div class="small">' + i.id + '<br>' + fd(i.date) + '</div></div></div>' +
    '<div class="grid2" style="margin-bottom:12px"><div class="small"><b>Bill to</b><br>' + esc(c.name) + '<br>' + esc(c.city) + ' · ' + esc(c.phone) + '</div><div class="small"><b>Delivery</b><br>' + esc(i.site || '–') + '<br>' + esc(i.vehicle || '') + ' · ' + tag(i.dispatch, i.dispatch === 'Delivered' ? 'good' : 'warn') + '</div></div>' +
    table([{ t: 'Product', f: l => esc(prod(l.productId).name) }, { t: 'Qty', r: 1, f: l => num(l.qty) + ' ' + unitLbl(prod(l.productId)) }, { t: 'Stock units', r: 1, f: l => num(l.pcs) + ' ' + su(prod(l.productId)) }, { t: 'Rate', r: 1, f: l => 'Rs ' + l.rate }, { t: 'Amount', r: 1, f: l => rs(l.amount) }], i.lines) +
    '<div style="display:flex;justify-content:flex-end;margin-top:10px"><table class="t" style="width:280px"><tr><td>Subtotal</td><td class="r">' + rs(i.sub) + '</td></tr><tr><td>Transport</td><td class="r">' + rs(i.transport) + '</td></tr><tr><td>Discount</td><td class="r">-' + rs(i.discount) + '</td></tr><tr><td><b>Total</b></td><td class="r"><b>' + rs(i.total) + '</b></td></tr><tr><td>Balance due</td><td class="r"><b style="color:' + (out > 0 ? 'var(--bad)' : 'var(--good)') + '">' + rs(out) + '</b></td></tr></table></div></div>' +
    '<textarea id="copyArea" class="inp" style="display:none;width:100%;margin-top:10px" rows="8">' + esc(invText(i)) + '</textarea>';
  openModal('Invoice ' + i.id, body, null, { wide: 1, noFocus: 1, extra: '<button type="button" class="btn" onclick="copyText(document.getElementById(\'copyArea\').value)">Copy for WhatsApp</button>' + (out > 0 ? '<button type="button" class="btn p" onclick="closeModal();receiptForm(\'' + c.id + '\',' + Math.round(out) + ',\'' + i.id + '\')">Receive payment</button>' : '') });
}
VIEWS.quotes = () => page('Quotations', 'Estimates for contractors, societies and tenders – convert to invoice in one click', btn('+ New quotation', 'quoteForm()', 'p'),
  card('', table([
    { t: 'Quote', f: q => '<b>' + q.id + '</b>' }, { t: 'Date', f: q => fd(q.date) }, { t: 'Customer', f: q => esc(cust(q.customerId).name) + '<div class="small muted">' + esc(q.site) + '</div>' },
    { t: 'Items', f: q => q.lines.map(l => esc(prod(l.productId).name.split(' –')[0]) + ' ' + num(l.qty)).join(', ') }, { t: 'Total', r: 1, f: q => '<b>' + rs(q.total) + '</b>' },
    { t: 'Valid till', f: q => fd(q.validTill) }, { t: 'Status', f: q => tag(q.status, q.status === 'Converted' ? 'good' : q.status === 'Sent' ? 'info' : q.status === 'Lost' ? 'bad' : 'n') },
    { t: '', f: q => q.status === 'Sent' ? btn('Convert to invoice', "invoiceForm('" + q.id + "')", 's p') + ' ' + btn('Lost', "byId(S.quotes,'" + q.id + "').status='Lost';refresh()", 's') : '' },
  ], S.quotes.slice().reverse())));
function quoteForm() {
  openModal('New quotation', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'customerId', l: 'Customer', t: 'select', o: custOpts() }, { k: 'site', l: 'Project / site' }, { k: 'validDays', l: 'Valid for (days)', t: 'number', v: 15 },
    { k: 'lines', l: 'Items', t: 'html', full: 1, html: linesEditor() },
    { k: 'transport', l: 'Transport (Rs)', t: 'number', v: 0, on: 'calcLines()' }, { k: 'discount', l: 'Discount (Rs)', t: 'number', v: 0, on: 'calcLines()' },
    { k: 'x', l: '', t: 'html', full: 1, html: '<div class="hint" id="ltot"></div>' },
  ]), d => { const r = addQuote({ ...d, items: readLines() }); if (typeof r === 'string') return r; }, { wide: 1, after: calcLines });
}
VIEWS.dispatch = () => {
  const list = S.invoices.filter(i => i.dispatch !== 'Delivered' || i.deliveredOn >= addDays(T(), -3)).slice().reverse();
  const truckLoads = {}; S.invoices.filter(i => i.dispatchedOn && i.dispatchedOn.startsWith(monthOf(T()))).forEach(i => truckLoads[i.vehicle] = (truckLoads[i.vehicle] || 0) + 1);
  return page('Dispatch & Delivery', 'Loading, trips and delivery confirmation', '',
    kpis([kpi('Waiting to load', S.invoices.filter(i => i.dispatch === 'Pending').length), kpi('On the road', S.invoices.filter(i => i.dispatch === 'Dispatched').length), kpi('Delivered this month', S.invoices.filter(i => i.deliveredOn.startsWith(monthOf(T()))).length)]) +
    card('Open & recent deliveries', table([
      { t: 'Invoice', f: i => '<b>' + i.id + '</b>' }, { t: 'Date', f: i => fd(i.date) }, { t: 'Customer / site', f: i => esc(cust(i.customerId).name) + '<div class="small muted">' + esc(i.site || cust(i.customerId).city) + '</div>' },
      { t: 'Load', f: i => i.lines.map(l => num(l.qty) + ' ' + unitLbl(prod(l.productId)) + ' ' + esc(prod(l.productId).name.split(' –')[0])).join('<br>') }, { t: 'Vehicle', f: i => esc(i.vehicle) },
      { t: 'Status', f: i => tag(i.dispatch, i.dispatch === 'Delivered' ? 'good' : i.dispatch === 'Dispatched' ? 'info' : 'warn') },
      { t: '', f: i => i.dispatch === 'Pending' ? btn('Dispatch', "setDispatch('" + i.id + "','Dispatched',T());refresh()", 's p') : i.dispatch === 'Dispatched' ? btn('Mark delivered', "setDispatch('" + i.id + "','Delivered',T());refresh()", 's g') : '<span class="small muted">' + fd(i.deliveredOn) + '</span>' },
    ], list)) + card('Trips this month by vehicle', table([{ t: 'Vehicle', f: r => esc(r[0]) }, { t: 'Trips', r: 1, f: r => r[1] }], Object.entries(truckLoads))));
};
VIEWS.customers = () => page('Customers', 'Distributors, wholesalers, dealers, corporate, government and retail', btn('+ Add customer', 'custForm()', 'p'),
  card('', searchBar() + table([
    { t: 'Customer', f: c => '<b>' + esc(c.name) + '</b><div class="small muted">' + esc(c.phone) + '</div>' }, { t: 'Type', f: c => tag(c.type) }, { t: 'City', f: c => esc(c.city) },
    { t: 'Sales (all time)', r: 1, f: c => rs(S.invoices.filter(i => i.customerId === c.id).reduce((a, i) => a + i.total, 0)) },
    { t: 'Balance', r: 1, f: c => { const b = customerBalance(c.id); return '<b style="color:' + (c.limit && b > c.limit ? 'var(--bad)' : 'inherit') + '">' + rs(b) + '</b>'; } },
    { t: 'Credit limit', r: 1, f: c => c.limit ? rs(c.limit) : '–' }, { t: 'Open tickets', r: 1, f: c => S.tickets.filter(t => t.customerId === c.id && t.status !== 'Resolved').length || '–' },
  ], S.customers, { click: c => "custLedger('" + c.id + "')" })));
function custForm(id) {
  const c = id ? cust(id) : {};
  openModal(id ? 'Edit customer' : 'Add customer', fields([{ k: 'name', l: 'Name', v: c.name }, { k: 'type', l: 'Type', t: 'select', o: [...new Set(['Distributor', 'Wholesaler', 'Dealer', 'Retail chain', 'Corporate', 'Contractor', 'Builder', 'Government', 'Export buyer', 'Retail', ...S.customers.map(x => x.type)])], v: c.type }, { k: 'phone', l: 'Phone', v: c.phone }, { k: 'city', l: 'City', v: c.city || 'Faisalabad' }, { k: 'limit', l: 'Credit limit (Rs)', t: 'number', v: c.limit || 0 }, { k: 'opening', l: 'Opening balance (Rs)', t: 'number', v: c.opening || 0 }]),
    d => { if (!d.name) return 'Name required'; d.limit = +d.limit; d.opening = +d.opening; if (id) Object.assign(c, d); else S.customers.push({ id: nextId('C'), ...d }); });
}
function custLedger(id) {
  const c = cust(id); const rows = [];
  if (c.opening) rows.push({ date: '0000', d: 'Opening balance', dr: c.opening, cr: 0 });
  S.invoices.filter(i => i.customerId === id).forEach(i => rows.push({ date: i.date, d: 'Invoice ' + i.id + (i.site ? ' – ' + i.site : ''), dr: i.total, cr: 0 }));
  S.receipts.filter(r => r.customerId === id).forEach(r => rows.push({ date: r.date, d: 'Payment ' + r.id + ' (' + acctName(r.acct) + (r.note ? ', ' + r.note : '') + ')', dr: 0, cr: r.amount }));
  S.creditNotes.filter(r => r.customerId === id).forEach(r => rows.push({ date: r.date, d: 'Credit note ' + r.id + ' – ' + r.reason, dr: 0, cr: r.amount }));
  rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.dr - a.dr);
  let bal = 0; rows.forEach(r => { bal += r.dr - r.cr; r.bal = bal; });
  const txt = 'Assalam o Alaikum ' + c.name + ',\nThis is a reminder from ' + S.settings.company + '.\nYour outstanding balance is *' + rs(bal) + '* as of ' + fd(T()) + '.\nKindly arrange payment at your earliest. Thank you.\n' + S.settings.phone;
  openModal(esc(c.name) + ' – account statement', kpis([kpi('Balance', rs(bal)), kpi('Credit limit', c.limit ? rs(c.limit) : '–'), kpi('Total purchases', rs(rows.reduce((a, r) => a + r.dr, 0)))]) +
    table([{ t: 'Date', f: r => r.date === '0000' ? '–' : fd(r.date) }, { t: 'Particulars', f: r => esc(r.d) }, { t: 'Debit', r: 1, f: r => r.dr ? rs(r.dr) : '' }, { t: 'Credit', r: 1, f: r => r.cr ? rs(r.cr) : '' }, { t: 'Balance', r: 1, f: r => '<b>' + rs(r.bal) + '</b>' }], rows) +
    '<textarea id="copyArea" class="inp" style="display:none;width:100%;margin-top:10px" rows="5">' + esc(txt) + '</textarea>',
    null, { wide: 1, noFocus: 1, extra: '<button type="button" class="btn" onclick="closeModal();custForm(\'' + id + '\')">Edit</button><button type="button" class="btn" onclick="copyText(document.getElementById(\'copyArea\').value)">Copy payment reminder</button><button type="button" class="btn p" onclick="closeModal();receiptForm(\'' + id + '\')">Receive payment</button>' });
}
function receiptForm(cid, amt, ref) {
  openModal('Receive payment', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'customerId', l: 'Customer', t: 'select', o: custOpts(), v: cid || '' }, { k: 'amount', l: 'Amount (Rs)', t: 'number', v: amt || '' }, { k: 'acct', l: 'Received in', t: 'select', o: accOpts() }, { k: 'note', l: 'Mode / cheque no.', ph: 'Cash, cheque #, online' }, { k: 'ref', l: 'Against invoice (optional)', v: ref || '' }]),
    d => { const r = addReceipt(d); if (typeof r === 'string') return r; return { msg: rs(r.amount) + ' received – ' + r.id }; });
}

/* ---------- Customer care ---------- */
const prioTag = p => tag(p, p === 'High' ? 'bad' : p === 'Normal' ? 'warn' : 'n');
const tStat = s => tag(s, s === 'Resolved' ? 'good' : s === 'In progress' ? 'info' : 'warn');
VIEWS.care = () => {
  const open = S.tickets.filter(t => t.status !== 'Resolved');
  const res = S.tickets.filter(t => t.status === 'Resolved');
  const avg = res.length ? res.reduce((a, t) => a + daysBetween(t.date, t.closedOn), 0) / res.length : 0;
  const dues = S.customers.map(c => ({ c, b: customerBalance(c.id) })).filter(x => x.b > 100000).sort((a, b) => b.b - a.b);
  return page('Customer Care', 'Complaints, replacements, credit notes and payment follow-ups', btn('+ New complaint', 'ticketForm()', 'p'),
    kpis([kpi('Open tickets', open.length, open.filter(t => t.priority === 'High').length + ' high priority'), kpi('Resolved', res.length), kpi('Avg. resolution time', avg.toFixed(1) + ' days'), kpi('Credit notes issued', rs(S.creditNotes.reduce((a, c) => a + c.amount, 0)))]) +
    card('Tickets', table([
      { t: 'Ticket', f: t => '<b>' + t.id + '</b>' }, { t: 'Date', f: t => fd(t.date) }, { t: 'Customer', f: t => esc(cust(t.customerId).name) + (t.invoiceId ? '<div class="small muted">' + t.invoiceId + '</div>' : '') },
      { t: 'Issue', f: t => '<b>' + esc(t.type) + '</b><div class="small muted">' + esc(t.desc) + '</div>' }, { t: 'Priority', f: t => prioTag(t.priority) }, { t: 'Assigned', f: t => esc(emp(t.assigned).name) },
      { t: 'Status', f: t => tStat(t.status) },
    ], S.tickets.slice().sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved') || (a.date < b.date ? 1 : -1)), { click: t => "viewTicket('" + t.id + "')" })) +
    card('Payment follow-ups (balance over Rs 100,000)', table([{ t: 'Customer', f: x => esc(x.c.name) }, { t: 'Phone', f: x => esc(x.c.phone) }, { t: 'Last payment', f: x => { const r = S.receipts.filter(r => r.customerId === x.c.id).pop(); return r ? fd(r.date) + ' · ' + rs(r.amount) : 'never'; } }, { t: 'Balance', r: 1, f: x => '<b>' + rs(x.b) + '</b>' }, { t: '', f: x => btn('Statement & reminder', "custLedger('" + x.c.id + "')", 's') }], dues)));
};
function ticketForm() {
  openModal('New complaint / ticket', fields([
    { k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'customerId', l: 'Customer', t: 'select', o: custOpts() },
    { k: 'invoiceId', l: 'Invoice (optional)', t: 'select', o: [['', '–']].concat(S.invoices.slice(-40).reverse().map(i => [i.id, i.id + ' · ' + cust(i.customerId).name])) },
    { k: 'type', l: 'Issue type', t: 'select', o: [...new Set(['Damaged on delivery', 'Quality issue', 'Quantity short', 'Late delivery', 'Wrong item sent', 'Payment / billing query', ...S.tickets.map(t => t.type), 'Other'])] },
    { k: 'priority', l: 'Priority', t: 'select', o: ['High', 'Normal', 'Low'], v: 'Normal' }, { k: 'assigned', l: 'Assign to', t: 'select', o: empOpts(e => ['Sales', 'Production', 'Stockyard & Dispatch', 'Accounts'].includes(e.dept) && e.pay === 'Monthly'), v: 'E03' },
    { k: 'desc', l: 'Details', t: 'textarea', full: 1 },
  ]), d => { if (!d.desc) return 'Add details'; addTicket(d); });
}
function viewTicket(id) {
  const t = byId(S.tickets, id);
  const body = '<p>' + prioTag(t.priority) + ' ' + tStat(t.status) + ' &nbsp;<b>' + esc(t.type) + '</b> · ' + esc(cust(t.customerId).name) + (t.invoiceId ? ' · ' + t.invoiceId : '') + '</p><p>' + esc(t.desc) + '</p>' +
    card('Activity', '<div class="alerts">' + t.log.map(l => '<div class="al"><span class="ic" style="background:var(--muted)"></span><div><b>' + fd(l.date) + '</b> – ' + esc(l.text) + '</div></div>').join('') + '</div>') +
    (t.status !== 'Resolved' ? '<div class="fg">' + field({ k: 'action', l: 'Action', t: 'select', o: ['Add note only', 'Mark in progress', 'Replacement', 'Credit note', 'Resolved – no cost'], on: 'tkAct()' }) + field({ k: 'note', l: 'Note' }) +
      '<div class="f tkx" style="display:none"><label>Credit amount (Rs)</label><input class="inp" name="amount" type="number"></div><div class="f tkr" style="display:none"><label>Replace product</label><select class="inp" name="productId">' + S.products.map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select></div><div class="f tkr" style="display:none"><label>Quantity (stock units)</label><input class="inp" name="pcs" type="number"></div></div>' : '<p class="hint">Resolution: ' + esc(t.resolution) + ' (' + fd(t.closedOn) + ')</p>');
  openModal('Ticket ' + t.id, body, t.status !== 'Resolved' ? d => {
    if (d.action === 'Add note only') { if (!d.note) return 'Write a note'; t.log.push({ date: T(), text: d.note }); return; }
    if (d.action === 'Mark in progress') { t.status = 'In progress'; t.log.push({ date: T(), text: 'In progress' + (d.note ? ': ' + d.note : '') }); return; }
    const r = resolveTicket(id, { date: T(), action: d.action === 'Resolved – no cost' ? 'Resolved' : d.action, amount: d.amount, productId: d.productId, pcs: d.pcs, note: d.note }); if (typeof r === 'string') return r;
  } : null, { wide: 1, saveLbl: 'Update ticket' });
}
function tkAct() { const v = document.querySelector('#mform [name=action]').value; document.querySelectorAll('.tkx').forEach(e => e.style.display = v === 'Credit note' ? '' : 'none'); document.querySelectorAll('.tkr').forEach(e => e.style.display = v === 'Replacement' ? '' : 'none'); }

/* ---------- Accounts ---------- */
let CB_ACC = 'ALL';
VIEWS.cashbank = () => {
  const list = S.txns.filter(t => CB_ACC === 'ALL' || t.acct === CB_ACC).slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 250);
  return page('Cash & Bank', 'Day book of every rupee in and out', btn('Transfer', 'transferForm()') + btn('+ Expense', 'expenseForm()') + btn('+ Receive payment', 'receiptForm()', 'p'),
    kpis(S.accounts.map(a => kpi(a.name, rs(acctBalance(a.id)), 'today in ' + rs(S.txns.filter(t => t.acct === a.id && t.date === T() && t.dir === 'in').reduce((x, t) => x + t.amt, 0)) + ' · out ' + rs(S.txns.filter(t => t.acct === a.id && t.date === T() && t.dir === 'out').reduce((x, t) => x + t.amt, 0))))) +
    card('', searchBar('<select class="inp" onchange="CB_ACC=this.value;refresh()"><option value="ALL">All accounts</option>' + S.accounts.map(a => '<option value="' + a.id + '"' + (CB_ACC === a.id ? ' selected' : '') + '>' + a.name + '</option>').join('') + '</select><span class="small muted">latest 250 entries</span>') + table([
      { t: 'Date', f: t => fd(t.date) }, { t: 'Account', f: t => esc(acctName(t.acct)) }, { t: 'Category', f: t => tag(t.cat, t.dir === 'in' ? 'good' : 'n') }, { t: 'Description', f: t => esc(t.desc) }, { t: 'Ref', f: t => '<span class="small muted">' + esc(t.ref) + '</span>' },
      { t: 'In', r: 1, f: t => t.dir === 'in' ? '<span style="color:var(--good)">' + rs(t.amt) + '</span>' : '' }, { t: 'Out', r: 1, f: t => t.dir === 'out' ? rs(t.amt) : '' },
    ], list)));
};
function transferForm() { openModal('Transfer between accounts', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'amount', l: 'Amount', t: 'number' }, { k: 'from', l: 'From', t: 'select', o: accOpts() }, { k: 'to', l: 'To', t: 'select', o: accOpts(), v: 'MZN' }, { k: 'desc', l: 'Description', full: 1, ph: 'e.g. Cash deposited in bank' }]), d => addTransfer(d)); }
VIEWS.receivables = () => {
  const out = invoiceOutstanding(); const t = T();
  const rows = S.customers.map(c => {
    const b = { c, total: customerBalance(c.id), a: [0, 0, 0, 0] };
    S.invoices.filter(i => i.customerId === c.id && out[i.id] > 0.5).forEach(i => { const age = daysBetween(i.date, t); b.a[age <= 15 ? 0 : age <= 30 ? 1 : age <= 60 ? 2 : 3] += out[i.id]; });
    const opn = b.total - b.a.reduce((x, y) => x + y, 0); if (opn > 0.5) b.a[3] += opn; return b;
  }).filter(r => r.total > 0.5).sort((a, b) => b.total - a.total);
  const tot = [0, 1, 2, 3].map(k => rows.reduce((a, r) => a + r.a[k], 0));
  return page('Receivables', 'Who owes what, and for how long', btn('+ Receive payment', 'receiptForm()', 'p'),
    kpis([kpi('Total receivable', rs(rows.reduce((a, r) => a + r.total, 0))), kpi('0–15 days', rs(tot[0])), kpi('16–30 days', rs(tot[1])), kpi('31–60 days', rs(tot[2])), kpi('Over 60 days / opening', rs(tot[3]))]) +
    card('Aging by customer', table([{ t: 'Customer', f: r => '<b>' + esc(r.c.name) + '</b>' }, { t: '0–15', r: 1, f: r => r.a[0] ? rs(r.a[0]) : '–' }, { t: '16–30', r: 1, f: r => r.a[1] ? rs(r.a[1]) : '–' }, { t: '31–60', r: 1, f: r => r.a[2] ? rs(r.a[2]) : '–' }, { t: '60+', r: 1, f: r => r.a[3] ? rs(r.a[3]) : '–' }, { t: 'Total', r: 1, f: r => '<b>' + rs(r.total) + '</b>' }, { t: 'Limit', r: 1, f: r => r.c.limit ? (r.total > r.c.limit ? tag('Over', 'bad') : rs(r.c.limit)) : '–' }],
      rows, { click: r => "custLedger('" + r.c.id + "')", foot: ['Total', rs(tot[0]), rs(tot[1]), rs(tot[2]), rs(tot[3]), rs(rows.reduce((a, r) => a + r.total, 0)), ''] })) +
    card('Recent receipts', table([{ t: 'Receipt', f: r => r.id }, { t: 'Date', f: r => fd(r.date) }, { t: 'Customer', f: r => esc(cust(r.customerId).name) }, { t: 'Account', f: r => esc(acctName(r.acct)) }, { t: 'Note', f: r => esc(r.note) }, { t: 'Amount', r: 1, f: r => '<b>' + rs(r.amount) + '</b>' }], S.receipts.slice(-15).reverse())));
};
VIEWS.payables = () => page('Suppliers & Payables', 'Raw material, packaging and service suppliers', btn('+ Add supplier', 'suppForm()') + btn('+ Pay supplier', 'payForm()', 'p'),
  kpis([kpi('Total payable', rs(S.suppliers.reduce((a, s) => a + supplierBalance(s.id), 0))), kpi('Purchases this month', rs(S.purchases.filter(p => p.date.startsWith(monthOf(T()))).reduce((a, p) => a + p.amount, 0))), kpi('Paid this month', rs(S.supPayments.filter(p => p.date.startsWith(monthOf(T()))).reduce((a, p) => a + p.amount, 0)))]) +
  card('', table([{ t: 'Supplier', f: s => '<b>' + esc(s.name) + '</b><div class="small muted">' + esc(s.phone) + ' · ' + esc(s.city) + '</div>' }, { t: 'Supplies', f: s => esc(s.items) },
  { t: 'Purchased (all)', r: 1, f: s => rs(S.purchases.filter(p => p.supplierId === s.id).reduce((a, p) => a + p.amount, 0)) }, { t: 'Paid (all)', r: 1, f: s => rs(S.supPayments.filter(p => p.supplierId === s.id).reduce((a, p) => a + p.amount, 0)) },
  { t: 'Balance payable', r: 1, f: s => '<b>' + rs(supplierBalance(s.id)) + '</b>' }, { t: '', f: s => btn('Pay', "event.stopPropagation();payForm('" + s.id + "')", 's') }], S.suppliers, { click: s => "suppLedger('" + s.id + "')" })));
function suppForm() { openModal('Add supplier', fields([{ k: 'name', l: 'Name' }, { k: 'phone', l: 'Phone' }, { k: 'city', l: 'City' }, { k: 'items', l: 'Supplies' }, { k: 'opening', l: 'Opening payable (Rs)', t: 'number', v: 0 }]), d => { if (!d.name) return 'Name required'; S.suppliers.push({ id: nextId('S'), ...d, opening: +d.opening }); }); }
function payForm(sid) { openModal('Pay supplier', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'supplierId', l: 'Supplier', t: 'select', o: S.suppliers.map(s => [s.id, s.name + ' (' + rs(supplierBalance(s.id)) + ')']), v: sid || '' }, { k: 'amount', l: 'Amount', t: 'number' }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts(), v: 'MZN' }, { k: 'note', l: 'Mode / cheque no.', full: 1 }]), d => { const r = paySupplier(d); if (typeof r === 'string') return r; }); }
function suppLedger(id) {
  const s = supp(id); const rows = [];
  if (s.opening) rows.push({ date: '0000', d: 'Opening balance', cr: s.opening, dr: 0 });
  S.purchases.filter(p => p.supplierId === id).forEach(p => rows.push({ date: p.date, d: p.id + ' – ' + num(p.qty) + ' ' + mat(p.matId).unit + ' ' + mat(p.matId).name + ' @ ' + rs(p.rate), cr: p.amount, dr: 0 }));
  S.supPayments.filter(p => p.supplierId === id).forEach(p => rows.push({ date: p.date, d: 'Payment ' + p.id + ' (' + acctName(p.acct) + ')', cr: 0, dr: p.amount }));
  rows.sort((a, b) => a.date < b.date ? -1 : 1); let b = 0; rows.forEach(r => { b += r.cr - r.dr; r.bal = b; });
  openModal(esc(s.name) + ' – ledger', table([{ t: 'Date', f: r => r.date === '0000' ? '–' : fd(r.date) }, { t: 'Particulars', f: r => esc(r.d) }, { t: 'Paid', r: 1, f: r => r.dr ? rs(r.dr) : '' }, { t: 'Purchased', r: 1, f: r => r.cr ? rs(r.cr) : '' }, { t: 'Payable', r: 1, f: r => '<b>' + rs(r.bal) + '</b>' }], rows), null, { wide: 1 });
}
const EXP_CATS = ['Electricity (FESCO)', 'Gas (SNGPL)', 'Diesel & fuel', 'Rent', 'Vehicle repair', 'Machine maintenance', 'Staff mess & tea', 'Mobile & internet', 'Office & stationery', 'Moulds, dies & tooling', 'Water & utilities', 'Freight & cartage', 'Taxes & fees', 'Miscellaneous'];
VIEWS.expenses = () => {
  const m = monthOf(T()); const me = S.expenses.filter(e => e.date.startsWith(m)); const by = {};
  me.forEach(e => by[e.cat] = (by[e.cat] || 0) + e.amount);
  return page('Expenses', 'Factory overheads – electricity, gas, diesel, rent, repairs', btn('+ Expense', 'expenseForm()', 'p'),
    '<div class="grid2">' + card('This month by category – ' + rs(me.reduce((a, e) => a + e.amount, 0)), hbars(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v })), rs)) +
    card('All expenses', searchBar() + table([{ t: 'Date', f: e => fd(e.date) }, { t: 'Category', f: e => esc(e.cat) }, { t: 'Description', f: e => esc(e.desc) }, { t: 'Amount', r: 1, f: e => rs(e.amount) }], S.expenses.slice(-60).reverse())) + '</div>');
};
function expenseForm() { openModal('Add expense', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'cat', l: 'Category', t: 'select', o: EXP_CATS }, { k: 'amount', l: 'Amount (Rs)', t: 'number' }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts() }, { k: 'desc', l: 'Description', full: 1 }]), d => { const r = addExpense(d); if (typeof r === 'string') return r; }); }

/* ---------- HR ---------- */
VIEWS.employees = () => {
  const act = S.employees.filter(e => e.status === 'Active');
  const monthlyBill = act.reduce((a, e) => a + (e.pay === 'Monthly' ? e.salary : e.pay === 'Daily' ? e.salary * 26 : pieceEarnings(e.id, monthOf(addDays(T().slice(0, 8) + '01', -1))).amount), 0);
  return page('Employees', 'Staff records, departments and pay type', btn('+ Add employee', 'empForm()', 'p'),
    kpis([kpi('Active staff', act.length), kpi('Monthly salaried', act.filter(e => e.pay === 'Monthly').length), kpi('Piece-rate workers', act.filter(e => e.pay === 'Piece-rate').length), kpi('Daily wagers', act.filter(e => e.pay === 'Daily').length), kpi('Est. monthly wage bill', rs(monthlyBill))]) +
    card('', searchBar() + table([
      { t: 'Code', f: e => e.id }, { t: 'Name', f: e => '<b>' + esc(e.name) + '</b><div class="small muted">' + esc(e.phone) + '</div>' }, { t: 'Department', f: e => esc(e.dept) }, { t: 'Designation', f: e => esc(e.role) },
      { t: 'Pay type', f: e => tag(e.pay, e.pay === 'Monthly' ? 'info' : e.pay === 'Piece-rate' ? 'warn' : 'n') }, { t: 'Rate', r: 1, f: e => e.pay === 'Monthly' ? rs(e.salary) + '/mo' : e.pay === 'Daily' ? rs(e.salary) + '/day' : 'piece rate' },
      { t: 'Joined', f: e => fd(e.join) }, { t: 'Status', f: e => tag(e.status, e.status === 'Active' ? 'good' : 'n') },
    ], S.employees, { click: e => "empProfile('" + e.id + "')" })));
};
function empForm(id) {
  const e = id ? emp(id) : { pay: 'Monthly', status: 'Active', join: T(), dept: 'Production' };
  openModal(id ? 'Edit employee' : 'Add employee', fields([{ k: 'name', l: 'Full name', v: e.name }, { k: 'phone', l: 'Phone', v: e.phone }, { k: 'dept', l: 'Department', t: 'select', o: S.departments, v: e.dept }, { k: 'role', l: 'Designation', v: e.role }, { k: 'pay', l: 'Pay type', t: 'select', o: ['Monthly', 'Daily', 'Piece-rate'], v: e.pay }, { k: 'salary', l: 'Salary / daily wage (Rs) – 0 for piece-rate', t: 'number', v: e.salary || 0 }, { k: 'join', l: 'Joining date', t: 'date', v: e.join }, { k: 'status', l: 'Status', t: 'select', o: ['Active', 'Left'], v: e.status }]),
    d => { if (!d.name) return 'Name required'; d.salary = +d.salary; if (id) Object.assign(e, d); else S.employees.push({ id: nextId('EMP'), ...d }); });
}
function empProfile(id) {
  const e = emp(id); const m = monthOf(T()); const a = attSummary(id, m);
  const pe = pieceEarnings(id, m); const adv = S.advances.filter(x => x.empId === id);
  const pays = S.payroll.map(p => ({ p, r: p.rows.find(r => r.empId === id) })).filter(x => x.r);
  openModal(esc(e.name), '<p>' + esc(e.role) + ' · ' + esc(e.dept) + ' · ' + tag(e.pay) + ' · joined ' + fd(e.join) + '</p>' +
    kpis([kpi('This month', a.P + ' present', a.A + ' absent · ' + a.L + ' leave · ' + a.H + ' half'), e.pay === 'Piece-rate' ? kpi('Piece earnings (month)', rs(pe.amount), num(pe.pcs) + ' units share') : kpi('Rate', rs(e.salary) + (e.pay === 'Daily' ? '/day' : '/mo')), kpi('Advance outstanding', rs(adv.reduce((s, x) => s + x.amount - x.recovered, 0)))]) +
    card('Payroll history', table([{ t: 'Month', f: x => x.p.month }, { t: 'Gross', r: 1, f: x => rs(x.r.gross) }, { t: 'Advance ded.', r: 1, f: x => rs(x.r.advDed) }, { t: 'Net paid', r: 1, f: x => '<b>' + rs(x.r.net) + '</b>' }, { t: '', f: x => btn('Payslip', "payslip('" + x.p.id + "','" + id + "')", 's') }], pays, { empty: 'No payroll yet' })) +
    card('Leaves', table([{ t: 'From', f: l => fd(l.from) }, { t: 'To', f: l => fd(l.to) }, { t: 'Type', f: l => l.type }, { t: 'Days', r: 1, f: l => l.days }, { t: 'Status', f: l => tag(l.status) }], S.leaves.filter(l => l.empId === id), { empty: 'No leaves' })),
    null, { wide: 1, extra: '<button type="button" class="btn" onclick="closeModal();empForm(\'' + id + '\')">Edit</button>' });
}
let ATT_DATE = null;
VIEWS.attendance = () => {
  const d = ATT_DATE || T(); const day = S.attendance[d] || {};
  const act = S.employees.filter(e => e.status === 'Active');
  const m = monthOf(d); const c = { P: 0, A: 0, L: 0, H: 0 }; act.forEach(e => { if (day[e.id]) c[day[e.id]]++; });
  return page('Attendance', 'Daily attendance – feeds salary deductions and daily wages', '<input type="date" class="inp" value="' + d + '" onchange="ATT_DATE=this.value;refresh()">' + btn('Mark all present', "markAll('" + d + "')"),
    kpis([kpi('Present', c.P), kpi('Absent', c.A), kpi('On leave', c.L), kpi('Half day', c.H), kpi('Not marked', act.length - c.P - c.A - c.L - c.H)]) +
    card(fd(d), table([
      { t: 'Employee', f: e => '<b>' + esc(e.name) + '</b><div class="small muted">' + esc(e.role) + '</div>' }, { t: 'Department', f: e => esc(e.dept) },
      { t: 'Mark', f: e => '<div class="attb">' + ['P', 'A', 'L', 'H'].map(k => '<button class="' + k + (day[e.id] === k ? ' on' : '') + '" onclick="setAtt(\'' + d + '\',\'' + e.id + '\',\'' + k + '\')" title="' + { P: 'Present', A: 'Absent', L: 'Leave', H: 'Half day' }[k] + '">' + k + '</button>').join('') + '</div>' },
      { t: 'Month so far (P / A / L / H)', f: e => { const s = attSummary(e.id, m); return s.P + ' / ' + s.A + ' / ' + s.L + ' / ' + s.H; } },
    ], act)) + card('Monthly register – ' + m, attRegister(m, act)));
};
function attRegister(m, act) {
  const n = daysInMonth(m); const days = []; for (let i = 1; i <= n; i++) days.push(m + '-' + pad(i));
  const col = { P: '#15803d', A: '#b91c1c', L: '#2a6fdb', H: '#b45309' };
  return '<div class="tw"><table class="t att"><thead><tr><th>Employee</th>' + days.map(d => '<th style="padding:6px 3px;text-align:center">' + (+d.slice(8)) + '</th>').join('') + '</tr></thead><tbody>' +
    act.map(e => '<tr><td style="white-space:nowrap">' + esc(e.name) + '</td>' + days.map(d => { const v = (S.attendance[d] || {})[e.id]; return '<td style="padding:5px 2px">' + (v ? '<span style="font-size:10.5px;font-weight:700;color:' + col[v] + '">' + v + '</span>' : '<span class="muted small">·</span>') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
}
function setAtt(d, id, k) { markAttendance(d, { [id]: k }); refresh(); }
function markAll(d) { const m = {}; S.employees.filter(e => e.status === 'Active').forEach(e => { if (!(S.attendance[d] || {})[e.id]) m[e.id] = 'P'; }); markAttendance(d, m); refresh(); toast('Unmarked staff marked present'); }
VIEWS.leaves = () => page('Leave Requests', 'Casual, sick and annual leave – approved leave is marked on attendance', btn('+ Leave request', 'leaveForm()', 'p'),
  card('', table([
    { t: 'Ref', f: l => l.id }, { t: 'Employee', f: l => '<b>' + esc(emp(l.empId).name) + '</b>' }, { t: 'Type', f: l => esc(l.type) }, { t: 'From', f: l => fd(l.from) }, { t: 'To', f: l => fd(l.to) }, { t: 'Days', r: 1, f: l => l.days },
    { t: 'Reason', f: l => esc(l.reason) }, { t: 'Status', f: l => tag(l.status, l.status === 'Approved' ? 'good' : l.status === 'Rejected' ? 'bad' : 'warn') },
    { t: '', f: l => l.status === 'Pending' ? btn('Approve', "decideLeave('" + l.id + "','Approved');refresh()", 's g') + ' ' + btn('Reject', "decideLeave('" + l.id + "','Rejected');refresh()", 's d') : '' },
  ], S.leaves.slice().reverse())) +
  card('Leave balance this year (allowance: 10 casual, 8 sick, 14 annual)', table([{ t: 'Employee', f: e => esc(e.name) }, ...['Casual', 'Sick', 'Annual'].map(k => ({ t: k + ' used', r: 1, f: e => S.leaves.filter(l => l.empId === e.id && l.type === k && l.status === 'Approved').reduce((a, l) => a + l.days, 0) + ' / ' + { Casual: 10, Sick: 8, Annual: 14 }[k] }))], S.employees.filter(e => e.status === 'Active'))));
function leaveForm() { openModal('Leave request', fields([{ k: 'empId', l: 'Employee', t: 'select', o: empOpts(e => e.status === 'Active') }, { k: 'type', l: 'Type', t: 'select', o: ['Casual', 'Sick', 'Annual', 'Unpaid'] }, { k: 'from', l: 'From', t: 'date', v: T() }, { k: 'to', l: 'To', t: 'date', v: T() }, { k: 'reason', l: 'Reason', full: 1 }]), d => { const r = addLeave(d); if (typeof r === 'string') return r; }); }
VIEWS.advances = () => page('Advances & Loans', 'Salary advances recovered automatically in payroll by instalment', btn('+ Give advance', 'advForm()', 'p'),
  kpis([kpi('Outstanding advances', rs(S.advances.reduce((a, x) => a + x.amount - x.recovered, 0))), kpi('Given this month', rs(S.advances.filter(a => a.date.startsWith(monthOf(T()))).reduce((a, x) => a + x.amount, 0)))]) +
  card('', table([
    { t: 'Ref', f: a => a.id }, { t: 'Date', f: a => fd(a.date) }, { t: 'Employee', f: a => '<b>' + esc(emp(a.empId).name) + '</b>' }, { t: 'Purpose', f: a => esc(a.note) },
    { t: 'Amount', r: 1, f: a => rs(a.amount) }, { t: 'Instalment', r: 1, f: a => rs(a.installment) + '/mo' }, { t: 'Recovered', r: 1, f: a => rs(a.recovered) }, { t: 'Balance', r: 1, f: a => '<b>' + rs(a.amount - a.recovered) + '</b>' },
    { t: '', f: a => a.recovered >= a.amount ? tag('Cleared', 'good') : tag('Open', 'warn') },
  ], S.advances.slice().reverse())));
function advForm() { openModal('Give advance / loan', fields([{ k: 'date', l: 'Date', t: 'date', v: T() }, { k: 'empId', l: 'Employee', t: 'select', o: empOpts(e => e.status === 'Active') }, { k: 'amount', l: 'Amount (Rs)', t: 'number' }, { k: 'installment', l: 'Monthly instalment (Rs)', t: 'number' }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts() }, { k: 'note', l: 'Purpose' }]), d => { const r = addAdvance(d); if (typeof r === 'string') return r; }); }
let PAY_M = null;
VIEWS.payroll = () => {
  const m = PAY_M || monthOf(T()); const posted = S.payroll.find(p => p.month === m);
  const rows = posted ? posted.rows : computePayroll(m);
  const months = []; for (let i = 0; i < 4; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(isoDate(d).slice(0, 7)); }
  const mName = mm => new Date(mm + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return page('Payroll', 'Monthly salary, daily wages and piece-rate earnings from production – less absences and advances', '<select class="inp" onchange="PAY_M=this.value;refresh()">' + months.map(x => '<option value="' + x + '"' + (x === m ? ' selected' : '') + '>' + mName(x) + '</option>').join('') + '</select>' + (posted ? tag('Posted ' + fd(posted.date), 'good') : btn('Post & pay payroll', "postPayForm('" + m + "')", 'p')),
    (posted ? '' : '<div class="demo-note">Draft for ' + mName(m) + (m === monthOf(T()) ? ' – month still running, figures update as attendance and production are added.' : '') + '</div>') +
    kpis([kpi('Gross pay', rs(rows.reduce((a, r) => a + r.gross, 0))), kpi('Piece-rate earnings', rs(rows.reduce((a, r) => a + r.piece, 0))), kpi('Advance recovery', rs(rows.reduce((a, r) => a + r.advDed, 0))), kpi('Net payable', rs(rows.reduce((a, r) => a + r.net, 0)))]) +
    card('', table([
      { t: 'Employee', f: r => '<b>' + esc(emp(r.empId).name) + '</b><div class="small muted">' + esc(emp(r.empId).role) + '</div>' }, { t: 'Type', f: r => tag(r.pay) }, { t: 'P/A/L/H', f: r => r.att.P + '/' + r.att.A + '/' + r.att.L + '/' + r.att.H },
      { t: 'Basic / wages', r: 1, f: r => r.basic ? rs(r.basic) : '–' }, { t: 'Piece-rate', r: 1, f: r => r.piece ? rs(r.piece) + '<div class="small muted">' + r.note + '</div>' : '–' }, { t: 'Absent ded.', r: 1, f: r => r.absentDed ? '-' + rs(r.absentDed) : '–' },
      { t: 'Gross', r: 1, f: r => rs(r.gross) }, { t: 'Advance ded.', r: 1, f: r => r.advDed ? '-' + rs(r.advDed) : '–' }, { t: 'Net pay', r: 1, f: r => '<b>' + rs(r.net) + '</b>' },
      { t: '', f: r => posted ? btn('Payslip', "event.stopPropagation();payslip('" + posted.id + "','" + r.empId + "')", 's') : '' },
    ], rows, { foot: ['Total', '', '', rs(rows.reduce((a, r) => a + r.basic, 0)), rs(rows.reduce((a, r) => a + r.piece, 0)), rs(rows.reduce((a, r) => a + r.absentDed, 0)), rs(rows.reduce((a, r) => a + r.gross, 0)), rs(rows.reduce((a, r) => a + r.advDed, 0)), rs(rows.reduce((a, r) => a + r.net, 0)), ''] })) +
    card('Payroll runs', table([{ t: 'Ref', f: p => p.id }, { t: 'Month', f: p => mName(p.month) }, { t: 'Paid on', f: p => fd(p.date) }, { t: 'From', f: p => acctName(p.acct) }, { t: 'Staff', r: 1, f: p => p.rows.length }, { t: 'Net paid', r: 1, f: p => '<b>' + rs(p.net) + '</b>' }], S.payroll.slice().reverse())));
};
function postPayForm(m) { openModal('Post payroll ' + m, '<p>Salaries will be paid and advance instalments recovered.</p>' + fields([{ k: 'date', l: 'Payment date', t: 'date', v: T() }, { k: 'acct', l: 'Paid from', t: 'select', o: accOpts(), v: 'MZN' }]), d => { const r = postPayroll(m, d.date, d.acct); if (typeof r === 'string') return r; return { msg: 'Payroll posted – ' + rs(r.net) }; }); }
function payslip(pid, eid) {
  const p = byId(S.payroll, pid); const r = p.rows.find(x => x.empId === eid); const e = emp(eid);
  const line = (a, b) => '<tr><td>' + a + '</td><td class="r">' + b + '</td></tr>';
  openModal('Payslip', '<div class="doc"><div class="dh"><div><b style="font-size:16px">' + esc(S.settings.company) + '</b><div class="small muted">Salary slip – ' + new Date(p.month + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</div></div><div class="small" style="text-align:right"><b>' + esc(e.name) + '</b><br>' + e.id + ' · ' + esc(e.role) + '<br>' + esc(e.dept) + '</div></div>' +
    '<p class="small">Attendance: ' + r.att.P + ' present · ' + r.att.A + ' absent · ' + r.att.L + ' leave · ' + r.att.H + ' half day</p><table class="t">' +
    line('Basic salary / wages', rs(r.basic)) + (r.piece ? line('Piece-rate earnings (' + r.note + ')', rs(r.piece)) : '') + line('Absence deduction', '-' + rs(r.absentDed)) + line('<b>Gross</b>', '<b>' + rs(r.gross) + '</b>') + line('Advance recovery', '-' + rs(r.advDed)) + line('<b>Net paid</b>', '<b style="font-size:15px">' + rs(r.net) + '</b>') +
    '</table><p class="small muted" style="margin-top:14px">Paid on ' + fd(p.date) + ' via ' + esc(acctName(p.acct)) + '. Ref ' + p.id + '</p></div>', null, { noFocus: 1 });
}

/* ---------- Reports ---------- */
let REP = { tab: 'pnl', from: null, to: null };
VIEWS.reports = () => {
  const from = REP.from || T().slice(0, 8) + '01', to = REP.to || T();
  const tabs = [['pnl', 'Profit & Loss'], ['prod', 'Production'], ['sales', 'Sales by product'], ['cust', 'Sales by customer'], ['stock', 'Stock valuation'], ['mat', 'Material usage']];
  let body = '';
  const inR = d => d >= from && d <= to;
  if (REP.tab === 'pnl') {
    const p = pnl(from, to); const line = (l, v, b, ind) => '<tr><td style="' + (ind ? 'padding-left:28px' : '') + (b ? ';font-weight:700' : '') + '">' + l + '</td><td class="r" style="' + (b ? 'font-weight:700' : '') + '">' + rs(v) + '</td></tr>';
    body = '<div class="pad" style="max-width:640px"><table class="t">' + line('Product sales', p.sales) + line('Transport charged', p.transport, 0, 1) + line('Less: discounts', -p.discount, 0, 1) + line('Less: credit notes', -p.cn, 0, 1) + line('Net revenue', p.revenue, 1) +
      line('Cost of goods sold (materials + piece-rate labour)', -p.cogs) + line('Gross profit', p.gross, 1) + '<tr><td colspan="2" class="small muted" style="padding-top:14px">Operating expenses</td></tr>' +
      Object.entries(p.expByCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => line(k, -v, 0, 1)).join('') + line('Total operating expenses', -p.opex, 1) +
      '<tr><td style="font-weight:700;font-size:15px;border-top:2px solid var(--ink)">Net profit</td><td class="r" style="font-weight:700;font-size:15px;border-top:2px solid var(--ink);color:' + (p.net >= 0 ? 'var(--good)' : 'var(--bad)') + '">' + rs(p.net) + '</td></tr></table>' +
      '<p class="small muted">Gross margin ' + (p.revenue ? (p.gross / p.revenue * 100).toFixed(1) : 0) + '% · Net margin ' + (p.revenue ? (p.net / p.revenue * 100).toFixed(1) : 0) + '%. Monthly salaries are counted when payroll is posted.</p></div>';
  } else if (REP.tab === 'prod') {
    const rows = S.products.map(pp => { const bs = S.batches.filter(b => b.productId === pp.id && inR(b.date)); const q = bs.reduce((a, b) => a + b.qty, 0), br = bs.reduce((a, b) => a + b.broken, 0), c = bs.reduce((a, b) => a + b.matCost + b.labour, 0); return { pp, n: bs.length, q, br, good: q - br, c }; });
    const byM = S.machines.filter(m => m.capacity).map(m => ({ l: m.name, v: S.batches.filter(b => b.machineId === m.id && inR(b.date)).reduce((a, b) => a + saleVal(b.good, prod(b.productId)), 0) }));
    body = table([{ t: 'Product', f: r => esc(r.pp.name) }, { t: 'Batches', r: 1, f: r => r.n }, { t: 'Produced', r: 1, f: r => num(r.q) + ' ' + su(r.pp) }, { t: REJ(), r: 1, f: r => num(r.br) }, { t: REJ() + ' %', r: 1, f: r => r.q ? (r.br / r.q * 100).toFixed(2) + '%' : '–' }, { t: 'Good', r: 1, f: r => num(r.good) }, { t: 'Good (sale units)', r: 1, f: r => num(sqft(r.good, r.pp)) + ' ' + unitLbl(r.pp) }, { t: 'Cost', r: 1, f: r => rs(r.c) }, { t: 'Cost / unit', r: 1, f: r => r.good ? 'Rs ' + (r.c / r.good).toFixed(2) : '–' }], rows,
      { foot: ['Total', rows.reduce((a, r) => a + r.n, 0), '', '', '', '', '', rs(rows.reduce((a, r) => a + r.c, 0)), ''] }) + '<h4 style="margin:14px 15px 0">Output by machine (value at selling price)</h4>' + hbars(byM, rs);
  } else if (REP.tab === 'sales') {
    const rows = S.products.map(pp => { let q = 0, v = 0, c = 0; S.invoices.filter(i => inR(i.date)).forEach(i => i.lines.forEach(l => { if (l.productId === pp.id) { q += l.qty; v += l.amount; c += l.pcs * pp.avgCost; } })); return { pp, q, v, c }; });
    body = hbars(rows.map(r => ({ l: r.pp.name, v: r.v })), rs) + table([{ t: 'Product', f: r => esc(r.pp.name) }, { t: 'Qty sold', r: 1, f: r => num(r.q) + ' ' + unitLbl(r.pp) }, { t: 'Sales', r: 1, f: r => rs(r.v) }, { t: 'Avg rate', r: 1, f: r => r.q ? 'Rs ' + (r.v / r.q).toFixed(1) : '–' }, { t: 'Est. margin', r: 1, f: r => r.v ? ((1 - r.c / r.v) * 100).toFixed(1) + '%' : '–' }], rows, { foot: ['Total', '', rs(rows.reduce((a, r) => a + r.v, 0)), '', ''] });
  } else if (REP.tab === 'cust') {
    const rows = S.customers.map(c => { const iv = S.invoices.filter(i => i.customerId === c.id && inR(i.date)); return { c, n: iv.length, v: iv.reduce((a, i) => a + i.total, 0), r: S.receipts.filter(r => r.customerId === c.id && inR(r.date)).reduce((a, r) => a + r.amount, 0) }; }).sort((a, b) => b.v - a.v);
    body = hbars(rows.filter(r => r.v).map(r => ({ l: r.c.name, v: r.v })), rs) + table([{ t: 'Customer', f: r => esc(r.c.name) }, { t: 'Type', f: r => r.c.type }, { t: 'Invoices', r: 1, f: r => r.n }, { t: 'Sales', r: 1, f: r => rs(r.v) }, { t: 'Collected', r: 1, f: r => rs(r.r) }, { t: 'Balance now', r: 1, f: r => rs(customerBalance(r.c.id)) }], rows);
  } else if (REP.tab === 'stock') {
    const fg = S.products.reduce((a, p) => a + (p.ready + p.curing) * p.avgCost, 0), rm = S.materials.reduce((a, m) => a + m.stock * m.avg, 0);
    body = kpis([kpi('Finished goods (cost)', rs(fg)), kpi('Raw materials', rs(rm)), kpi('Total inventory', rs(fg + rm))]).replace('class="kpis"', 'class="kpis" style="padding:14px 15px 0"') +
      table([{ t: 'Item', f: r => esc(r[0]) }, { t: 'Type', f: r => r[1] }, { t: 'Quantity', r: 1, f: r => r[2] }, { t: 'Unit cost', r: 1, f: r => r[3] }, { t: 'Value', r: 1, f: r => rs(r[4]) }],
        [...S.products.map(p => [p.name, 'Finished', num(p.ready + p.curing) + ' ' + su(p), 'Rs ' + p.avgCost.toFixed(2), (p.ready + p.curing) * p.avgCost]), ...S.materials.map(m => [m.name, 'Raw', num(m.stock, 1) + ' ' + m.unit, rs(m.avg), m.stock * m.avg])], { foot: ['Total', '', '', '', rs(fg + rm)] });
  } else if (REP.tab === 'mat') {
    body = table([{ t: 'Material', f: m => esc(m.name) }, { t: 'Purchased', r: 1, f: m => num(S.purchases.filter(p => p.matId === m.id && inR(p.date)).reduce((a, p) => a + p.qty, 0), 1) + ' ' + m.unit }, { t: 'Purchase value', r: 1, f: m => rs(S.purchases.filter(p => p.matId === m.id && inR(p.date)).reduce((a, p) => a + p.amount, 0)) }, { t: 'Consumed', r: 1, f: m => num(S.batches.filter(b => inR(b.date)).reduce((a, b) => a + (b.consumed[m.id] || 0), 0), 1) + ' ' + m.unit }, { t: 'Consumption value', r: 1, f: m => rs(S.batches.filter(b => inR(b.date)).reduce((a, b) => a + (b.consumed[m.id] || 0), 0) * m.avg) }, { t: 'Closing stock', r: 1, f: m => num(m.stock, 1) + ' ' + m.unit }], S.materials);
  }
  return page('Reports', 'Financial and operational reports for any date range', '<input type="date" class="inp" value="' + from + '" onchange="REP.from=this.value;refresh()"><span class="muted">to</span><input type="date" class="inp" value="' + to + '" onchange="REP.to=this.value;refresh()">' + btn('This month', "REP.from=null;REP.to=null;refresh()", 's') + btn('Last 30 days', "REP.from=addDays(T(),-30);REP.to=T();refresh()", 's'),
    card('', '<div class="tabs">' + tabs.map(t => '<div class="tab ' + (REP.tab === t[0] ? 'on' : '') + '" onclick="REP.tab=\'' + t[0] + '\';refresh()">' + t[1] + '</div>').join('') + '</div>' + body));
};

/* ---------- Settings ---------- */
VIEWS.settings = () => page('Settings', 'Company details, industry and data', '',
  card('Company', '<form class="pad" onsubmit="event.preventDefault();Object.assign(S.settings,readForm(this));refresh();toast(\'Settings saved\')">' + fields([{ k: 'company', l: 'Company name', v: S.settings.company }, { k: 'phone', l: 'Phone', v: S.settings.phone }, { k: 'address', l: 'Address', v: S.settings.address, full: 1 }, { k: 'ntn', l: 'NTN', v: S.settings.ntn }, { k: 'industry', l: 'Industry (shown in sidebar)', v: S.settings.industry }, { k: 'holdLabel', l: 'Name of hold stage before sale', v: S.settings.holdLabel, ph: 'e.g. QC hold, Curing, Lab testing' }, { k: 'rejectLabel', l: 'Name for rejected output', v: S.settings.rejectLabel, ph: 'e.g. Rejected, Broken, Off-spec' }]) + '<div style="margin-top:12px"><button class="btn p">Save</button></div></form>') +
  (ME && !ME.locked ? card('Industry', '<div class="pad"><p>Current sample factory: <b>' + esc(S.settings.industry) + '</b>. Each industry keeps its own separate data.</p>' + btn('Change industry', 'industryPicker()', 'p') + '</div>') : '') +
  card('Data & backup', '<div class="pad"><p>All data is saved on the server (Neon Postgres) and shared by every login using this industry. Automatic backups are kept in the database.</p><a class="btn" href="/api/export">Download backup (JSON)</a> ' + (ME && ME.role === 'superadmin' ? btn('Reset this industry to sample data', 'resetDemo()', 'd') : '') + '</div>') +
  card('About', '<div class="pad small">FactoryDesk ERP – built by <b>PokitBio</b> (pokitbio.com · talha@pokitbio.com · WhatsApp 0339-6886174). Hosted on Render with a Neon Postgres database.</div>'));

function productForm() {
  openModal('Add product', fields([
    { k: 'name', l: 'Product name' }, { k: 'unit', l: 'Sale unit', ph: 'e.g. carton, dozen, pcs, kg', v: 'carton' },
    { k: 'su', l: 'Stock / production unit', ph: 'e.g. packs, pcs, kg', v: 'pcs' }, { k: 'pcsPerUnit', l: 'Stock units per sale unit', t: 'number', v: 1 },
    { k: 'rate', l: 'Selling rate (Rs per sale unit)', t: 'number' }, { k: 'labour', l: 'Piece-rate labour (Rs / 1000 stock units)', t: 'number', v: 0 },
    { k: 'holdDays', l: HOLD() + ' period (days)', t: 'number', v: 1 }, { k: 'minStock', l: 'Minimum stock (stock units)', t: 'number', v: 0 },
  ]) + '<p class="small muted" style="margin-top:10px">After saving, set its material recipe under Recipes / BOM.</p>', d => {
    if (!d.name || !+d.rate) return 'Name and rate required';
    const id = nextId('PRD');
    S.products.push({ id, name: d.name, unit: d.unit || 'pcs', su: d.su || 'pcs', pcsPerUnit: +d.pcsPerUnit || 1, rate: +d.rate, labour: +d.labour || 0, holdDays: +d.holdDays || 0, minStock: +d.minStock || 0, markup: 0.25, batch: [100, 1000], order: [10, 100], open: 0, curing: 0, ready: 0, avgCost: 0 });
    S.recipes[id] = {}; return { msg: 'Product added – now set its recipe' };
  });
}

/* ---------- server sync (Neon via API) ---------- */
let VERSION = 0, ME = null, SAVING = false, DIRTY = false, CUR_IND = null;
async function api(url, opt = {}) {
  const r = await fetch(url, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opt });
  if (r.status === 401) { location.href = '/login'; throw new Error('login'); }
  return r;
}
function load() { return false; }
function save() { DIRTY = true; if (!SAVING) flush(); }
async function flush() {
  if (!DIRTY) return; SAVING = true; DIRTY = false; setSync('Saving…');
  try {
    const r = await api('/api/state', { method: 'PUT', body: JSON.stringify({ version: VERSION, data: S, industry: CUR_IND }) });
    if (r.status === 409) { await reloadState(); toast('Data was changed elsewhere (another user or another tab) – reloaded. Please repeat your last entry.'); DIRTY = false; }
    else if (!r.ok) { DIRTY = true; setSync('Not saved – retrying', 1); setTimeout(flush, 4000); SAVING = false; return; }
    else { VERSION = (await r.json()).version; setSync('Saved'); }
  } catch (e) { DIRTY = true; setSync('Offline – retrying', 1); setTimeout(flush, 5000); SAVING = false; return; }
  SAVING = false; if (DIRTY) flush();
}
function setSync(t, bad) { const el = document.getElementById('sync'); if (el) { el.textContent = t; el.style.color = bad ? 'var(--bad)' : 'var(--muted)'; } }
async function reloadState() {
  const r = await api('/api/state'); const j = await r.json(); S = j.data; VERSION = j.version; CUR_IND = j.industry; showIndustry();
  if (!MODAL) render(); else renderNav();
}
async function resetDemo() {
  if (!ME || ME.role !== 'superadmin') { toast('Only the PokitBio super admin can reset data'); return; }
  openModal('Reset sample data?', '<p>This replaces ALL data of <b>' + esc(S.settings.industry) + '</b> with fresh sample data. A backup is kept in the database. Other industries are not affected.</p>', () => {
    api('/api/reset', { method: 'POST' }).then(r => r.json()).then(j => { if (j.error) return toast(j.error); reloadState().then(() => { toast('Sample data reset'); go('dashboard'); }); });
    return { msg: 'Resetting…' };
  }, { saveLbl: 'Reset this industry' });
}
function showIndustry() {
  const el = document.getElementById('indBtn'); if (!el) return;
  if (!ME || ME.locked) { el.style.display = 'none'; return; }
  el.style.display = ''; el.innerHTML = '<span class="muted">Industry:</span> <b>' + esc(S.settings.industry) + '</b> ▾';
}
function industryPicker() {
  if (!ME || ME.locked) return;
  openModal('Choose your industry', '<p class="small muted" style="margin-top:0">Each industry is a separate sample factory with its own products, materials, machines, customers and data.</p><div class="indgrid">' +
    ME.industries.map(i => '<button type="button" class="indcard' + (i.key === CUR_IND ? ' on' : '') + '" onclick="switchIndustry(\'' + i.key + '\')"><b>' + esc(i.label) + '</b><small>' + esc(i.company) + '</small></button>').join('') + '</div>', null, { wide: 1, noFocus: 1 });
}
async function switchIndustry(k) {
  if (DIRTY || SAVING) await flush();
  const r = await api('/api/industry', { method: 'POST', body: JSON.stringify({ industry: k }) }); const j = await r.json();
  if (j.error) return toast(j.error);
  closeModal(); document.getElementById('view').innerHTML = '<div class="empty">Loading sample factory…</div>';
  await reloadState(); if (location.hash !== '#dashboard') location.hash = 'dashboard'; else render(); toast('Switched to ' + S.settings.industry);
}
setInterval(async () => {
  if (SAVING || DIRTY || MODAL || document.hidden) return;
  try { const r = await api('/api/version'); const j = await r.json(); if (j.version && j.version !== VERSION) { await reloadState(); setSync('Updated'); } } catch (e) { }
}, 20000);

(async function boot() {
  try {
    ME = await (await api('/api/me')).json();
    const u = document.getElementById('userBox'); if (u) u.innerHTML = esc(ME.name) + ' · <a href="/logout">Log out</a>';
    if (location.search.includes('pick=1') && !ME.locked) industryPicker();
    await reloadState();
  } catch (e) { if (e.message !== 'login') document.getElementById('view').innerHTML = '<div class="empty">Could not reach the server. Please refresh.</div>'; }
})();
