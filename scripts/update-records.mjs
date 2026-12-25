// 「運動紀錄」資料更新腳本（本機執行，不進 CI、不連網）。
//
// 資料流：
//   Strava 清理後 CSV ──┐
//   月統計 CSV ─────────┼─> 本腳本 ──> src/data/records.json（前端唯一讀取的資料）
//   data/records/frozen.json（過去年度，凍結）
//   data/records/static.json（沿用原頁的數字與文字）
//
// 每週更新（只換當年度逐筆檔與月統計）：
//   npm run update:records -- --activities <當年度逐筆.csv> --monthly <月統計.csv> [--as-of 2026-12-28]
//
// 年度交接（新年度第一次、或要重建凍結檔）：把所有已完成年度的 CSV 一起丟進來
//   npm run update:records -- --freeze <2019-2020.csv> <2021-2022.csv> <2023-2025.csv> --monthly <月統計.csv> --through 2025
//   之後再用上面的每週指令接當年度。
//
// 過去年度（frozen.json）在每週更新時只讀不寫。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FROZEN = path.join(ROOT, 'data/records/frozen.json');
const STATIC = path.join(ROOT, 'data/records/static.json');
const OUT = path.join(ROOT, 'src/data/records.json');

const MIN_SECONDS = 300; // 「次數」只算 5 分鐘以上
const WINDOW = 84; // 前 12 週
const DAY = 86400000;

// ---------- 小工具 ----------
function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map((h) => h.replace(/^﻿/, ''));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const readCsv = (f) => parseCsv(fs.readFileSync(f, 'utf8'));
const d2 = (n) => Math.round(n * 100) / 100;
const d1 = (n) => Math.round(n * 10) / 10;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const ms = (s) => Date.parse(s + 'T00:00:00Z');
const fail = (m) => { console.error('✗ ' + m); process.exit(1); };
const warn = (m) => console.warn('! ' + m);
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const argList = (name) => {
  const i = process.argv.indexOf(name); if (i < 0) return [];
  const out = []; for (let j = i + 1; j < process.argv.length && !process.argv[j].startsWith('--'); j++) out.push(process.argv[j]);
  return out;
};
const fmtHMS = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.round(s % 60); return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const toSec = (t) => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);

const CAT = { 游泳: 'swim', 騎車: 'bike', 跑步: 'run' };

function loadActivities(files) {
  const raw = files.flatMap(readCsv);
  const ids = new Set();
  const acts = [];
  let dup = 0;
  for (const r of raw) {
    if (ids.has(r.activity_id)) fail(`活動 ID 重複：${r.activity_id}（檔案之間有重疊？）`);
    ids.add(r.activity_id);
    if (r.duplicate_of) { dup++; continue; }
    acts.push({
      id: r.activity_id,
      start: r.start_local,
      date: r.start_local.slice(0, 10),
      hour: Number(r.start_local.slice(11, 13)),
      cat: CAT[r.category] || 'other',
      sport: r.sport_type,
      trainer: r.is_trainer === '1',
      dist: Number(r.distance_m) || 0,
      sec: Number(r.used_s) || 0,
    });
  }
  acts.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  return { acts, rawCount: raw.length, dupCount: dup };
}

function yearStats(acts, year) {
  const a = acts.filter((x) => x.date.startsWith(String(year)));
  const sum = (c) => a.filter((x) => x.cat === c).reduce((s, x) => s + x.sec, 0) / 3600;
  const valid = a.filter((x) => x.sec >= MIN_SECONDS);
  const km = (c) => a.filter((x) => x.cat === c).reduce((s, x) => s + x.dist, 0) / 1000;
  const bike = sum('bike'), run = sum('run'), swim = sum('swim');
  return {
    year, total: d1(bike + run + swim), bike: d1(bike), run: d1(run), swim: d1(swim),
    runKm: Math.round(km('run')), bikeKm: Math.round(km('bike')), swimKm: d1(km('swim')),
    count: valid.length, activeDays: new Set(valid.map((x) => x.date)).size,
    _raw: { bike, run, swim, runKm: km('run'), bikeKm: km('bike'), swimKm: km('swim') },
  };
}

