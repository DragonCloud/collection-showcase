import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ExhibitCard from '../components/ExhibitCard';
import { itemPath, publicMedals } from '../lib/content';
import { SPORT_LABELS, SPORT_ORDER, shortMonthDay } from '../lib/format';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import type { MedalItem, Sport } from '../types';

/** 只統計 visibility: public 且有日期與運動類型的獎牌 */
function useStats(medals: MedalItem[]) {
  return useMemo(() => {
    const counted = medals.filter((m) => m.year && m.sport);
    const byYear = new Map<number, number>();
    const bySport = new Map<Sport, number>();
    for (const m of counted) {
      byYear.set(m.year!, (byYear.get(m.year!) ?? 0) + 1);
      bySport.set(m.sport, (bySport.get(m.sport) ?? 0) + 1);
    }
    const years = [...byYear.keys()].sort((a, b) => a - b);
    // 年份補齊中間空白年，長條圖才不會誤導
    const fullYears = years.length ? Array.from({ length: years.at(-1)! - years[0] + 1 }, (_, i) => years[0] + i) : [];
    const timeline = [...counted].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
    return {
      total: counted.length,
      years: fullYears.map((y) => ({ year: y, count: byYear.get(y) ?? 0 })),
      sports: SPORT_ORDER.filter((s) => bySport.has(s)).map((s) => ({ sport: s, count: bySport.get(s)! })),
      timeline,
    };
  }, [medals]);
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1 text-sm transition-colors ${
        active ? 'border-bronze bg-bronze/15 text-gold' : 'border-line text-paper-dim hover:border-bronze/60 hover:text-paper'
      }`}
    >
      {children}
    </button>
  );
}

export default function Medals() {
  useDocumentMeta({
    title: '獎牌櫃',
    description: '完賽獎牌的展牆與賽事年鑑：依年份、運動類型整理每一場比賽。',
  });
  const medals = publicMedals();
  const stats = useStats(medals);
  const [params, setParams] = useSearchParams();
  const yearFilter = params.get('year') ? Number(params.get('year')) : null;
  const sportParam = params.get('sport') as Sport | null;
  // 網址的 sport 若沒有任何獎牌（例如 ?sport=hyrox），視為未篩選，避免空白頁
  const sportFilter = sportParam && stats.sports.some((s) => s.sport === sportParam) ? sportParam : null;

  const setFilter = (key: 'year' | 'sport', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const shown = medals.filter((m) => (!yearFilter || m.year === yearFilter) && (!sportFilter || m.sport === sportFilter));
  const maxYear = Math.max(1, ...stats.years.map((y) => y.count));
  const maxSport = Math.max(1, ...stats.sports.map((s) => s.count));
  const timelineYears = [...new Set(stats.timeline.map((m) => m.year!))];

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="animate-fade-in py-14 sm:py-20">
        <p className="label-caps">第一櫃</p>
        <h1 className="mt-3 text-3xl text-paper sm:text-4xl">獎牌櫃</h1>
        <p className="mt-4 max-w-xl text-pretty text-paper-dim">
          每一面獎牌都是一條走完的路。上方是<span className="whitespace-nowrap">賽事年鑑</span>，下方是展牆，可以依年份與運動類型篩選。
        </p>
      </header>

      {/* —— 統計 —— */}
      <section aria-labelledby="stats-heading" className="grid gap-px bg-line/50 ring-1 ring-line/50 lg:grid-cols-[0.9fr_1.4fr]">
        <h2 id="stats-heading" className="sr-only">
          獎牌統計
        </h2>
        <div className="bg-ink-900 p-7 sm:p-9">
          <p className="text-xs tracking-[0.3em] text-paper-mute">獎牌總數</p>
          <p className="mt-2 font-serif text-6xl text-gold">
            {stats.total}
            <span className="ml-2 text-base text-paper-mute">面</span>
          </p>

          <h3 className="mt-10 text-xs tracking-[0.3em] text-paper-mute">依運動類型</h3>
          <ul className="mt-4 space-y-3">
            {stats.sports.map(({ sport, count }) => (
              <li key={sport}>
                <button
                  type="button"
                  onClick={() => setFilter('sport', sport)}
                  aria-pressed={sportFilter === sport}
                  aria-label={`${SPORT_LABELS[sport]} ${count} 面，點選篩選`}
                  className="group grid w-full grid-cols-[5.5rem_1fr_2rem] items-center gap-3 text-left text-sm"
                >
                  <span className={sportFilter === sport ? 'text-gold' : 'text-paper-dim group-hover:text-paper'}>
                    {SPORT_LABELS[sport]}
                  </span>
                  <span className="h-2 bg-ink-700">
                    <span
                      className={`block h-full transition-all ${sportFilter === sport ? 'bg-gold' : 'bg-bronze/80 group-hover:bg-bronze'}`}
                      style={{ width: `${(count / maxSport) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-paper">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-ink-900 p-7 sm:p-9">
          <h3 className="text-xs tracking-[0.3em] text-paper-mute">依年份</h3>
          <ul className="mt-6 flex h-48 items-end gap-2 sm:gap-4" aria-label="每年獎牌數，點選年份可篩選">
            {stats.years.map(({ year, count }) => (
              <li key={year} className="flex h-full flex-1 flex-col items-center justify-end">
                <button
                  type="button"
                  disabled={count === 0}
                  onClick={() => setFilter('year', String(year))}
                  aria-pressed={yearFilter === year}
                  aria-label={`${year} 年 ${count} 面${count ? '，點選篩選' : ''}`}
                  className="group flex h-full w-full flex-col items-center justify-end gap-2 disabled:cursor-default"
                >
                  <span className="text-sm tabular-nums text-paper-dim">{count || ''}</span>
                  <span
                    className={`block w-full max-w-14 transition-all ${
                      yearFilter === year ? 'bg-gold' : count ? 'bg-bronze/70 group-hover:bg-bronze' : 'bg-ink-700'
                    }`}
                    style={{ height: count ? `${(count / maxYear) * 70}%` : '2px' }}
                  />
                </button>
                <span className={`mt-2 text-xs tabular-nums ${yearFilter === year ? 'text-gold' : 'text-paper-mute'}`}>
                  {year}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* —— 賽事年鑑（時間軸） —— */}
      <section aria-labelledby="timeline-heading" className="mt-16">
        <h2 id="timeline-heading" className="text-xl text-paper">
          賽事年鑑
        </h2>
        <p className="mt-1 text-sm text-paper-mute">依完賽日排序</p>
        <ol className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {timelineYears.map((year) => (
            <li key={year} className={yearFilter && yearFilter !== year ? 'opacity-40 transition-opacity' : 'transition-opacity'}>
              <h3 className="border-b border-line/70 pb-2 font-serif text-2xl text-gold">{year}</h3>
              <ol className="mt-3 space-y-3 border-l border-line/70 pl-4">
                {stats.timeline
                  .filter((m) => m.year === year)
                  .map((m) => (
                    <li key={m.id} className="relative">
                      <span aria-hidden className="absolute -left-[calc(1.25rem+0.5px)] top-2 size-2 rounded-full bg-bronze" />
                      <Link to={itemPath(m)} className="group block">
                        <span className="block text-xs tabular-nums text-paper-mute">
                          {shortMonthDay(m.date) || '—'} · {SPORT_LABELS[m.sport]}
                        </span>
                        <span className="text-balance break-keep text-sm text-paper-dim group-hover:text-gold">{m.name}</span>
                      </Link>
                    </li>
                  ))}
              </ol>
            </li>
          ))}
        </ol>
      </section>

      {/* —— 獎牌牆 —— */}
      <section aria-labelledby="wall-heading" className="mt-24">
        <div className="flex flex-col gap-5 border-t border-line/60 pt-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="wall-heading" className="text-xl text-paper">
              獎牌牆
            </h2>
            <p className="mt-1 text-sm text-paper-mute" aria-live="polite">
              {yearFilter || sportFilter ? `篩選結果 ${shown.length}／${medals.length} 面` : `共 ${medals.length} 面`}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3" role="group" aria-label="篩選獎牌">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 w-10 text-xs text-paper-mute">年份</span>
            <Chip active={!yearFilter} onClick={() => setFilter('year', null)}>
              全部
            </Chip>
            {stats.years
              .filter((y) => y.count)
              .map(({ year }) => (
                <Chip key={year} active={yearFilter === year} onClick={() => setFilter('year', String(year))}>
                  {year}
                </Chip>
              ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 w-10 text-xs text-paper-mute">類型</span>
            <Chip active={!sportFilter} onClick={() => setFilter('sport', null)}>
              全部
            </Chip>
            {stats.sports.map(({ sport }) => (
              <Chip key={sport} active={sportFilter === sport} onClick={() => setFilter('sport', sport)}>
                {SPORT_LABELS[sport]}
              </Chip>
            ))}
          </div>
        </div>

        {shown.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3">
            {shown.map((m) => (
              <li key={m.id}>
                <ExhibitCard item={m} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-paper-mute">
            這個條件下沒有展出的獎牌。
            <button type="button" className="ml-2 text-gold underline underline-offset-4" onClick={() => setParams({}, { replace: true })}>
              清除篩選
            </button>
          </p>
        )}
      </section>
    </div>
  );
}
