# 運動紀錄：每週更新

資料與畫面分開。畫面只讀 `src/data/records.json`；這個檔由腳本產生，不要手改。

| 檔案 | 內容 | 更新方式 |
| --- | --- | --- |
| `data/records/frozen.json` | 過去年度（到 2025）的彙總，不含逐筆活動 | 每週更新只讀不寫；年度交接時用 `--freeze` 重建 |
| `data/records/static.json` | 沿用原頁的數字與文字（個人最佳、名次百分位、年齡係數、長跑散點、敘事文字） | 手動編輯 |
| `src/data/records.json` | 前端讀的成品 | `npm run update:records` |

## 每週

換上新的當年度逐筆 CSV 與月統計 CSV，然後：

```bash
npm run update:records -- --activities <當年度逐筆.csv> --monthly <月統計.csv> [--as-of 2026-12-28]
```

- 山稜、年度表、熱力圖、短跑圖、連續週數、賽前訓練量全部重算。
- `--as-of` 預設為今天；「每週進度」是 as-of 前 7 天，新的一筆會加到最上面，同一個 as-of 重跑則覆蓋。
- 腳本會檢查：檔案內只能有當年度活動、上次的最後一筆活動 ID 是否還在、資料範圍有沒有倒退。
- 不要用 `strava_activities_2023-2026.csv`（改版前舊檔）。

## 年度交接（跨年後）

把已完成年度的 CSV 全部帶進來重建凍結檔，再照上面的每週流程接新年度：

```bash
npm run update:records -- --freeze <2019-2020.csv> <2021-2022.csv> <2023-2025.csv> <2026.csv> --through 2026 --monthly <月統計.csv>
```

## 隱私

「運動紀錄」館區經 Eason 決定可公開年齡、心率、個人最佳與比賽名次百分位；這個例外只適用於本館區。
獎牌、Kai、收藏品頁仍不放名次、PR、個人最佳。`data/records/` 不含逐筆活動、座標或原始檔。
