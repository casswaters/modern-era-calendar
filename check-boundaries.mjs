import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/workspace/pw/node_modules/playwright-core');

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const LIVE = 'https://casswaters.github.io/modern-era-calendar';
const args = process.argv.slice(2);
const urlArg = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;
const reportPath = args.includes('--report') ? args[args.indexOf('--report') + 1] : '/workspace/boundary-report.json';

const VIEWPORTS = [[360, 780], [375, 812], [390, 844], [768, 1024], [1024, 900], [1280, 900], [1440, 900]];
const THEMES = ['dark', 'light'];
const STATES = ['clean', 'seeded'];
const HOME = { q: 'St. George', name: 'St. George, UT', lat: 37.0965, lon: -113.5684 };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
      const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(body);
      } catch { res.writeHead(404); res.end('not found'); }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function mtDate(offsetDays, offsetYears = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
  const d = new Date(Date.UTC(parts[0] + offsetYears, parts[1] - 1, parts[2] + offsetDays));
  return d.toISOString().slice(0, 10);
}

function seedEntries() {
  const e = {};
  const put = (off, v, yrs = 0) => { e['mec-log:' + mtDate(off, yrs)] = v; };
  put(0, { wake: '6:10 AM', bed: '10:20 PM', notes: 'Morning walk by the river, then a long planning block before lunch with a very long unbroken line to test wrapping behaviour in narrow columns.' });
  put(-1, { wake: '6:20 AM', bed: '10:40 PM', notes: 'Long walk downtown after work.' });
  put(-2, { wake: '6:15 AM', bed: '11:30 PM', notes: 'Read two chapters.' });
  put(-3, { wake: '6:05 AM', bed: '10:10 PM', notes: 'Short walk and early night.' });
  put(-10, { wake: '6:05 AM', notes: 'Walk to the library, one cycle back.' });
  put(0, { wake: '6:30 AM', notes: 'A walk on the same date one year ago.' }, -1);
  return e;
}

