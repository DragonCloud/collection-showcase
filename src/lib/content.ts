import allItems from 'virtual:collection-content';
import type { ExhibitItem, KaiItem, MedalItem, Section } from '../types';

// 可見性規則（hidden 在建置時就已排除，不會進到這裡）：
// - public：正常出現在列表、首頁、精選、統計與相關推薦。
// - unlisted：只能用網址直接打開；不出現在任何列表、導覽、精選、統計與相關推薦。

export const items: ExhibitItem[] = allItems;

const isPublic = (i: ExhibitItem) => i.visibility === 'public';

export function listed<T extends ExhibitItem = ExhibitItem>(section: Section): T[] {
  return items.filter((i) => i.section === section && isPublic(i)) as T[];
}

export const publicMedals = (): MedalItem[] => listed<MedalItem>('medals');
export const publicKai = (): KaiItem[] => listed<KaiItem>('kai');

/** 直接以網址開啟：public 與 unlisted 都找得到 */
export function findItem<T extends ExhibitItem>(section: Section, id: string | undefined): T | undefined {
  if (!id) return undefined;
  return items.find((i) => i.section === section && i.id === id) as T | undefined;
}

/** 首頁精選 2–6 件：獎牌為主，可含 Kai；只取 public */
export function featured(): ExhibitItem[] {
  const pool = items.filter((i) => isPublic(i) && i.featured && i.section !== 'collectibles');
  const medals = pool.filter((i) => i.section === 'medals');
  const others = pool.filter((i) => i.section !== 'medals');
  let picked = [...medals.slice(0, 4), ...others.slice(0, 2)];
  if (picked.length < 2) {
    // 精選不足時，用最新的公開獎牌補到 2 件
    const extra = publicMedals().filter((m) => !picked.includes(m));
    picked = [...picked, ...extra].slice(0, 2);
  }
  return picked.slice(0, 6);
}

/** 同一館區其他展件（只列 public；獎牌優先同運動類型） */
export function related(item: ExhibitItem, limit = 4): ExhibitItem[] {
  const pool = listed(item.section).filter((i) => i.id !== item.id);
  if (item.section === 'medals') {
    const same = pool.filter((i) => (i as MedalItem).sport === item.sport);
    const rest = pool.filter((i) => (i as MedalItem).sport !== item.sport);
    return [...same, ...rest].slice(0, limit);
  }
  return pool.slice(0, limit);
}

export function itemPath(item: Pick<ExhibitItem, 'section' | 'id'>): string {
  return `/${item.section}/${item.id}`;
}
