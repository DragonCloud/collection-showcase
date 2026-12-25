// 「運動紀錄」的圖表。全部從 src/data/records.json 的資料畫出，這裡不寫死任何數字。
// 色彩：藍 #0b50d8、黃 #ffd240、深藍 #0b1b3f、珊瑚紅 #ff5436、青 #12a594（見 index.css 的 --color-rec-*）
import { Link } from 'react-router-dom';
import records from '../../data/records.json';

export type Records = typeof records;

export const fmtTime = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.round(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
};
export const fmtMS = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const dateMs = (d: string) => Date.parse(d + 'T00:00:00Z');
const DAY = 86400000;

/* ---------- 開頭山脊圖 ---------- */
export function Ridge({ hero }: { hero: Records['hero'] }) {
  const W = 1200;
  const H = 300;
  const n = hero.series.length;
  const max = Math.max(...hero.series) * 1.04;
  const t0 = dateMs(hero.start);
  const t1 = t0 + (n - 1) * DAY;
  const xOf = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const pts = hero.series.map((v, i) => [(i / (n - 1)) * W, H - (v / max) * H] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const area = `${line}L${W} ${H}L0 ${H}Z`;
  const startYear = new Date(t0).getUTCFullYear() + 1;
  const endYear = new Date(t1).getUTCFullYear();
  const ticks = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
  const valueAt = (date: string) => hero.series[Math.min(n - 1, Math.max(0, Math.round((dateMs(date) - t0) / DAY)))];
  const pct = (t: number) => (xOf(t) / W) * 100;
  return (
    <div className="relative mt-24 select-none sm:mt-10">
      <div className="relative h-[300px]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          role="img"
          aria-label={`每週游泳、騎車、跑步時數的前 12 週平均，從 ${hero.peak.date.slice(0, 4)} 年的 ${hero.peak.value} 小時，降到 ${hero.low.date.slice(0, 4)} 年的 ${hero.low.value} 小時，現在是 ${hero.now.value} 小時`}
        >
          <defs>
            <linearGradient id="ridge-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#c8d8ff" />
              <stop offset="1" stopColor="#f2f6ff" />
            </linearGradient>
            <pattern id="ridge-stripes" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-14)">
              <rect width="5" height="14" fill="#fff" fillOpacity="0.38" />
            </pattern>
            <clipPath id="ridge-clip">
              <path d={area} />
            </clipPath>
          </defs>
          <path d={area} fill="url(#ridge-fill)" />
          <rect width={W} height={H} fill="url(#ridge-stripes)" clipPath="url(#ridge-clip)" />
        </svg>
        {hero.annotations.map((a) => {
          const t = dateMs(a.date);
          const left = pct(t);
          const top = H - (valueAt(a.date) / max) * H;
          const atStart = left < 8;
          return (
            <div
              key={a.date}
              className="pointer-events-none absolute text-white"
              style={{ left: atStart ? `max(${left}%, 8px)` : `${left}%`, top: top - 58, transform: atStart ? 'none' : 'translateX(-50%)' }}
            >
              <p className={`whitespace-nowrap text-[0.72rem] font-bold leading-tight sm:text-xs ${atStart ? 'text-left' : ''}`}>{a.label}</p>
              <p className="whitespace-nowrap text-[0.65rem] leading-tight text-white/80 sm:text-[0.7rem]">{a.sub}</p>
              <span className={`mt-1 block h-[22px] w-px bg-white ${atStart ? '' : 'mx-auto'}`} />
            </div>
          );
        })}
        <div className="pointer-events-none absolute text-rec-yellow" style={{ right: 6, top: H - (hero.now.value / max) * H - 64 }}>
          <p className="whitespace-nowrap text-right text-xs font-bold">現在</p>
          <span className="ml-auto block h-[44px] w-px bg-rec-yellow" />
        </div>
      </div>
      <div className="relative h-8 border-t border-white/40 text-[0.7rem] text-white/85">
        {ticks.map((y) => (
          <span key={y} className="absolute top-0 border-l border-white/60 pl-1.5 pt-1" style={{ left: `${pct(Date.UTC(y, 0, 1))}%` }}>
            {y}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- 現在 vs 個人最佳 ---------- */
const BAR_COLOR: Record<string, string> = { navy: 'bg-rec-navy', teal: 'bg-rec-teal', blue: 'bg-rec-blue', coral: 'bg-rec-coral' };

export function BestBars({ items }: { items: Records['bests']['items'] }) {
  return (
    <ul className="border-t-2 border-rec-navy/20">
      {items.map((b) => {
        const caption = 'caption' in b && b.caption ? b.caption : `最佳 ${'best' in b ? b.best : ''}（${'bestYear' in b ? b.bestYear : ''}），今年 ${'now' in b ? b.now : ''}`;
        return (
          <li key={b.key} className="border-b-2 border-rec-navy/20 py-3.5">
            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-rec-navy">{b.label}</span>
              <span className="rec-num text-3xl text-rec-navy">{b.pct}%</span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-rec-navy/15">
              <div className={`h-full rounded-full ${BAR_COLOR[b.color]}`} style={{ width: `${b.pct}%` }} />
            </div>
            <p className="mt-1.5 text-[0.82rem] text-rec-navy/75">{caption}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** 跑者示意圖：四個身體部位對應四個單項的百分比 */
export function Runner({ items }: { items: Records['bests']['items'] }) {
  const get = (k: string) => items.find((i) => i.key === k)?.pct;
  const labels: { key: string; name: string; x: number; y: number; lx: number; ly: number; anchor: 'start' | 'end' }[] = [
    { key: 'half', name: '心肺・半馬', x: 150, y: 215, lx: 20, ly: 80, anchor: 'start' },
    { key: 'swim', name: '手臂・游泳', x: 270, y: 190, lx: 300, ly: 110, anchor: 'start' },
    { key: 'bike', name: '大腿・單車', x: 255, y: 285, lx: 300, ly: 250, anchor: 'start' },
    { key: 'run10k', name: '小腿・跑步', x: 245, y: 345, lx: 300, ly: 345, anchor: 'start' },
  ];
  return (
    <svg viewBox="0 0 420 460" className="mx-auto w-full max-w-[420px]" role="img" aria-label="跑者示意圖：心肺、手臂、大腿、小腿分別對應半馬、游泳、單車、跑步的百分比">
      <ellipse cx="200" cy="425" rx="150" ry="9" fill="#d9ab14" />
      {/* 後腿、後臂 */}
      <path d="M150 300 L95 340" stroke="#c23a24" strokeWidth="26" strokeLinecap="round" />
      <path d="M95 340 L78 372" stroke="#0b1b3f" strokeWidth="24" strokeLinecap="round" />
      <path d="M140 215 L100 262" stroke="#0e8a7c" strokeWidth="22" strokeLinecap="round" />
      <path d="M100 262 L92 295" stroke="#c98b5b" strokeWidth="18" strokeLinecap="round" />
      {/* 軀幹 */}
      <path d="M170 160 Q200 150 218 168 L205 292 Q175 305 150 295 Z" fill="#0b1b3f" />
      <path d="M150 232 h18 l8 -16 l12 30 l8 -14 h18" stroke="#ffd240" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* 前腿 */}
      <path d="M180 292 L250 330" stroke="#0b50d8" strokeWidth="30" strokeLinecap="round" />
      <path d="M250 330 L240 385" stroke="#ff5436" strokeWidth="26" strokeLinecap="round" />
      <path d="M232 398 L268 402" stroke="#0b1b3f" strokeWidth="22" strokeLinecap="round" />
      {/* 前臂 */}
      <path d="M205 175 L250 205" stroke="#12a594" strokeWidth="22" strokeLinecap="round" />
      <path d="M250 205 L282 188" stroke="#12a594" strokeWidth="18" strokeLinecap="round" />
      <circle cx="288" cy="184" r="11" fill="#c98b5b" />
      {/* 頭 */}
      <circle cx="195" cy="120" r="30" fill="#d9966a" />
      <path d="M165 118 a30 30 0 0 1 60 -6 q-30 -12 -60 6z" fill="#0b50d8" />
      {labels.map((l) => (
        <g key={l.key}>
          <line x1={l.x} y1={l.y} x2={l.lx} y2={l.ly + 6} stroke="#0b1b3f" strokeWidth="1.5" />
          <text x={l.lx} y={l.ly - 22} textAnchor={l.anchor} fontSize="13" fontWeight="700" fill="#0b1b3f">
            {l.name}
          </text>
          <text x={l.lx} y={l.ly + 6} textAnchor={l.anchor} fontSize="30" fontWeight="800" fill="#0b1b3f">
            {get(l.key)}%
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---------- 半馬慢了 25 分鐘 ---------- */
export function AgeSplit({ age }: { age: Records['age'] }) {
  const total = age.timeNowSeconds;
  const parts = [
    { key: 'then', color: 'bg-rec-blue', dot: 'bg-rec-blue', value: fmtTime(age.timeThenSeconds), seconds: age.timeThenSeconds, title: '2019 年的成績', note: age.thenNote },
    { key: 'age', color: 'bg-rec-yellow', dot: 'bg-rec-yellow', value: fmtMS(age.ageSeconds), seconds: age.ageSeconds, title: '年齡', note: `依 2025 年版男子路跑係數推估，${age.ageThen} 歲到 ${age.ageNow} 歲` },
    { key: 'other', color: 'bg-rec-coral', dot: 'bg-rec-coral', value: fmtMS(age.otherSeconds), seconds: age.otherSeconds, title: '其他因素', note: `${age.otherNote}` },
  ];
  return (
    <>
      <div className="mt-8 flex h-24 gap-1 overflow-hidden rounded-md" role="img" aria-label={`半馬 ${fmtTime(age.timeThenSeconds)} 到 ${fmtTime(age.timeNowSeconds)} 的差距拆解：年齡 ${fmtMS(age.ageSeconds)}、其他因素 ${fmtMS(age.otherSeconds)}`}>
        {parts.map((p) => (
          <div key={p.key} className={p.color} style={{ width: `${(p.seconds / total) * 100}%` }} />
        ))}
      </div>
      <dl className="mt-7 grid gap-7 sm:grid-cols-3">
        {parts.map((p) => (
          <div key={p.key}>
            <dd className="rec-num text-5xl text-rec-navy sm:text-6xl">{p.value}</dd>
            <dt className="mt-1 flex items-center gap-2 text-sm font-bold text-rec-navy">
              <span className={`inline-block size-3 rounded-sm ${p.dot}`} />
              {p.title}
            </dt>
            <p className="mt-1 text-[0.85rem] leading-relaxed text-rec-navy/70">{p.note}</p>
          </div>
        ))}
      </dl>
    </>
  );
}

/* ---------- 散點／折線 ---------- */
function Axis({ x0, x1, y0, y1, w, h, pad, xTicks, yTicks, fmtY }: { x0: number; x1: number; y0: number; y1: number; w: number; h: number; pad: { l: number; r: number; t: number; b: number }; xTicks: number[]; yTicks: number[]; fmtY: (v: number) => string }) {
  const X = (v: number) => pad.l + ((v - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (v: number) => pad.t + ((v - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  return (
    <g fontSize="11" fill="#4a5a7a">
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={w - pad.r} y1={Y(v)} y2={Y(v)} stroke="#0b1b3f" strokeOpacity="0.12" />
          <text x={pad.l - 6} y={Y(v) + 4} textAnchor="end">{fmtY(v)}</text>
        </g>
      ))}
      {xTicks.map((v) => (
        <text key={v} x={X(v)} y={h - 8} textAnchor="middle">{v}</text>
      ))}
    </g>
  );
}

export function LongRunChart({ data }: { data: Records['longRun'] }) {
  const w = 460, h = 240, pad = { l: 44, r: 12, t: 14, b: 30 };
  const x0 = 2019.2, x1 = 2027.1, y0 = 7000, y1 = 10000;
  const X = (v: number) => pad.l + ((v - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (v: number) => pad.t + ((v - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${data.title}。${data.subtitle}`}>
      <Axis {...{ x0, x1, y0, y1, w, h, pad }} xTicks={[2020, 2022, 2024, 2026]} yTicks={[7200, 8100, 9000, 9900]} fmtY={(v) => `${Math.floor(v / 3600)}:${String(Math.round((v % 3600) / 60)).padStart(2, '0')}`} />
      {data.points.map((p, i) => (
        <g key={i}>
          <circle cx={X(p.year)} cy={Y(p.seconds)} r="4.5" fill="#ff5436" />
          {'label' in p && p.label && (
            <text x={X(p.year) + (p.year < 2022 ? 20 : 12)} y={Y(p.seconds) + (p.year < 2022 ? 5 : -10)} fontSize="14" fontWeight="800" fill="#0b1b3f">{p.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function ShortRunChart({ data }: { data: Records['shortRun'] }) {
  const w = 460, h = 240, pad = { l: 44, r: 12, t: 14, b: 30 };
  const x0 = 2022.5, x1 = 2027.1, y0 = 300, y1 = 400;
  const X = (v: number) => pad.l + ((v - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (v: number) => pad.t + ((v - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  const d = data.points.map((p, i) => `${i ? 'L' : 'M'}${X(p.year)} ${Y(p.secPerKm)}`).join('');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${data.title}。${data.subtitle}`}>
      <Axis {...{ x0, x1, y0, y1, w, h, pad }} xTicks={[2023, 2024, 2025, 2026]} yTicks={[300, 330, 360, 390]} fmtY={fmtMS} />
      <path d={d} fill="none" stroke="#ff5436" strokeWidth="2.5" strokeLinejoin="round" />
      {data.points.map((p) => (
        <g key={p.q}>
          <circle cx={X(p.year)} cy={Y(p.secPerKm)} r="4.5" fill="#ff5436" />
          {'label' in p && p.label && (
            <text x={X(p.year)} y={Y(p.secPerKm) + (p === data.points[0] ? -12 : 20)} textAnchor="middle" fontSize="14" fontWeight="800" fill="#0b1b3f">{p.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

/* ---------- 每年時數 ---------- */
export function YearlyBars({ years }: { years: Records['years'] }) {
  const max = Math.max(...years.map((y) => y.total));
  const H = 300;
  return (
    <div role="img" aria-label={`每年游泳、騎車、跑步時數：${years.map((y) => `${y.year} 年 ${y.total} 小時`).join('、')}`}>
      <div className="flex items-end gap-1.5 sm:gap-5" style={{ height: H + 34 }}>
        {years.map((y) => {
          const seg = (v: number, c: string, r = '') => <div className={`${c} ${r}`} style={{ height: (v / max) * H }} />;
          return (
            <div key={y.year} className="flex flex-1 flex-col items-center justify-end">
              <span className="rec-num mb-1 text-2xl text-white sm:text-3xl">{Math.round(y.total)}</span>
              <div className="flex w-full flex-col overflow-hidden rounded-t-md">
                {seg(y.swim, 'bg-rec-teal')}
                {seg(y.run, 'bg-[#f0583c]')}
                {seg(y.bike, 'bg-[#5b8cff]')}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1.5 border-t-2 border-[#3b4b8a] pt-1.5 text-[0.72rem] text-white/80 sm:gap-5 sm:text-xs">
        {years.map((y) => (
          <span key={y.year} className="flex-1 text-center">{y.year}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- 月份熱力圖 ---------- */
const HEAT_STEPS = [
  { min: 25, color: '#ffd240' },
  { min: 15, color: '#b9ccff' },
  { min: 10, color: '#6e9cff' },
  { min: 5, color: '#2b63d6' },
  { min: 2, color: '#203f94' },
  { min: -1, color: '#14204f' },
];
export function Heatmap({ months }: { months: Records['months'] }) {
  const years = [...new Set(Object.keys(months).map((m) => m.slice(0, 4)))];
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-separate border-spacing-[3px] text-[0.65rem] text-white/80 sm:min-w-[440px] sm:border-spacing-1.5 sm:text-xs" aria-label="每年每月的耐力小時數">
        <thead>
          <tr>
            <th className="w-9 sm:w-10" />
            {Array.from({ length: 12 }, (_, i) => (
              <th key={i} scope="col" className="pb-1 text-center font-normal">{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years.map((y) => (
            <tr key={y}>
              <th scope="row" className="pr-1 text-left font-normal sm:pr-2">{y}</th>
              {Array.from({ length: 12 }, (_, i) => {
                const key = `${y}-${String(i + 1).padStart(2, '0')}`;
                const v = months[key as keyof typeof months] as number | undefined;
                if (v === undefined) return <td key={i} />;
                const c = HEAT_STEPS.find((s) => v >= s.min)!.color;
                return <td key={i} title={`${key}：${v} 小時`} className="h-10 rounded-[3px] sm:h-14" style={{ background: c }}><span className="sr-only">{v} 小時</span></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- 大鵬灣七次 ---------- */
export function LavaBars({ races }: { races: Records['lava']['races'] }) {
  const max = Math.max(...races.map((r) => r.finish));
  const parts = [
    { k: 'swim', c: 'bg-rec-teal' },
    { k: 't1', c: 'bg-[#d9def0]' },
    { k: 'bike', c: 'bg-rec-blue' },
    { k: 't2', c: 'bg-[#d9def0]' },
    { k: 'run', c: 'bg-rec-coral' },
  ] as const;
  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-rec-navy">
        <Legend c="bg-rec-teal" t="游泳 1.5K" />
        <Legend c="bg-[#d9def0]" t="轉換" />
        <Legend c="bg-rec-blue" t="單車 40K" />
        <Legend c="bg-rec-coral" t="跑步 10K" />
      </ul>
      <ol className="mt-8 space-y-5">
        {races.map((r) => (
          <li key={r.year} className="grid items-center gap-x-5 gap-y-2 sm:grid-cols-[190px_1fr_92px]">
            <div className="flex items-baseline justify-between sm:block">
              <Link to={`/medals/${r.medalId}`} className="rec-num text-3xl text-rec-navy underline-offset-4 hover:underline" aria-label={`${r.year} 大鵬灣 51.5 的獎牌頁`}>
                {r.year}
              </Link>
              <p className="text-[0.78rem] text-rec-navy/65">每週練 {r.weeklyHours.toFixed(1)} 小時・{r.temp}</p>
            </div>
            <div className="order-3 flex h-8 gap-[2px] sm:order-none" role="img" aria-label={`${r.year} 分項：游泳 ${fmtTime(r.swim)}、單車 ${fmtTime(r.bike)}、跑步 ${fmtTime(r.run)}`} style={{ width: `${(r.finish / max) * 100}%` }}>
              {parts.map((p) => (
                <div key={p.k} className={`${p.c} first:rounded-l-[3px] last:rounded-r-[3px]`} style={{ width: `${(r[p.k] / r.finish) * 100}%` }} />
              ))}
            </div>
            <span className="rec-num text-right text-2xl text-rec-navy sm:text-3xl">{fmtTime(r.finish)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
const Legend = ({ c, t }: { c: string; t: string }) => (
  <li className="flex items-center gap-1.5">
    <span className={`inline-block size-3 rounded-sm ${c}`} />
    {t}
  </li>
);

/* ---------- 四場 113 ---------- */
export function Half113({ data }: { data: Records['half113'] }) {
  const max = Math.max(...data.races.map((r) => r.finish));
  const best = Math.min(...data.races.map((r) => r.finish));
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h2 className="text-3xl font-black leading-tight text-rec-navy sm:text-4xl">{data.title}</h2>
        <p className="rec-num mt-4 text-[5.2rem] leading-none text-rec-navy sm:text-[8rem]">{fmtTime(best)}</p>
        <p className="mt-4 max-w-md text-sm font-bold leading-relaxed text-rec-navy">{data.text}</p>
      </div>
      <ul className="space-y-6 self-center">
        {data.races.map((r) => (
          <li key={r.medalId}>
            <div className="flex items-baseline justify-between gap-3">
              <Link to={`/medals/${r.medalId}`} className="text-sm font-bold text-rec-navy underline-offset-4 hover:underline sm:text-base">{r.label}</Link>
              <span className="rec-num text-2xl text-rec-navy sm:text-3xl">{fmtTime(r.finish)}</span>
            </div>
            <p className="text-[0.78rem] text-rec-navy/80">{r.age} 歲，贏過 {r.beat}%</p>
            <div className={`mt-1 h-3.5 rounded-[3px] ${r.finish === best ? 'bg-rec-navy' : 'bg-[#a8402f]'}`} style={{ width: `${(r.finish / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
