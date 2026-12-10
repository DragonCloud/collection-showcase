import type { Section, Sport } from '../types';

export const SPORT_LABELS: Record<Sport, string> = {
  triathlon: '鐵人三項',
  running: '路跑',
  obstacle: '障礙賽',
  hyrox: 'Hyrox',
  swimming: '游泳',
  cycling: '自行車',
  other: '其他',
};
export const SPORT_ORDER: Sport[] = ['triathlon', 'running', 'obstacle', 'hyrox', 'swimming', 'cycling', 'other'];

export const SECTION_LABELS: Record<Section, string> = {
  medals: '獎牌櫃',
  kai: 'Kai 的作品',
  collectibles: '收藏品',
};

/** 2025-12-06 → 2025年12月6日；2025-12 → 2025年12月；2025 → 2025年 */
export function formatDate(date?: string): string {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  let out = `${y}年`;
  if (m) out += `${Number(m)}月`;
  if (d) out += `${Number(d)}日`;
  return out;
}

/** 2025-12-06 → 12.06（時間軸用） */
export function shortMonthDay(date?: string): string {
  if (!date) return '';
  const [, m, d] = date.split('-');
  if (!m) return '';
  return d ? `${m}.${d}` : `${m} 月`;
}
