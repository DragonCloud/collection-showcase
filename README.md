# 收藏展示櫃（collection-showcase）

Eason 的個人線上收藏展覽：公開展覽站，不是商店，也不是庫存盤點表。

- 公開網址：<https://dragoncloud.github.io/collection-showcase/>
- Repo：`DragonCloud/collection-showcase`
- 技術：Vite + React + TypeScript + Tailwind CSS + React Router，`@google/model-viewer` 做 3D 展位
- 純靜態站：沒有後端、沒有帳號、沒有金鑰、沒有付費服務

> **v1 內容全部是示例**：8 面虛構獎牌（7 面 public、1 面 unlisted 示範）與 2 件 Kai 示例作品，名稱都標了「示例」。圖片是程式繪製的幾何圖，成績、日期都是假資料。正式上線前請換成真實內容並刪除示例（見下方「替換示例內容」）。

---

## 館區與路由

| 路由 | 內容 |
| --- | --- |
| `/` | 館誌、獎牌櫃入口（主角）、Kai 的作品入口、收藏品「即將開館」、精選 2–6 件 |
| `/medals` | 獎牌統計（總數、依年份、依運動類型）、賽事年鑑時間軸、可篩選的獎牌牆 |
| `/medals/:id` | 獎牌內頁：照片／3D 展位、日期、地點、運動類型、距離／組別、選填成績、故事 |
| `/kai`、`/kai/:id` | Kai 的作品列表與內頁 |
| `/collectibles` | 下一座展櫃的「即將開館」預告頁 |
| `/collectibles/:id` | 路由與資料結構已就緒；有內容才顯示，否則 404 |
| 其他 | 風格一致的 404 頁 |

所有路由都在 `/collection-showcase/` 之下（`site.config.mjs` 的 `base`）。

## 目錄

```
content/
  medals/*.md            每面獎牌一個檔案
  kai/*.md               Kai 的作品
  collectibles/.gitkeep  下一座展櫃（v1 不放內容）
public/
  media/<館區>/<id>/      照片（WebP／JPEG）與之後的專屬 .glb
  models/                館內預設 3D 占位（placeholder-medal.glb、placeholder-card.glb）
scripts/
  content.mjs            讀取 Markdown、驗證欄位、隱私檢查（共用）
  vite-content-plugin.mjs  把內容變成 virtual:collection-content 模組
  check-content.mjs      npm run check:content
  postbuild.mjs          每頁靜態 HTML（title／OG）、404.html、sitemap.xml
  make-placeholder-glb.mjs  重新產生占位 GLB（平常不需要）
  make-sample-images.py  重新產生示例圖（平常不需要）
src/                     React 前端
site.config.mjs          base 路徑、網址、標題（只放不敏感的值）
```

---

## 安裝與本地執行

需要 Node.js 20.19 以上（建議 22）。

```bash
npm install
npm run dev          # http://localhost:5173/collection-showcase/
```

其他指令：

```bash
npm run check:content  # 檢查必填欄位、檔案路徑、隱私規則
npm run typecheck      # TypeScript 型別檢查
npm run build          # 內容檢查 → 建置到 dist/ → 產生每頁 HTML 與 sitemap
npm run preview        # 本機預覽建置結果 http://localhost:4173/collection-showcase/
```

`npm run dev` 時修改 `content/` 的 Markdown 會自動重新載入；內容有錯會顯示在終端機與瀏覽器。

## 部署到 GitHub Pages

1. 在 GitHub 建立 repo **`DragonCloud/collection-showcase`**（名稱必須一致，否則路徑會錯）。
2. 推上 `main`：
   ```bash
   git init
   git add .
   git commit -m "收藏展示櫃 v1"
   git branch -M main
   git remote add origin https://github.com/DragonCloud/collection-showcase.git
   git push -u origin main
   ```
3. 到 repo 的 **Settings → Pages → Build and deployment → Source**，選 **GitHub Actions**。
4. 到 **Actions** 分頁看「Deploy to GitHub Pages」完成（約 1–2 分鐘），網站就在
   <https://dragoncloud.github.io/collection-showcase/>。
5. 之後每次推送到 `main` 都會自動重新部署。內容檢查或型別檢查失敗時不會部署。

不需要設定任何 Secrets。若之後改 repo 名稱，記得同步修改 `site.config.mjs` 的 `base` 與 `url`。

---

## 如何新增一面獎牌

1. 想一個網址用的 id：小寫英文、數字、連字號，例如 `lava-dapeng-bay-2025`。
2. 建立照片資料夾 `public/media/medals/lava-dapeng-bay-2025/`，放入壓好的照片（例如 `front.webp`、`detail.webp`）。
3. 新增 `content/medals/lava-dapeng-bay-2025.md`（檔名與 id 一致），貼上範本並填好：

