import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/medals', label: '獎牌櫃' },
  { to: '/kai', label: 'Kai 的作品' },
  { to: '/records', label: '運動紀錄' },
  { to: '/collectibles', label: '收藏品', note: '即將開館' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink-800 focus:px-4 focus:py-2"
      >
        跳到主要內容
      </a>
      <header className="border-b border-line/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link to="/" className="group flex items-baseline gap-3">
            <span aria-hidden className="inline-block size-2.5 translate-y-[-2px] rounded-full bg-bronze" />
            <span className="font-serif text-lg tracking-[0.2em] text-paper group-hover:text-gold">收藏展示櫃</span>
          </Link>
          <nav aria-label="主要導覽" className="-mx-1 overflow-x-auto">
            <ul className="flex gap-1 whitespace-nowrap text-sm">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    className={({ isActive }) =>
                      `inline-flex items-baseline gap-1.5 rounded-sm px-3 py-1.5 transition-colors ${
                        isActive ? 'text-gold' : 'text-paper-dim hover:text-paper'
                      }`
                    }
                  >
                    {n.label}
                    {n.note && <span className="text-[0.7rem] tracking-wider text-paper-mute">{n.note}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-24 border-t border-line/60">
        <p className="mx-auto max-w-6xl px-5 py-8 text-center text-xs tracking-[0.3em] text-paper-mute sm:px-8">
          個人收藏展覽 · 非賣品
        </p>
      </footer>
    </div>
  );
}
