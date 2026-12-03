import { useEffect } from 'react';
import { asset } from './asset';

const SITE_TITLE = '收藏展示櫃';
const SITE_URL = 'https://dragoncloud.github.io/collection-showcase/';
export const SITE_DESCRIPTION =
  'Eason 的個人線上收藏展覽：完賽獎牌、Kai 的作品，以及即將開館的收藏品展櫃。個人收藏展覽，非賣品。';

function setMeta(attr: 'name' | 'property', key: string, value: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (value === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
}

interface Meta {
  title?: string;
  description?: string;
  image?: string;
  /** unlisted 展件：告訴搜尋引擎不要索引 */
  noindex?: boolean;
}

/**
 * 前端路由切換時更新 title／description／OG。
 * 爬蟲看到的版本由 scripts/postbuild.mjs 預先寫進每頁的靜態 HTML。
 */
export function useDocumentMeta({ title, description, image, noindex }: Meta) {
  useEffect(() => {
    const fullTitle = title ? `${title}｜${SITE_TITLE}` : SITE_TITLE;
    const desc = description || SITE_DESCRIPTION;
    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', SITE_URL.replace(/\/$/, '') + location.pathname.replace(/^\/collection-showcase/, ''));
    setMeta('property', 'og:image', image ? new URL(asset(image), location.origin).href : null);
    setMeta('name', 'robots', noindex ? 'noindex' : null);
  }, [title, description, image, noindex]);
}
