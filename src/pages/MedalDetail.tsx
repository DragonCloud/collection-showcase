import { useParams } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import ExhibitStage from '../components/ExhibitStage';
import MedalRecord from '../components/MedalRecord';
import RelatedRow from '../components/RelatedRow';
import Story from '../components/Story';
import { findItem } from '../lib/content';
import { formatDate } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { MedalItem } from '../types';
import NotFound from './NotFound';

export default function MedalDetail() {
  const { id } = useParams();
  const medal = findItem<MedalItem>('medals', id);
  useDocumentMeta({
    title: medal?.name ?? '找不到這個展間',
    description: medal ? `${formatDate(medal.date)}・${medal.location ?? ''}・${medal.summary}` : undefined,
    image: medal?.photos[0],
    noindex: !medal || medal.visibility === 'unlisted',
  });
  if (!medal) return <NotFound />;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-8 sm:pt-12">
      <Breadcrumb to="/medals" label="獎牌櫃" />
      <article className="grid animate-fade-in gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <ExhibitStage item={medal} />
        </div>

        <div className="min-w-0">
          <p className="label-caps">第一櫃 · 獎牌</p>
          <h1 className="mt-3 text-balance break-keep text-3xl text-paper sm:text-4xl">{medal.name}</h1>
          {medal.subtitle && <p className="mt-2 text-paper-dim">{medal.subtitle}</p>}

          <MedalRecord medal={medal} />

          {medal.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="標籤">
              {medal.tags.map((t) => (
                <li key={t} className="rounded-full border border-line px-3 py-0.5 text-xs text-paper-mute">
                  {t}
                </li>
              ))}
            </ul>
          )}

          <section aria-label="故事" className="mt-10">
            <Story body={medal.body} />
          </section>
        </div>
      </article>

      <RelatedRow item={medal} title="獎牌櫃的其他展件" />
    </div>
  );
}
