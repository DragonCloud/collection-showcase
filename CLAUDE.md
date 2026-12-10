# CLAUDE.md

給在本 repo 工作的 Claude Code 的專案說明。請依本文件的規則做事；細節以程式為準（`scripts/content.mjs`、`src/types.ts`）。

## 1. 專案概要

- **收藏展示櫃（collection-showcase）**：Eason 的個人線上收藏展覽（完賽獎牌、Kai 的作品、即將開館的收藏品）。是展覽站，不是商店或庫存表。
- 技術棧：Vite + React + TypeScript + Tailwind CSS + React Router；3D 展位用 `@google/model-viewer`。
- 純靜態站：沒有後端、沒有帳號、沒有金鑰、沒有付費服務。
- 公開網址：<https://dragoncloud.github.io/collection-showcase/>（所有路由在 `/collection-showcase/` 之下）
- Repo：`DragonCloud/collection-showcase`，分支 `main`。
- **Git 根目錄就是這個 site 資料夾**（本檔案所在位置），不是上一層。
- Node.js >= 20.19（CI 使用 22）。

## 2. 專案結構

```
content/
  medals/<id>.md         每面獎牌一個檔案（Markdown + YAML front matter）
  kai/*.md               Kai 的作品
  collectibles/          下一座展櫃（目前不放內容）
public/
  media/medals/<id>/     該獎牌的照片：front / back / front-cutout / back-cutout / poster（.webp）
  media/kai/<id>/        Kai 作品照片
  models/<id>.glb        獎牌專屬 3D 模型；placeholder-medal.glb / placeholder-card.glb 是館內占位
scripts/
  content.mjs            讀取、驗證、隱私檢查（KNOWN_KEYS 等規則都在這）
  check-content.mjs      npm run check:content
  vite-content-plugin.mjs  把內容變成 virtual:collection-content
  postbuild.mjs          每頁靜態 HTML（title／OG）、404.html、sitemap.xml
src/                     React 前端（pages/、components/、lib/、types.ts）
site.config.mjs          base、url、title（只放不敏感的公開值）
```

**內容與資產的對應**：`content/medals/<id>.md` 的 `id`、檔名、`public/media/medals/<id>/` 目錄名、`public/models/<id>.glb` 必須是同一個 id（小寫英文、數字、連字號，例如 `2024-lava-dapeng-bay`）。front matter 的路徑從 `/media/...`、`/models/...` 開頭，對應到 `public/` 底下的檔案，**不要加 `/collection-showcase` 前綴**。`check:content` 會檢查照片是否存在（找不到是錯誤）、模型不存在則警告並退回占位。

## 3. 如何新增一面獎牌（最常見的工作）

1. 決定 id（例：`2024-lava-dapeng-bay`），確認檔名、資產目錄一致。
2. 放資產：
   - `public/media/medals/<id>/front.webp`、`back.webp`、`front-cutout.webp`、`back-cutout.webp`、`poster.webp`
   - `public/models/<id>.glb`
3. 新增 `content/medals/<id>.md`。**先照著既有獎牌（例如 `content/medals/2024-lava-dapeng-bay.md`）的欄位與格式寫。**

欄位（只用 `scripts/content.mjs` 的 `KNOWN_KEYS` 允許的；未知欄位會被警告並忽略）：

| 欄位 | 說明 |
| --- | --- |
| `id`、`section: medals` | `section` 必須與資料夾一致 |
| `name` | 展示名稱，**必填**，格式見下 |
| `subtitle` | 副標，敘事性文字放這裡 |
| `event`、`series`、`venue`、`location` | 賽事全名、系列（如 LAVA）、會場（如 大鵬灣）、地點（如 屏東） |
| `date` | **必填**，`2024-12-01`（也可只寫年或年月） |
| `sport` | **必填**：`triathlon` / `running` / `obstacle` / `hyrox` / `swimming` / `cycling` / `other` |
| `distance` | 如 `標準鐵人 51.5K`；純數字要加引號 |
| `finishTime`、`splits`（`swim`/`t1`/`bike`/`t2`/`run`） | 時間字串一律加引號，如 `"03:11:49"` |
| `photos` | 至少一張，第一張是封面；依序 front、back、front-cutout、back-cutout、poster |
| `model`、`modelPoster` | `/models/<id>.glb`、`/media/medals/<id>/front.webp` |
| `featured`、`visibility` | `visibility`：`public`（預設）/ `unlisted` / `hidden` |
| `tags` | 如 鐵人三項、LAVA、屏東 |
| `weather` | `temperature`、`humidity`、`wind`、`precipitation`、`summary`、`sourceUrl`、`sourceLabel`、`stationNote`，以及 `hours`（每筆含 `time`，可有 `temperature`、`humidity`、`wind`、`gust`、`precipitation`、`cloud`） |
| `bib`、`milestones`、`summary`、`notionUrl` | 選填；`notionUrl` 只供自己對照，不會輸出到網站 |