function dailyEndurance(acts, startMs, endMs) {
  const n = Math.round((endMs - startMs) / DAY) + 1;
  const v = new Array(n).fill(0);
  for (const a of acts) {
    if (a.cat === 'other') continue;
    const i = Math.round((ms(a.date) - startMs) / DAY);
    if (i >= 0 && i < n) v[i] += a.sec / 3600;
  }
  return v;
}

function shortRunQuarters(acts) {
  const q = {};
  for (const a of acts) {
    if (a.cat !== 'run' || !a.trainer || a.dist < 3000 || a.dist > 6000) continue;
    const k = `${a.date.slice(0, 4)}Q${Math.floor((Number(a.date.slice(5, 7)) - 1) / 3) + 1}`;
    (q[k] ||= []).push(a.sec / (a.dist / 1000));
  }
  const median = (v) => { const s = [...v].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  return Object.fromEntries(Object.entries(q).map(([k, v]) => [k, { n: v.length, secPerKm: Math.round(median(v)) }]));
}

function monthlyFrom(file) {
  const out = {};
  for (const r of readCsv(file)) out[r['月份']] = Number(r['耐力時數']);
  return out;
}

// ---------- 凍結過去年度 ----------
function freeze() {
  const files = argList('--freeze');
  const through = Number(arg('--through'));
  const monthlyFile = arg('--monthly');
  if (!files.length || !through || !monthlyFile) fail('用法：--freeze <csv...> --through <年> --monthly <月統計.csv>');
  const { acts } = loadActivities(files);
  const past = acts.filter((a) => Number(a.date.slice(0, 4)) <= through);
  const start = past[0].date;
  const end = `${through}-12-31`;
  const years = [];
  for (let y = Number(start.slice(0, 4)); y <= through; y++) { const s = yearStats(past, y); delete s._raw; years.push(s); }
  const monthly = monthlyFrom(monthlyFile);
  const months = Object.fromEntries(Object.entries(monthly).filter(([m]) => Number(m.slice(0, 4)) <= through));
  const sq = shortRunQuarters(past);
  const frozen = {
    _說明: '過去年度的凍結資料。每週更新不會改這個檔；只有年度交接時用 --freeze 重建。不含逐筆活動，只有彙總。',
    through, firstDate: start,
    daily: { start, hours: dailyEndurance(past, ms(start), ms(end)).map((x) => d2(x)) },
    years,
    totals: {
      runKm: d1(past.filter((a) => a.cat === 'run').reduce((s, a) => s + a.dist, 0) / 1000),
      bikeKm: d1(past.filter((a) => a.cat === 'bike').reduce((s, a) => s + a.dist, 0) / 1000),
      swimKm: d1(past.filter((a) => a.cat === 'swim').reduce((s, a) => s + a.dist, 0) / 1000),
    },
    counts: { raw: loadActivities(files).rawCount, dup: loadActivities(files).dupCount, valid: past.length },
    activeDates: [...new Set(past.filter((a) => a.sec >= MIN_SECONDS).map((a) => a.date))],
    months,
    shortRunQuarters: Object.fromEntries(Object.entries(sq).filter(([k]) => Number(k.slice(0, 4)) <= through)),
  };
  fs.writeFileSync(FROZEN, JSON.stringify(frozen) + '\n');
  console.log(`✓ 已凍結到 ${through}：${years.length} 年，${past.length} 筆（不含重複）→ ${path.relative(ROOT, FROZEN)}`);
}

// ---------- 每週更新 ----------
function update() {
  const actFile = arg('--activities');
  const monthlyFile = arg('--monthly');
  if (!actFile || !monthlyFile) fail('用法：--activities <當年度逐筆.csv> --monthly <月統計.csv> [--as-of YYYY-MM-DD]');
  if (/2023-2026|\/strava_activities_2023-2026/.test(actFile)) fail('這是改版前的舊檔（2023-2026），請用 2026 當年度檔。');
  if (!fs.existsSync(FROZEN)) fail('找不到 data/records/frozen.json，請先用 --freeze 建立。');
  const frozen = JSON.parse(fs.readFileSync(FROZEN, 'utf8'));
  const stat = JSON.parse(fs.readFileSync(STATIC, 'utf8'));
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;

  const { acts, rawCount, dupCount } = loadActivities([actFile]);
  const Y = frozen.through + 1;
  const bad = acts.filter((a) => !a.date.startsWith(String(Y)));
  if (bad.length) fail(`當年度檔應該只有 ${Y} 年的活動，卻有 ${bad.length} 筆是別的年份（例如 ${bad[0].date}）。若已跨年，請先用 --freeze 交接。`);
  if (!acts.length) fail('當年度檔是空的。');

  const last = acts[acts.length - 1];
  const dataThrough = last.start;
  const asOf = arg('--as-of') || new Date().toLocaleDateString('sv-SE');
  if (asOf <= dataThrough.slice(0, 10)) warn(`as-of（${asOf}）不晚於資料最後一天（${dataThrough.slice(0, 10)}）。`);

  // 與上次比：只接新的
  let added = acts.length;
  if (prev) {
    const prevLast = prev.meta.lastActivityId;
    if (acts.some((a) => a.id === prevLast)) {
      const idx = acts.findIndex((a) => a.id === prevLast);
      added = acts.length - idx - 1;
    } else warn(`新檔裡找不到上次的最後一筆活動 ${prevLast}，無法確認是接續（仍會整年重算）。`);
    if (dataThrough < prev.meta.dataThrough) warn(`新檔的資料範圍（${dataThrough}）比上次（${prev.meta.dataThrough}）還早。`);
  }

  // 每日耐力時數 = 凍結 + 當年度
  const asOfMs = ms(asOf);
  const endMs = Math.min(asOfMs - DAY, ms(`${Y}-12-31`));
  const startMs = ms(frozen.daily.start);
  const cur = dailyEndurance(acts, ms(`${Y}-01-01`), endMs);
  const daily = [...frozen.daily.hours, ...cur];
  const dayCount = daily.length;
  if (startMs + (dayCount - 1) * DAY !== endMs) fail('每日序列長度與日期對不上。');
  const avgAt = (i) => { let s = 0; for (let k = i - WINDOW + 1; k <= i; k++) if (k >= 0) s += daily[k]; return s / 12; };
  const first = WINDOW - 1; // 第一個完整 12 週視窗
  const ridge = [];
  let peak = { v: -1 }, low = { v: 1e9 };
  for (let i = first; i < dayCount; i++) {
    const v = avgAt(i); ridge.push(d2(v));
    if (v > peak.v) peak = { v, i };
    if (v < low.v) low = { v, i };
  }
  const at = (i) => iso(startMs + i * DAY);
  const nowV = avgAt(dayCount - 1);

  // 年度
  const cy = yearStats(acts, Y); const raw = cy._raw; delete cy._raw;
  const years = [...frozen.years, cy];
  const months = { ...frozen.months, ...Object.fromEntries(Object.entries(monthlyFrom(monthlyFile)).filter(([m]) => m.startsWith(String(Y)))) };

  // 連續週數（週一起算，每週至少一次 5 分鐘以上活動）
  const active = new Set([...frozen.activeDates, ...acts.filter((a) => a.sec >= MIN_SECONDS).map((a) => a.date)]);
  const monday = (m) => { const dow = (new Date(m).getUTCDay() + 6) % 7; return m - dow * DAY; };
  let streak = 0;
  for (let w = monday(ms(dataThrough.slice(0, 10))); ; w -= 7 * DAY) {
    let any = false; for (let k = 0; k < 7; k++) if (active.has(iso(w + k * DAY))) any = true;
    if (!any) break; streak++;
  }
  const streakStart = iso(monday(ms(dataThrough.slice(0, 10))) - (streak - 1) * 7 * DAY);

  // 短跑
  const sq = { ...frozen.shortRunQuarters, ...Object.fromEntries(Object.entries(shortRunQuarters(acts)).filter(([k]) => k.startsWith(String(Y)))) };
  const shortPoints = Object.entries(sq).filter(([, v]) => v.n >= 6).sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => ({ q: k, year: Number(k.slice(0, 4)) + (Number(k[5]) - 1) / 4 + 0.125, n: v.n, secPerKm: v.secPerKm }));
  if (shortPoints.length) { shortPoints[0].label = fmtHMS(shortPoints[0].secPerKm); shortPoints[shortPoints.length - 1].label = fmtHMS(shortPoints.at(-1).secPerKm); }

  // 每週進度
  const wEnd = asOfMs - DAY, wStart = wEnd - 6 * DAY;
  const inWin = acts.filter((a) => a.cat !== 'other' && ms(a.date) >= wStart && ms(a.date) <= wEnd && a.sec >= MIN_SECONDS);
  const longest = [...inWin].sort((a, b) => b.sec - a.sec)[0];
  const label = (a) => (a.sport === 'VirtualRide' || (a.sport === 'Ride' && a.trainer) ? '室內騎車' : a.cat === 'bike' ? '戶外騎車' : a.cat === 'run' ? (a.trainer ? '室內跑步' : '戶外跑步') : '游泳');
  const entry = {
    asOf, from: iso(wStart), to: iso(wEnd),
    hours: d1(inWin.reduce((s, a) => s + a.sec, 0) / 3600), count: inWin.length,
    longest: longest ? { label: label(longest), minutes: Math.round(longest.sec / 60) } : null,
    avg12: d1(avgAt(dayCount - 1)), pctOfPeak: Math.round((nowV / peak.v) * 100),
    dataThrough,
  };
  const progress = [entry, ...(prev?.progress || []).filter((e) => e.asOf !== asOf)].sort((a, b) => (a.asOf < b.asOf ? 1 : -1));
  if (dataThrough.slice(0, 10) < iso(wEnd)) warn(`每週進度的視窗到 ${iso(wEnd)}，但資料只到 ${dataThrough}，這一週的數字可能還不完整。`);

  // 比賽：分項與完賽時間取自獎牌內容（單一來源），賽前訓練量由每日序列重算
  const { items } = loadContent();
  const medal = (id) => items.find((i) => i.id === id) || fail(`找不到獎牌 ${id}`);
  const pre12 = (date) => { const i = Math.round((ms(date) - startMs) / DAY); let s = 0; for (let k = i - WINDOW; k < i; k++) if (k >= 0 && k < dayCount) s += daily[k]; return d1(s / 12); };
  const lava = stat.lava.races.map((r) => {
    const m = medal(r.medalId); const sp = m.splits;
    return { year: r.year, medalId: r.medalId, date: m.date, weeklyHours: r.weeklyHours ?? pre12(m.date), temp: r.temp, finish: toSec(m.finishTime), swim: toSec(sp.swim), t1: toSec(sp.t1), bike: toSec(sp.bike), t2: toSec(sp.t2), run: toSec(sp.run) };
  });
  const i113 = stat.half113.races.map((r) => { const m = medal(r.medalId); return { ...r, finish: toSec(m.finishTime), date: m.date }; });

  // 現在 vs 最佳
  const bests = stat.bests.items.map((b) => ({ ...b, pct: Math.round((b.bestSeconds / b.nowSeconds) * 100) }));
  bests.push({ key: 'hours', label: '每週訓練時數', color: 'navy', pct: Math.round((Number(d1(nowV)) / Number(d1(peak.v))) * 100), caption: `高峰 ${d1(peak.v)} 小時，現在 ${d1(nowV)} 小時` });

  // 年齡拆解
  const a = stat.age;
  const expectNow = Math.round((a.timeThenSeconds * a.factorThen) / a.factorNow);
  const age = { ...a, expectNowSeconds: expectNow, ageSeconds: expectNow - a.timeThenSeconds, otherSeconds: a.timeNowSeconds - expectNow };

  const totals = {
    runKm: Math.round(frozen.totals.runKm + raw.runKm), bikeKm: Math.round(frozen.totals.bikeKm + raw.bikeKm), swimKm: Math.round(frozen.totals.swimKm + raw.swimKm),
  };
  const count = frozen.counts.valid + acts.length;

  const out = {
    meta: {
      asOf, dataThrough, firstDate: frozen.firstDate, lastActivityId: last.id,
      rawCount: frozen.counts.raw + rawCount, dupCount: frozen.counts.dup + dupCount, count, currentYear: Y,
      weeksStreak: streak, streakStart,
    },
    hero: {
      start: at(first), series: ridge,
      peak: { date: at(peak.i), value: d1(peak.v) }, low: { date: at(low.i), value: d1(low.v) }, now: { date: at(dayCount - 1), value: d1(nowV), pct: bests.at(-1).pct },
      ageRange: stat.ageRange,
      annotations: stat.heroAnnotations,
    },
    progress,
    bests: { note: stat.bests.note, items: bests },
    age,
    longRun: stat.longRun,
    shortRun: { ...stat.shortRun, points: shortPoints },
    years, yearlyStories: stat.yearlyStories,
    months, heatmapCaption: stat.heatmapCaption,
    lava: { title: stat.lava.title, intro: stat.lava.intro, races: lava },
    half113: { title: stat.half113.title, text: stat.half113.text, races: i113 },
    highlights: {
      title: stat.highlights.title,
      items: [
        ...stat.highlights.items.slice(0, 3),
        stat.highlights.items[3],
        { value: totals.runKm.toLocaleString('en-US'), unit: '公里', title: '跑步總里程', sub: `另外騎了 ${totals.bikeKm.toLocaleString('en-US')} 公里，游了 ${totals.swimKm} 公里` },
        { value: String(streak), unit: '週', title: '目前連續運動', sub: `每週至少一次，從 ${Number(streakStart.slice(0, 4))} 年 ${Number(streakStart.slice(5, 7))} 月底到現在` },
      ],
    },
    method: stat.method.map((s) => s.replace('{firstDate}', frozen.firstDate.replaceAll('-', '/').replace(/\/0/g, '/')).replace('{dataThrough}', dataThrough.slice(0, 10).replaceAll('-', '/').replace(/\/0/g, '/')).replace('{rawCount}', (frozen.counts.raw + rawCount).toLocaleString('en-US')).replace('{dupCount}', String(frozen.counts.dup + dupCount)).replace('{count}', count.toLocaleString('en-US'))),
    caveats: stat.caveats,
    frequency: stat.frequency,
    plan: stat.plan,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(`✓ ${path.relative(ROOT, OUT)}`);
  console.log(`  資料到 ${dataThrough}（最後一筆 ${last.id}），as-of ${asOf}；本次新增 ${added} 筆活動`);
  console.log(`  山稜：最高 ${d1(peak.v)}（${at(peak.i)}）、最低 ${d1(low.v)}（${at(low.i)}）、現在 ${d1(nowV)}（${pct(nowV, peak.v)}%）`);
  console.log(`  每週進度 ${entry.from}～${entry.to}：${entry.hours} 小時、${entry.count} 次、最長 ${entry.longest ? `${entry.longest.label} ${entry.longest.minutes} 分` : '—'}`);
  console.log(`  連續 ${streak} 週（自 ${streakStart}）；總跑步 ${totals.runKm} 公里、騎 ${totals.bikeKm}、游 ${totals.swimKm}`);
}
const pct = (a, b) => Math.round((a / b) * 100);

if (process.argv.includes('--freeze')) freeze();
else update();
