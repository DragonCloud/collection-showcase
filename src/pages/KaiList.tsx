import { Link } from 'react-router-dom';
import { asset } from '../lib/asset';
import { itemPath, publicKai } from '../lib/content';
import { shortMonthDay } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { KaiItem } from '../types';

// ⚠ 隱私：這一區所有文案只稱「Kai」，不寫全名、生日、年齡、學校或地點。
export default function KaiList() {
  useDocumentMeta({ title: 'Kai 的作品', description: 'Kai 的畫作、卡片與手作，依時間收藏的小小作品集。' });
  // 時間軸：新到舊，依年份分組
  const works = [...publicKai()].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id));
  const groups = new Map<string, KaiItem[]>();
  for (const w of works) {
    const y = w.year ? String(w.year) : '未標日期';
    groups.set(y, [...(groups.get(y) ?? []), w]);
  }

  return (
    <div className="mx-auto max-w-4xl px-5 sm:px-8">
      <header className="animate-fade-in py-14 sm:py-20">
        <p className="label-caps">特別展區</p>
        <h1 className="mt-3 text-3xl text-paper sm:text-4xl">Kai 的作品</h1>
        <p className="mt-4 max-w-xl text-pretty text-paper-dim">畫紙、卡片和各種材料做成的東西。把它們好好收起來，也把當時的故事一起記下來。</p>
      </header>
      {works.length ? (
        <div className="space-y-14 pb-10">
          {[...groups].map(([year, list]) => (
            <section key={year} aria-labelledby={`y-${year}`}>
              <h2 id={`y-${year}`} className="label-caps mb-5 text-bronze">
                {year}
              </h2>
              <ol className="space-y-8 border-l border-line/60 pl-6 sm:pl-8">
                {list.map((w) => (
                  <li key={w.id} className="relative">
                    <span aria-hidden className="absolute -left-[1.85rem] top-2 size-2.5 rounded-full bg-bronze ring-4 ring-ink-900 sm:-left-[2.35rem]" />
                    <Link to={itemPath(w)} className="group grid grid-cols-[6rem_1fr] items-start gap-5 sm:grid-cols-[9rem_1fr] sm:gap-7">
                      <div className="aspect-square overflow-hidden bg-ink-850 ring-1 ring-line/50">
                        <img
                          src={asset(w.photos[0])}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div>
                        <p className="text-xs tracking-wider text-paper-mute">
                          {[shortMonthDay(w.date), w.type].filter(Boolean).join(' · ')}
                        </p>
                        <h3 className="mt-1 text-balance break-keep font-serif text-lg text-paper transition-colors group-hover:text-gold sm:text-xl">
                          {w.name}
                        </h3>
                        {w.summary && <p className="mt-2 line-clamp-2 text-sm text-paper-dim">{w.summary}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <p className="text-paper-mute">作品整理中。</p>
      )}
    </div>
  );
}