正文（front matter 之後）寫獎牌外觀與比賽故事。

### name 命名規則（必須統一）

`name` 一律是「**YEAR 賽事 距離**」，它同時是內頁 h1、獎牌牆卡片、年鑑、首頁精選、`<title>` 與 OG 的標題。例：

- `2019 Challenge Taiwan 51.5`
- `2020 Challenge Taiwan 226`
- `2020 IRONMAN 70.3 台東`
- `2024 LAVA 大鵬灣 51.5`

敘事性意義（第一場鐵人三項、成為鐵人的那一天等）只能寫在 `subtitle` 或正文，**不能當標題**。

## 4. 分工

以下工作在本 repo **之外**先做好，再交進來：照片去背與合成、海報、GLB 3D 模型，以及 Notion「比賽獎牌紀錄」中的成績／天氣／展示櫃連結。

本 repo 的工作：把交進來的 Markdown 與資產放到正確位置、讓檢查通過、推上 `main`。不要在本 repo 提交原始拍照或未公開的工作檔。

## 5. 推送前必跑的檢查（全部通過才能 push）

```bash
npm run typecheck
npm run check:content
npm run build      # 會先自動跑 check:content，再 vite build 與 postbuild
```

`check:content` 的錯誤（缺必填欄位、照片不存在、隱私字樣）會讓 build 失敗；警告（如 id 與檔名不同、模型找不到、模型 > 8 MB）也要處理，不要放著。

## 6. 部署

- 推送到 `main` 會觸發 GitHub Actions workflow「Deploy to GitHub Pages」（`.github/workflows/deploy.yml`）：`npm ci` → typecheck → build（含內容／隱私檢查）→ 部署到 GitHub Pages。任一步失敗就不會部署。
- 不需要任何 Secrets。
- 本機預覽：`npm run dev`（預設 5173）或 `npm run preview`（4173）。可能有別人的 vite 在跑，請用自己的 port（如 `npm run dev -- --port 5199`），**不要用 `pkill` 關掉別人的 vite preview**。

## 7. 隱私與安全（必須遵守）

- **永遠不要 commit 原始照片或私下工作檔**，例如 `src/` 原圖、`work/` 底下的 `*RAW_PRIVATE*`、`raw/`、`originals/`。這些不屬於本 repo。（`.gitignore` 目前只排除 `raw/`、`originals/`、`*.blend|fbx|obj`，`work/` 與 `*RAW_PRIVATE*` 要自己小心，`git add` 前先看 `git status`。）
- **網站上不要顯示名次或 PR**：總名次、分組、分組名次、總 PR、分組 PR。即使 Notion 有，也只留在 Notion，不要寫進 content 或前端。不要發明這類欄位（`personalBest` 雖在 schema 中，也不要使用）。
- **不要出現價格、售價、庫存等商業欄位或用語**（`price`、`stock`、`NT$`、「售價」「庫存」等會被檢查擋下）。
- **Kai**：公開內容只稱「Kai」。不要寫全名、生日、年齡、學校、地址或可識別位置；Kai 區有自動檢查（禁用欄位與「N 歲」「國小」「學校」「生日」等字樣）。
- **不要寫出主人的全名**（曾鈺森）；一律用「Eason」。
- **不要提交 secrets、`.env`、API 金鑰。** 本站不需要後端金鑰；`site.config.mjs` 只放不敏感的公開值。
- 不要提交未壓縮的大模型；單一模型 > 50 MB 會讓檢查失敗，目標 2–8 MB。