```yaml
---
id: lava-dapeng-bay-2025
section: medals
name: 大鵬灣鐵人三項
event: LAVA 大鵬灣鐵人賽
date: 2025-12-06
location: 屏東大鵬灣
sport: triathlon
distance: 51.5 km
finishTime:          # 選填，例如 2:48:13；不想公開就留空
photos:
  - /media/medals/lava-dapeng-bay-2025/front.webp
  - /media/medals/lava-dapeng-bay-2025/detail.webp
model:               # 選填；留空則用館內預設占位
modelPoster: /media/medals/lava-dapeng-bay-2025/front.webp
featured: true
visibility: public
tags:
  - 鐵人三項
  - 大鵬灣
---

這裡寫這場比賽與這面獎牌的故事。
```

4. 執行 `npm run check:content`，確認沒有錯誤；`npm run dev` 看一下內頁。
5. commit 並 push 到 `main`，就會自動上線。

### 欄位說明

| 欄位 | 必填 | 說明 |
| --- | --- | --- |
| `id` | 建議 | 網址用；省略時用檔名 |
| `section` | 建議 | `medals`／`collectibles`／`kai`，須與資料夾一致 |
| `name` | ✔ | 展出名稱（繁中） |
| `subtitle` | | 副標 |
| `date` | 獎牌 ✔ | `2025`、`2025-12` 或 `2025-12-06`；顯示為「2025年12月6日」 |
| `photos` | ✔ | 至少一張，第一張是封面；路徑從 `/media/...` 開始（不用寫 `/collection-showcase`） |
| `model` | | 專屬 `.glb`；留空或檔案不存在時用館內預設占位 |
| `modelPoster` | | 3D 載入前顯示的圖，預設為封面 |
| `visibility` | | `public`（預設）／`unlisted`／`hidden` |
| `featured` | | `true` 會進首頁精選（首頁最多 6 件，以獎牌為主） |
| `tags` | | 標籤 |
| `summary` | | 列表摘要；省略時取正文第一段 |
| `notionUrl` | | 只給自己對照；**不會**輸出到網站的任何地方 |
| `event` | | 賽事名稱，與 name 相同可省略 |
| `location` | | 地點，例如 `屏東大鵬灣` |
| `sport` | 獎牌 ✔ | `triathlon` 鐵人三項／`running` 路跑／`swimming` 游泳／`cycling` 自行車／`other` 其他 |
| `distance` | | 自由文字：`51.5 km`、`113`、`10K`、`馬拉松`、`標準組`（純數字請加引號，例如 `"113"`） |
| `finishTime` | | 選填；未填時內頁不顯示成績列。建議加引號，例如 `"2:48:13"` |
| `maker`、`series` | | 收藏品用（v2 預留） |
| `medium`、`size` | | Kai 作品用：媒材、尺寸 |

### 可見性

- `public`：正常出現在列表、首頁精選、統計、相關推薦、sitemap。
- `unlisted`：只有直接打開網址看得到；不出現在任何列表、導覽、精選、統計、相關推薦與 sitemap，頁面加上 `noindex`。示例中的「示例：不公開列出的獎牌（unlisted）」就是這種，網址為 `/medals/sample-standard-triathlon-2022/`。
- `hidden`：完全不打包進網站（直接打網址也是 404）。

### 獎牌統計規則

`/medals` 的統計（總數、依年份、依運動類型、時間軸）只計入 `visibility: public` 且有日期與運動類型的獎牌。點年份長條或運動類型可以篩選下方的獎牌牆，篩選狀態會寫在網址上（例如 `?year=2024&sport=running`），可以直接分享。

---

## 約 28 面獎牌：Eason 的準備清單

每一面請準備：

