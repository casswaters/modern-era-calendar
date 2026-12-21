/**
 * MEC unit tests — PDF Section 7 acceptance checks + leap/slot extras.
 * Run: node mec.test.js
 */
import {
  DAY_NAMES, REN, is_leap, slots, mec_year,
  gregorian_to_mec, mec_to_gregorian, format_mec,
  easter_western, nth_weekday, last_weekday, monday_on_or_before,
  gregorian_holidays, holidays_on, format_mec_html, format_mec_parts, format_gregorian,
  jewish_holidays, hebrew_to_gregorian, MARKET_NOTES, market_note, HOLIDAY_ORIGINS, holiday_origin,
  islamic_holidays, ISLAMIC_RANGE, full_moons, is_rest_day, REST_DAY
} from './mec.js';
import {
  HOME_KEY, NO_PLACE, SET_HINT, geocode_url, pick_geocode, parse_home, sky_state_for, READING_V,
  weather_label, open_meteo_url, parse_open_meteo,
  format_place, place_from_bigdatacloud, place_from_nominatim,
  wttr_url, parse_wttr, place_from_wttr,
  nws_code, parse_nws_observation, merge_observation, is_us_point, open_meteo_url as om_url
} from './weather.js';
import {
  is_desert, season_for, format_local_iso_time, format_clock, sun_times, sun_caption_times, solar_position, time_of_day, classify_weather, pick_scene, parse_scene_override, palette, landscapeSvg
} from './scene.js';
import {
  cleanName, cleanInitials, cleanLabel, cleanDate, deriveInitials, profileView, DEFAULTS,
  NAME_KEY, NAME_ASKED_KEY, INITIALS_KEY, WORK_KEY, VENTURE_KEY, BDAY_KEY, PROFILE_KEYS
} from './profile.js';
import { existsSync, readFileSync, statSync } from 'node:fs';

let passed = 0;
let failed = 0;
const results = [];

