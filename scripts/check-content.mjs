// npm run check:content —— 檢查所有展件的必填欄位、檔案路徑與隱私規則。
// build 前會自動執行；有錯誤時以非零狀態結束，GitHub Actions 就不會部署。
import { loadContent } from './content.mjs';

const { all, items, errors, warnings } = loadContent();

const count = (section) => all.filter((i) => i.section === section).length;
console.log(
  `內容：獎牌 ${count('medals')}、Kai 作品 ${count('kai')}、收藏品 ${count('collectibles')}（輸出 ${items.length} 件，hidden 不輸出）`,
);
for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✖ ${e}`);
  console.error(`\n內容檢查失敗：${errors.length} 個錯誤`);
  process.exit(1);
}
console.log('✔ 內容檢查通過');
