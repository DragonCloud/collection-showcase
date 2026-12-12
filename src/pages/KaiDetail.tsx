import { useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import ExhibitStage from '../components/ExhibitStage';
import RelatedRow from '../components/RelatedRow';
import Story from '../components/Story';
import { findItem } from '../lib/content';
import { formatDate } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { KaiItem } from '../types';
import NotFound from './NotFound';

// ⚠ 隱私：只顯示名稱、日期、類型、媒材、尺寸、照片與故事；沒有年齡、學校、地點欄位，也不得新增。
export default function KaiDetail() {
  const { id } = useParams();
  const work = findItem<KaiItem>('kai', id);
  useDocumentMeta({
    title: work?.name ?? '找不到這個展間',
    description: work ? `Kai 的作品・${work.summary}` : undefined,
    image: work?.photos[0],
    noindex: !work || work.visibility === 'unlisted',
  });
  if (!work) return <NotFound />;

  const rows: [string, string | undefined][] = [
    ['日期', formatDate(work.date)],
    ['類型', work.type],
    ['類型', work.type],
    ['媒材', work.medium],
    ['尺寸', work.size],
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-12">
      <Breadcrumb to="/kai" label="Kai 的作品" />
      <article className="grid animate-fade-in gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <ExhibitStage item={work} />
        </div>
        <div>
          <p className="label-caps">特別展區 · Kai 的作品</p>
          <h1 className="mt-3 text-3xl text-paper sm:text-4xl">{work.name}</h1>
          {work.subtitle && <p className="mt-2 text-paper-dim">{work.subtitle}</p>}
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
          <section aria-label="作品故事" className="mt-10">
            <Story body={work.body} />
          </section>
        </div>
      </article>
      <RelatedRow item={work} title="Kai 的其他作品" />
    </div>
  );
}
