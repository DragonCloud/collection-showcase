import { Link, useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import ExhibitStage from '../components/ExhibitStage';
import RelatedRow from '../components/RelatedRow';
import Story from '../components/Story';
import { asset } from '../lib/asset';
import { findItem, itemPath, publicCollectibles } from '../lib/content';
import { formatDate } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { CollectibleItem } from '../types';
import NotFound from './NotFound';

/** /collectibles：收藏品列表（只列 public） */
export function CollectiblesList() {
  useDocumentMeta({ title: '收藏品', description: '模型與成品的收藏展櫃：每一件的照片與入手的故事。' });
  const works = [...publicCollectibles()].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id));
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="animate-fade-in py-14 sm:py-20">
        <p className="label-caps">模型館</p>
        <h1 className="mt-3 text-3xl text-paper sm:text-4xl">收藏品</h1>
        <p className="mt-4 max-w-xl text-pretty text-paper-dim">模型與成品的展櫃。每一件都拍下照片，也把入手的故事一起記下來。</p>
      </header>
      {works.length ? (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 pb-16 sm:grid-cols-3 lg:grid-cols-4">
          {works.map((w) => (
            <li key={w.id}>
              <Link to={itemPath(w)} className="group block">
                <div className="aspect-square overflow-hidden bg-ink-850 ring-1 ring-line/50">
                  <img
                    src={asset(w.photos[0])}
                    alt={w.name}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3 text-xs tracking-wider text-paper-mute">
                  {[formatDate(w.date), w.maker].filter(Boolean).join(' · ')}
                </p>
                <h2 className="mt-1 text-balance break-keep font-serif text-lg text-paper transition-colors group-hover:text-gold">
                  {w.name}
                </h2>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pb-16 text-paper-mute">展品整理中。</p>
      )}
    </div>
  );
}

/** /collectibles/:id：路由預留；有內容才顯示，否則 404 */
export function CollectibleDetail() {
  const { id } = useParams();
  const item = findItem<CollectibleItem>('collectibles', id);
  useDocumentMeta({
    title: item?.name ?? '找不到這個展間',
    description: item?.summary,
    image: item?.photos[0],
    noindex: !item || item.visibility === 'unlisted',
  });
  if (!item) return <NotFound />;
  const rows: [string, string | undefined][] = [
    ['日期', formatDate(item.date)],
    ['廠牌', item.maker],
    ['系列', item.series],
  ];
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-12">
      <Breadcrumb to="/collectibles" label="收藏品" />
      <article className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <ExhibitStage item={item} />
        </div>
        <div>
          <p className="label-caps">收藏品</p>
          <h1 className="mt-3 text-3xl text-paper sm:text-4xl">{item.name}</h1>
          <dl className="mt-8 divide-y divide-line/60 border-y border-line/60">
            {rows
              .filter(([, v]) => !!v)
              .map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3 text-sm">
                  <dt className="tracking-widest text-paper-mute">{k}</dt>
                  <dd className="text-paper">{v}</dd>
                </div>
              ))}
          </dl>
          <section aria-label="故事" className="mt-10">
            <Story body={item.body} />
          </section>
        </div>
      </article>
      <RelatedRow item={item} title="其他收藏品" />
    </div>
  );
}