const AUDIT = () => {
  const out = [];
  const INTERACTIVE = 'button, a, input, select, textarea';
  const CONTROLS = 'button, .btn, a.btn, .badge, .pill, .chip, .tag, .nav-btn, .tab-btn';
  const INTERNAL = 'button, a, .btn, .badge, .pill, .chip, .day-cell, .cal-day, input, select, h1, h2, h3, label, .card';
  const CONTAINERS = '.card, .log-card, .portal-card, .log-head, .log-actions, .log-settings, .sky-strip, .month-grid, .scene-band, .topbar, header, nav, form, .field-row, .converter, .result-box, .about, .day-detail, .tri-col, .log-datebar, .month-nav, .today-banner';
  const cache = new Map();
  const cs = (el) => { let s = cache.get(el); if (!s) { s = getComputedStyle(el); cache.set(el, s); } return s; };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;
    const s = cs(el);
    return s.visibility === 'visible' && s.display !== 'none' && parseFloat(s.opacity) > 0.05;
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  const box = (r) => ({ l: r1(r.left), t: r1(r.top), r: r1(r.right), b: r1(r.bottom), w: r1(r.width), h: r1(r.height) });
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const c = [...el.classList].slice(0, 3).join('.');
    if (c) s += '.' + c;
    const p = el.parentElement;
    if (p) { const pc = p.id ? '#' + p.id : [...p.classList].slice(0, 2).join('.'); if (pc) s = (p.id ? '' : p.tagName.toLowerCase() + '.') + pc.replace(/^#/, p.tagName.toLowerCase() + '#') + ' > ' + s; }
    return s;
  };
  const txt = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const add = (kind, el, extra) => out.push({ kind, selector: sel(el), text: txt(el), ...extra });

  const doc = document.documentElement;
  if (doc.scrollWidth > innerWidth + 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => visible(e) && e.getBoundingClientRect().right > innerWidth + 1 && cs(e).position !== 'fixed').slice(0, 3).map((e) => sel(e) + ' right=' + r1(e.getBoundingClientRect().right));
    out.push({ kind: 'page-overflow-x', selector: 'html', text: '', scrollWidth: doc.scrollWidth, innerWidth, offenders: wide });
  }

  for (const el of document.querySelectorAll(INTERNAL)) {
    if (!visible(el)) continue;
    const s = cs(el);
    if (el.tagName === 'TEXTAREA' || /auto|scroll/.test(s.overflowX)) continue;
    if (el.clientWidth === 0) continue;
    if (el.scrollWidth > el.clientWidth + 1) add('element-overflow', el, { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
  }

  const textBox = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity, n = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.nodeValue.trim()) continue;
      const pe = node.parentElement;
      if (!pe || !visible(pe)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const clip = cs(pe).textOverflow === 'ellipsis' && cs(pe).overflowX !== 'visible' ? pe.getBoundingClientRect() : null;
      for (const q of range.getClientRects()) {
        if (q.width <= 0 || q.height <= 0) continue;
        const ql = clip ? Math.max(q.left, clip.left) : q.left, qr = clip ? Math.min(q.right, clip.right) : q.right;
        l = Math.min(l, ql); t = Math.min(t, q.top); r = Math.max(r, qr); b = Math.max(b, q.bottom); n++;
      }
    }
    return n ? { left: l, top: t, right: r, bottom: b } : null;
  };
  const opaque = (c) => c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c);
  for (const el of document.querySelectorAll(CONTROLS)) {
    if (!visible(el)) continue;
    const tb = textBox(el);
    if (!tb) continue;
    const s = cs(el), r = el.getBoundingClientRect();
    const bw = { l: parseFloat(s.borderLeftWidth) || 0, r: parseFloat(s.borderRightWidth) || 0, t: parseFloat(s.borderTopWidth) || 0, b: parseFloat(s.borderBottomWidth) || 0 };
    const boxed = opaque(s.backgroundColor) || (bw.l > 0 && bw.r > 0);
    const tiny = txt(el).length <= 2;
    const sideNeed = boxed ? (tiny ? 2 : 4) : 0;
    const vNeed = boxed || bw.t > 0 || bw.b > 0 ? 1 : 0;
    const gap = { left: r1(tb.left - (r.left + bw.l)), right: r1(r.right - bw.r - tb.right), top: r1(tb.top - (r.top + bw.t)), bottom: r1(r.bottom - bw.b - tb.bottom) };
    if (gap.left < sideNeed || gap.right < sideNeed || gap.top < vNeed || gap.bottom < vNeed) {
      add('text-clearance', el, { need: { side: sideNeed, vertical: vNeed }, gap, el: box(r), text_box: { l: r1(tb.left), r: r1(tb.right) } });
    }
  }

  for (const el of document.querySelectorAll('body *')) {
    if (!el.parentElement || el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (!visible(el)) continue;
    const container = el.parentElement.closest(CONTAINERS);
    if (!container || !visible(container)) continue;
    const cstyle = cs(container);
    if (/auto|scroll/.test(cstyle.overflowX)) continue;
    let skip = false;
    for (let a = el; a && a !== container; a = a.parentElement) { const p = cs(a).position; if (p === 'absolute' || p === 'fixed') { skip = true; break; } }
    if (skip) continue;
    if (cstyle.overflowX !== 'visible') {
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!hasText && !el.matches(INTERACTIVE)) continue;
    }
    const r = el.getBoundingClientRect(), c = container.getBoundingClientRect();
    if (r.left < c.left - 1 || r.right > c.right + 1) add('child-outside-parent', el, { container: sel(container), el: box(r), parent: box(c) });
  }

  const groups = new Map();
  for (const el of document.querySelectorAll(INTERACTIVE)) {
    if (!visible(el)) continue;
    const p = el.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(el);
  }
  for (const [p, els] of groups) {
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 1 && oy > 1) add('sibling-overlap', els[i], { with: sel(els[j]) + ' "' + txt(els[j]) + '"', overlap: { x: r1(ox), y: r1(oy) }, parent: sel(p) });
    }
  }
  return out;
};

async function auditSurface(page, ctx, surface) {
  const found = await page.evaluate(AUDIT);
  return found.map((v) => ({ ...ctx, surface, ...v }));
}

async function toggle(page, id, open) {
  const btn = page.locator('#' + id);
  if (!(await btn.count()) || !(await btn.isVisible())) return false;
  const expanded = (await btn.getAttribute('aria-expanded')) === 'true';
  if (expanded !== open) await btn.click();
  await page.waitForTimeout(150);
  return true;
}

