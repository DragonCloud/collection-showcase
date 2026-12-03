import { Link, useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import ExhibitStage from '../components/ExhibitStage';
import RelatedRow from '../components/RelatedRow';
import Story from '../components/Story';
import { findItem } from '../lib/content';
import { formatDate } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { CollectibleItem } from '../types';
import NotFound from './NotFound';

/** /collectibles：下一座展櫃的預告頁（v1 不放任何示範商品） */
export function CollectiblesComingSoon() {
  useDocumentMeta({ title: '收藏品・即將開館', description: '模型與成品的展櫃正在佈置中，即將開館。' });
  return (
    <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 sm:py-28">
      <p className="label-caps">下一座展櫃</p>
      <h1 className="mt-4 text-3xl text-paper sm:text-4xl">收藏品 · 即將開館</h1>
      <p className="mx-auto mt-6 max-w-lg text-pretty text-paper-dim">
        模型與成品的展櫃正在佈置中。先拍照、整理，並寫下每一件的故事；開館後會在這裡陳列。
      </p>

      {/* 空展櫃的線條示意 */}
      <div aria-hidden className="mx-auto mt-14 grid max-w-md grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] border border-dashed border-line/80" />
        ))}
      </div>

      <div className="mt-14 flex justify-center gap-6 text-sm">
        <Link to="/medals" className="text-gold hover:underline">
          先去看獎牌櫃 →
        </Link>
        <Link to="/" className="text-paper-mute hover:text-paper">
          回到首頁
        </Link>
      </div>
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
