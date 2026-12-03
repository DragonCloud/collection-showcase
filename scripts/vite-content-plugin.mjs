// Vite 插件：把 content/**/*.md 收成虛擬模組 `virtual:collection-content`。
// - build：內容有錯誤就中止建置（避免把缺欄位或違反隱私規則的內容發佈出去）。
// - dev：錯誤印在終端機並顯示在瀏覽器錯誤覆蓋層；改 Markdown 會自動重新載入。
import path from 'node:path';
import { loadContent, CONTENT_DIR } from './content.mjs';

const VIRTUAL_ID = 'virtual:collection-content';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

export function collectionContent() {
  let isBuild = false;
  return {
    name: 'collection-content',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      const { items, errors, warnings } = loadContent();
      for (const w of warnings) this.warn(w);
      if (errors.length) {
        const msg = `內容檢查失敗：\n  - ${errors.join('\n  - ')}`;
        if (isBuild) this.error(msg);
        else throw new Error(msg);
      }
      // 只輸出前端需要的欄位；hidden 與 notionUrl 已在 loadContent 排除
      return `export const items = ${JSON.stringify(items)};\nexport default items;\n`;
    },
    configureServer(server) {
      server.watcher.add(CONTENT_DIR);
      const onChange = (file) => {
        if (!path.resolve(file).startsWith(CONTENT_DIR)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('change', onChange);
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}
