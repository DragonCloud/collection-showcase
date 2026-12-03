import ExhibitCard from '../components/ExhibitCard';
import { publicKai } from '../lib/content';
import { useDocumentMeta } from '../lib/useDocumentMeta';

// ⚠ 隱私：這一區所有文案只稱「Kai」，不寫全名、生日、年齡、學校或地點。
export default function KaiList() {
  useDocumentMeta({ title: 'Kai 的作品', description: 'Kai 的畫作與手作，為孩子留下的小小作品集。' });
  const works = publicKai();

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="animate-fade-in py-14 sm:py-20">
        <p className="label-caps">特別展區</p>
        <h1 className="mt-3 text-3xl text-paper sm:text-4xl">Kai 的作品</h1>
        <p className="mt-4 max-w-xl text-pretty text-paper-dim">畫紙、黏土和各種材料做成的東西。把它們好好收起來，也把當時說過的話一起記下來。</p>
      </header>
      {works.length ? (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3">
          {works.map((w) => (
            <li key={w.id}>
              <ExhibitCard item={w} headingLevel={2} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-paper-mute">作品整理中。</p>
      )}
    </div>
  );
}
