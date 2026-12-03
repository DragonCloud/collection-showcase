// 展件資料型別：對應 content/<section>/*.md 的 front matter（由 scripts/content.mjs 驗證與正規化）
// ⚠ 隱私：Kai 作品沒有、也不得新增年齡、生日、學校、全名或地點欄位。
// ⚠ 展覽站：任何館區都沒有價格、庫存、購買狀態欄位。

export type Section = 'medals' | 'collectibles' | 'kai';
export type Sport = 'triathlon' | 'running' | 'swimming' | 'cycling' | 'other';
export type Visibility = 'public' | 'unlisted' | 'hidden';

interface BaseItem {
  id: string;
  section: Section;
  /** 展出名稱（繁中） */
  name: string;
  subtitle?: string;
  /** ISO 日期或只有年份／年月：2025、2025-12、2025-12-06 */
  date?: string;
  year?: number;
  /** 站內路徑（不含 base），第一張為封面 */
  photos: string[];
  /** 專屬 .glb；未填或檔案不存在時為 undefined，前端改用館內預設占位 */
  model?: string;
  modelPoster: string;
  visibility: Exclude<Visibility, 'hidden'>;
  featured: boolean;
  tags: string[];
  summary: string;
  /** 故事正文（Markdown 原文，前端以安全方式渲染，不允許 raw HTML） */
  body: string;
}

export interface MedalItem extends BaseItem {
  section: 'medals';
  event?: string;
  location?: string;
  sport: Sport;
  distance?: string;
  finishTime?: string;
}

/** 下一座展櫃（v2）：結構先就緒，v1 不放內容 */
export interface CollectibleItem extends BaseItem {
  section: 'collectibles';
  maker?: string;
  series?: string;
}

export interface KaiItem extends BaseItem {
  section: 'kai';
  medium?: string;
  size?: string;
}

export type ExhibitItem = MedalItem | CollectibleItem | KaiItem;
