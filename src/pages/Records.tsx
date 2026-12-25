import { useDocumentMeta } from '../lib/useDocumentMeta';
import records from '../data/records.json';
import {
  AgeSplit,
  BestBars,
  Half113,
  Heatmap,
  LavaBars,
  LongRunChart,
  Ridge,
  Runner,
  ShortRunChart,
  YearlyBars,
} from '../components/records/charts';

const SECTIONS = [
  { id: 'now', label: '現在' },
  { id: 'gap', label: '落差' },
  { id: 'journey', label: '歷程' },
  { id: 'races', label: '比賽' },
  { id: 'numbers', label: '重點' },
];

const goto = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const ymd = (d: string) => `${d.slice(0, 4)} 年 ${Number(d.slice(5, 7))} 月 ${Number(d.slice(8, 10))} 日`;
const fmtN = (n: number) => n.toLocaleString('en-US');

const wrap = 'mx-auto w-full max-w-[968px] px-5';

export default function Records() {
  const r = records;
  useDocumentMeta({
    title: '運動紀錄',
    description: `Eason 的運動紀錄：${r.meta.firstDate.slice(0, 4)} 年到現在的游泳、騎車、跑步時數、比賽成績與每週進度。`,
  });
  const [latest, ...older] = r.progress;

  return (
    <div className="records bg-white text-rec-navy">
      {/* 1. 開頭山脊圖 */}
      <section className="overflow-hidden bg-rec-blue pb-0 pt-8 text-white" aria-labelledby="rec-title">
        <div className={wrap}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Eason 運動軌跡</p>
            <nav aria-label="運動紀錄章節" className="flex gap-4 text-sm text-white/85">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`} onClick={goto(s.id)} className="hover:text-white">
                  {s.label}
                </a>
              ))}
            </nav>
          </div>
          <h1 id="rec-title" className="mt-12 max-w-[640px] text-[2.6rem] font-black leading-[1.18] sm:mt-16 sm:text-6xl">
            最高的山在 {r.hero.peak.date.slice(0, 4)} 年，現在又往上走了
          </h1>
          <p className="mt-5 max-w-[540px] text-[0.98rem] leading-relaxed text-white/85">
            {r.hero.ageRange}，{fmtN(r.meta.count)} 筆 Strava 活動。山的高度是每週游泳、騎車、跑步的時數，取前 12 週平均。
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-5">
            {[
              { v: r.hero.peak.value, d: `${Number(r.hero.peak.date.slice(0, 4))} 年 ${Number(r.hero.peak.date.slice(5, 7))} 月，最高峰`, y: false },
              { v: r.hero.low.value, d: `${Number(r.hero.low.date.slice(0, 4))} 年 ${Number(r.hero.low.date.slice(5, 7))} 月，最低點`, y: false },
              { v: r.hero.now.value, d: `${Number(r.hero.now.date.slice(0, 4))} 年 ${Number(r.hero.now.date.slice(5, 7))} 月，高峰的 ${r.hero.now.pct}%`, y: true },
            ].map((s) => (
              <div key={s.d}>
                <dd className={`rec-num text-6xl ${s.y ? 'text-rec-yellow' : ''}`}>
                  {s.v}
                  <span className="ml-1.5 text-xl font-bold">小時／週</span>
                </dd>
                <dt className="text-[0.8rem] text-white/80">{s.d}</dt>
              </div>
            ))}
          </dl>
        </div>
        <Ridge hero={r.hero} />
      </section>

      {/* 2. 每週進度（最新在最上面） */}
      <section id="weekly" className="scroll-mt-4 bg-white py-14" aria-labelledby="rec-weekly">
        <div className={wrap}>
          <p className="text-xs font-bold tracking-[0.2em] text-rec-coral">每週進度</p>
          <h2 id="rec-weekly" className="mt-1 text-3xl font-black leading-tight sm:text-4xl">
            這一週動了 {latest.hours} 小時
          </h2>
          <div className="mt-6 rounded-lg bg-[#eef3ff] p-6">
            <p className="text-sm font-bold text-rec-blue">
              {md(latest.from)}–{md(latest.to)}
            </p>
            <p className="mt-2 text-xl font-bold leading-snug">
              游騎跑 <span className="rec-num text-4xl">{latest.hours}</span> 小時、<span className="rec-num text-4xl">{latest.count}</span> 次
              {latest.longest && <>，最長是{latest.longest.label} {latest.longest.minutes} 分鐘</>}
            </p>
            <p className="mt-2 text-[0.95rem] text-rec-navy/80">
              近 12 週平均每週 {latest.avg12} 小時，是高峰的 {latest.pctOfPeak}%。
            </p>
          </div>
          {older.length > 0 && (
            <ul className="mt-4 divide-y divide-rec-navy/10 text-sm">
              {older.map((w) => (
                <li key={w.asOf} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                  <span className="font-bold">{md(w.from)}–{md(w.to)}</span>
                  <span>
                    {w.hours} 小時、{w.count} 次{w.longest && `，最長${w.longest.label} ${w.longest.minutes} 分`}
                  </span>
                  <span className="text-rec-navy/65">近 12 週平均 {w.avg12} 小時（高峰的 {w.pctOfPeak}%）</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-rec-navy/60">
            每週更新。資料到 {md(latest.dataThrough.slice(0, 10))} {latest.dataThrough.slice(11, 16)}，之後只接新的活動。
          </p>
        </div>
      </section>

      {/* 3. 現在和個人最佳 */}
      <section id="now" className="scroll-mt-4 bg-rec-yellow py-14 sm:py-16" aria-labelledby="rec-now">
        <div className={wrap}>
          <h2 id="rec-now" className="max-w-[600px] text-3xl font-black leading-tight sm:text-[2.5rem]">
            現在的身體：完賽能力都在，長時間的底子變薄
          </h2>
          <p className="mt-4 max-w-[600px] text-[0.95rem] leading-relaxed text-rec-navy/80">
            每個百分比都是「{r.meta.currentYear} 年的表現」除以「自己的最佳」。100% 代表今年就是最好的一次。
          </p>
          <div className="mt-10 grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <Runner items={r.bests.items} />
            <BestBars items={r.bests.items} />
          </div>
          <p className="mt-8 max-w-[640px] text-[0.85rem] leading-relaxed text-rec-navy/75">{r.bests.note}</p>
        </div>
      </section>

      {/* 4. 半馬慢了 25 分鐘 */}
      <section id="gap" className="scroll-mt-4 bg-white py-16" aria-labelledby="rec-gap">
        <div className={wrap}>
          <h2 id="rec-gap" className="text-3xl font-black leading-tight sm:text-5xl">
            半馬慢了 {Math.round((r.age.timeNowSeconds - r.age.timeThenSeconds) / 60)} 分鐘，年齡只佔 {halfMin(r.age.ageSeconds)}
          </h2>
          <p className="mt-4 max-w-[620px] text-[0.95rem] leading-relaxed text-rec-navy/80">
            {r.age.ageThen} 歲跑 {fmt(r.age.timeThenSeconds)}，{r.age.ageNow} 歲跑 {fmt(r.age.timeNowSeconds)}，兩場平均心率都是 {r.age.hrThen} 到 {r.age.hrNow}。用路跑年齡係數換算，2019 年的你放到 {r.age.ageNow} 歲，應該跑 {fmt(r.age.expectNowSeconds)}。
          </p>
          <AgeSplit age={r.age} />
          <div className="mt-14 grid gap-10 md:grid-cols-2">
            <figure>
              <h3 className="text-lg font-bold">{r.longRun.title}</h3>
              <p className="text-[0.8rem] text-rec-navy/65">{r.longRun.subtitle}</p>
              <div className="mt-3">
                <LongRunChart data={r.longRun} />
              </div>
            </figure>
            <figure>
              <h3 className="text-lg font-bold">{r.shortRun.title}</h3>
              <p className="text-[0.8rem] text-rec-navy/65">{r.shortRun.subtitle}</p>
              <div className="mt-3">
                <ShortRunChart data={r.shortRun} />
              </div>
            </figure>
          </div>
          <p className="mt-6 max-w-[640px] text-[0.85rem] leading-relaxed text-rec-navy/70">{r.shortRun.footnote}</p>
          <p className="mt-2 max-w-[640px] text-[0.75rem] leading-relaxed text-rec-navy/55">
            長跑圖中，除了標示的 {fmt(r.age.timeThenSeconds)} 與 {fmt(r.age.timeNowSeconds)}，其餘各點依原頁圖形量讀，為近似值。
          </p>
        </div>
      </section>

      {/* 5. 每年時數與熱力圖 */}
      <section id="journey" className="scroll-mt-4 bg-rec-navy py-16 text-white" aria-labelledby="rec-journey">
        <div className={wrap}>
          <h2 id="rec-journey" className="text-3xl font-black leading-tight sm:text-5xl">從三項均衡，到騎車為主，再到深夜短跑</h2>
          <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/90">
            <li className="flex items-center gap-1.5"><span className="inline-block size-3 rounded-sm bg-[#5b8cff]" />騎車</li>
            <li className="flex items-center gap-1.5"><span className="inline-block size-3 rounded-sm bg-[#f0583c]" />跑步</li>
            <li className="flex items-center gap-1.5"><span className="inline-block size-3 rounded-sm bg-rec-teal" />游泳</li>
            <li className="text-white/65">每年小時數，{r.meta.firstDate.slice(0, 4)} 年從 {Number(r.meta.firstDate.slice(5, 7))} 月起算</li>
          </ul>
          <div className="mt-8">
            <YearlyBars years={r.years} />
          </div>
          <ol className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {r.yearlyStories.map((s) => (
              <li key={s.years}>
                <p className="rec-num text-3xl text-rec-yellow">{s.years}</p>
                <p className="mt-1 font-bold">{s.age}：{s.title}</p>
                <p className="mt-1 text-[0.85rem] leading-relaxed text-white/70">{s.text}</p>
              </li>
            ))}
          </ol>
          <h3 className="mt-16 text-lg font-bold">每個月動了幾小時</h3>
          <p className="mt-1 text-[0.85rem] text-white/75">{r.heatmapCaption}</p>
          <div className="mt-5">
            <Heatmap months={r.months} />
          </div>
        </div>
      </section>

      {/* 6. 大鵬灣七次 */}
      <section id="races" className="scroll-mt-4 bg-white py-16" aria-labelledby="rec-lava">
        <div className={wrap}>
          <h2 id="rec-lava" className="text-3xl font-black leading-tight sm:text-5xl">{r.lava.title}</h2>
          <p className="mt-4 max-w-[640px] text-[0.95rem] leading-relaxed text-rec-navy/80">{r.lava.intro}</p>
          <LavaBars races={r.lava.races} />
          <p className="mt-6 text-xs text-rec-navy/55">點年份可以看那一年的獎牌。</p>
        </div>
      </section>

      {/* 7. 四場 113 */}
      <section className="bg-rec-coral py-16" aria-label="四場 113">
        <div className={wrap}>
          <Half113 data={r.half113} />
        </div>
      </section>

      {/* 8. 七年半的重點數字 */}
      <section id="numbers" className="scroll-mt-4 bg-white py-16" aria-labelledby="rec-numbers">
        <div className={wrap}>
          <h2 id="rec-numbers" className="text-3xl font-black leading-tight sm:text-4xl">{r.highlights.title}</h2>
          <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {r.highlights.items.map((h) => (
              <div key={h.title}>
                <dd className="rec-num text-6xl">
                  {h.value}
                  {h.unit && <span className="ml-1.5 text-xl font-bold">{h.unit}</span>}
                </dd>
                <dt className="mt-1 font-bold">{h.title}</dt>
                <p className="mt-0.5 text-[0.82rem] text-rec-navy/65">{h.sub}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 8b. 次數少一些，每次短很多 */}
      <section id="frequency" className="scroll-mt-4 bg-[#eef3ff] py-16" aria-labelledby="rec-frequency">
        <div className={wrap}>
          <h2 id="rec-frequency" className="text-3xl font-black leading-tight sm:text-4xl">{r.frequency.title}</h2>
          <div className="mt-8 overflow-x-auto rounded-lg bg-white">
            <table className="w-full text-right text-[0.8rem] tabular-nums sm:text-sm">
              <thead>
                <tr className="border-b border-rec-navy/20 align-bottom">
                  {r.frequency.columns.map((h, i) => (
                    <th key={h} scope="col" className={`px-2 py-3 text-[0.72rem] font-bold leading-tight sm:px-4 sm:text-sm ${i === 0 ? 'text-left' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.frequency.rows.map((row) => (
                  <tr key={row[0]} className="border-b border-rec-navy/10 last:border-0">
                    <th scope="row" className="px-2 py-2.5 text-left font-bold sm:px-4">{row[0]}</th>
                    {row.slice(1).map((v, i) => (
                      <td key={i} className={`px-2 sm:px-4 ${i === 1 ? 'font-bold text-rec-blue' : ''}`}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5 max-w-[680px] text-[0.9rem] leading-relaxed text-rec-navy/80">{r.frequency.note}</p>
        </div>
      </section>

      {/* 8c. 總結與訓練建議 */}
      <section id="plan" className="scroll-mt-4 bg-white py-16" aria-labelledby="rec-plan">
        <div className={wrap}>
          <h2 id="rec-plan" className="text-3xl font-black leading-tight sm:text-4xl">{r.plan.title}</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {r.plan.summary.map((x, i) => (
              <li key={x.label} className={`rounded-lg p-5 ${['bg-[#eef3ff]', 'bg-rec-yellow', 'bg-[#ffe9e3]'][i % 3]}`}>
                <p className="text-lg font-black">{x.label}</p>
                <p className="mt-2 text-[0.9rem] leading-relaxed">{x.text}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-14 text-2xl font-black">{r.plan.scheduleTitle}</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-0 text-left text-sm md:min-w-[640px]">
              <thead className="hidden md:table-header-group">
                <tr className="border-b-2 border-rec-navy">
                  {r.plan.scheduleColumns.map((h) => (
                    <th key={h} scope="col" className="py-2 pr-4 font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.plan.schedule.map((row) => (
                  <tr key={row[0]} className="block border-b border-rec-navy/15 py-3 md:table-row md:py-0">
                    {row.map((c, i) => (
                      <td key={i} className={`block py-0.5 pr-4 md:table-cell md:py-3 md:align-top ${i === 0 ? 'font-bold text-rec-blue' : ''}`}>
                        <span className="mr-2 text-xs font-bold text-rec-navy/55 md:hidden">{r.plan.scheduleColumns[i]}</span>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[0.95rem] font-bold leading-relaxed">{r.plan.weekly}</p>

          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="text-2xl font-black">{r.plan.safetyTitle}</h3>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-[0.92rem] leading-relaxed marker:text-rec-coral">
                {r.plan.safety.map((x, i) => (
                  <li key={i}>
                    {'link' in x && x.link ? (
                      <>
                        {x.before}
                        <a href={x.link.href} target="_blank" rel="noopener noreferrer" className="font-bold text-rec-blue underline underline-offset-2">{x.link.text}</a>
                        {x.after}
                      </>
                    ) : (
                      x.text
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-2xl font-black">{r.plan.checkpointsTitle}</h3>
              <ul className="mt-4 space-y-3 text-[0.92rem] leading-relaxed">
                {r.plan.checkpoints.map((c) => (
                  <li key={c} className="flex gap-3">
                    <span aria-hidden="true" className="mt-1 inline-block size-4 shrink-0 rounded-[3px] border-2 border-rec-navy" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-12 border-t border-rec-navy/15 pt-5 text-sm text-rec-navy/70">{r.plan.disclaimer}</p>
        </div>
      </section>

      {/* 9. 每年數字、怎麼算、留意 */}
      <section className="bg-[#e8eefd] py-12" aria-label="資料說明">
        <div className={`${wrap} space-y-8`}>
          <details open className="border-t border-rec-navy/15 pt-5">
            <summary className="cursor-pointer text-[0.95rem] font-bold">每年數字</summary>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-[0.7rem] tabular-nums sm:text-sm">
                <thead>
                  <tr className="border-b border-rec-navy/20">
                    {['年', '總時數', '騎車', '跑步', '游泳', '跑步公里', '次數', '活動天數'].map((h, i) => (
                      <th key={h} scope="col" className={`py-2 pl-1 font-bold leading-tight ${i === 0 ? 'text-left' : ''}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.years.map((y) => (
                    <tr key={y.year} className="border-b border-rec-navy/10">
                      <th scope="row" className="py-2.5 text-left font-bold">{y.year}</th>
                      <td>{y.total}</td>
                      <td>{y.bike}</td>
                      <td>{y.run}</td>
                      <td>{y.swim}</td>
                      <td>{y.runKm}</td>
                      <td>{y.count}</td>
                      <td>{y.activeDays}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <details open className="border-t border-rec-navy/15 pt-5">
            <summary className="cursor-pointer text-[0.95rem] font-bold">怎麼算的</summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-rec-navy/80 marker:text-rec-navy/50">
              {r.method.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </details>
          <details open className="border-t border-rec-navy/15 pt-5">
            <summary className="cursor-pointer text-[0.95rem] font-bold">看數字時要留意</summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-rec-navy/80 marker:text-rec-navy/50">
              {r.caveats.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </details>
          <p className="border-t border-rec-navy/15 pt-5 text-sm text-rec-navy/65">更新於 {ymd(r.meta.asOf)}</p>
        </div>
      </section>
    </div>
  );
}

function fmt(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.round(s % 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
}

function halfMin(s: number) {
  const m = Math.floor(s / 60);
  return `${m} 分${s % 60 >= 30 ? '半' : ''}`;
}