1. **照片**：至少 1 張正面，理想再加側面或細節。深色或中性背景、柔光、避開強烈反光。壓成**長邊約 1600–2000 px、每張約 100–300 KB** 的 WebP 或 JPEG。
   - 例：用 [Squoosh](https://squoosh.app/)（免費、在瀏覽器內處理）或 `cwebp -q 80 -resize 1800 0 in.jpg -o front.webp`。
   - 原始照片請留在電腦裡，**不要提交到倉庫**（`.gitignore` 已排除 `raw/`、`originals/`）。
2. **賽事名稱、完賽日期、地點、運動類型、距離或組別。**
3. **完賽成績**（選填，要公開才給；不給就留空，網站不會顯示「成績未提供」）。
4. **短故事**（建議，幾句即可）。

---

## 3D 展位與替換模型（v2）

每一件展品內頁都有「照片」與「3D 展位」兩個分頁：

- 有填 `model` 且檔案存在 → 載入該件專屬模型。
- 沒有專屬模型的**獎牌** → 館內通用獎牌占位 `public/models/placeholder-medal.glb`（程式生成，約 300 KB，無版權疑慮）。
- 沒有專屬模型的 **Kai 作品／收藏品** → 可旋轉的照片卡 `placeholder-card.glb`，載入後會把該件封面照片貼在卡片正面。
- 3D 會緩慢自動旋轉，可按「暫停旋轉」；系統設定「減少動態效果」時預設不轉。載入失敗或不支援 WebGL 時退回封面照片，不會破版。

**替換成專屬模型**（Eason 用照片交給 AI 生成 3D 之後）：

1. 把模型存成 `.glb`，放進該件的資料夾，例如 `public/media/medals/lava-dapeng-bay-2025/model.glb`。
2. 在該件 Markdown 填上：
   ```yaml
   model: /media/medals/lava-dapeng-bay-2025/model.glb
   ```
3. `npm run check:content` 確認路徑正確，push 即可。版面不用改。

檔案大小：

- 每個模型目標 **2–8 MB**（超過 8 MB 檢查時會提醒）。可用 [glTF Transform](https://gltf-transform.dev/) 壓縮，例如 `npx @gltf-transform/cli optimize in.glb out.glb --texture-compress webp`。
- **不要提交超過 50 MB 的檔案**（GitHub 會警告，內容檢查也會直接報錯）；超過 100 MB 會被 GitHub 拒絕。
- 整個站台建議小於 1 GB（GitHub Pages 的建議上限）。28 面 × 平均 5 MB 約 140 MB，沒問題。

v1 不包含照片轉 3D 的生成工具或上傳後端，這部分在網站之外完成。

---

## 隱私與安全（必讀）

- **Kai**：公開網站與倉庫（文案、程式、註解、README、範例、檔名）永遠只稱「Kai」。**禁止**全名、生日、年齡、學校、班級，以及可指向學校或住家的地點。
  - `npm run check:content` 會擋下 Kai 作品中的 `age`、`birthday`、`school`、`location` 等欄位，並掃描「N 歲」「國小」「幼兒園」「學校」「生日」等字樣，命中即建置失敗。
- **不是商店、不是庫存表**：禁止價格、未到貨、未組、後備清單等資料。`price`、`stock`、`inventory` 等欄位與「售價」「庫存」「NT$」等字樣會被擋下。
- **`notionUrl`** 只供自己對照，建置時就被移除，不會出現在 JSON、HTML 或任何公開檔案。
- **不要提交任何密鑰**。本專案 v1 不需要後端或金鑰；`site.config.mjs` 只放 base 路徑、網址、標題等不敏感值。
- 不要提交原始大照片或未壓縮模型。
- 頁尾只有「個人收藏展覽 · 非賣品」，不放私人信箱。

---

## 替換示例內容

正式上線前：

1. 刪除 `content/medals/sample-*.md` 與 `public/media/medals/sample-*/`。
2. 刪除 `content/kai/sample-*.md` 與 `public/media/kai/sample-*/`。
3. 依上面的範本新增真實內容，執行 `npm run build` 確認通過。

（獎牌櫃至少要有一面 public 獎牌，首頁的獎牌櫃入口才會有封面圖。）

## 設計說明

- 私人博物館調性：近黑底、暖白字、銅與淺金點綴；動效只有短淡入與輕微 hover，並尊重「減少動態效果」。
- 字體：Noto Sans TC（內文）與 Noto Serif TC（標題），SIL Open Font License，由 `@fontsource` 自架，`font-display: swap`。
- 無障礙：圖片 alt、燈箱可鍵盤操作（Esc 關閉、← → 切換、焦點鎖定與歸還）、分頁可用方向鍵、焦點外框清楚、標題階層正確、3D 區塊附文字說明。
- SEO：建置時為每一頁產生靜態 HTML（title、description、canonical、OG 封面圖），`lang="zh-Hant"`；另產生 `sitemap.xml` 與 `robots.txt`。
- 故事 Markdown 以 `react-markdown` 渲染並略過 raw HTML，不會直灌未信任的 HTML。
- model-viewer（含 three.js，約 1 MB）只在打開 3D 分頁時才載入，不拖慢首頁。

## 授權與來源

- 程式碼：個人專案。
- 示例圖片與占位 3D 模型：由 `scripts/` 內的程式繪製／生成，無第三方素材。
- 字體：Noto Sans TC／Noto Serif TC（SIL OFL 1.1）。

## 截圖

| 首頁 | 獎牌牆 |
| --- | --- |
| ![首頁](docs/screenshots/01-home.webp) | ![獎牌牆](docs/screenshots/02b-wall.webp) |
| 獎牌內頁（照片） | 獎牌內頁（3D 展位） |
| ![獎牌內頁](docs/screenshots/03-medal-detail-photos.webp) | ![3D 展位](docs/screenshots/04-medal-detail-3d.webp) |
| Kai 作品（照片卡 3D） | 手機版內頁 |
| ![Kai 3D](docs/screenshots/06-kai-detail-3d.webp) | ![手機內頁](docs/screenshots/09-mobile-detail.webp) |