function assert(name, cond, detail = '') {
  if (cond) {
    passed++;
    results.push({ name, ok: true });
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    results.push({ name, ok: false, detail });
    console.log(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`);
  }
}

function eq(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function checkGreg(name, y, m, d, expect) {
  const rec = gregorian_to_mec(y, m, d);
  const parts = [];
  if (expect.kind) parts.push(['kind', rec.kind, expect.kind]);
  if (expect.mec_year != null) parts.push(['mec_year', rec.mec_year, expect.mec_year]);
  if (expect.mec_month != null) parts.push(['mec_month', rec.mec_month, expect.mec_month]);
  if (expect.mec_day != null) parts.push(['mec_day', rec.mec_day, expect.mec_day]);
  if (expect.day_name != null) parts.push(['day_name', rec.day_name, expect.day_name]);
  if (expect.cycle != null) parts.push(['cycle', rec.cycle, expect.cycle]);
  if (expect.holiday_name != null) parts.push(['holiday_name', rec.holiday_name, expect.holiday_name]);
  if ('cycle' in expect && expect.cycle === null) parts.push(['cycle', rec.cycle, null]);
  if ('day_name' in expect && expect.day_name === null) parts.push(['day_name', rec.day_name, null]);

  const bad = parts.filter(([, a, e]) => a !== e);
  if (bad.length === 0) {
    assert(name, true);
  } else {
    assert(name, false, bad.map(([k, a, e]) => `${k}=${a} (want ${e})`).join('; ') +
      ` | got: ${format_mec(rec)}`);
  }
}

console.log('\n=== Section 7 acceptance checks (2026) ===\n');

checkGreg('Jan 1, 2026 → January 1, Primaday, Cycle 1, Year 250',
  2026, 1, 1, {
    kind: 'regular', mec_year: 250, mec_month: 1, mec_day: 1,
    day_name: 'Primaday', cycle: 1
  });

checkGreg('Jan 31, 2026 → Local Area Network Day, Year 250',
  2026, 1, 31, {
    kind: 'renaissance', mec_year: 250, holiday_name: 'Local Area Network Day',
    cycle: null, day_name: null
  });

checkGreg('Feb 1, 2026 → February 1, Primaday, Cycle 1',
  2026, 2, 1, {
    kind: 'regular', mec_month: 2, mec_day: 1, day_name: 'Primaday', cycle: 1
  });

checkGreg('Mar 1, 2026 → February 29, Noviday, Cycle 3',
  2026, 3, 1, {
    kind: 'regular', mec_month: 2, mec_day: 29, day_name: 'Noviday', cycle: 3
  });

checkGreg('Apr 1, 2026 → March 30, Centiday — day before Global Society Day',
  2026, 4, 1, {
    kind: 'regular', mec_month: 3, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Apr 2, 2026 → Global Society Day, Year 250',
  2026, 4, 2, {
    kind: 'renaissance', holiday_name: 'Global Society Day', mec_year: 250
  });

checkGreg('Jun 1, 2026 → May 30, Centiday',
  2026, 6, 1, {
    kind: 'regular', mec_month: 5, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Jun 2, 2026 → Nature Harmony Day, Year 250',
  2026, 6, 2, {
    kind: 'renaissance', holiday_name: 'Nature Harmony Day', mec_year: 250
  });

checkGreg('Aug 1, 2026 → July 30, Centiday',
  2026, 8, 1, {
    kind: 'regular', mec_month: 7, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Aug 2, 2026 → Tesla Day, Year 250',
  2026, 8, 2, {
    kind: 'renaissance', holiday_name: 'Tesla Day', mec_year: 250
  });

checkGreg('Sep 1, 2026 → August 30, Centiday',
  2026, 9, 1, {
    kind: 'regular', mec_month: 8, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Sep 2, 2026 → Theology Day, Year 250',
  2026, 9, 2, {
    kind: 'renaissance', holiday_name: 'Theology Day', mec_year: 250
  });

checkGreg('Sep 3, 2026 → September 1, Primaday, Cycle 1',
  2026, 9, 3, {
    kind: 'regular', mec_month: 9, mec_day: 1, day_name: 'Primaday', cycle: 1
  });

checkGreg('Dec 31, 2026 → December 30, Centiday, Cycle 3',
  2026, 12, 31, {
    kind: 'regular', mec_month: 12, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Jan 1, 2027 → January 1, Primaday, Year 251 — reset',
  2027, 1, 1, {
    kind: 'regular', mec_year: 251, mec_month: 1, mec_day: 1,
    day_name: 'Primaday', cycle: 1
  });

console.log('\n=== Leap year 2028 extras ===\n');

const s2028 = slots(2028);
const hermes = s2028.find(s => s.name === 'Hermes Trismegistus Day');
assert('2028 inserts Hermes Trismegistus Day after October 30',
  hermes && hermes.month === 10 && hermes.day === 31 && hermes.kind === 'renaissance');

const s2026 = slots(2026);
assert('2026 does NOT include Hermes Trismegistus Day',
  !s2026.some(s => s.name === 'Hermes Trismegistus Day'));

// Section 5 slots(): Mar 1 2028 DOY=61 → Feb 30 Centiday (PDF §7 prose wrongly said Feb 29)
checkGreg('Mar 1, 2028 → February 30 MEC (Section 5 algorithm)',
  2028, 3, 1, {
    kind: 'regular', mec_month: 2, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

checkGreg('Dec 31, 2028 → December 30 MEC',
  2028, 12, 31, {
    kind: 'regular', mec_month: 12, mec_day: 30, day_name: 'Centiday', cycle: 3
  });

// Hermes placement: after Oct 30 in leap year
{
  const list = slots(2028);
  const oct30idx = list.findIndex(s => s.month === 10 && s.day === 30 && s.kind === 'regular');
  const hermesIdx = list.findIndex(s => s.name === 'Hermes Trismegistus Day');
  assert('Hermes is immediately after October 30 in 2028',
    hermesIdx === oct30idx + 1,
    `oct30=${oct30idx} hermes=${hermesIdx}`);
}

console.log('\n=== Slot counts ===\n');

assert('2026 slots length === 365', slots(2026).length === 365, `got ${slots(2026).length}`);
assert('2027 slots length === 365', slots(2027).length === 365, `got ${slots(2027).length}`);
assert('2028 slots length === 366', slots(2028).length === 366, `got ${slots(2028).length}`);
assert('2024 slots length === 366', slots(2024).length === 366, `got ${slots(2024).length}`);
assert('1900 slots length === 365 (not leap)', slots(1900).length === 365);
assert('2000 slots length === 366 (leap)', slots(2000).length === 366);

console.log('\n=== Round-trip & helpers ===\n');

assert('mec_year(2026) === 250', mec_year(2026) === 250);
assert('mec_year(2027) === 251', mec_year(2027) === 251);
assert('mec_year(1776) === 0 (formula Y-1776; epoch narrative Year 1)', mec_year(1776) === 0);
assert('is_leap(2028)', is_leap(2028));
assert('!is_leap(2026)', !is_leap(2026));
assert('!is_leap(1900)', !is_leap(1900));
assert('is_leap(2000)', is_leap(2000));

assert('DAY_NAMES length 10', DAY_NAMES.length === 10);
assert('DAY_NAMES[0] Primaday', DAY_NAMES[0] === 'Primaday');
assert('DAY_NAMES[9] Centiday', DAY_NAMES[9] === 'Centiday');
assert('REST_DAY is Centiday (no new day name)', REST_DAY === 'Centiday' && DAY_NAMES.includes(REST_DAY));
assert('Dec 30 2026 Centiday is rest day', is_rest_day(gregorian_to_mec(2026, 12, 31)));
assert('Primaday is not rest day', !is_rest_day(gregorian_to_mec(2026, 7, 4)));
assert('Renaissance Day is not flagged as rest day', !is_rest_day(gregorian_to_mec(2026, 2, 1)));
assert('REN has 6 holidays', Object.keys(REN).length === 6);

// Round trip: pick several dates
for (const [y, m, d] of [[2026, 1, 1], [2026, 10, 5], [2026, 4, 2], [2028, 10, 31], [2026, 12, 31]]) {
  // For renaissance, mec day is 31
  const rec = gregorian_to_mec(y, m, d);
  const back = mec_to_gregorian(y, rec.mec_month, rec.mec_day);
  assert(`round-trip ${y}-${m}-${d}`,
    back.year === y && back.month === m && back.day === d,
    `got ${back.year}-${back.month}-${back.day}`);
}

// Apr 1 is day before Global Society — confirm Apr 2 is holiday
{
  const gsd = gregorian_to_mec(2026, 4, 2);
  assert('Apr 2 is Global Society Day', gsd.holiday_name === 'Global Society Day');
}

console.log('\n=== Gregorian holidays (computed) ===\n');

{
  const e = easter_western(2026);
  assert('Easter 2026 = April 5', e.month === 4 && e.day === 5, JSON.stringify(e));
}
{
  const e = easter_western(2025);
  assert('Easter 2025 = April 20', e.month === 4 && e.day === 20, JSON.stringify(e));
}
{
  const e = easter_western(2024);
  assert('Easter 2024 = March 31', e.month === 3 && e.day === 31, JSON.stringify(e));
}

assert('Thanksgiving 2026 = Nov 26',
  nth_weekday(2026, 11, 4, 4) === 26, String(nth_weekday(2026, 11, 4, 4)));
assert('MLK 2026 = Jan 19',
  nth_weekday(2026, 1, 1, 3) === 19, String(nth_weekday(2026, 1, 1, 3)));
assert('Memorial Day 2026 = May 25',
  last_weekday(2026, 5, 1) === 25, String(last_weekday(2026, 5, 1)));
assert('Labor Day 2026 = Sep 7',
  nth_weekday(2026, 9, 1, 1) === 7, String(nth_weekday(2026, 9, 1, 1)));
assert('Mother\'s Day 2026 = May 10',
  nth_weekday(2026, 5, 0, 2) === 10, String(nth_weekday(2026, 5, 0, 2)));
assert('Father\'s Day 2026 = Jun 21',
  nth_weekday(2026, 6, 0, 3) === 21, String(nth_weekday(2026, 6, 0, 3)));
assert('Presidents\' Day 2026 = Feb 16',
  nth_weekday(2026, 2, 1, 3) === 16, String(nth_weekday(2026, 2, 1, 3)));

{
  const h = holidays_on(2026, 10, 31);
  assert('Halloween 2026 Oct 31', h.some(x => x.id === 'halloween'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 11, 26);
  assert('Thanksgiving 2026 on Nov 26', h.some(x => x.id === 'thanksgiving'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 4, 5);
  assert('Easter 2026 on Apr 5', h.some(x => x.id === 'easter'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 12, 26);
  assert('Boxing Day 2026 Dec 26', h.some(x => x.id === 'boxing_day'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 5, 5);
  assert('Cinco de Mayo 2026 May 5', h.some(x => x.id === 'cinco_de_mayo'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 1, 6);
  assert('Epiphany 2026 Jan 6', h.some(x => x.id === 'epiphany'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 3, 8);
  assert("Women's Day 2026 Mar 8", h.some(x => x.id === 'womens_day'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 7, 1);
  assert('Canada Day 2026 Jul 1', h.some(x => x.id === 'canada_day'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 9, 16);
  assert('Mexican Independence 2026 Sep 16', h.some(x => x.id === 'mexico_independence'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 11, 1);
  assert('Día de los Muertos 2026 Nov 1', h.some(x => x.id === 'muertos_1'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 11, 11);
  assert('Veterans/Remembrance 2026 Nov 11', h.some(x => x.id === 'veterans'), JSON.stringify(h));
}
{
  assert('Early May Bank Holiday 2026 = May 4',
    nth_weekday(2026, 5, 1, 1) === 4, String(nth_weekday(2026, 5, 1, 1)));
  assert('Victoria Day 2026 = May 18',
    monday_on_or_before(2026, 5, 24) === 18, String(monday_on_or_before(2026, 5, 24)));
  assert('Summer Bank Holiday 2026 = Aug 31',
    last_weekday(2026, 8, 1) === 31, String(last_weekday(2026, 8, 1)));
  assert('Canadian Thanksgiving 2026 = Oct 12',
    nth_weekday(2026, 10, 1, 2) === 12, String(nth_weekday(2026, 10, 1, 2)));
}
{
  const h = holidays_on(2026, 4, 3);
  assert('Good Friday 2026 Apr 3', h.some(x => x.id === 'good_friday'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 4, 6);
  assert('Easter Monday 2026 Apr 6', h.some(x => x.id === 'easter_monday'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 2, 18);
  assert('Ash Wednesday 2026 Feb 18', h.some(x => x.id === 'ash_wednesday'), JSON.stringify(h));
}
{
  // Jewish 2026
  const rh = hebrew_to_gregorian(5787, 7, 1);
  assert('Rosh Hashanah 2026 = Sep 12', rh.month === 9 && rh.day === 12, JSON.stringify(rh));
  const h = holidays_on(2026, 9, 12);
  assert('Rosh Hashanah marked 2026', h.some(x => x.id === 'rosh_hashanah'), JSON.stringify(h));
  const yk = holidays_on(2026, 9, 21);
  assert('Yom Kippur 2026 Sep 21', yk.some(x => x.id === 'yom_kippur'), JSON.stringify(yk));
  const pesach = holidays_on(2026, 4, 2);
  assert('Passover 2026 Apr 2', pesach.some(x => x.id === 'passover'), JSON.stringify(pesach));
  const han = holidays_on(2026, 12, 5);
  assert('Hanukkah 2026 Dec 5', han.some(x => x.id === 'hanukkah'), JSON.stringify(han));
  assert('jewish_holidays(2026) has 14', jewish_holidays(2026).length === 14,
    String(jewish_holidays(2026).length));
}
function hasOn(y, m, d, id) {
  return holidays_on(y, m, d).some(x => x.id === id);
}
{
  // Expanded Jewish set (Israeli calendar; cross-checked against Hebcal i=on)
  const cases2026 = [
    ['purim', 3, 3], ['erev_passover', 4, 1], ['passover', 4, 2], ['passover_last', 4, 8],
    ['shavuot', 5, 22], ['tisha_bav', 7, 23], ['erev_rosh_hashanah', 9, 11],
    ['rosh_hashanah', 9, 12], ['rosh_hashanah_2', 9, 13], ['erev_yom_kippur', 9, 20],
    ['yom_kippur', 9, 21], ['sukkot', 9, 26], ['simchat_torah', 10, 3], ['hanukkah', 12, 5]
  ];
  for (const [id, m, d] of cases2026) {
    assert(`2026 ${id} = ${m}/${d}`, hasOn(2026, m, d, id), JSON.stringify(holidays_on(2026, m, d)));
  }
  // 2027 is a Hebrew leap year (5787): Purim in Adar II
  const cases2027 = [
    ['purim', 3, 23], ['erev_passover', 4, 21], ['passover', 4, 22], ['passover_last', 4, 28],
    ['shavuot', 6, 11], ['tisha_bav', 8, 12], ['erev_rosh_hashanah', 10, 1],
    ['rosh_hashanah', 10, 2], ['rosh_hashanah_2', 10, 3], ['erev_yom_kippur', 10, 10],
    ['yom_kippur', 10, 11], ['sukkot', 10, 16], ['simchat_torah', 10, 23], ['hanukkah', 12, 25]
  ];
  for (const [id, m, d] of cases2027) {
    assert(`2027 ${id} = ${m}/${d}`, hasOn(2027, m, d, id), JSON.stringify(holidays_on(2027, m, d)));
  }
  // Tisha B'Av postponed from Shabbat: 9 Av 5785 = Sat Aug 2, 2025 -> observed Sun Aug 3
  assert('Tisha B\'Av 2025 postponed to Sun Aug 3', hasOn(2025, 8, 3, 'tisha_bav'),
    JSON.stringify(jewish_holidays(2025).find(h => h.id === 'tisha_bav')));
  assert('Jewish market notes say US banks open',
    ['passover', 'shavuot', 'rosh_hashanah_2', 'sukkot', 'simchat_torah'].every(
      id => /Banks open in the US; closed in Israel/.test(MARKET_NOTES[id])));
}


console.log('\n=== Full moons (USNO reference, Mountain Time) ===\n');
{
  // USNO Astronomical Applications moon phases API, UTC instants converted to MT
  const ref = [
    [2026, 10, 25, 22, 12, 'USNO 2026-10-26 04:12 UTC'],
    [2026, 11, 24, 7, 53, 'USNO 2026-11-24 14:53 UTC'],
    [2026, 12, 23, 18, 28, 'USNO 2026-12-24 01:28 UTC'],
    [2025, 1, 13, 15, 27, 'USNO 2025-01-13 22:27 UTC'],
    [2024, 12, 15, 2, 2, 'USNO 2024-12-15 09:02 UTC']
  ];
  for (const [y, m, d, hh, mm, src] of ref) {
    const fm = full_moons(y).find(f => f.month === m && f.day === d);
    let ok = false, got = fm ? fm.time : 'none';
    if (fm) {
      const [, h, mi, ap] = fm.time.match(/(\d+):(\d+) (AM|PM)/);
      const mins = (+h % 12 + (ap === 'PM' ? 12 : 0)) * 60 + +mi;
      ok = Math.abs(mins - (hh * 60 + mm)) <= 5;
    }
    assert(`full moon ${y}-${m}-${d} MT within 5 min (${src})`, ok, got);
  }
  assert('2026 has 12 or 13 full moons', [12, 13].includes(full_moons(2026).length), full_moons(2026).length);
  const h = holidays_on(2026, 10, 25).find(x => x.id === 'full_moon');
  assert('holidays_on shows full moon Oct 25 2026', h && /^Full moon, 10:1\d PM MT$/.test(h.name), h && h.name);
  assert('no full moon marker Oct 26 2026', !holidays_on(2026, 10, 26).some(x => x.id === 'full_moon'));
}

console.log('\n=== Islamic Eids (Umm al-Qura table) ===\n');
{
  assert('ISLAMIC_RANGE 2024-2037', ISLAMIC_RANGE.from === 2024 && ISLAMIC_RANGE.to === 2037);
  // Saudi Supreme Court announcements
  assert('Eid al-Fitr 2024 Apr 10', hasOn(2024, 4, 10, 'eid_al_fitr'));
  assert('Eid al-Adha 2024 Jun 16', hasOn(2024, 6, 16, 'eid_al_adha'));
  assert('Eid al-Fitr 2025 Mar 30', hasOn(2025, 3, 30, 'eid_al_fitr'));
  assert('Eid al-Adha 2025 Jun 6', hasOn(2025, 6, 6, 'eid_al_adha'));
  assert('Eid al-Fitr 2026 Mar 20', hasOn(2026, 3, 20, 'eid_al_fitr'));
  assert('Eid al-Adha 2026 May 27', hasOn(2026, 5, 27, 'eid_al_adha'));
  // Umm al-Qura table
  assert('Eid al-Fitr 2027 Mar 9', hasOn(2027, 3, 9, 'eid_al_fitr'));
  assert('Eid al-Adha 2027 May 16', hasOn(2027, 5, 16, 'eid_al_adha'));
  const f33 = islamic_holidays(2033).filter(h => h.id === 'eid_al_fitr');
  assert('2033 has two Eid al-Fitr (Jan 2, Dec 23)',
    f33.length === 2 && f33[0].month === 1 && f33[0].day === 2 && f33[1].month === 12 && f33[1].day === 23,
    JSON.stringify(f33));
  assert('Eid al-Adha 2037 Jan 26', hasOn(2037, 1, 26, 'eid_al_adha'));
  for (let y = ISLAMIC_RANGE.from; y <= ISLAMIC_RANGE.to; y++) {
    const ids = islamic_holidays(y).map(h => h.id);
    if (!ids.includes('eid_al_fitr') || !ids.includes('eid_al_adha')) {
      assert(`${y} has both Eids`, false, ids.join(','));
    }
  }
  assert('every year in range has both Eids', true);
  assert('2023 has no invented Eid', islamic_holidays(2023).length === 0);
  assert('2038 has no invented Eid', islamic_holidays(2038).length === 0);
  assert('Eid notes: open US/UK, closed Saudi/UAE',
    /Banks open in the US and UK; closed in Saudi Arabia, UAE/.test(MARKET_NOTES.eid_al_fitr) &&
    MARKET_NOTES.eid_al_adha === MARKET_NOTES.eid_al_fitr, MARKET_NOTES.eid_al_fitr);
  const eid = holidays_on(2026, 3, 20).find(h => h.id === 'eid_al_fitr');
  assert('holidays_on attaches Eid market note', eid && eid.market === MARKET_NOTES.eid_al_fitr);
}
{
  const h = holidays_on(2026, 2, 17);
  assert('Chinese New Year 2026 Feb 17', h.some(x => x.id === 'chinese_new_year'), JSON.stringify(h));
}
{
  const h = holidays_on(2026, 11, 8);
  assert('Diwali 2026 Nov 8', h.some(x => x.id === 'diwali'), JSON.stringify(h));
}
{
  const all = gregorian_holidays(2026);
  assert('2026 has many major holidays (>= 40)', all.length >= 40, String(all.length));
  const ids = new Set(all.map(h => h.id));
  assert('2026 includes boxing_day and cinco_de_mayo',
    ids.has('boxing_day') && ids.has('cinco_de_mayo'));
  // Halloween maps onto an MEC October slot
  const rec = gregorian_to_mec(2026, 10, 31);
  assert('Halloween 2026 falls in MEC October', rec.mec_month === 10,
    `mec_month=${rec.mec_month} day=${rec.mec_day}`);
}
{
  const all27 = gregorian_holidays(2027);
  assert('2027 holidays recomputed (not hard-coded 2026)', all27.length >= 40, String(all27.length));
  assert('Thanksgiving 2027 = Nov 25',
    nth_weekday(2027, 11, 4, 4) === 25);
  assert('Easter 2027 = Mar 28', (() => {
    const e = easter_western(2027);
    return e.month === 3 && e.day === 28;
  })(), JSON.stringify(easter_western(2027)));
  // Outside lookup range — CNY/Diwali simply absent, not wrong
  const far = gregorian_holidays(2040);
  assert('2040 has no invented Chinese New Year',
    !far.some(h => h.id === 'chinese_new_year'));
  assert('2040 has no invented Diwali',
    !far.some(h => h.id === 'diwali'));
}


console.log('\n=== Market notes (holiday metadata) ===\n');

{
  assert('MARKET_NOTES covers Halloween', !!MARKET_NOTES.halloween);
  assert('MARKET_NOTES covers Christmas', !!MARKET_NOTES.christmas);
  assert('MARKET_NOTES covers UN Day', !!MARKET_NOTES.un_day);
  assert('UN Day note is Banks open',
    MARKET_NOTES.un_day === 'Banks open', MARKET_NOTES.un_day);
  assert('Halloween note is Banks open',
    MARKET_NOTES.halloween === 'Banks open', MARKET_NOTES.halloween);
  assert('Christmas note closed US and UK',
    /Banks closed in the US, UK, Canada, and Mexico/.test(MARKET_NOTES.christmas), MARKET_NOTES.christmas);
  assert('Boxing Day notes UK and Canada closed',
    /Banks closed in the UK and Canada/.test(MARKET_NOTES.boxing_day),
    MARKET_NOTES.boxing_day);
  assert('Christmas Eve notes early close',
    /early close in the US/.test(MARKET_NOTES.xmas_eve), MARKET_NOTES.xmas_eve);
  assert('Chinese New Year notes China/HK closed',
    /China|Hong Kong/i.test(MARKET_NOTES.chinese_new_year), MARKET_NOTES.chinese_new_year);
  assert('Diwali notes India',
    /India/i.test(MARKET_NOTES.diwali), MARKET_NOTES.diwali);
  assert('no typical-pattern phrasing in notes',
    !Object.values(MARKET_NOTES).some(n => /typical|usually open as normal|trading advice/i.test(n)));
  assert('market_note(halloween) matches map',
    market_note('halloween') === MARKET_NOTES.halloween);
  assert('market_note(unknown) is null', market_note('not_a_holiday') === null);

  const hall = holidays_on(2026, 10, 31).find(h => h.id === 'halloween');
  assert('holidays_on attaches market for Halloween',
    hall && hall.market === MARKET_NOTES.halloween,
    hall ? JSON.stringify(hall.market) : 'missing');
  const xmas = holidays_on(2026, 12, 25).find(h => h.id === 'christmas');
  assert('holidays_on attaches market for Christmas',
    xmas && xmas.market === MARKET_NOTES.christmas);

  const all = gregorian_holidays(2026);
  const missing = all.filter(h => !h.market);
  assert('every 2026 holiday has a market note',
    missing.length === 0,
    missing.map(h => h.id).join(', '));
  const missing27 = gregorian_holidays(2027).concat(gregorian_holidays(2033)).filter(h => !h.market);
  assert('every 2027/2033 holiday has a market note', missing27.length === 0,
    missing27.map(h => h.id).join(', '));
  const ids = Object.keys(MARKET_NOTES);
  assert('MARKET_NOTES has 40+ entries', ids.length >= 40, String(ids.length));
}

console.log('\n=== format_mec wrap parts ===\n');
{
  const rec = gregorian_to_mec(2026, 10, 3);
  const parts = format_mec_parts(rec);
  assert('format_mec_parts line1 has middot weekday',
    parts.line1.includes('·') && parts.line1.includes(rec.day_name), parts.line1);
  assert('format_mec_parts line2 has Cycle and Year',
    /Cycle \d+ · Year \d+/.test(parts.line2), parts.line2);
  const html = format_mec_html(rec);
  assert('format_mec_html has mec-line1 and mec-line2',
    html.includes('mec-line1') && html.includes('mec-line2'), html);
  assert('format_mec plain uses middots',
    format_mec(rec).includes('·') && !format_mec(rec).includes(','), format_mec(rec));
}

console.log('\n=== format_gregorian weekday ===\n');
{
  assert('format_gregorian includes weekday',
    format_gregorian(2026, 10, 5) === 'Monday, October 5, 2026',
    format_gregorian(2026, 10, 5));
}


console.log('\n=== holiday origins ===\n');
{
  assert('Yom Kippur origin Jewish', holiday_origin('yom_kippur') === 'Jewish');
  assert('Christmas origin Christian', holiday_origin('christmas') === 'Christian');
  assert('Eid origin Islamic', holiday_origin('eid_al_fitr') === 'Islamic');
  assert('MLK origin US civil', holiday_origin('mlk') === 'US civil');
  const yk = holidays_on(2026, 9, 21).find(h => h.id === 'yom_kippur');
  assert('holidays_on attaches origin', yk && yk.origin === 'Jewish', yk && yk.origin);
  const missing = Object.keys(HOLIDAY_ORIGINS).filter(id => !MARKET_NOTES[id]);
  // origins may be subset; check every 2026 holiday has origin
  const noOrigin = gregorian_holidays(2026).filter(h => !h.origin);
  assert('every 2026 holiday has origin', noOrigin.length === 0, noOrigin.map(h => h.id).join(','));
}

console.log('\n=== local sky (weather helpers) ===\n');
{
  {
    const wsrc = readFileSync(new URL('./weather.js', import.meta.url), 'utf8');
    assert('v42: no built-in weather place in served code (no St. George name or coordinates)', !/George|37\.0965|113\.5684|FALLBACK_PLACE/.test(wsrc + readFileSync(new URL('./index.html', import.meta.url), 'utf8') + readFileSync(new URL('./scene.js', import.meta.url), 'utf8')));
    const none = sky_state_for(null, null);
    assert('no device location, no home: source none, no coords, no weather', none.source === 'none' && none.lat === null && none.lon === null && none.weather === null);
    const oldDefault = { place: 'Old default', lat: 37.0965, lon: -113.5684, source: 'fallback', weather: { tempF: 80 }, fetchedAt: 1 };
    assert('pre-v42 cache of the old built-in default is dropped (no stale weather shown)', sky_state_for(oldDefault, null).source === 'none' && sky_state_for(oldDefault, null).weather === null);
    const home = parse_home(JSON.stringify({ q: 'Denver', name: 'Denver, CO', lat: 39.7392, lon: -104.9847 }));
    const hs = sky_state_for(oldDefault, home);
    assert('home location from Profile is used when the device location is not shared', hs.source === 'home' && hs.place === 'Denver, CO' && hs.lat === 39.7392 && hs.weather === null);
    assert('a cached reading for the same home place is kept', sky_state_for({ source: 'home', lat: 39.7392, lon: -104.9847, weather: { tempF: 61, v: READING_V }, fetchedAt: 5 }, home).weather.tempF === 61);
    const dev = { place: 'Here', lat: 40, lon: -105, source: 'device', weather: { tempF: 55, v: READING_V } };
    assert('a shared device location wins over the home location', sky_state_for(dev, home) === dev);
    assert('parse_home rejects junk and out-of-range coordinates', parse_home('nope') === null && parse_home({ lat: 120, lon: 0 }) === null && parse_home(null) === null);
    assert('home key lives with the profile keys', HOME_KEY === 'mec-log-home');
    assert('no-place copy', NO_PLACE === 'No location set' && SET_HINT === 'Set a location for local weather');
    assert('geocode URL: Open-Meteo place search, no key', geocode_url('Denver') === 'https://geocoding-api.open-meteo.com/v1/search?name=Denver&count=10&language=en&format=json');
    const gj = { results: [
      { name: 'Portland', latitude: 45.52345, longitude: -122.67621, feature_code: 'PPLA2', country_code: 'US', country: 'United States', admin1: 'Oregon', population: 652503 },
      { name: 'Portland', latitude: 43.66147, longitude: -70.25533, feature_code: 'PPLA2', country_code: 'US', country: 'United States', admin1: 'Maine', population: 66881 },
      { name: 'Portland Park', latitude: 45.5, longitude: -122.6, feature_code: 'PRK', country_code: 'US', country: 'United States', admin1: 'Oregon', population: 0 }
    ] };
    assert('geocode: biggest populated place by default', pick_geocode(gj, 'Portland').name === 'Portland, OR');
    assert('geocode: state name qualifier', pick_geocode(gj, 'Portland, Maine').name === 'Portland, ME' && pick_geocode(gj, 'Portland, Maine').lat === 43.6615);
    assert('geocode: state abbreviation qualifier', pick_geocode(gj, 'portland, me').name === 'Portland, ME');
    assert('geocode: unmatched qualifier or no results → null (never a guess)', pick_geocode(gj, 'Portland, Texas') === null && pick_geocode({}, 'x') === null && pick_geocode({ results: [] }, 'x') === null);
  }
  const url = open_meteo_url(37.0965, -113.5684);
  assert('Open-Meteo URL uses Fahrenheit', url.includes('temperature_unit=fahrenheit'), url);
  assert('Open-Meteo URL has lat/lon', url.includes('latitude=37.0965') && url.includes('longitude=-113.5684'), url);
  assert('Open-Meteo host', url.startsWith('https://api.open-meteo.com/v1/forecast?'));
  assert('WMO 0 day = Clear sun', eq(weather_label(0, true), { label: 'Clear', icon: '☀️' }));
  assert('WMO 0 night = moon', weather_label(0, false).icon === '🌙');
  assert('WMO 95 thunderstorm', weather_label(95).label === 'Thunderstorm');
  assert('WMO unknown graceful', weather_label(1234).label === 'Weather');
  const r = parse_open_meteo({
    current: { temperature_2m: 78.4, apparent_temperature: 76.1, weather_code: 2, is_day: 1 },
    daily: { temperature_2m_max: [84.6], temperature_2m_min: [58.2] }
  });
  assert('parse temp rounds', r.tempF === 78 && r.hiF === 85 && r.loF === 58, JSON.stringify(r));
  assert('parse label', r.label === 'Partly cloudy' && r.icon === '⛅');
  let threw = false; try { parse_open_meteo({}); } catch { threw = true; }
  assert('parse rejects empty payload', threw);
  assert('US place abbreviates state', format_place({ city: 'St. George', region: 'Utah', countryCode: 'US' }) === 'St. George, UT');
  assert('UK place uses region', format_place({ city: 'York', region: 'England', country: 'United Kingdom', countryCode: 'GB' }) === 'York, England');
  assert('BigDataCloud mapping', place_from_bigdatacloud({ city: 'Hurricane', principalSubdivision: 'Utah', countryName: 'United States of America', countryCode: 'US' }) === 'Hurricane, UT');
  assert('BigDataCloud locality fallback', place_from_bigdatacloud({ city: '', locality: 'Ivins', principalSubdivision: 'Utah', countryCode: 'US' }) === 'Ivins, UT');
  const wj = {
    current_condition: [{ temp_F: '82', FeelsLikeF: '79', weatherCode: '113', weatherDesc: [{ value: 'Sunny' }] }],
    weather: [{ maxtempF: '86', mintempF: '57' }],
    nearest_area: [{ areaName: [{ value: 'Saint George' }], region: [{ value: 'Utah' }], country: [{ value: 'United States of America' }] }]
  };
  const wr = parse_wttr(wj, 12);
  assert('wttr fallback parse', wr.tempF === 82 && wr.hiF === 86 && wr.loF === 57 && wr.label === 'Sunny' && wr.icon === '☀️', JSON.stringify(wr));
  assert('wttr night sunny → Clear moon', parse_wttr(wj, 23).label === 'Clear' && parse_wttr(wj, 23).icon === '🌙');
  assert('wttr place → St. George, UT', place_from_wttr(wj) === 'St. George, UT', place_from_wttr(wj));
  assert('wttr URL', wttr_url(37.0965, -113.5684) === 'https://wttr.in/37.0965,-113.5684?format=j1');
  assert('Nominatim mapping', place_from_nominatim({ address: { town: 'Springdale', state: 'Utah', country_code: 'us' } }) === 'Springdale, UT');
}

console.log('\n=== ambient weather scene ===\n');
{
  assert('St. George is desert terrain', is_desert(37.0965, -113.5684));
  assert('Denver is not desert terrain', !is_desert(39.74, -104.99));
  assert('London is not desert terrain', !is_desert(51.5, -0.12));
  assert('Oct = fall (N)', season_for(new Date(2026, 9, 5), 37) === 'fall');
  assert('Oct = spring (S)', season_for(new Date(2026, 9, 5), -33) === 'spring');
  assert('Jan = winter, Jul = summer, Apr = spring', season_for(new Date(2026, 0, 10)) === 'winter' && season_for(new Date(2026, 6, 10)) === 'summer' && season_for(new Date(2026, 3, 10)) === 'spring');
  // St. George solar noon ~13:30 MDT (19:30 UTC) on Oct 5 → elevation ≈ 48°
  const noon = solar_position(new Date(Date.UTC(2026, 9, 5, 19, 30)), 37.0965, -113.5684);
  assert('solar noon elevation ≈ 48°', Math.abs(noon.elevation - 48) < 2, noon.elevation.toFixed(1));
  const midnight = solar_position(new Date(Date.UTC(2026, 9, 6, 7, 30)), 37.0965, -113.5684);
  assert('midnight sun below horizon', midnight.elevation < -30, midnight.elevation.toFixed(1));
  const sunset = solar_position(new Date(Date.UTC(2026, 9, 6, 1, 12)), 37.0965, -113.5684); // 7:12 PM MDT
  assert('sunset elevation ≈ 0° → dusk', Math.abs(sunset.elevation) < 2.5 && time_of_day(sunset.elevation) === 'dusk', sunset.elevation.toFixed(1));
  assert('time_of_day buckets', time_of_day(30) === 'day' && time_of_day(3) === 'dusk' && time_of_day(-20) === 'night');
  assert('WMO 0 → clear', classify_weather({ code: 0 }).sky === 'clear');
  assert('WMO 63 → rain', classify_weather({ code: 63 }).precip === 'rain');
  assert('WMO 75 → heavy snow', classify_weather({ code: 75 }).precip === 'snow' && classify_weather({ code: 75 }).heavy);
  assert('WMO 95 → storm', classify_weather({ code: 95 }).precip === 'storm');
  assert('WMO 45 → fog', classify_weather({ code: 45, cloud: 100 }).sky === 'fog');
  assert('wttr 113 → clear', classify_weather({ code: 113, cloud: 3 }).sky === 'clear');
  assert('wttr 296 → drizzle', classify_weather({ code: 296 }).precip === 'drizzle');
  assert('wttr 338 → heavy snow', classify_weather({ code: 338 }).precip === 'snow');
  assert('wttr 389 → storm', classify_weather({ code: 389 }).precip === 'storm');
  assert('cloud cover refines dry sky', classify_weather({ code: 1, cloud: 85 }).sky === 'overcast' && classify_weather({ code: 3, cloud: 10 }).sky === 'clear');
  const sg = { tempF: 82, code: 113, cloud: 3, windMph: 2, isDay: true };
  const day = pick_scene({ weather: sg, lat: 37.0965, lon: -113.5684, date: new Date(Date.UTC(2026, 9, 5, 19, 0)) });
  assert('St. George Oct afternoon → summery desert fall, clear, day', day.terrain === 'desert' && day.season === 'fall' && day.sky === 'clear' && day.time === 'day' && day.warm, day.key);
  assert('St. George 82°F clear → heat shimmer + dust', day.heat && day.particles === 'dust', day.key);
  assert('label reads summery desert fall', /^Summery desert fall · clear/.test(day.label), day.label);
  const night = pick_scene({ weather: { ...sg, tempF: 64, isDay: false }, lat: 37.0965, lon: -113.5684, date: new Date(Date.UTC(2026, 9, 6, 7, 0)) });
  assert('St. George midnight → desert night, no shimmer', night.time === 'night' && !night.heat && night.terrain === 'desert', night.key);
  const rain = pick_scene({ weather: { tempF: 61, code: 63, cloud: 100, windMph: 9 }, lat: 37.0965, lon: -113.5684, date: new Date(Date.UTC(2026, 9, 5, 19, 0)) });
  assert('rain reading → rain particles, overcast', rain.precip === 'rain' && rain.particles === 'rain' && rain.sky === 'overcast');
  const storm = pick_scene({ weather: { tempF: 70, code: 95 }, lat: 37.1, lon: -113.6, date: new Date(Date.UTC(2026, 7, 5, 22, 0)) });
  assert('storm reading → lightning', storm.lightning && storm.particles === 'rain');
  const nyc = pick_scene({ weather: { tempF: 58, code: 2, cloud: 50 }, lat: 40.71, lon: -74.0, date: new Date(Date.UTC(2026, 9, 5, 17, 0)) });
  assert('non-desert location → meadow fall, leaves', nyc.terrain === 'meadow' && nyc.particles === 'leaves', nyc.key);
  const sgNoWx = pick_scene({ weather: null, lat: 37.0965, lon: -113.5684, date: new Date(Date.UTC(2026, 9, 5, 19, 0)) });
  assert('St. George before first reading → desert fall, season-only', sgNoWx.terrain === 'desert' && !sgNoWx.located && sgNoWx.season === 'fall' && sgNoWx.precip === 'none', sgNoWx.key);
  const gen = (m, h = 12) => pick_scene({ weather: null, date: new Date(2026, m, 12, h) });
  assert('v42 no location → earth vista, nothing local implied', [0, 3, 6, 9].every((m) => { const v = gen(m); return v.terrain === 'vista' && !v.located && !v.hasPlace && v.precip === 'none' && v.particles === 'none' && v.tempF === null && !v.heat; }));
  assert('earth vista ignores any weather reading without a place', pick_scene({ weather: { tempF: 99, code: 95 }, date: new Date(2026, 9, 12, 12) }).terrain === 'vista' && !pick_scene({ weather: { tempF: 99, code: 95 }, date: new Date(2026, 9, 12, 12) }).lightning);
  // v44: the no-location vista is time-neutral. Same scene and same SVG whatever the clock or time zone.
  const zoned = (iso, offsetMin) => { const d = new Date(iso); d.getTimezoneOffset = () => offsetMin; return d; };
  const clocks = [zoned('2026-10-07T12:00:00Z', 360), zoned('2026-10-07T23:55:00Z', 360), zoned('2026-01-15T03:10:00Z', -540), zoned('2026-06-21T18:30:00Z', 0), zoned('2026-12-21T09:00:00Z', 300), new Date(2031, 2, 3, 6, 45)];
  const vs = clocks.map((date) => pick_scene({ weather: null, lat: null, lon: null, date }));
  const svgs = vs.map((v) => landscapeSvg(700, v, palette(v), false));
  const tzWas = process.env.TZ; process.env.TZ = 'Asia/Tokyo';
  const vTokyo = pick_scene({ weather: null, date: new Date() }); const svgTokyo = landscapeSvg(700, vTokyo, palette(vTokyo), false);
  process.env.TZ = 'America/Denver';
  const vDen = pick_scene({ weather: null, date: new Date() }); const svgDen = landscapeSvg(700, vDen, palette(vDen), false);
  if (tzWas === undefined) delete process.env.TZ; else process.env.TZ = tzWas;
  assert('no-location scene is identical regardless of clock or time zone (scene object and SVG)', vs.every((v) => JSON.stringify(v) === JSON.stringify(vs[0])) && svgs.every((x) => x === svgs[0]) && JSON.stringify(vTokyo) === JSON.stringify(vs[0]) && JSON.stringify(vDen) === JSON.stringify(vs[0]) && svgTokyo === svgs[0] && svgDen === svgs[0]);
  const v0 = vs[0];
  assert('no-location vista carries no time, season or sun: label "Earth vista", time neutral', v0.label === 'Earth vista' && v0.time === 'neutral' && v0.season === null && v0.key === 'vista' && v0.sun.elevation === 0 && v0.sun.hourAngle === 0 && !/golden|twilight|day|night|dusk|dawn|morning|evening|noon/i.test(v0.label));
  assert('time overrides do not add a time to the no-location vista', ['day', 'dusk', 'night'].every((t) => JSON.stringify(pick_scene({ weather: null, override: parse_scene_override(t) })) === JSON.stringify(v0)));
  assert('vista SVG has no sun, moon or city lights', !/vs-glow|#fffaf0|#ffe2b0|#f2ecd8|vs-term/.test(svgs[0]) && /sc-orbit/.test(svgs[0]));
  assert('vista palette is valid hex', (() => { const p = palette(v0); return [p.top, p.sky, p.hor, p.ocean, p.limb].every((c) => /^#[0-9a-f]{6}$/.test(c)); })());
  const den = pick_scene({ weather: null, lat: 39.74, lon: -104.98, date: new Date(Date.UTC(2026, 9, 8, 4, 0)) });
  const denDay = pick_scene({ weather: null, lat: 39.74, lon: -104.98, date: new Date(Date.UTC(2026, 9, 7, 19, 0)) });
  assert('once a place is set, real time of day returns (Denver night vs day)', den.terrain === 'meadow' && den.time === 'night' && denDay.time === 'day' && /night/.test(den.label), den.label + ' | ' + denDay.label);
  assert('override "vista" previews the earth vista even with a place', pick_scene({ weather: { tempF: 70, code: 0 }, lat: 40, lon: -105, override: parse_scene_override('vista') }).terrain === 'vista');
  assert('override parse', JSON.stringify(parse_scene_override('desert-rain-night')) === JSON.stringify({ terrain: 'desert', precip: 'rain', time: 'night' }));
  const ov = pick_scene({ weather: sg, lat: 37.0965, lon: -113.5684, date: new Date(Date.UTC(2026, 9, 5, 19, 0)), override: parse_scene_override('snow') });
  assert('override snow applies', ov.precip === 'snow' && ov.particles === 'snow' && ov.sky === 'overcast');
  const P = palette(day);
  assert('palette yields hex colours', [P.top, P.sky, P.hor, P.far, P.mid, P.ground].every((c) => /^#[0-9a-f]{6}$/.test(c)), JSON.stringify(P));
  const keys = ['desert', 'meadow'].flatMap((t) => ['spring', 'summer', 'fall', 'winter'].flatMap((se) => ['clear', 'partly', 'overcast', 'fog'].flatMap((sk) => ['day', 'dusk', 'night'].map((ti) => palette({ terrain: t, season: se, sky: sk, precip: 'none', time: ti, warm: false, cold: false })))));
  assert('every palette combo valid', keys.every((p) => /^#[0-9a-f]{6}$/.test(p.far) && /^#[0-9a-f]{6}$/.test(p.top)));
}

{
  console.log('\n--- sunrise / sunset ---');
  assert('fmt morning', format_local_iso_time('2026-10-05T07:16') === '7:16 AM');
  assert('fmt evening', format_local_iso_time('2026-10-05T18:58') === '6:58 PM');
  assert('fmt midnight/noon', format_local_iso_time('2026-10-05T00:05') === '12:05 AM' && format_local_iso_time('2026-10-05T12:00') === '12:00 PM');
  assert('fmt bad → null', format_local_iso_time(null) === null && format_local_iso_time('nope') === null);
  assert('format_clock', format_clock(new Date(2026, 9, 5, 19, 4)) === '7:04 PM');
  const om = parse_open_meteo({ current: { temperature_2m: 70, weather_code: 0, is_day: 1 }, daily: { sunrise: ['2026-10-05T07:16'], sunset: ['2026-10-05T18:56'] } });
  assert('open-meteo parses sun', om.sunrise === '2026-10-05T07:16' && om.sunset === '2026-10-05T18:56');
  assert('open-meteo url asks sun', /sunrise%2Csunset/.test(open_meteo_url(37, -113)));
  const sc = sun_caption_times({ lat: 37, lon: -113, weather: om });
  assert('caption prefers open-meteo', sc.rise === '7:16 AM' && sc.set === '6:56 PM', JSON.stringify(sc));
  const st = sun_times(new Date(2026, 9, 5, 12), 37.0965, -113.5684);
  const utcMin = (d) => d.getUTCHours() * 60 + d.getUTCMinutes();
  const rise = utcMin(st.sunrise), set = (utcMin(st.sunset) + 1440) % 1440 + (utcMin(st.sunset) < 600 ? 1440 : 0);
  assert('St. George sunrise ≈ 7:33 AM MDT (Open-Meteo ref, 13:33Z)', Math.abs(rise - (13 * 60 + 33)) <= 10, st.sunrise.toISOString());
  assert('St. George sunset ≈ 7:11 PM MDT (Open-Meteo ref, 01:11Z)', Math.abs(set - (25 * 60 + 11)) <= 10, st.sunset.toISOString());
  assert('polar night → null', sun_times(new Date(2026, 11, 21, 12), 80, 0) === null);
  assert('no coords, no reading → null', sun_caption_times({}) === null);
}


{
  console.log('\n--- Captain\'s Log identity ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const man = src('./manifest.webmanifest');
  assert('document title is Captain\'s Log', /<title>Captain.s Log<\/title>/.test(html));
  assert('apple-mobile-web-app-title is Captain\'s Log', /apple-mobile-web-app-title" content="Captain.s Log"/.test(html));
  assert('header brand is Captain\'s Log (CL mark)', /brand-mark[^>]*>CL<\/div>/.test(html) && /<h1>Captain.s Log<\/h1>/.test(html));
  assert('About is About Captain\'s Log', /About Captain.s Log/.test(html));
  assert('does not claim Apple Notes sync', !/sync(?:s|ed)? to Apple Notes/i.test(html) || /not synced\s+to Apple Notes/.test(html));
  assert('MEC still present as a feature', /Modern Era Calendar/.test(html) && /month-grid/.test(html));
  assert('manifest name Captain\'s Log', /"name": "Captain.s Log"/.test(man));
  assert('localStorage Captain\'s Log keys stay mec-log:', /KEY_PREFIX = 'mec-log:'/.test(readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8')));
}

{
  console.log('\n--- v38: Aretoria is a link to its own site (no embedded copy) ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), sw = src('./sw.js');
  const AR = 'https://casswaters.github.io/aretoria/';
  assert('embedded Aretoria removed: no data, art module, CSS, portal script or art assets', ['./aretoria-data.js', './aretoria-art.js', './aretoria.css', './portal.js', './assets/aretoria'].every((f) => !existsSync(new URL(f, import.meta.url))));
  assert('aretoria.js is only a redirect stub for stale tabs (tiny, sends to the standalone site)', src('./aretoria.js').length < 700 && /export function openAretoria\(\) \{ location\.assign\(STANDALONE\); \}/.test(src('./aretoria.js')) && src('./aretoria.js').includes(AR));
  assert('Aretoria card is one clean link to the standalone site, same tab', new RegExp('<a class="portal-card portal-link" id="portal-card" href="' + AR.replace(/[./]/g, '\\$&') + '">').test(html) && !/target="_blank"[^>]*portal|portal-link[^>]*target=/.test(html) && /Enter Aretoria/.test(html));
  assert('no in-app portal: no Enter the Realms button, realm dots/legend, realm panel or portal.js', !/id="portal-enter"|Enter the Realms|portal-ring|realm-legend|portal-realms|portal\.js/.test(html));
  assert('old in-app routes redirect to the standalone site (hash + query) before anything renders', /<meta charset="utf-8" \/>\s*<script>/.test(html) && /aretoria\|realms\?\|portal\|axial\|hall\|creed/.test(html) && /location\.replace\('https:\/\/casswaters\.github\.io\/aretoria\/'\)/.test(html));
  const route = (h, q = '') => /^#!?\/?(aretoria|realms?|portal|axial|hall|creed)\b/i.test(h) || /[?&](aretoria|realms?|portal)(=|&|$)/i.test(q);
  assert('route matcher: #aretoria, #/realm/wisdom, #portal, ?aretoria, ?realm=courage redirect; #log, #2026-10-07 and ?fresh do not', route('#aretoria') && route('#/realm/wisdom') && route('#portal') && route('', '?aretoria') && route('', '?realm=courage') && !route('#log') && !route('#2026-10-07') && !route('', '?fresh=1') && !route('', '?scene=snow'));
  assert('/aretoria/ path in Captain\'s Log redirects too (meta refresh + script + link)', /http-equiv="refresh" content="0; url=https:\/\/casswaters\.github\.io\/aretoria\/"/.test(src('./aretoria/index.html')) && /location\.replace/.test(src('./aretoria/index.html')));
  assert('SW captains-log-v4x precaches no Aretoria files; precaches profile.js', /const CACHE = 'captains-log-v(4[6-9]|[5-9]\d)';/.test(sw) && !/aretoria|portal\.js/.test(sw.split('const ASSETS')[1].split('];')[0]) && /'\.\/profile\.js'/.test(sw));
  assert('activate still clears every old cache (drops the old Aretoria art cache)', /keys\.map\(\(k\) => caches\.delete\(k\)\)/.test(sw));
  const ver = (sw.match(/const CACHE = 'captains-log-v(\d+)';/) || [])[1];
  assert(`scripts and styles on cl${ver} (matches the SW version)`, ['app', 'captains-log', 'scene'].every((f) => html.includes(`${f}.js?v=cl${ver}`)) && html.includes(`styles.css?v=cl${ver}`));
  assert('About points to the standalone site', /Enter Aretoria<\/strong> opens the Aretoria site/.test(html));
}

{
  console.log('\n--- v38: Captain\'s Log profile (name, initials, enterprise names, birthday), local only ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const OWNER = String.fromCharCode(67, 97, 115, 115, 105, 100, 121);
  const served = ['./index.html', './app.js', './captains-log.js', './profile.js', './scene.js', './weather.js', './mec.js', './styles.css', './sw.js', './manifest.webmanifest', './aretoria.js', './aretoria/index.html', './tracker.js', './mec.test.js', './check-boundaries.mjs'];
  const PERSONAL = new RegExp([OWNER, ['C', 'W'].join('') + ' Enterprises', '\\b' + ['An', 'am'].join('') + '\\b', ['Optimal', 'Amino'].join(''), '\\b' + ['A', 'G1'].join('') + '\\b', ['Psyl', 'lium'].join(''), ['Crea', 'tine 10g'].join(''), '6:20' + 'am'].join('|'), 'i'); // built at runtime so this file stays clean
  const hits = served.filter((f) => PERSONAL.test(src(f)));
  assert('no hard-coded personal name, initials or enterprise names in served files', hits.length === 0, hits.join(', '));
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  assert('career heads come from the profile (holding company, then main business nested under it); saved field ids unchanged', /\{ id: 'cw_head', type: 'head', label: \(p\) => p\.holding,/.test(cl) && /\{ id: 'anam_head', type: 'head', nested: true, label: \(p\) => p\.business,/.test(cl) && /id: 'cw_checkin'/.test(cl) && /id: 'anam_pipeline'/.test(cl));
  const v0 = profileView({});
  assert('neutral fallbacks: Holding company / Main business, no name, no initials, no birthday', v0.holding === 'Holding company' && v0.business === 'Main business' && !v0.holdingSet && !v0.businessSet && v0.name === '' && v0.initials === '' && v0.birthday === '' && v0.owner === 'Captain’s Log');
  assert('v45: nothing is built from initials (a one-word name no longer makes a one-letter company)', profileView({ name: 'Ada King-Lovelace' }).holding === 'Holding company' && profileView({ name: 'Ada', initials: 'AL' }).holding === 'Holding company' && !/Enterprises/.test(JSON.stringify(profileView({ name: 'Ada' }))));
  assert('typed values are used exactly as typed (two-letter company names stay whole)', (() => { const v = profileView({ name: 'Ada', holding: 'AL Holdings', business: 'Engines', birthday: '1815-12-10' }); return v.holding === 'AL Holdings' && v.business === 'Engines' && v.holdingSet && v.businessSet && v.birthday === '1815-12-10'; })() && profileView({ enterprise: 'XY Enterprises', venture: 'Acme' }).holding === 'XY Enterprises' && profileView({ enterprise: 'XY Enterprises', venture: 'Acme' }).business === 'Acme');
  assert('cleaning: names like Aretoria (unicode letters, spaces, - \', 24 max); initials letters ≤ 4 upper; labels ≤ 40 without markup', cleanName("  Seán O’Brien ") === "Seán O’Brien" && cleanName('<b>x</b>') === 'bxb' && Array.from(cleanName('y'.repeat(50))).length === 24 && cleanInitials('a.b-c d e') === 'ABCD' && cleanLabel('<script>Acme</script>{x}') === 'scriptAcme/scriptx' && cleanLabel('z'.repeat(80)).length === 40 && cleanDate('2026-13-99') === '2026-13-99' && cleanDate('nope') === '');
  assert('keys: name shared with Aretoria; rest under mec-log-*; birthday key unchanged', NAME_KEY === 'mec-aretoria:name' && NAME_ASKED_KEY === 'mec-aretoria:name-asked' && INITIALS_KEY === 'mec-log-initials' && WORK_KEY === 'mec-log-enterprise' && VENTURE_KEY === 'mec-log-venture' && BDAY_KEY === 'mec-log-birthday' && PROFILE_KEYS.length === 10 && PROFILE_KEYS.includes('mec-log-home') && PROFILE_KEYS.includes('mec-log-words'));
  const pj = src('./profile.js');
  assert('stored in localStorage only; nothing sent anywhere', /localStorage\.setItem\(key, v\)/.test(pj) && !/fetch\(|XMLHttpRequest|sendBeacon/.test(pj + cl));
  assert('setting a name here tells Aretoria not to ask again', /if \(field === 'name' && v\) localStorage\.setItem\(NAME_ASKED_KEY, '1'\)/.test(pj));
  assert('profile renders as text (owner title via textContent; heads escaped or textContent)', /\$\('log-owner'\)\.textContent = P\.owner/.test(cl) && /querySelector\('\.log-subhead-name'\)\.textContent = labelOf\(f\)/.test(cl) && /esc\(labelOf\(f\)\)/.test(cl) && /esc\(role\)/.test(cl));
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert('Profile panel: name, holding company, main business, birthday + clear; no side-venture wording', ['log-name', 'log-holding', 'log-business', 'log-birthday', 'log-profile-clear'].every((id) => html.includes(`id="${id}"`)) && />Profile<\/button>/.test(html) && !/log-birthday-clear|log-venture|log-enterprise|log-initials/.test(html));
  assert('clear profile keeps log entries', /clearProfile\(\)/.test(cl) && !/removeItem\(KEY_PREFIX[^)]*\)[^;]*;\s*\n\s*Object\.values\(FIELDS\)/.test(cl) && /function clearProfile\(\) \{ try \{ PROFILE_KEYS\.forEach/.test(pj));
  assert('export header is the ownership title', /lines\.push\(`\$\{P\.owner\} · \$\{format_gregorian/.test(cl));
  assert('life day reads the profile birthday', /const b = P\.birthday;/.test(cl));
}

{
  console.log('\n--- v39: tracker targets + daily checklist from Profile (no personal supplement list or times in code) ---');
  const P = await import('./profile.js?v=t39');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const v0 = P.profileView({});
  assert('neutral fallbacks: "Wake ☀️" / "Bed 💤" labels and a generic three-item checklist', v0.wake === 'Wake' && v0.bed === 'Bed' && JSON.stringify(v0.supplements) === JSON.stringify(['Morning supplements', 'Midday supplements', 'Evening supplements']));
  const v = P.profileView({ wake: '5:30am', bed: '9:30pm', supplements: 'Fish oil\n\n  Vitamin D <b>\nMagnesium\nA\nB\nC\nD' });
  assert('typed targets and checklist win; checklist cleaned, blank lines dropped, capped at 6', v.wake === '5:30am' && v.bed === '9:30pm' && v.supplements.length === 6 && v.supplements[1] === 'Vitamin D b' && v.supplements[0] === 'Fish oil');
  assert('saved entries keep their values: first three checklist lines reuse the old ids', JSON.stringify(P.SUPP_IDS.slice(0, 3)) === JSON.stringify(['supp_620', 'supp_930', 'supp_9pm']) && P.SUPP_IDS.length === 6);
  assert('keys mec-log-wake / -bed / -supplements; times ≤ 12 chars', P.WAKE_KEY === 'mec-log-wake' && P.BED_KEY === 'mec-log-bed' && P.SUPPS_KEY === 'mec-log-supplements' && P.cleanTime('x'.repeat(30)).length === 12);
  assert('log renders tracker labels and checklist from the profile', /target: \(p\) => \(p\.wake !== DEFAULTS\.wake \? p\.wake : ''\)/.test(src('./tracker.js')) && /target: \(p\) => \(p\.bed !== DEFAULTS\.bed \? p\.bed : ''\)/.test(src('./tracker.js')) && /\{ id: 'supps', type: 'supps' \}/.test(cl) && /P\.supplements\.flatMap\(\(label, i\) => \[\{ id: SUPP_IDS\[i\], type: 'check', label \}/.test(cl));
  assert('a changed checklist rebuilds the form without losing the day\'s entry', /if \(shape && next !== shape\) \{ flush\(\); buildForm\(\); fillForm\(\); \}/.test(cl));
  assert('Profile panel has wake, bed and checklist fields', ['log-wake', 'log-bed', 'log-supplements'].every((id) => html.includes(`id="${id}"`)));
}

{
  console.log('\n--- v40: S.C.O.R.E. typed out with one plain explanatory line ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), css = src('./styles.css');
  const PW = await import('./profile.js?v=t40');
  const g1 = PW.WORD_DEFAULTS.g1; // v46: default cue text lives in profile.js (editable in Profile)
  assert('g1 cue spells out S.C.O.R.E.', g1.split('\n')[0] === 'S.C.O.R.E.: Sincerity, Consistency, Originality, Reflection, Expression.');
  assert('g1 note explains it plainly', g1.split('\n')[1] === 'A way to anchor in gratitude instead of breezing through it.');
  assert('new wording has no em dashes or tildes', !/[—~]/.test(g1));
  assert('note renders escaped as its own hint line (and in the text export)', /`<p class="log-cue-hint\$\{i \? ' log-cue-note' : ''\}">\$\{esc\(l\)\}<\/p>`/.test(cl) && /lines\.push\(\.\.\.cueLines\(f\)\);/.test(cl) && /\.log-cue-note \{/.test(css));
}

{
  console.log('\n--- v41: Copy text and visible log strings carry no em dash or tilde ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  const code = cl.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1'); // comments are not shown
  const lits = code.match(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"/g) || [];
  const bad = lits.filter((l) => /[—~]/.test(l));
  assert('no string literal in captains-log.js (labels, cues, notes, export) has an em dash or tilde', bad.length === 0, bad.join(' | '));
  const at = cl.slice(cl.indexOf('function asText()'), cl.indexOf('/* ---------- Wire up'));
  assert('Copy text: cue and note on their own lines, no em dash separator', /lines\.push\(labelOf\(f\)\);\s*lines\.push\(\.\.\.cueLines\(f\)\);/.test(at) && !/[—~]/.test(at));
  const M = await import('./mec.js');
  let dateBad = '';
  for (let d = 0; d < 731 && !dateBad; d++) {
    const g = M.add_gregorian_days(2026, 1, 1, d);
    const out = [M.format_gregorian(g.year, g.month, g.day), M.format_mec(M.gregorian_to_mec(g.year, g.month, g.day))].join(' ');
    if (/[—~]/.test(out)) dateBad = out;
  }
  assert('date lines in Copy text (Gregorian + MEC, 2026 to 2027) have no em dash or tilde', !dateBad, dateBad);
}

{
  console.log('\n--- v42: no em dash or tilde anywhere in served copy (HTML text and attributes, JS strings, manifest, CSS content) ---');
  const { readdirSync } = await import('node:fs');
  const root = new URL('./', import.meta.url);
  const walk = (rel) => readdirSync(new URL(rel || './', root), { withFileTypes: true }).flatMap((e) => {
    const p = (rel || '') + e.name;
    if (e.isDirectory()) return ['.git', '.github', 'node_modules'].includes(e.name) ? [] : walk(p + '/');
    return [p];
  });
  // Served = what Publish Pages ships: everything except .github, ROADMAP.md and test files.
  const files = walk('').filter((f) => /\.(html|js|mjs|json|webmanifest|css)$/.test(f) && !/\.test\.m?js$/.test(f) && f !== 'ROADMAP.md' && f !== 'package.json');
  const jsStrings = (src) => { // skips comments; collects '...', "...", `...` bodies
    const out = []; let i = 0; const n = src.length;
    while (i < n) {
      const c = src[i], c2 = src[i + 1];
      if (c === '/' && c2 === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && c2 === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      if (c === '"' || c === "'" || c === '`') {
        const q = c; i++; let buf = '';
        while (i < n && src[i] !== q) { if (src[i] === '\\') { buf += src[i + 1]; i += 2; continue; } if (q !== '`' && src[i] === '\n') break; buf += src[i]; i++; }
        i++; out.push(buf); continue;
      }
      i++;
    }
    return out;
  };
  const bad = [];
  for (const f of files) {
    const src = readFileSync(new URL(f, root), 'utf8'); let items = [];
    if (/\.m?js$/.test(f)) items = jsStrings(src);
    else if (f.endsWith('.html')) {
      const noC = src.replace(/<!--[\s\S]*?-->/g, ' ');
      noC.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (m, body) => { items.push(...jsStrings(body)); return m; });
      const stripped = noC.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
      for (const m of stripped.matchAll(/>([^<]+)</g)) items.push(m[1]);
      for (const m of stripped.matchAll(/(content|title|alt|aria-label|placeholder)="([^"]*)"/g)) items.push(m[2]);
    } else if (/\.(json|webmanifest)$/.test(f)) for (const m of src.matchAll(/"((?:\\.|[^"\\])*)"/g)) items.push(m[1]);
    else if (f.endsWith('.css')) for (const m of src.matchAll(/content:\s*(["'])(.*?)\1/g)) items.push(m[2]);
    for (const t of items) if (/[\u2014~]/.test(t)) bad.push(`${f}: ${t.replace(/\s+/g, ' ').trim().slice(0, 70)}`);
  }
  assert(`served copy has no em dash or tilde (${files.length} files scanned)`, bad.length === 0 && files.includes('index.html') && files.includes('weather.js'), bad.join(' | '));
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert('lookup range reads "about 2024 to 2037"', html.includes('<strong>Lookups (about 2024 to 2037):</strong>'));
  assert('empty placeholders are a middle dot, sky temperature starts hidden (no number)', /id="today-mec">·</.test(html) && /id="g-result">·</.test(html) && /<span class="sky-temp" id="sky-temp" hidden><\/span>/.test(html));
  assert('Profile has an optional Home location with "Use my location"; weather strip has the set-location hint', html.includes('id="log-home"') && html.includes('id="log-home-locate"') && /id="sky-set"[^>]*hidden[^>]*>Set a location for local weather</.test(html));
}

{
  console.log('\n--- v45: ownership title, holding company > main business, equal-height row ---');
  const P = await import('./profile.js?v=t45');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), css = src('./styles.css');
  assert('ownership title: "{Name}’s Captain’s Log", names ending in s take ’s too, plain title with no name', P.ownerTitle('Ada') === 'Ada’s Captain’s Log' && P.ownerTitle('Chris') === 'Chris’s Captain’s Log' && P.ownerTitle('') === 'Captain’s Log' && P.ownerTitle('123 <>') === 'Captain’s Log');
  assert('owner title replaces the small name beside the kicker', html.includes('<h2 class="log-owner" id="log-owner">Captain’s Log</h2>') && !/log-who|log-kicker/.test(html));
  assert('owner title renders crisp (real size, no text shadow or transform)', /\.log-owner \{[^}]*font-size: 1\.02rem[^}]*text-shadow: none/.test(css) && !/\.log-owner \{[^}]*[^-]transform:/.test(css));
  const served = ['./index.html', './captains-log.js', './profile.js', './app.js'].map(src).join('\n');
  assert('no "side venture", "Second venture" or "Main work" wording left in served files', !/side venture|second venture|main work/i.test(served));
  const v = P.profileView({ holding: 'Umbrella Co', business: 'Shop' });
  assert('roles appear only for the user\'s own names; main business is nested under the holding company', /role: \(p\) => \(p\.holdingSet \? 'holding company' : ''\)/.test(cl) && /main business\$\{p\.holdingSet \? ` under \$\{p\.holding\}` : ''\}/.test(cl) && v.holdingSet && v.businessSet);
  assert('Copy text heads carry the role', /lines\.push\(`\[\$\{labelOf\(f\)\}\$\{r \? ` \(\$\{r\}\)` : ''\}\]`\)/.test(cl));
  assert('header sub trimmed to "Year · Modern Era Calendar"', /Year <span id="header-year">·<\/span> · Modern Era Calendar<\/div>/.test(html));
  assert('desktop row is equal height: stretch, log fills the row, capped at max(screen, calendar)', /align-items: stretch;/.test(css) && /\.tri-log \.log-card \{ flex: 1 1 auto; max-height: max\(calc\(100dvh - 92px\), calc\(var\(--cal-h, 0px\) - 14px\)\)/.test(css) && /\.tri-portal \.portal-card \{ flex: 1 1 auto;/.test(css) && /setProperty\('--cal-h'/.test(cl));
  assert('equal heights only on desktop (inside the 1100px media query)', (() => { const i = css.indexOf('align-items: stretch; /* v45'); const m = css.lastIndexOf('@media (min-width: 1100px)', i); return m > 0 && css.indexOf('}', css.indexOf('.tri-log .log-body', m)) > i; })());
}

{
  console.log('\n--- v46: Daily Tracker is the day\'s overview (wake, sleep, career, journal, comm, social, care, I/O) ---');
  const T = await import('./tracker.js?v=t46');
  const P = await import('./profile.js?v=t45');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), css = src('./styles.css'), sw = src('./sw.js');
  assert('eight rows in order: Wake, Sleep, Career, Life Journal / Notes, Communication, Social, Care, Inputs & Outputs', T.TRACKER.map((r) => r.label).join('|') === 'Wake|Sleep|Career|Life Journal / Notes|Communication|Social|Care|Inputs & Outputs');
  const e = T.trackerStatus({});
  assert('blank day: 0 of 8, nothing done', e.done === 0 && e.total === 8 && e.rows.every((r) => !r.done));
  const st = T.trackerStatus({ wake: '6:10am', cw_checkin: 'Emails', social_friends: 'Sam', supp_620: true, notes: '   ', trk_care: true });
  const by = Object.fromEntries(st.rows.map((r) => [r.id, r]));
  assert('rows mark done from that day\'s entries (wake time, career, any social line, a checklist tick counts for I/O)', by.wake.auto && by.career.auto && by.social.auto && by.io.auto && st.done === 5);
  assert('whitespace is not content; a hand tick marks a row done without entries', !by.journal.done && by.care.manual && !by.care.auto && by.care.done);
  assert('every row\'s fields exist in the log template (no orphan ids)', T.TRACKER.every((r) => r.fields.every((k) => k === 'wake' || k === 'bed' || cl.includes(`id: '${k}'`))));
  assert('career row names come from Profile (only when typed), targets only when set', T.TRACKER[2].sub(P.profileView({ holding: 'Umbrella Co', business: 'Shop' })) === 'Umbrella Co · Shop' && T.TRACKER[2].sub(P.profileView({})) === '' && T.TRACKER[0].target(P.profileView({ wake: '6am' })) === '6am' && T.TRACKER[0].target(P.profileView({})) === '');
  assert('row sources: career and I/O rows draw from their sections; journal, comm, social, care from Notes', T.TRACKER.filter((r) => r.sec).map((r) => r.sec).join(' ') === 'career notes notes notes notes io');
  assert('wake / bed keep their saved field ids inline in the tracker', /data-k="\$\{r\.time\}"/.test(cl) && T.TRACKER[0].time === 'wake' && T.TRACKER[1].time === 'bed');
  assert('only hand ticks are saved (trk_<id>); auto rows are locked done', /data\[`trk_\$\{el\.dataset\.trk\}`\] = el\.dataset\.manual === '1'/.test(cl) && /box\.disabled = r\.auto/.test(cl));
  assert('tapping a row opens its fields in place', /function jumpTo\(rowId\)/.test(cl) && /panel\.hidden = !open/.test(cl));
  assert('tracker heading chip reads "N of 8"', /el\.textContent = `\$\{st\.done\} of \$\{st\.total\}`/.test(cl));
  assert('Copy text lists each row with a box and the progress in the heading', /lines\.push\(`\$\{row\.done \? '☑' : '☐'\} \$\{r\.label\}\$\{extra\}`\)/.test(cl) && /` \(\$\{st\.done\} of \$\{st\.total\}\)`/.test(cl));
  assert('checklist stays in Inputs & Outputs (one checklist, counted by the tracker, not duplicated)', (cl.match(/type: 'supps'/g) || []).length === 1 && T.TRACKER.filter((r) => r.checklist).length === 1);
  assert('tracker.js precached by SW v46; tracker rows styled; jump targets clear the sticky bar on phones', /'\.\/tracker\.js'/.test(sw) && /const CACHE = 'captains-log-v(4[6-9]|[5-9]\d)';/.test(sw) && /\.trk-row \{/.test(css) && /scroll-margin-top/.test(css) && /tracker\.js\?v=cl(49|[5-9]\d)/.test(cl));
  assert('no em dash or tilde in tracker labels', !/[\u2014~]/.test(T.TRACKER.map((r) => r.label).join(' ')));
}

{
  console.log('\n--- v46: header beliefs and gratitude cues are editable in Profile (original text as defaults) ---');
  const P = await import('./profile.js?v=t46w');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const d = P.wordsView('');
  assert('defaults are the original text (both beliefs, S.C.O.R.E., g2, g4, g8; no cue on 3, 5, 6, 7)', d.b1 === 'Belief creates consequence.' && d.b2 === 'Mutual confidence is the foundation of all satisfactory human relationships.' && d.g1.startsWith('S.C.O.R.E.: Sincerity') && d.g2.startsWith('Keep it simple.') && d.g4 === 'Navigate consciously. Don’t over promise.' && d.g8.startsWith('Stay grounded') && !d.g3 && !d.g5 && !d.g6 && !d.g7);
  const v = P.wordsView(JSON.stringify({ b1: 'Own <b>belief</b>', g2: '', g3: 'line one\n\nline two\nthree\nfour', b2: 'a\nb' }));
  assert('edits win; an emptied cue stays empty; markup stripped; cues up to 3 lines, beliefs 1 line', v.b1 === 'Own bbelief/b' && v.g2 === '' && v.g3 === 'line one\nline two\nthree' && v.b2 === 'a' && v.g1 === d.g1);
  assert('bad JSON falls back to defaults', JSON.stringify(P.wordsView('{nope')) === JSON.stringify(d));
  assert('one storage key, cleared with the profile', P.WORDS_KEY === 'mec-log-words' && P.PROFILE_KEYS.includes(P.WORDS_KEY));
  assert('gratitude cues read from Profile, no cue text left in the log template', /function cueLines\(f\)/.test(cl) && /if \(f\.words\) return \(P\.words\[f\.id\]/.test(cl) && !/S\.C\.O\.R\.E\./.test(cl) && (cl.match(/type: 'cue', words: true/g) || []).length === 8);
  assert('header beliefs render from Profile and hide when emptied; Copy text uses them', /id="log-belief-b1"/.test(html) && /id="log-belief-b2"/.test(html) && /el\.hidden = !P\.words\[id\]/.test(cl) && /const beliefs = \[P\.words\.b1, P\.words\.b2\]\.filter\(Boolean\)/.test(cl));
  assert('Profile has a quiet "Header beliefs and gratitude cues" group with a restore button', /<details class="log-words" id="log-words">/.test(html) && /id="log-words-grid"/.test(html) && /id="log-words-reset"/.test(html) && /function buildWordFields\(\)/.test(cl));
  assert('no em dash or tilde in the default words', !/[\u2014~]/.test(Object.values(d).join(' ')));
}

{
  console.log('\n--- v47: the Daily Tracker is the only set of daily metrics ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), css = src('./styles.css'), sw = src('./sw.js'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert('only the tracker heading gets a count chip (no 1/3, 2/8, 1/10 on other sections)', /\$\{s\.tracker \? `<span class="log-count" data-count="\$\{s\.id\}"><\/span>` : ''\}/.test(cl) && !/`\$\{filled\}\/\$\{keys\.length\}`/.test(cl));
  assert('no second "N of 8 for this day" line inside the tracker', !/data-trk-summary|of \$\{st\.total\} for this day/.test(cl) && !/\.trk-summary/.test(css));
  assert('wake / bed still saved under the same ids inside the tracker', /data-k="\$\{r\.time\}"/.test(cl));
  assert('SW captains-log-v47 or later, scripts on cl47 or later', /const CACHE = 'captains-log-v(4[7-9]|[5-9]\d)';/.test(sw) && /captains-log\.js\?v=cl(4[7-9]|[5-9]\d)/.test(html));
}

{
  console.log('\n--- v48: ornate Aretoria card (one ivory, gold, cosmic palette; CSS + inline SVG only) ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), css = src('./styles.css');
  const block = css.slice(css.indexOf('v48: ornate Aretoria card'), css.indexOf('/* ---------- Desktop: three columns'));
  assert('double-rule frame, four corner flourishes, crest and title rule in the card', /<span class="portal-frame" aria-hidden="true"><i class="pc tl"><\/i><i class="pc tr"><\/i><i class="pc bl"><\/i><i class="pc br"><\/i><\/span>/.test(html) && html.includes('<span class="portal-crest" aria-hidden="true"></span>') && html.includes('<div class="portal-rule" aria-hidden="true"><span>✦</span></div>') && /\.portal-card::after \{/.test(block));
  assert('flourishes are gold masks (follow the theme gold), with intrinsic sizes so WebKit paints them', /background: var\(--gold\)/.test(block) && /-webkit-mask: url\("data:image\/svg\+xml/.test(block) && /width=%2756%27 height=%2756%27/.test(block));
  assert('no external images and no per-realm hues (no blue or pink in the ornate block)', !/url\((?!"data:)/.test(block) && !/98,\s*181,\s*229|242,\s*184,\s*207/.test(block));
  assert('equal-height desktop rules untouched', /\.tri-portal \.portal-card \{ flex: 1 1 auto;/.test(css));
}

{
  console.log('\n--- v49: Career, Life Journal / Notes, Communication, Social, Care and Inputs & Outputs open inside the Daily Tracker ---');
  const T = await import('./tracker.js?v=t49');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), css = src('./styles.css'), sw = src('./sw.js');
  const ids = (sec) => { const a = cl.indexOf(`id: '${sec}', title:`); const b = cl.indexOf('\n  }', a); return [...cl.slice(a, b).matchAll(/\{ id: '([a-z_0-9]+)', type:/g)].map((m) => m[1]); };
  const panels = T.TRACKER.flatMap((r) => r.panel || []);
  const all = [...ids('career'), ...ids('notes'), ...ids('io')];
  assert('every field of the three old sections opens in exactly one tracker row (nothing orphaned, nothing doubled)', all.length === 22 && all.every((id) => panels.filter((x) => x === id).length === 1) && panels.length === all.length, JSON.stringify({ all, panels }));
  assert('the three sections are marked inTracker and get no dropdown of their own; main list is Gratitude, Grounding, Default to, Daily Tracker', (cl.match(/inTracker: true/g) || []).length === 3 && /SECTIONS\.filter\(\(s\) => !s\.inTracker\)\.map/.test(cl) && ['gratitude', 'grounding', 'defaults', 'tracker'].every((id) => cl.includes(`id: '${id}', title:`)));
  assert('field ids and labels unchanged (saved entries and Copy text headings match)', ["id: 'cw_checkin', type: 'area', label: 'Check in (Schedule · Emails · Deals)'", "id: 'notes', type: 'area', label: 'Life Journal / Notes'", "id: 'drank', type: 'area', label: '💧 Drank'"].every((x) => cl.includes(x)) && /lines\.push\('', s\.title\.toUpperCase\(\)\);/.test(cl) && /for \(const s of SECTIONS\) \{/.test(cl));
  assert('Life Journal and Notes stay one row; still 8 rows', T.TRACKER.length === 8 && T.TRACKER.filter((r) => /Life Journal/.test(r.label)).length === 1);
  assert('rows open in place with aria-expanded, remembered in mec-log-trk-open (UI state only)', /aria-expanded="\$\{open\}" aria-controls="trk-p-\$\{r\.id\}"/.test(cl) && /const ROWS_KEY = 'mec-log-trk-open'/.test(cl) && /\.trk-panel \{ flex: 1 1 100%;/.test(css));
  assert('SW v49 or later', /const CACHE = 'captains-log-v(49|[5-9]\d)';/.test(sw));
}

{
  console.log('\n--- v51: real current weather (rain shows as rain) ---');
  const om = (x) => parse_open_meteo({ current: { temperature_2m: 54, weather_code: 0, is_day: 1, cloud_cover: 10, precipitation: 0, rain: 0, showers: 0, ...x }, daily: {} });
  assert('Open-Meteo asks for current rain and showers', /rain%2Cshowers/.test(om_url(37.1, -113.57)));
  assert('any current precipitation turns a clear code into rain', om({ precipitation: 0.02 }).code === 61 && om({ showers: 0.01 }).label === 'Light rain' && om({}).code === 0);
  assert('nws_code maps observation text', nws_code('Light Rain') === 61 && nws_code('Thunderstorms and Rain') === 95 && nws_code('Mostly Cloudy') === 3 && nws_code('Clear') === 0 && nws_code('Fog/Mist') === 45);
  const now = Date.parse('2026-10-13T14:10:00Z');
  const obs = parse_nws_observation({ properties: { timestamp: '2026-10-13T14:00:00+00:00', textDescription: 'Light Rain', temperature: { value: 11.1 }, presentWeather: [] } }, now);
  assert('KSGU 8:00 AM MT "Light Rain" parses; stale reports are dropped', obs && obs.code === 61 && obs.tempF === 52 && parse_nws_observation({ properties: { timestamp: '2026-10-13T10:00:00Z', textDescription: 'Rain' } }, now) === null);
  const m = merge_observation(om({ weather_code: 1, cloud_cover: 39 }), obs);
  assert('station rain overrides a model "clear" and the vista shows rain', m.code === 61 && m.observed && classify_weather(m).precip === 'rain');
  assert('Saint George is a US point, London is not', is_us_point(37.1, -113.57) && !is_us_point(51.5, -0.12));
  assert('golden hour ends at 6 degrees; no golden hour under rain', time_of_day(7) === 'day' && time_of_day(5) === 'dusk');
  const sc = pick_scene({ weather: m, lat: 37.1, lon: -113.57, date: new Date('2026-10-13T14:05:00Z') });
  assert('rainy morning scene reads rain, never golden hour', sc.precip === 'rain' && !/golden/.test(sc.label) && !/clear/.test(sc.label), sc.label);
  const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  assert('SW v51+ never caches weather APIs', /const CACHE = 'captains-log-v(5[1-9]|[6-9]\d)';/.test(sw) && /open-meteo\\\.com\|weather\\\.gov/.test(sw));
  const w = readFileSync(new URL('./weather.js', import.meta.url), 'utf8');
  assert('weather refreshes every 15 min and on return', /MAX_AGE_MS = 15 \* 60 \* 1000/.test(w) && /refreshWeather\(false, WAKE_AGE_MS\)/.test(w));
}

{
  const w = readFileSync(new URL('./weather.js', import.meta.url), 'utf8');
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const ver = (sw.match(/captains-log-v(\d+)/) || [])[1];
  assert('v53: every module import carries the current version (no stale weather.js on iOS)', [app, cl].every((f) => (f.match(/\.js\?v=cl(\d+)/g) || []).every((m) => m.endsWith(`cl${ver}`))));
  assert('v53: SW precache bypasses the HTTP cache', /cache: 'reload'/.test(sw));
  const home = { name: 'St. George, UT', lat: 37.1041, lon: -113.5841 };
  const old = { source: 'home', lat: 37.1041, lon: -113.5841, place: 'x', weather: { code: 0, label: 'Clear' }, fetchedAt: Date.now() };
  assert('v53: a reading saved by an older version is not repainted', sky_state_for(old, home).weather === null && sky_state_for({ ...old, source: 'device' }, null).weather === null);
  const cur = { ...old, weather: { code: 95, v: READING_V } };
  assert('v53: a current reading is kept', sky_state_for(cur, home).weather.code === 95);
  assert('v53: fetch_weather stamps readings', /v: READING_V/.test(w));
}

{
  // v54: Paste a note. Invented neutral sample only (never real journal content).
  const { parseNote, mergePlan, headKey } = await import('./paste.js');
  const SAMPLE = "Thursday October 22nd\nDay #295 of 2026\n\nBelief creates consequence.\n\nGratitude exercise:\n1. What am I grateful for?\n- A quiet morning\n2. Who do I love?\n- My sister\n8. Why am I here?\n- To learn\n\nGrounding exercise:\n- What am I being influenced by?\n- Is it sustainable?\n\nDaily Tracker\n6:15am:\nGood morning ☀️\n10:30pm:\nGood night 💤\n\nLife Journal\n- Wrote a short page\n\nCareer\nSample Holdings\n- Check in\n    - Schedule\nSample Studio\n    - Pipeline review\n        - Two intros\n\nNotes\n- Remember the library book\n\nPersonal Communication\nOutbound\n- Called the dentist\nInbound\n- Note from a neighbor\n\nSocial\nFamily\n- Dinner at home\nFriends\n- Coffee with a friend\n\nPersonal Care & Activities\nEvening stretch 🧘\n\nInputs & Outputs\nSupplements:\n8am ✅\n- Multivitamin\n\n💧Drank💧:\n- Water\n- Green tea\n\n🥩Ate🥩:\n- Oatmeal\n\n🛌Dreams🛌: 💭\n- Physical setting, mental perspective, emotional feelings, themes, messages, symbols, thoughts\n\n🔊Listened to/watched/read🔊:\n- A podcast about gardens\n\n💸Purchases💸:\n- N/a\n\n💪🏼Workout:\n- Walk\n    - 5,000 steps\n\n👨🏼‍⚕️Health:\n- Good\n";
  const { fields: f } = parseNote(SAMPLE, { business: 'Sample Studio', beliefs: ['Belief creates consequence.'] });
  assert('v54: heading key drops emoji and colon', headKey('💧Drank💧:') === 'drank' && headKey('👨🏼‍⚕️Health:') === 'health');
  assert('v54: wake and sleep times from Daily Tracker', f.wake === '6:15am' && f.bed === '10:30pm');
  assert('v54: Inputs and Outputs fill their fields', f.drank === '- Water\n- Green tea' && f.ate === '- Oatmeal' && f.media === '- A podcast about gardens' && f.health === 'Good' && f.purchases === 'N/a');
  assert('v54: workout keeps nested indentation', f.workout === '- Walk\n    - 5,000 steps');
  assert('v54: dream placeholder line is not copied', !f.dreams);
  assert('v54: communication and social subheads', f.comm_out === '- Called the dentist' && f.comm_in === '- Note from a neighbor' && f.social_fam === 'Dinner at home' && f.social_friends === 'Coffee with a friend');
  assert('v54: career splits at the main business name', /Check in/.test(f.cw_checkin) && f.anam_pipeline === '- Pipeline review\n    - Two intros');
  assert('v54: care filled', f.care === 'Evening stretch 🧘');
  assert('v62: with no checklist given, supplements stay in Notes', /Supplements:\n8am/.test(f.notes));
  const SUP = [{ id: 'supp_620', label: '7am' }, { id: 'supp_930', label: 'Midday' }, { id: 'supp_9pm', label: 'Evening supplements' }];
  const { fields: s2 } = parseNote('Inputs & Outputs\nSupplements:\n7am ✅\n- Multivitamin\nMidday\nEvening ✅\n- Fish oil, doubled\n\nDrank:\n- Water', { supps: SUP });
  assert('v62: supplements fill each check and its own notes box, in checklist order', s2.supp_620 === true && s2.supp_620_note === '- Multivitamin' && !s2.supp_930 && !s2.supp_930_note && s2.supp_9pm === true && s2.supp_9pm_note === '- Fish oil, doubled' && s2.drank === '- Water' && !/Fish oil|Multivitamin/.test(s2.notes || ''));
  const p2 = mergePlan({ supp_620: true }, s2);
  assert('v62: checks merge (already checked stays, new check fills) and sit before Drank', p2.find((x) => x.id === 'supp_620').mode === 'same' && p2.find((x) => x.id === 'supp_9pm').mode === 'fill' && p2.findIndex((x) => x.id === 'supp_9pm_note') < p2.findIndex((x) => x.id === 'drank'));
  const logSrc = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  assert('v62: each checklist line gets a notes box under its check', /\{ id: `\$\{SUPP_IDS\[i\]\}_note`, type: 'area'/.test(logSrc) && !/supp_notes/.test(logSrc));
  assert('v64: supplement notes boxes have no suggestion text', !/doubled dose/.test(logSrc));
  assert('v54: gratitude answers kept in Notes; date, belief and template questions skipped', /What am I grateful for\?\n- A quiet morning/.test(f.notes) && /Remember the library book/.test(f.notes) && !/Thursday|Day #|Belief creates|influenced by/.test(f.notes));
  const { fields: u } = parseNote('A loose line\nNotes\n- kept');
  assert('v54: unmatched lines go to Notes', /A loose line/.test(u.notes) && /- kept/.test(u.notes));
  const plan = mergePlan({ ate: 'Toast', drank: '- Water\n- Green tea', wake: '7am' }, f);
  const by = (id) => plan.find((x) => x.id === id);
  assert('v54: empty fields fill, filled fields keep old text and add below, same text unchanged, times kept', by('health').mode === 'fill' && by('ate').mode === 'add' && by('ate').value === 'Toast\n- Oatmeal' && by('drank').mode === 'same' && by('wake').mode === 'keep' && by('wake').value === '7am');
  const src = readFileSync(new URL('./paste.js', import.meta.url), 'utf8');
  assert('v54: paste is client side only, nothing logged', !/fetch\(|XMLHttpRequest|console\.|localStorage/.test(src));
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  assert('v54: saves only from the Save button after a preview', /pasteSave\.addEventListener\('click'/.test(cl) && !/pasteText\.addEventListener\('input', [^)]*store/.test(cl));
  assert('v54: phone weather strip wraps the location button', /max-width: 560px\)[\s\S]{0,120}flex-wrap: wrap/.test(readFileSync(new URL('./styles.css', import.meta.url), 'utf8')));
}

{
  // v55: private Drive sync. Mocked Drive API and invented samples only.
  const S = await import('./sync.js');
  const { DRIVE_CLIENT_ID } = await import('./sync-config.js');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const a = { format: 'captains-log', v: 1, days: { '2026-01-01': { t: 5, data: { notes: 'Sample A' } }, '2026-01-02': { t: 1, data: { notes: 'Old' } }, '2026-01-03': { t: 9, data: null } } };
  const b = { format: 'captains-log', v: 1, days: { '2026-01-02': { t: 7, data: { notes: 'New' } }, '2026-01-03': { t: 2, data: { notes: 'Gone' } }, '2026-01-04': { t: 3, data: { ate: 'Toast' } } } };
  const m = S.mergeDocs(a, b);
  assert('v55: merge keeps the newest edit per day', m.doc.days['2026-01-02'].data.notes === 'New' && m.doc.days['2026-01-01'].data.notes === 'Sample A');
  assert('v55: a newer clear beats an older entry', m.doc.days['2026-01-03'].data === null && m.toB.includes('2026-01-03'));
  assert('v55: days from Drive go to local', m.toA.sort().join() === '2026-01-02,2026-01-04');
  assert('v55: junk input becomes an empty doc', Object.keys(S.validDoc({ days: { x: 1 } }).days).length === 0 && Object.keys(S.validDoc({ format: 'captains-log', days: { 'bad': { t: 1 } } }).days).length === 0);
  // mocked Drive
  const files = {}; const calls = [];
  const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
  const mock = async (url, opt = {}) => {
    calls.push([opt.method || 'GET', url, opt.headers && opt.headers.Authorization]);
    if (url.includes('?spaces=appDataFolder')) return res(200, { files: Object.keys(files).map((id) => ({ id })) });
    if (url.includes('uploadType=multipart')) { const j = opt.body.split('\r\n\r\n'); const meta = JSON.parse(j[1].split('\r\n')[0]); if (meta.parents[0] !== 'appDataFolder') return res(400, {}); files.f1 = JSON.parse(j[2].split('\r\n')[0]); return res(200, { id: 'f1' }); }
    const id = url.match(/files\/(\w+)/)[1];
    if (opt.method === 'PATCH') { files[id] = JSON.parse(opt.body); return res(200, {}); }
    if (url.includes('alt=media')) return res(200, files[id]);
    return res(404, {});
  };
  const c = S.driveClient(mock, () => 'tok');
  const r1 = await S.syncOnce(c, a);
  assert('v55: first sync creates one file in the hidden app folder', files.f1 && Object.keys(files.f1.days).length === 3 && r1.toLocal.length === 0);
  files.f1.days['2026-01-05'] = { t: 50, data: { health: 'Good' } };
  const r2 = await S.syncOnce(c, a);
  assert('v55: second sync pulls a day added on another device', r2.toLocal.includes('2026-01-05'));
  const n = calls.length; await S.syncOnce(c, r2.doc);
  assert('v55: nothing written when already in step', !calls.slice(n).some((x) => x[0] === 'PATCH'));
  assert('v55: every Drive call carries the token', calls.every((x) => x[2] === 'Bearer tok'));
  let authErr = null; try { await S.driveClient(async () => res(401, {}), () => 'x').find(); } catch (e) { authErr = e; }
  assert('v55: an expired token is reported as auth', authErr && authErr.auth);
  assert('v55: only the drive.appdata scope', S.SCOPE === 'https://www.googleapis.com/auth/drive.appdata' && !/auth\/drive(['"]|\.(?!appdata))/.test(src('./sync.js') + src('./sync-ui.js')));
  // hidden when no client ID
  assert('v56: client ID is a Google web client ID (or empty to turn sync off)', DRIVE_CLIENT_ID === '' || /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(DRIVE_CLIENT_ID));
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert('v55: sync UI and Google script load only when a client ID is set', /if \(DRIVE_CLIENT_ID\) \{\s*import\('\.\/sync-ui\.js/.test(cl) && !/sync-ui|gsi\/client|log-sync/.test(html) && !/gsi\/client/.test(cl));
  assert('v55: saves record edit times for merge', /markEdit\(iso\)/.test(cl) && /EDITS_KEY/.test(cl));
  assert('v55: sync code never logs', !/console\./.test(src('./sync.js') + src('./sync-ui.js')));
  assert('v55: SW precaches sync files and never caches Google', /sync\.js/.test(src('./sw.js')) && /url\.origin !== self\.location\.origin\) return/.test(src('./sw.js')));
  assert('v55: no em dashes or tildes in sync copy', !/[\u2014~]/.test(src('./sync-ui.js') + src('./sync.js') + src('./sync-config.js')));
}

{
  // v57: morning flow (Paste a note opens on yesterday) and tap-time token refresh. Invented data only.
  const { pasteDay } = await import('./paste.js?v=t57');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const d = pasteDay({ year: 2026, month: 3, day: 1 }, { year: 2026, month: 3, day: 1 });
  assert('v57: on today, Paste a note opens yesterday (across a month end)', d.year === 2026 && d.month === 2 && d.day === 28);
  const k = pasteDay({ year: 2026, month: 1, day: 5 }, { year: 2026, month: 1, day: 9 });
  assert('v57: on another day, Paste a note keeps that day', k.day === 5);
  const y = pasteDay({ year: 2027, month: 1, day: 1 }, { year: 2027, month: 1, day: 1 });
  assert('v57: yesterday across a year end', y.year === 2026 && y.month === 12 && y.day === 31);
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8'), ui = src('./sync-ui.js');
  assert('v57: preview shows by itself after pasting', /pasteTimer = setTimeout\(pastePreview, 400\)/.test(cl));
  assert('v57: Save tap signals sync before saving', /pasteSave\.addEventListener\('click', \(\) => \{\s*try \{ window\.dispatchEvent\(new CustomEvent\('mec-log-tap'\)\)/.test(cl));
  assert('v57: token is requested synchronously in the tap, with no consent prompt after first sign in', /addEventListener\('mec-log-tap', \(\) => \{[\s\S]{0,80}const p = tapToken\(\);/.test(ui) && /prompt: ls\(ON_KEY\) === '1' \? '' : 'consent'/.test(ui));
  assert('v57: sign in prompt only after a failed refresh', /Sign in to Google to sync/.test(ui) && /signin\.hidden = true/.test(ui) && /need\(true\)/.test(ui));
  assert('v57: no personal email in served code', !/@gmail|cass\.waters/i.test(ui + cl + src('./sync-config.js')));
}

{ // v59: Paste a note box always opens empty (Safari form restore put the g1 cue in it)
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const ta = (html.match(/<textarea id="log-paste-text"[^>]*>([^<]*)<\/textarea>/) || [])[0] || '';
  assert('v59: paste box has autocomplete off and empty placeholder and value', /autocomplete="off"/.test(ta) && /placeholder=""/.test(ta) && />\s*<\/textarea>$/.test(ta) && !/S\.C\.O\.R\.E/.test(ta));
  const body = (cl.match(/function pasteOpen\(open\) \{[\s\S]*?\n\}/) || [''])[0];
  assert('v59: pasteOpen clears value and placeholder on every open and close', /pasteText\.value = ''/.test(body) && /pasteText\.placeholder = ''/.test(body) && !/if \(!open\) \{ pasteText\.value/.test(body));
  assert('v59: profile word fields opt out of form restore', (cl.match(/data-word="\$\{id\}" autocomplete="off"/g) || []).length === 1 && !/<input type="text" id="log-word-/.test(cl));
  assert('v59: no code writes words into the paste box', !/log-paste-text[^;]*words|pasteText\.(value|placeholder) = [^'"]/.test(cl));
}

{ // v60: tapping Today closes the paste panel
  const cl = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
  const h = cl.match(/\$\('log-today'\)\.addEventListener\('click'[^\n]*/)[0];
  assert('v60: Today button closes Paste a note', /pasteOpen\(false\)/.test(h));
}

{
  const fed = ['new_year','mlk','presidents','memorial','juneteenth','independence','labor','columbus','veterans','thanksgiving','christmas'];
  const bad = fed.filter(id => !/Banks closed in the US/.test(MARKET_NOTES[id]));
  assert('every US Federal Reserve holiday says banks closed in the US', bad.length === 0, bad.join(','));
  const notFed = Object.keys(MARKET_NOTES).filter(id => !fed.includes(id) && /Banks closed in the US/.test(MARKET_NOTES[id]));
  assert('no other holiday claims US banks closed', notFed.length === 0, notFed.join(','));
  assert('Good Friday: US banks open, markets closed', /US banks open, US stock markets closed/.test(MARKET_NOTES.good_friday));
}
{
  // v66: Profile backup in Drive sync. Invented sample values only.
  const S = await import('./sync.js');
  const Pm = await import('./profile.js');
  const store = {}; const prev = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  store[Pm.BDAY_KEY] = '2000-01-02'; store[Pm.SUPPS_KEY] = 'Sample A';
  const first = Pm.localProfile(10);
  assert('v66: set Profile values go to Drive with an edit time', first[Pm.BDAY_KEY].v === '2000-01-02' && first[Pm.BDAY_KEY].t === 10 && !first[Pm.NAME_KEY]);
  const drive = { format: 'captains-log', days: {}, profile: first };
  Pm.takeProfile(S.mergeDocs({ format: 'captains-log', days: {}, profile: first }, drive).doc.profile, []);
  for (const k of Object.keys(store)) delete store[k]; // browser storage wiped
  const m = S.mergeDocs({ format: 'captains-log', days: {}, profile: Pm.localProfile(20) }, drive);
  Pm.takeProfile(m.doc.profile, m.profA);
  assert('v66: a wiped browser gets its birthday and checklist back from Drive', store[Pm.BDAY_KEY] === '2000-01-02' && store[Pm.SUPPS_KEY] === 'Sample A');
  delete store[Pm.SUPPS_KEY];
  const m2 = S.mergeDocs({ format: 'captains-log', days: {}, profile: Pm.localProfile(30) }, m.doc);
  assert('v66: clearing a field on purpose reaches Drive', m2.doc.profile[Pm.SUPPS_KEY].v === '' && m2.toB.length > 0 && !m2.profA.length);
  store[Pm.BDAY_KEY] = '2000-03-04';
  const m3 = S.mergeDocs({ format: 'captains-log', days: {}, profile: Pm.localProfile(40) }, m2.doc);
  assert('v66: a newer edit here beats the older Drive copy', m3.doc.profile[Pm.BDAY_KEY].v === '2000-03-04');
  assert('v66: old Drive files without a profile still load', JSON.stringify(S.validDoc({ format: 'captains-log', days: {} }).profile) === '{}');
  globalThis.localStorage = prev;
}
{
  // v67: a browser that blocks storage (private mode, Lockdown Mode) or is out of space must still show the calendar.
  const files = ['app.js', 'captains-log.js', 'profile.js', 'weather.js', 'scene.js', 'sync-ui.js', 'paste.js', 'tracker.js', 'mec.js'];
  const bare = [];
  for (const f of files) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8');
    const stack = []; let line = 1, prev = '';
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === '\n') { line++; continue; }
      if (/\s/.test(c)) continue;
      if (c === '{') { stack.push(/\btry$/.test(prev)); prev = ''; continue; }
      if (c === '}') { stack.pop(); prev = ''; continue; }
      if (/localStorage/.test(src.slice(i, i + 12)) && /[.\[]/.test(src[i + 12] || '') && !/\w/.test(src[i - 1] || '') && !stack.includes(true)) bare.push(`${f}:${line}`);
      prev = (prev + c).slice(-8);
    }
  }
  assert('v67: every localStorage use in served code sits inside a try', bare.length === 0, bare.join(','));
}
{
  console.log('\n--- v68: editorial restyle (Source Serif 4 and Inter, navy, paper and gold, no em dashes or tildes) ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = src('./index.html'), css = src('./styles.css');
  const fonts = (html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+"/) || [''])[0];
  assert('index.html loads Source Serif 4 and Inter', /family=Inter:wght@400;500;600/.test(fonts) && /family=Source\+Serif\+4/.test(fonts));
  assert('index.html no longer loads Cinzel or Cormorant', !/Cinzel|Cormorant/.test(html));
  const root = css.slice(css.indexOf(':root {'), css.indexOf('/* Paper light variant */'));
  const light = css.slice(css.indexOf('[data-theme="light"] {'), css.indexOf('*, *::before'));
  assert('styles.css dark palette is navy #101828 with gold #c4a672', /--bg: #101828;/.test(root) && /--bg-elev: #172238;/.test(root) && /--bg-deep: #0b111d;/.test(root) && /--gold: #c4a672;/.test(root));
  assert('styles.css light palette is paper #f8f8f8 with readable gold #80643a', /--bg: #f8f8f8;/.test(light) && /--gold: #80643a;/.test(light) && /--gold-bright: #80643a;/.test(light) && /--accent: #80643a;/.test(light));
  assert('styles.css hides buttons and icon buttons marked hidden', /\.btn\[hidden\], \.icon-btn\[hidden\] \{ display: none; \}/.test(css));
  assert('styles.css drops Cinzel, Cormorant and lavender pearl', !/Cinzel|Cormorant|b9a6e8/i.test(css));
  assert('styles.css uses Source Serif 4 for headings and Inter for body', /--serif: "Source Serif 4"/.test(css) && /--display: "Source Serif 4"/.test(css) && /--font: Inter,/.test(css));
  assert('no em dashes or tildes in index.html or styles.css', !/[\u2014~]/.test(html) && !/[\u2014~]/.test(css));
  assert('theme-color meta matches the navy ground', /<meta name="theme-color" content="#101828" \/>/.test(html));
}
{
  console.log('\n--- v69: no descriptor under the Enter Aretoria button ---');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = src('./index.html'), css = src('./styles.css');
  const card = (html.match(/<a class="portal-card portal-link"[\s\S]*?<\/a>/) || [''])[0];
  assert('Aretoria card keeps the Enter Aretoria button linking to casswaters.github.io/aretoria', /href="https:\/\/casswaters\.github\.io\/aretoria\/"/.test(card) && /class="btn primary portal-enter">Enter Aretoria<\/span>/.test(card));
  assert('descriptor "Opens casswaters.github.io/aretoria" is gone from the card', card.length > 0 && !/portal-note|Opens casswaters/i.test(html));
  assert('unused descriptor style removed', !/portal-note/.test(css));
}


{
  console.log('\n--- v70: saved-day dots, history search, rhythm line, memory links, layout ---');
  const T = await import('./tracker.js?v=t70');
  const src = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const html = src('./index.html'), css = src('./styles.css'), app = src('./app.js'), cl = src('./captains-log.js');
  assert('saved day: text, checks and hand ticks count; blanks and empty objects do not', T.hasEntry({ notes: 'Walked' }) && T.hasEntry({ s1: true }) && T.hasEntry({ trk_care: true }) && !T.hasEntry({}) && !T.hasEntry({ notes: '   ', s1: false, trk_care: false }) && !T.hasEntry(null));
  const days = [
    ['2026-12-01', { notes: 'Morning walk by the river, then reading.' }],
    ['2026-12-10', { g1: 'Quiet morning', notes: 'A walk downtown' }],
    ['2026-12-15', { notes: 'No exercise' }],
    ['2026-12-18', { notes: '' }],
    ['2026-12-20', { ate: 'WALK and soup' }],
    ['mec-log-edits', { notes: 'walk' }]
  ];
  const hits = T.searchDays(days, 'walk');
  assert('search: case-insensitive, newest first, skips blank days and non-day keys', hits.map((h) => h.iso).join() === '2026-12-20,2026-12-10,2026-12-01', hits.map((h) => h.iso).join());
  assert('search: snippet holds the matched text', /walk/i.test(hits[2].snippet) && hits[0].snippet.startsWith('WALK'), JSON.stringify(hits));
  assert('search: empty query gives nothing, no match gives nothing, at most 8 results', T.searchDays(days, '  ').length === 0 && T.searchDays(days, 'zebra').length === 0 && T.searchDays(Array.from({ length: 12 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, { notes: 'walk' }]), 'walk').length === 8);
  assert('time parsing: clear times only', T.parseClock('6:30') === 390 && T.parseClock('6:30 AM') === 390 && T.parseClock('0630') === 390 && T.parseClock('18:45') === 1125 && T.parseClock('10:30 pm') === 1350 && T.parseClock('12:15 AM') === 15 && T.parseClock('7pm') === 1140 && T.parseClock('later') === null && T.parseClock('') === null && T.parseClock('25:00') === null && T.parseClock(undefined) === null);
  assert('clock format is 12-hour with AM/PM', T.formatClock(375) === '6:15 AM' && T.formatClock(1350) === '10:30 PM' && T.formatClock(1470) === '12:30 AM' && T.formatClock(720) === '12:00 PM');
  const wk = new Map([
    ['2026-12-21', { wake: '6:00', bed: '10:00 PM' }],
    ['2026-12-20', { wake: '6:30 AM', bed: '12:30 AM' }],
    ['2026-12-19', { wake: '6:15', bed: 'sometime' }],
    ['2026-12-18', { wake: 'early' }],
    ['2026-12-10', { wake: '9:00' }]
  ]);
  const av = T.rhythmAverages(wk, '2026-12-21');
  assert('7-day wake average uses only real parseable days inside the window', av.wake && av.wake.n === 3 && T.formatClock(av.wake.mins) === '6:15 AM', JSON.stringify(av));
  assert('bed average counts a time after midnight as late, and hides under 3 real days', av.bed === null && (() => { const m = new Map(wk); m.set('2026-12-18', { bed: '11:00 PM' }); const b = T.rhythmAverages(m, '2026-12-21').bed; return b && b.n === 3 && T.formatClock(b.mins) === '11:10 PM'; })());
  assert('averages hidden with no data at all', T.rhythmAverages(new Map(), '2026-12-21').wake === null && T.rhythmAverages(new Map(), '2026-12-21').bed === null);
  const saved = new Set(['2026-12-21', '2026-12-19', '2026-12-15', '2026-12-14']);
  assert('gentle momentum counts saved days in the 7 ending on the viewed day', T.loggedOfLast7(saved, '2026-12-21') === 3 && T.loggedOfLast7(saved, '2026-12-18') === 2 && T.loggedOfLast7(new Set(), '2026-12-21') === 0);
  const iso = (g) => g && T.isoOfG(g);
  assert('one year ago keeps the same Gregorian date and skips Feb 29 before a non-leap year', iso(T.oneYearAgo({ year: 2026, month: 12, day: 21 })) === '2025-12-21' && T.oneYearAgo({ year: 2024, month: 2, day: 29 }) === null && iso(T.oneYearAgo({ year: 2025, month: 2, day: 29 })) === '2024-02-29' && T.oneYearAgo({ year: 2100, month: 2, day: 29 }) === null);
  assert('one cycle ago is 10 days earlier, across month and year ends', iso(T.oneCycleAgo({ year: 2026, month: 12, day: 21 })) === '2026-12-11' && iso(T.oneCycleAgo({ year: 2026, month: 1, day: 5 })) === '2025-12-26' && iso(T.oneCycleAgo({ year: 2024, month: 3, day: 5 })) === '2024-02-24');
  assert('calendar cells carry their date and a gold dot when the day is saved', /cell\.dataset\.iso = iso;/.test(app) && /log-dot/.test(app) && /hasEntry\(JSON\.parse\(localStorage\.getItem\('mec-log:' \+ iso\)/.test(app) && /\.day-cell \.log-dot \{ position: absolute; top: 4px; right: 4px;/.test(css));
  assert('dots refresh after a save and after Drive sync changes days', /addEventListener\('mec-log-saved', refreshLoggedDots\)/.test(app) && /if \(isos\.length\) \{ try \{ window\.dispatchEvent\(new CustomEvent\('mec-log-saved'/.test(cl));
  assert('search box and results live in the log header', /id="log-search"[^>]*placeholder="Search past days"/.test(html) && /id="log-search-results"/.test(html));
  assert('rhythm line and memory links exist and start hidden', /id="log-rhythm" hidden/.test(html) && /id="log-memory" hidden/.test(html) && /n >= 1/.test(cl));
  assert('Paste a note is the primary gold button', /class="btn xs primary" id="log-paste-btn"/.test(html) && /#log-paste-btn\.primary/.test(css));
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
  const horiz = (body) => [...body.matchAll(/(padding(?:-inline(?:-start|-end)?|-left|-right)?):\s*([^;]+);/g)].map((m) => { const v = m[2].trim().split(/\s+/); return m[1] === 'padding' ? v[Math.min(1, v.length - 1)] : v[0]; });
  assert('boundary: log actions wrap by content, never an equal-column grid', !rules.some((r) => /log-actions/.test(r.sel) && /grid-auto-columns|grid-template-columns/.test(r.body)) && /\.log-actions \{ display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;/.test(css));
  assert('boundary: .btn.xs keeps at least 8px side padding in every rule', rules.filter((r) => /\.btn\.xs\s*$/.test(r.sel)).every((r) => horiz(r.body).every((v) => /^\d/.test(v) && parseFloat(v) >= 8)));
  assert('boundary: no .log-actions button squeezes its padding or width', !rules.some((r) => /log-actions/.test(r.sel) && /padding-inline:\s*[0-7]px|min-width:\s*0/.test(r.body)));
  assert('boundary: month grid columns cannot outgrow the card', /\.month-grid \{[^}]*grid-template-columns: repeat\(10, minmax\(0, 1fr\)\)/.test(css));
  assert('boundary: Profile fields stack full width, beliefs are textareas', /\.log-settings-grid \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/.test(css) && !/<input type="text" id="log-word-/.test(cl));
  {
    const bc = readFileSync(new URL('./check-boundaries.mjs', import.meta.url), 'utf8');
    assert('boundary: check-boundaries.mjs covers 7 viewports, both themes, clean and seeded, and the five violation classes', ['360, 780', '375, 812', '390, 844', '768, 1024', '1024, 900', '1280, 900', '1440, 900'].every((v) => bc.includes('[' + v + ']')) && /THEMES = \['dark', 'light'\]/.test(bc) && /STATES = \['clean', 'seeded'\]/.test(bc) && ['page-overflow-x', 'element-overflow', 'text-clearance', 'child-outside-parent', 'sibling-overlap'].every((k) => bc.includes(k)));
  }
  assert('desktop Aretoria card is compact and sticky, equal-height log row kept', /\.tri-portal \{ align-self: start; \}/.test(css) && /\.tri-portal \.portal-card \{ flex: 0 0 auto; position: sticky; top: 80px; \}/.test(css));
  assert('8-segment tracker progress bar beside the count', /class="trk-prog" data-prog/.test(cl) && /\.trk-prog i\.on \{ background: var\(--gold\)/.test(css));
  assert('desktop keys: arrows or brackets step days, t is Today, / focuses search', /ArrowLeft.*\['\]/.test(cl) || (/e\.key === '\['/.test(cl) && /e\.key === '\]'/.test(cl) && /searchIn\.focus\(\)/.test(cl)));
  assert('cue notes are not slanted', /\.log-cue-note \{ font-style: normal; \}/.test(css));
  assert('150ms transitions turn off for reduced motion', /@media \(prefers-reduced-motion: no-preference\) \{\n  \.btn, \.icon-btn, \.tab, \.day-cell, \.trk-box[^}]*150ms ease/.test(css));
  {
    const src = readFileSync(new URL('./captains-log.js', import.meta.url), 'utf8');
    const decl = src.indexOf('let searchTimer = null;'), fn = src.indexOf('function searchClose(clear) {');
    const body = src.slice(fn, src.indexOf('\n}', fn));
    assert('history search: closing cancels a pending search, declared first', decl >= 0 && decl < fn && /^\s*clearTimeout\(searchTimer\);/m.test(body));
    assert('history search: an outside click always closes, even before results show', src.includes("document.addEventListener('click', (e) => { if (!e.target.closest('.log-search')) searchClose(false); });"));
  }
  assert('v70 copy has no em dashes or tildes', ![html, css, app, cl, src('./tracker.js')].some((f) => /[\u2014~]/.test(f)));
}


console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);
