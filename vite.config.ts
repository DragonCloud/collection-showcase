import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { collectionContent } from './scripts/vite-content-plugin.mjs';
import { site } from './site.config.mjs';

// GitHub Pages 專案頁網址：https://dragoncloud.github.io/collection-showcase/
// base 必須是 '/collection-showcase/'（與 repo 名稱一致），否則打包後的 JS／圖片路徑會錯。
export default defineConfig({
  base: site.base,
  plugins: [react(), tailwindcss(), collectionContent()],
  build: {
    // model-viewer（含 three.js）本身就超過 500 kB；已用動態 import 拆成獨立 chunk，只在打開 3D 展位時載入。
    chunkSizeWarningLimit: 1200,
  },
});