async function runCombo(browser, base, vp, theme, state) {
  const [w, h] = vp;
  const ctx = { viewport: w + 'x' + h, theme, state };
  const context = await browser.newContext({ viewport: { width: w, height: h }, timezoneId: 'America/Denver', deviceScaleFactor: 1 });
  const entries = state === 'seeded' ? seedEntries() : {};
  await context.addInitScript(([theme, home, entries]) => {
    try {
      localStorage.setItem('mec-theme', theme);
      localStorage.setItem('mec-log-home', JSON.stringify(home));
      localStorage.setItem('mec-home-location', JSON.stringify(home));
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  }, [theme, HOME, entries]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  const violations = [];
  let surfaces = 0;
  const run = async (name) => { surfaces++; violations.push(...(await auditSurface(page, ctx, name))); };
  const sep = base.includes('?') ? '&' : '?';
  await page.goto(base + sep + 'bc=' + Date.now(), { waitUntil: 'load', timeout: 45000 });
  await page.waitForSelector('#log-sync-btn', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(1800);

  await run('calendar');

  if (await toggle(page, 'log-paste-btn', true)) {
    await run('paste-panel');
    await page.fill('#log-paste-text', 'Wake 6:10 AM. Bed 10:30 PM. Went for a walk by the river and planned the week.').catch(() => {});
    await page.click('#log-paste-preview-btn').catch(() => {});
    await page.waitForTimeout(200);
    await run('paste-panel-preview');
    await toggle(page, 'log-paste-btn', false);
  }

  if (await toggle(page, 'log-settings-btn', true)) {
    await run('profile-panel');
    await page.evaluate(() => { const d = document.getElementById('log-words'); if (d) d.open = true; });
    await page.waitForTimeout(100);
    await run('profile-panel-words-open');
    await page.evaluate(() => { const d = document.getElementById('log-words'); if (d) d.open = false; });
    await toggle(page, 'log-settings-btn', false);
  }

  if (await toggle(page, 'log-sync-btn', true)) {
    await run('drive-sync-panel');
    await page.evaluate(() => { const b = document.getElementById('log-sync-signin'); if (b) b.hidden = false; });
    await run('drive-sync-panel-signin-shown');
    await page.evaluate(() => { const b = document.getElementById('log-sync-signin'); if (b) b.hidden = true; });
    await toggle(page, 'log-sync-btn', false);
  } else {
    violations.push({ ...ctx, surface: 'drive-sync-panel', kind: 'missing-control', selector: '#log-sync-btn', text: 'Drive sync button was not visible' });
  }

  await page.evaluate(() => {
    const row = document.querySelector('.trk-row');
    const sec = row && row.closest('details');
    if (sec) sec.open = true;
    const jump = document.querySelector('.trk-jump');
    if (jump && jump.getAttribute('aria-expanded') !== 'true') jump.click();
    (row || document.body).scrollIntoView({ block: 'center' });
  });
  await page.waitForTimeout(250);
  await run('daily-tracker');

  if (state === 'seeded') {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.fill('#log-search', 'walk');
    await page.waitForTimeout(300);
    await run('history-search-results');
    await page.fill('#log-search', '');
    await page.keyboard.press('Escape').catch(() => {});
  }

  for (const tab of ['convert', 'about', 'today']) {
    const t = page.locator('.tab[data-tab="' + tab + '"]');
    if (!(await t.count()) || !(await t.isVisible())) continue;
    await t.click();
    await page.waitForTimeout(250);
    await run(tab + '-tab');
  }
  await context.close();
  return { violations, surfaces, errors: errors.map((e) => ({ ...ctx, e })) };
}

const server = urlArg ? null : await startServer();
const base = urlArg || 'http://127.0.0.1:' + server.address().port + '/index.html';
const target = urlArg ? urlArg : 'local ' + ROOT;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

const combos = [];
for (const vp of VIEWPORTS) for (const theme of THEMES) for (const state of STATES) combos.push([vp, theme, state]);
const all = [], errs = [];
let surfaces = 0;
const queue = [...combos];
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const res = await runCombo(browser, urlArg ? (urlArg.endsWith('/') ? urlArg : urlArg + '/') : base, ...c);
    all.push(...res.violations); errs.push(...res.errors); surfaces += res.surfaces;
  }
}));
await browser.close();
if (server) server.close();

const groups = new Map();
for (const v of all) {
  const key = [v.kind, v.selector.replace(/\d+/g, '#'), v.kind === 'text-clearance' || v.kind === 'child-outside-parent' ? '' : v.text.replace(/\d+/g, '#')].join(' | ');
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(v);
}
console.log('target: ' + target);
console.log('audited ' + surfaces + ' surfaces across ' + VIEWPORTS.length + ' viewports x ' + THEMES.length + ' themes x ' + STATES.length + ' states');
for (const [key, list] of groups) {
  const first = list.reduce((m, v) => (Number(v.viewport.split('x')[0]) < Number(m.viewport.split('x')[0]) ? v : m), list[0]);
  const { kind, selector, text, viewport, theme, state, surface, ...m } = first;
  const vps = [...new Set(list.map((v) => v.viewport))].join(',');
  const surf = [...new Set(list.map((v) => v.surface))].slice(0, 4).join(',');
  console.log('\nVIOLATION x' + list.length + ': ' + key + '\n  viewports: ' + vps + '\n  surfaces: ' + surf + '\n  e.g. ' + viewport + ' ' + theme + ' ' + state + ' ' + surface + ' "' + text + '" ' + JSON.stringify(m).slice(0, 400));
}
if (errs.length) { console.log('\npage errors: ' + errs.length); for (const e of errs.slice(0, 5)) console.log('  ' + e.viewport + ' ' + e.theme + ' ' + e.e); }
await writeFile(reportPath, JSON.stringify({ target, surfaces, violations: all, errors: errs }, null, 1));
console.log('\n' + (all.length === 0 ? 'PASS: 0 boundary violations' : 'FAIL: ' + all.length + ' boundary violations (' + groups.size + ' distinct)') + ' in ' + surfaces + ' surface audits');
process.exit(all.length === 0 ? 0 : 1);
