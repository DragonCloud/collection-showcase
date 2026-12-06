import { Link } from 'react-router-dom';
import type { ExhibitItem } from '../types';
import { asset } from '../lib/asset';
import { itemPath } from '../lib/content';
import { SPORT_LABELS, formatDate } from '../lib/format';

/** 展牆卡片：大封面 + 展籤 */
export default function ExhibitCard({
  item,
  size = 'md',
  headingLevel = 3,
}: {
  item: ExhibitItem;
  size?: 'sm' | 'md';
  headingLevel?: 2 | 3;
}) {
  const H = `h${headingLevel}` as const;
  const meta: string[] = [];
  if (item.section === 'medals') {
    if (item.year) meta.push(String(item.year));
    meta.push(SPORT_LABELS[item.sport]);
    if (item.distance) meta.push(item.distance);
  } else {
    if (item.date) meta.push(formatDate(item.date));
    if (item.section === 'kai' && item.medium) meta.push(item.medium);
  }

  return (
    <Link
      to={itemPath(item)}
      className="group block animate-fade-in focus-visible:outline-offset-4"
      aria-label={`${item.name}${meta.length ? `（${meta.join('，')}）` : ''}`}
    >
      <div className="relative aspect-square overflow-hidden bg-ink-850 ring-1 ring-line/50">
        <img
          src={asset(item.photos[0])}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition duration-500 ease-out group-hover:scale-[1.025] group-hover:brightness-110"
        />
      </div>
      <div className={size === 'sm' ? 'pt-3' : 'pt-4'}>
        <H
          className={`text-balance break-keep font-serif text-paper transition-colors group-hover:text-gold ${
            size === 'sm' ? 'text-sm' : 'text-base sm:text-lg'
          }`}
        >
          {item.name}
        </H>
        {meta.length > 0 && <p className="mt-1 text-xs tracking-wider text-paper-mute">{meta.join(' · ')}</p>}
      </div>
    </Link>
  );
}
