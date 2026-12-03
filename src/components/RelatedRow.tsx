import type { ExhibitItem } from '../types';
import { related } from '../lib/content';
import ExhibitCard from './ExhibitCard';

/** 同一館區其他展件（只列 public，unlisted／hidden 永遠不會出現） */
export default function RelatedRow({ item, title }: { item: ExhibitItem; title: string }) {
  const list = related(item);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="related-heading" className="mt-20 border-t border-line/60 pt-10">
      <h2 id="related-heading" className="mb-6 text-lg text-paper">
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
        {list.map((r) => (
          <li key={r.id}>
            <ExhibitCard item={r} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}
