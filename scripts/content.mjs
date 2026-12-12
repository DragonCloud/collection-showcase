// 內容收集器：讀取 content/<section>/*.md（YAML front matter + Markdown 故事），
// 驗證欄位、執行隱私檢查，輸出給前端使用的展件陣列。
// Vite 插件（dev／build）、check-content 與 postbuild 都共用這支，確保規則一致。
//
// ⚠ 隱私規則（寫死在程式裡，不提供開關）：
//   - Kai 的作品一律只稱「Kai」；front matter 不得出現全名、生日、年齡、學校、住址等欄位，
//     正文與欄位文字也會掃描「幾歲」「國小」「幼兒園」「學校」「生日」等字樣，命中即建置失敗。
//   - 任何館區都不得出現價格、庫存、購買狀態等欄位（這是展覽站，不是商店或盤點表）。
//   - notionUrl 只給作者自己對照，不會輸出到前端 JSON 或任何 HTML。
//   - visibility: hidden 的展件完全不進打包結果。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT_DIR = path.join(ROOT, 'content');
export const PUBLIC_DIR = path.join(ROOT, 'public');

export const SECTIONS = ['medals', 'collectibles', 'kai'];
export const SPORTS = ['triathlon', 'running', 'obstacle', 'hyrox', 'swimming', 'cycling', 'other'];
export const KAI_TYPES = ['畫作', '卡片', '手作', '紀念物', '其他'];
export const KAI_TYPES = ['畫作', '卡片', '手作', '紀念物', '其他'];
export const VISIBILITIES = ['public', 'unlisted', 'hidden'];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

const KNOWN_KEYS = new Set([
  'id', 'section', 'name', 'subtitle', 'summary', 'date', 'photos', 'model', 'modelPoster',
  'visibility', 'featured', 'tags', 'notionUrl',
  // 獎牌
  'event', 'location', 'sport', 'distance', 'finishTime',
  'venue', 'bib', 'milestones', 'splits', 'weather',
  'personalBest',
  // 收藏品（v2 預留）；series 也給獎牌當賽事系列用
  'maker', 'series',
  // Kai 作品
  'medium', 'size', 'type', 'title',
]);

/** 任何館區都禁止的欄位：價格、庫存、購買狀態 */
const BANNED_KEYS_ALL = [
  'price', 'cost', 'msrp', 'paid', 'stock', 'inventory', 'quantity', 'purchased', 'purchaseDate',
  'backlog', 'unbuilt', 'arrival', '價格', '售價', '庫存', '數量',
];
/** Kai 作品禁止的欄位：任何可識別孩子身分的資料 */
const BANNED_KEYS_KAI = [
  'age', 'birthday', 'birthdate', 'birth', 'dob', 'school', 'class', 'grade', 'fullName',
  'realName', 'surname', 'lastName', 'address', 'city', 'location', 'district',
  '年齡', '生日', '學校', '班級', '全名', '地址',
];
/** Kai 作品文字中禁止的字樣（避免無意間寫出年齡、學校、生日） */
const KAI_TEXT_PATTERNS = [
  /\d+\s*(歲|岁)/, /[一二三四五六七八九十兩]\s*歲/, /國小|國中|小學|幼兒園|幼稚園|托嬰|學校|校園|班級|老師/,
  /生日|出生/, /\b(age|school|kindergarten|birthday)\b/i,
];
/** 所有館區禁止的電商用語 */
const COMMERCE_PATTERNS = [/NT\$\s*\d/, /售價|定價|特價|購物車|庫存|新品上市|未到貨|未組/];

function splitFrontMatter(raw, file) {
  const text = raw.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) throw new Error(`${file}: 檔案開頭必須是 front matter（---）`);
  const end = text.indexOf('\n---', 4);
  if (end === -1) throw new Error(`${file}: 找不到 front matter 的結尾（---）`);
  const yamlText = text.slice(4, end);
  const body = text.slice(end + 4).replace(/^[^\n]*\n/, '').trim();
  return { yamlText, body };
}

function toStr(v) {
  if (v === null || v === undefined) return undefined;
  const s = String(v).trim();
  return s === '' ? undefined : s;
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(String(v).trim());
  return Number.isFinite(n) ? n : undefined;
}

