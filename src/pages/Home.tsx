import { Link } from 'react-router-dom';
import ExhibitCard from '../components/ExhibitCard';
import { asset } from '../lib/asset';
import { featured, publicCollectibles, publicKai, publicMedals } from '../lib/content';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export default function Home() {
  useDocumentMeta({});
  const medals = publicMedals();
  const kai = publicKai();
  const collectibles = publicCollectibles();
  const picks = featured();
  const years = medals.map((m) => m.year).filter((y): y is number => !!y);
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : '';

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* 館誌 */}
      <section className="animate-fade-in py-16 sm:py-24" aria-labelledby="home-title">
        <p className="label-caps">館誌</p>
        <h1 id="home-title" className="mt-4 text-3xl text-paper sm:text-5xl">
          收藏展示櫃
        </h1>
        <p className="mt-6 max-w-xl text-pretty text-paper-dim">
          一間小小的私人陳列室。第一櫃展出完賽獎牌，每一面都記著一段路；
          另一側是 Kai 的作品；還有一座收藏品展櫃，放著模型與成品。
        </p>
      </section>

      {/* 館區入口：獎牌櫃為主 */}
      <section aria-label="館區入口" className="grid gap-5 lg:grid-cols-3">
        <Link
          to="/medals"
          className="group relative overflow-hidden bg-ink-850 ring-1 ring-line/60 transition hover:ring-bronze/70 lg:col-span-2"
        >
          <div className="grid sm:grid-cols-[1.1fr_1fr]">
            <div className="aspect-[4/3] overflow-hidden sm:aspect-auto">
              {medals[0] && (
                <img
                  src={asset(medals[0].photos[0])}
                  alt=""
                  className="size-full object-cover transition duration-700 group-hover:scale-[1.02]"
                />
              )}
            </div>
            <div className="flex flex-col justify-between gap-8 p-7 sm:p-9">
              <div>
                <p className="label-caps">第一櫃</p>
                <h2 className="mt-3 text-2xl text-paper group-hover:text-gold sm:text-3xl">獎牌櫃</h2>
                <p className="mt-4 text-sm text-paper-dim">完賽獎牌的展牆與賽事年鑑：依年份、運動類型整理每一場比賽。</p>
              </div>
              <dl className="flex gap-8">
                <div>
                  <dt className="text-xs tracking-widest text-paper-mute">展出</dt>
                  <dd className="font-serif text-3xl text-gold">
                    {medals.length}
                    <span className="ml-1 text-sm text-paper-mute">面</span>
                  </dd>
                </div>
                {span && (
                  <div>
                    <dt className="text-xs tracking-widest text-paper-mute">年份</dt>
                    <dd className="font-serif text-3xl text-paper">{span}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </Link>

        <div className="grid gap-5">
          <Link
            to="/kai"
            className="group flex flex-col justify-between bg-ink-850 p-7 ring-1 ring-line/60 transition hover:ring-bronze/70"
          >
            <p className="label-caps">特別展區</p>
            <div className="mt-6">
              <h2 className="text-2xl text-paper group-hover:text-gold">Kai 的作品</h2>
              <p className="mt-2 text-sm text-paper-dim">畫作與手作，為孩子留下的小小作品集。</p>
              <p className="mt-4 text-xs tracking-widest text-paper-mute">{kai.length} 件展出</p>
            </div>
          </Link>
          <Link
            to="/collectibles"
            className="group flex flex-col justify-between bg-ink-850 p-7 ring-1 ring-line/60 transition hover:ring-bronze/70"
          >
            <p className="label-caps">收藏品</p>
            <div className="mt-6">
              <h2 className="text-2xl text-paper group-hover:text-gold">收藏品</h2>
              <p className="mt-2 text-sm text-paper-dim">模型與成品，一件一件收進來的收藏。</p>
              <p className="mt-4 text-xs tracking-widest text-paper-mute">{collectibles.length} 件展出</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 精選 */}
      {picks.length > 0 && (
        <section aria-labelledby="featured-heading" className="mt-24">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="label-caps">精選展件</p>
              <h2 id="featured-heading" className="mt-2 text-2xl text-paper">
                本期展出
              </h2>
            </div>
            <Link to="/medals" className="text-sm text-paper-mute hover:text-gold">
              看全部獎牌 →
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {picks.map((item) => (
              <li key={`${item.section}-${item.id}`}>
                <ExhibitCard item={item} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
