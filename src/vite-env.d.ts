/// <reference types="vite/client" />

// 由 scripts/vite-content-plugin.mjs 提供的虛擬模組
declare module 'virtual:collection-content' {
  /** 已驗證的展件（不含 hidden、不含 notionUrl），依日期新到舊排序 */
  export const items: import('./types').ExhibitItem[];
  export default items;
}
