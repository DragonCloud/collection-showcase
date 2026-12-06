import type { MedalItem, MedalSplits, RaceWeather } from '../types';
import { SPORT_LABELS, formatDate } from '../lib/format';

const SPLIT_LABELS: [keyof MedalSplits, string][] = [
  ['swim', '游泳'],
  ['t1', 'T1'],
  ['bike', '單車'],
  ['t2', 'T2'],
  ['run', '跑步'],
];

function DefinitionList({ rows }: { rows: [string, string | undefined][] }) {
  const visible = rows.filter(([, v]) => !!v);
  if (visible.length === 0) return null;
  return (
    <dl className="mt-4 divide-y divide-line/60 border-y border-line/60">
      {visible.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 py-3 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)]">
          <dt className="tracking-widest text-paper-mute">{k}</dt>
          <dd
            className={
              (k === '完賽成績' || k === '游泳' || k === '單車' || k === '跑步' || k === 'T1' || k === 'T2'
                ? 'font-serif text-lg tabular-nums text-gold'
                : 'text-paper') + ' min-w-0 break-words'
            }
          >
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RecordBlock({ medal }: { medal: MedalItem }) {
  const splitRows: [string, string | undefined][] = SPLIT_LABELS.map(([key, label]) => [label, medal.splits?.[key]]);
  const rows: [string, string | undefined][] = [
    ['日期', formatDate(medal.date)],
    ['賽事系列', medal.series],
    ['賽事', medal.event ?? medal.name],
    ['地點', medal.location],
    ['會場', medal.venue],
    ['運動類型', SPORT_LABELS[medal.sport]],
    ['項目', medal.distance],
    ...splitRows,
    ['完賽成績', medal.finishTime && medal.personalBest ? `${medal.finishTime}（個人最佳）` : medal.finishTime],
    ['總名次', medal.overallRank],
    ['分組', medal.ageGroup],
    ['分組名次', medal.ageGroupRank],
    ['總PR', medal.overallPR != null ? String(medal.overallPR) : undefined],
    ['分組PR', medal.ageGroupPR != null ? String(medal.ageGroupPR) : undefined],
    ['號碼布', medal.bib],
  ];

  return (
    <section aria-label="比賽紀錄" className="mt-8">
      <h2 className="label-caps">比賽紀錄</h2>
      <DefinitionList rows={rows} />
      {medal.milestones && medal.milestones.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="里程碑">
          {medal.milestones.map((t) => (
            <li key={t} className="rounded-full border border-bronze/50 bg-ink-800 px-3 py-0.5 text-xs text-gold">
              {t}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WeatherBlock({ weather }: { weather: RaceWeather }) {
  const rows: [string, string | undefined][] = [
    ['天氣概況', weather.summary],
    ['氣溫', weather.temperature],
    ['濕度', weather.humidity],
    ['風向風速', weather.wind],
    ['降雨', weather.precipitation],
  ];
  const hours = weather.hours ?? [];

  return (
    <section aria-label="比賽當天天氣" className="mt-10">
      <h2 className="label-caps">比賽當天天氣</h2>
      <DefinitionList rows={rows} />

      {hours.length > 0 && (
        <div className="mt-5 w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          <table className="w-full min-w-[32rem] border-collapse text-left text-xs sm:text-sm">
            <caption className="sr-only">比賽時段逐時觀測</caption>
            <thead>
              <tr className="border-b border-line text-paper-mute">
                <th className="sticky left-0 bg-ink-900 py-2 pr-3 font-medium tracking-widest">時間</th>
                <th className="px-3 py-2 font-medium tracking-widest">氣溫 °C</th>
                <th className="px-3 py-2 font-medium tracking-widest">濕度 %</th>
                <th className="px-3 py-2 font-medium tracking-widest">風向風速 m/s</th>
                <th className="px-3 py-2 font-medium tracking-widest">陣風 m/s</th>
                <th className="px-3 py-2 font-medium tracking-widest">降雨 mm</th>
                <th className="px-3 py-2 font-medium tracking-widest">雲量</th>
              </tr>
            </thead>
            <tbody className="tabular-nums text-paper">
              {hours.map((h) => (
                <tr key={h.time} className="border-b border-line/50">
                  <th scope="row" className="sticky left-0 bg-ink-900 py-2 pr-3 text-left font-normal text-paper-dim">
                    {h.time}
                  </th>
                  <td className="px-3 py-2">{h.temperature ?? '—'}</td>
                  <td className="px-3 py-2">{h.humidity ?? '—'}</td>
                  <td className="px-3 py-2">{h.wind ?? '—'}</td>
                  <td className="px-3 py-2">{h.gust ?? '—'}</td>
                  <td className="px-3 py-2">{h.precipitation ?? '—'}</td>
                  <td className="px-3 py-2">{h.cloud ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-paper-mute">
        {weather.stationNote ?? '測站為氣象署臺東站（467660，臺東市區），非活水湖現場。'}
        逐時為該時次觀測（當地時間 UTC+8）。
        {weather.sourceUrl && (
          <>
            {' '}
            資料來源：
            <a
              href={weather.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold underline decoration-bronze/60 underline-offset-4 hover:decoration-gold"
            >
              {weather.sourceLabel ?? '中央氣象署 CODiS'}
            </a>
            。
          </>
        )}
      </p>
    </section>
  );
}

export default function MedalRecord({ medal }: { medal: MedalItem }) {
  return (
    <>
      <RecordBlock medal={medal} />
      {medal.weather && <WeatherBlock weather={medal.weather} />}
    </>
  );
}