function pickStrFields(obj, allowed) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const out = {};
  for (const k of allowed) {
    const v = toStr(obj[k]);
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

function normalizeSplits(raw) {
  return pickStrFields(raw, ['swim', 't1', 'bike', 't2', 'run']);
}

function normalizeWeather(raw) {
  const base = pickStrFields(raw, [
    'temperature', 'humidity', 'wind', 'precipitation', 'summary',
    'sourceUrl', 'sourceLabel', 'stationNote',
  ]);
  const hours = Array.isArray(raw?.hours)
    ? raw.hours
        .map((h) => {
          const time = toStr(h?.time);
          if (!time) return undefined;
          return {
            time,
            ...pickStrFields(h, ['temperature', 'humidity', 'wind', 'gust', 'precipitation', 'cloud']),
          };
        })
        .filter(Boolean)
    : undefined;
  if (!base && !(hours && hours.length)) return undefined;
  return { ...(base ?? {}), ...(hours && hours.length ? { hours } : {}) };
}


function normalizeSitePath(p) {
  const s = toStr(p);
  if (!s) return undefined;
  if (/^https?:\/\//.test(s)) return s;
  return s.startsWith('/') ? s : `/${s}`;
}

function publicFileExists(sitePath) {
  if (/^https?:\/\//.test(sitePath)) return true;
  return fs.existsSync(path.join(PUBLIC_DIR, decodeURI(sitePath)));
}

/** Markdown → 純文字摘要（列表卡片用） */
function makeSummary(body, max = 72) {
  const firstPara = body.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) ?? '';
  const plain = firstPara
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}

function textOf(item) {
  return [item.name, item.subtitle, item.summary, item.medium, item.size, ...(item.tags ?? []), item.body]
    .filter(Boolean)
    .join('\n');
}

/**
 * 讀取並驗證全部內容。
 * @returns {{ items: object[], all: object[], errors: string[], warnings: string[] }}
 *   items：可輸出到前端的展件（不含 hidden、不含 notionUrl）
 */
export function loadContent() {
  const errors = [];
  const warnings = [];
  const all = [];
  const seen = new Map();

  for (const section of SECTIONS) {
    const dir = path.join(CONTENT_DIR, section);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort();

    for (const file of files) {
      const rel = `content/${section}/${file}`;
      const err = (m) => errors.push(`${rel}: ${m}`);
      const warn = (m) => warnings.push(`${rel}: ${m}`);

      let fm;
      let body;
      try {
        const parts = splitFrontMatter(fs.readFileSync(path.join(dir, file), 'utf8'), rel);
        body = parts.body;
        fm = parseYaml(parts.yamlText) ?? {};
      } catch (e) {
        err(e instanceof Error ? e.message : String(e));
        continue;
      }
      if (typeof fm !== 'object' || Array.isArray(fm)) {
        err('front matter 必須是 key: value 形式');
        continue;
      }

      // —— 隱私與電商欄位檢查 ——
      const keys = Object.keys(fm);
      for (const k of keys) {
        if (BANNED_KEYS_ALL.some((b) => b.toLowerCase() === k.toLowerCase())) {
          err(`禁止的欄位「${k}」：展覽站不放價格、庫存或購買狀態`);
        }
        if (section === 'kai' && BANNED_KEYS_KAI.some((b) => b.toLowerCase() === k.toLowerCase())) {
          err(`禁止的欄位「${k}」：Kai 的作品不得包含年齡、生日、學校、全名或地點`);
        }
        if (!KNOWN_KEYS.has(k) && !errors.some((e) => e.includes(`「${k}」`))) {
          warn(`未知欄位「${k}」會被忽略`);
        }
      }

      const fileSlug = file.replace(/\.md$/, '');
      const id = toStr(fm.id) ?? fileSlug;
      if (!SLUG_RE.test(id)) err(`id「${id}」只能用小寫英文、數字與連字號（例如 lava-dapeng-bay-2025）`);
      if (id !== fileSlug) warn(`id「${id}」與檔名「${fileSlug}」不同，建議一致`);
      const key = `${section}/${id}`;
      if (seen.has(key)) err(`id「${id}」與 ${seen.get(key)} 重複`);
      seen.set(key, rel);

      const declaredSection = toStr(fm.section) ?? section;
      if (declaredSection !== section) err(`section「${declaredSection}」與所在資料夾「${section}」不符`);

      const name = toStr(fm.name) ?? (section === 'kai' ? toStr(fm.title) : undefined);
      if (!name) err('缺少必填欄位 name（展出名稱）');

      let date = toStr(fm.date);
      if (date && !DATE_RE.test(date)) {
        err(`date「${date}」格式錯誤，請用 2025 或 2025-12 或 2025-12-06`);
        date = undefined;
      }
      if (!date && section === 'medals') err('獎牌缺少必填欄位 date（完賽日期，至少年份）');

      const visibility = toStr(fm.visibility) ?? 'public';
      if (!VISIBILITIES.includes(visibility)) err(`visibility 只能是 ${VISIBILITIES.join(' | ')}`);

      const photos = (Array.isArray(fm.photos) ? fm.photos : fm.photos ? [fm.photos] : [])
        .map(normalizeSitePath)
        .filter(Boolean);
      if (photos.length === 0) err('photos 至少要一張（第一張是封面）');
      for (const p of photos) if (!publicFileExists(p)) err(`找不到照片 public${p}`);

      let model = normalizeSitePath(fm.model);
      if (model) {
        if (!/\.glb$/i.test(model)) {
          warn(`model「${model}」不是 .glb，改用館內預設占位`);
          model = undefined;
        } else if (!publicFileExists(model)) {
          warn(`找不到模型 public${model}，暫時改用館內預設占位`);
          model = undefined;
        } else if (!/^https?:/.test(model)) {
          const size = fs.statSync(path.join(PUBLIC_DIR, model)).size;
          if (size > 50 * 1024 * 1024) err(`模型 ${model} 超過 50 MB，請先壓縮（目標 2–8 MB）`);
          else if (size > 8 * 1024 * 1024) warn(`模型 ${model} 約 ${(size / 1048576).toFixed(1)} MB，建議壓到 8 MB 以下`);
        }
      }
      const modelPoster = normalizeSitePath(fm.modelPoster) ?? photos[0];
      if (fm.modelPoster && modelPoster && !publicFileExists(modelPoster)) warn(`找不到 modelPoster public${modelPoster}，改用封面`);

      const tags = (Array.isArray(fm.tags) ? fm.tags : []).map(toStr).filter(Boolean);

      const item = {
        id,
        section,
        name: name ?? id,
        subtitle: toStr(fm.subtitle),
        date,
        year: date ? Number(date.slice(0, 4)) : undefined,
        photos,
        model,
        modelPoster: modelPoster && publicFileExists(modelPoster) ? modelPoster : photos[0],
        visibility,
        featured: fm.featured === true,
        tags,
        summary: toStr(fm.summary) ?? makeSummary(body ?? ''),
        body: body ?? '',
      };

      if (section === 'medals') {
        const sport = toStr(fm.sport);
        if (!sport) err('獎牌缺少必填欄位 sport（triathlon | running | obstacle | hyrox | swimming | cycling | other）');
        else if (!SPORTS.includes(sport)) err(`sport「${sport}」只能是 ${SPORTS.join(' | ')}`);
        Object.assign(item, {
          event: toStr(fm.event),
          location: toStr(fm.location),
          sport: SPORTS.includes(sport) ? sport : 'other',
          distance: toStr(fm.distance),
          finishTime: toStr(fm.finishTime),
          series: toStr(fm.series),
          venue: toStr(fm.venue),
          bib: toStr(fm.bib),
          milestones: (Array.isArray(fm.milestones) ? fm.milestones : []).map(toStr).filter(Boolean),
          splits: normalizeSplits(fm.splits),
          weather: normalizeWeather(fm.weather),
          personalBest: fm.personalBest === true ? true : undefined,
        });
        if (typeof fm.finishTime === 'number') {
          warn('finishTime 被解析成數字，請用引號包起來，例如 "2:48:13"');
        }
      } else if (section === 'collectibles') {
        Object.assign(item, { maker: toStr(fm.maker), series: toStr(fm.series) });
      } else if (section === 'kai') {
        const kaiType = toStr(fm.type);
        if (!kaiType) err(`Kai 作品缺少必填欄位 type（${KAI_TYPES.join(' | ')}）`);
        else if (!KAI_TYPES.includes(kaiType)) err(`type「${kaiType}」只能是 ${KAI_TYPES.join(' | ')}`);
        if (!date) err('Kai 作品缺少必填欄位 date（YYYY-MM-DD）');
        Object.assign(item, { type: KAI_TYPES.includes(kaiType) ? kaiType : '其他', medium: toStr(fm.medium), size: toStr(fm.size) });
        for (const re of KAI_TEXT_PATTERNS) {
          if (re.test(textOf(item))) {
            err(`Kai 作品內容疑似包含年齡、學校或生日等可識別資訊（符合 ${re}），請改寫；公開內容只稱「Kai」`);
          }
        }
      }

      for (const re of COMMERCE_PATTERNS) {
        if (re.test(textOf(item))) err(`內容包含價格／庫存等電商用語（符合 ${re}），展覽站不顯示這類資訊`);
      }

      // notionUrl 只是作者對照用，刻意不放進 item（不會進 JSON／HTML）
      all.push(item);
    }
  }

  // 依日期新到舊排序（沒有日期的放最後）
  all.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id));
  const items = all.filter((i) => i.visibility !== 'hidden');
  return { items, all, errors, warnings };
}
