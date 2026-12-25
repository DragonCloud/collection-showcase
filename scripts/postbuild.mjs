// 建置後處理（vite build 之後執行）：
// 1. 為每個路由產生靜態 HTML（dist/medals/<id>/index.html…），寫好該頁的 title、description、OG 封面。
//    好處：GitHub Pages 直接打開深層網址不會 404，社群分享預覽也抓得到正確封面。
// 2. 404.html：未知網址時由 SPA 接手並顯示風格一致的 404 頁。
// 3. sitemap.xml／robots.txt：只列 public；unlisted 加 noindex 且不進 sitemap；hidden 根本不在打包結果裡。
// 4. .nojekyll：避免 GitHub Pages 用 Jekyll 處理檔案。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './content.mjs';
import { site } from '../site.config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const { items } = loadContent();

const SPORT = { triathlon: '鐵人三項', running: '路跑', obstacle: '障礙賽', hyrox: 'Hyrox', swimming: '游泳', cycling: '自行車', other: '其他' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const abs = (p) => site.url + p.replace(/^\/+/, '');
// 頁面網址一律加結尾斜線（GitHub Pages 會把 /medals 轉址到 /medals/）
const pageUrl = (route) => (route === '/' ? site.url : abs(route) + '/');
const fmtDate = (d) => {
  if (!d) return '';
  const [y, m, dd] = d.split('-');
  return `${y}年${m ? `${Number(m)}月` : ''}${dd ? `${Number(dd)}日` : ''}`;
};

function render({ route, title, description, image, noindex }) {
  const fullTitle = title ? `${title}｜${site.title}` : site.title;
  const desc = (description || site.description).replace(/\s+/g, ' ').slice(0, 160);
  const url = pageUrl(route);
  const tags = [
    `<meta property="og:url" content="${esc(url)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    image ? `<meta property="og:image" content="${esc(abs(image))}" />` : '',
    image ? `<meta name="twitter:image" content="${esc(abs(image))}" />` : '',
    noindex ? '<meta name="robots" content="noindex" />' : '',
  ]
    .filter(Boolean)
    .join('\n    ');
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(fullTitle)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(desc)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(fullTitle)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(desc)}$2`)
    .replace('</head>', `  ${tags}\n  </head>`);
}

const firstMedal = items.find((i) => i.section === 'medals' && i.visibility === 'public');
const pages = [
  { route: '/', image: firstMedal?.photos[0] },
  { route: '/medals', title: '獎牌櫃', description: '完賽獎牌的展牆與賽事年鑑：依年份、運動類型整理每一場比賽。', image: firstMedal?.photos[0] },
  { route: '/kai', title: 'Kai 的作品', description: 'Kai 的畫作與手作，為孩子留下的小小作品集。' },
  { route: '/records', title: '運動紀錄', description: 'Eason 的運動紀錄：游泳、騎車、跑步時數的 7 年半軌跡、比賽成績與每週進度。' },
  { route: '/collectibles', title: '收藏品・即將開館', description: '模型與成品的展櫃正在佈置中，即將開館。' },
];
for (const it of items) {
  let description = it.summary;
  if (it.section === 'medals') description = [fmtDate(it.date), it.location, SPORT[it.sport], it.distance, it.summary].filter(Boolean).join('・');
  if (it.section === 'kai') description = `Kai 的作品・${it.summary}`;
  pages.push({
    route: `/${it.section}/${it.id}`,
    title: it.name,
    description,
    image: it.photos[0],
    noindex: it.visibility === 'unlisted',
    public: it.visibility === 'public',
  });
}

for (const p of pages) {
  const dir = path.join(DIST, p.route);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(p));
}
fs.writeFileSync(path.join(DIST, '404.html'), render({ route: '/404', title: '找不到這個展間', noindex: true }));
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

const today = new Date().toISOString().slice(0, 10);
const sitemapUrls = pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${esc(pageUrl(p.route))}</loc><lastmod>${today}</lastmod></url>`);
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`,
);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);

console.log(`✔ postbuild：產生 ${pages.length} 個頁面、404.html、sitemap.xml（${sitemapUrls.length} 筆）`);
