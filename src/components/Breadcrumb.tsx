import { Link } from 'react-router-dom';

export default function Breadcrumb({ to, label }: { to: string; label: string }) {
  return (
    <nav aria-label="麵包屑" className="mb-6 text-sm">
      <Link to={to} className="text-paper-mute transition-colors hover:text-gold">
        ← 回到{label}
      </Link>
    </nav>
  );
}
