import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export default function NotFound() {
  useDocumentMeta({ title: '找不到這個展間', noindex: true });
  return (
    <div className="mx-auto max-w-xl px-5 py-28 text-center sm:px-8">
      <p className="font-serif text-7xl text-bronze/70">404</p>
      <h1 className="mt-6 text-2xl text-paper">找不到這個展間</h1>
      <p className="mt-4 text-paper-dim">展件可能已經撤展，或網址打錯了。</p>
      <div className="mt-10 flex justify-center gap-6 text-sm">
        <Link to="/" className="text-gold hover:underline">
          回到首頁
        </Link>
        <Link to="/medals" className="text-paper-mute hover:text-paper">
          逛逛獎牌櫃
        </Link>
      </div>
    </div>
  );
}
