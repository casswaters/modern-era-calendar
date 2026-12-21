/**
 * Captain's Log Daily Tracker (v46): the day's overview. Pure data and status, no DOM (tested in node).
 * Each row is done when its area has entries for the day, or when ticked by hand (saved as trk_<id>).
 */
import { DEFAULTS, SUPP_IDS } from './profile.js?v=cl71';

/* fields: the saved-entry ids that mark the row done automatically.
   v49: sec + panel: the log section the row's entry fields come from, and which of its fields open inline under the row
   (Career, Life Journal · Notes · Communication · Social · Care, and Inputs & Outputs are no longer separate dropdowns). */
export const TRACKER = [
  { id: 'wake', icon: '☀️', label: 'Wake', time: 'wake', target: (p) => (p.wake !== DEFAULTS.wake ? p.wake : ''), fields: ['wake'] },
  { id: 'sleep', icon: '💤', label: 'Sleep', time: 'bed', target: (p) => (p.bed !== DEFAULTS.bed ? p.bed : ''), fields: ['bed'] },
  { id: 'career', label: 'Career', sub: (p) => [p.holdingSet && p.holding, p.businessSet && p.business].filter(Boolean).join(' · '), sec: 'career', panel: ['cw_head', 'cw_checkin', 'anam_head', 'anam_pipeline', 'anam_other'], fields: ['cw_checkin', 'anam_pipeline', 'anam_other'] },
  { id: 'journal', label: 'Life Journal / Notes', sec: 'notes', panel: ['notes'], fields: ['notes'] },
  { id: 'comm', label: 'Communication', sec: 'notes', panel: ['comm_out', 'comm_in'], fields: ['comm_out', 'comm_in'] },
  { id: 'social', label: 'Social', sec: 'notes', panel: ['social_fam', 'social_friends', 'social_col', 'social_adv'], fields: ['social_fam', 'social_friends', 'social_col', 'social_adv'] },
  { id: 'care', label: 'Care', sec: 'notes', panel: ['care'], fields: ['care'] },
  { id: 'io', label: 'Inputs & Outputs', sec: 'io', panel: ['supp_head', 'supps', 'drank', 'ate', 'dreams', 'media', 'purchases', 'workout', 'health'], fields: ['drank', 'ate', 'dreams', 'media', 'purchases', 'workout', 'health'], checklist: true }
];
const filledVal = (v) => v === true || (typeof v === 'string' && v.trim() !== '');
/** Pure: each row's state for a day's saved data. checklist rows also count the Profile checklist ticks. */
export function trackerStatus(data = {}, suppIds = SUPP_IDS) {
  const rows = TRACKER.map((r) => {
    const keys = r.checklist ? [...r.fields, ...suppIds] : r.fields;
    const auto = keys.some((k) => filledVal(data[k]));
    const manual = data[`trk_${r.id}`] === true;
    return { id: r.id, auto, manual, done: auto || manual };
  });
  return { rows, done: rows.filter((r) => r.done).length, total: rows.length };
}


/* v70: pure helpers for saved-day dots, history search, the rhythm line and memory links. No DOM, no storage. */
const pad2 = (n) => String(n).padStart(2, '0');
export const isoOfG = (g) => `${g.year}-${pad2(g.month)}-${pad2(g.day)}`;
const gOfIso = (iso) => { const [year, month, day] = iso.split('-').map(Number); return { year, month, day }; };
const shiftIso = (iso, delta) => { const g = gOfIso(iso); const d = new Date(Date.UTC(g.year, g.month - 1, g.day + delta)); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`; };

/** True when a saved day's data holds any real value. */
export function hasEntry(data) {
  return !!data && typeof data === 'object' && Object.entries(data).some(([k, v]) => !k.startsWith('trk_') ? (v === true || (typeof v === 'string' && v.trim() !== '')) : v === true);
}

/** Case-insensitive search over the text of saved days, newest first, at most `max` results. */
export function searchDays(entries, query, max = 8) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const out = [];
  for (const [iso, data] of entries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !hasEntry(data)) continue;
    const texts = Object.values(data).filter((v) => typeof v === 'string' && v.trim());
    const hit = texts.find((v) => v.toLowerCase().includes(q));
    if (hit === undefined) continue;
    const flat = hit.replace(/\s+/g, ' ').trim();
    const at = flat.toLowerCase().indexOf(q);
    const start = Math.max(0, at - 20);
    const end = Math.min(flat.length, at + q.length + 40);
    out.push({ iso, snippet: (start > 0 ? '…' : '') + flat.slice(start, end) + (end < flat.length ? '…' : '') });
  }
  return out.sort((a, b) => (a.iso < b.iso ? 1 : -1)).slice(0, max);
}

/** Minutes past midnight for clear times only ("6:30", "6:30 AM", "0630", "18:45"); null otherwise. */
export function parseClock(s) {
  if (typeof s !== 'string') return null;
  const m = s.trim().toLowerCase().match(/^(\d{1,2})(?::?(\d{2}))\s*(a\.?m\.?|p\.?m\.?)?$|^(\d{1,2})\s*(a\.?m\.?|p\.?m\.?)$/);
  if (!m) return null;
  let h = Number(m[1] ?? m[4]), min = Number(m[2] ?? 0);
  const ap = (m[3] ?? m[5] ?? '').replace(/\./g, '');
  if (min > 59) return null;
  if (ap) { if (h < 1 || h > 12) return null; h = (h % 12) + (ap === 'pm' ? 12 : 0); }
  else if (h > 23) return null;
  return h * 60 + min;
}

export function formatClock(mins) {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${pad2(m % 60)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** 7-day averages of wake and bed ending on iso. Bed times before noon count as after midnight. Each average needs 3 real days. */
export function rhythmAverages(byIso, iso) {
  const wake = [], bed = [];
  for (let i = 0; i < 7; i++) {
    const d = byIso.get(shiftIso(iso, -i));
    if (!d) continue;
    const w = parseClock(d.wake), b = parseClock(d.bed);
    if (w !== null) wake.push(w);
    if (b !== null) bed.push(b < 720 ? b + 1440 : b);
  }
  const avg = (a) => (a.length >= 3 ? { mins: a.reduce((x, y) => x + y, 0) / a.length, n: a.length } : null);
  return { wake: avg(wake), bed: avg(bed) };
}

/** How many of the 7 days ending on iso have a saved entry. */
export function loggedOfLast7(savedIsos, iso) {
  let n = 0;
  for (let i = 0; i < 7; i++) if (savedIsos.has(shiftIso(iso, -i))) n++;
  return n;
}

/** The same Gregorian date one year earlier, or null when it does not exist (Feb 29). */
export function oneYearAgo(g) {
  const y = g.year - 1;
  if (g.month === 2 && g.day === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) return null;
  return { year: y, month: g.month, day: g.day };
}

/** Ten days earlier: the same day of the 10-day MEC cycle. */
export function oneCycleAgo(g) {
  return gOfIso(shiftIso(isoOfG(g), -10));
}
