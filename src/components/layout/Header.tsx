import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Moon, Search, Star, Sun, X } from 'lucide-react';
import { Link, useLocation } from '../../router';
import { modules } from '../../data/modules';
import { useTheme } from '../../hooks/useTheme';
import { UniversalSearch } from '../search/UniversalSearch';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="DataAtlas home">
      <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="22" fill="none" stroke="url(#logo-g)" strokeWidth="3.5" />
        <ellipse cx="32" cy="32" rx="9" ry="22" fill="none" stroke="url(#logo-g)" strokeWidth="3" />
        <path d="M10 32h44M14 21h36M14 43h36" stroke="url(#logo-g)" strokeWidth="3" fill="none" />
      </svg>
      <span className="leading-none">
        <span className="font-display text-xl font-extrabold tracking-tight">
          Data<span className="text-accent">Atlas</span>
        </span>
        <span className="mt-0.5 hidden text-[10px] text-muted sm:block">Explore · Compare · Discover</span>
      </span>
    </Link>
  );
}

export function Header() {
  const { path } = useLocation();
  const { theme, toggle } = useTheme();
  const [menu, setMenu] = useState(false);
  const [explore, setExplore] = useState(false);
  const exploreRef = useRef<HTMLDivElement>(null);

  // Close menus whenever the page changes.
  useEffect(() => {
    setMenu(false);
    setExplore(false);
  }, [path]);

  useEffect(() => {
    if (!explore) return;
    const onDown = (e: MouseEvent) => {
      if (!exploreRef.current?.contains(e.target as Node)) setExplore(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExplore(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [explore]);

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      aria-current={path === to ? 'page' : undefined}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:text-accent ${path === to ? 'bg-accent/10 text-accent' : 'text-ink'}`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-line/10 bg-bg/80 backdrop-blur-lg">
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {navLink('/', 'Home')}
          <div ref={exploreRef} className="relative">
            <button
              type="button"
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium hover:text-accent"
              aria-expanded={explore}
              aria-haspopup="true"
              onClick={() => setExplore((v) => !v)}
            >
              Explore <ChevronDown size={14} aria-hidden="true" />
            </button>
            {explore && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-line/20 bg-elev p-2 shadow-2xl">
                {modules.map((m) => (
                  <Link key={m.id} to={m.path} className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:bg-accent/10">
                    <span>
                      <span className="block font-medium">{m.title}</span>
                      <span className="block text-xs text-muted">{m.tagline}</span>
                    </span>
                    {m.status === 'soon' && <span className="rounded-full border border-warm/40 px-2 py-0.5 text-[10px] text-warm">Soon</span>}
                  </Link>
                ))}
              </div>
            )}
          </div>
          {navLink('/data-sources', 'Data sources')}
          {navLink('/about', 'About')}
        </nav>

        <div className="hidden w-64 xl:block">
          <UniversalSearch variant="compact" placeholder="Search anything…" />
        </div>

        <div className="flex items-center gap-1">
          <Link to="/search" className="btn-ghost !px-3 xl:hidden" aria-label="Search">
            <Search size={18} aria-hidden="true" />
          </Link>
          <Link to="/favorites" className="btn-ghost !px-3" aria-label="Favorites">
            <Star size={18} aria-hidden="true" />
          </Link>
          <button type="button" className="btn-ghost !px-3" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <Link to="/compare" className="btn-primary hidden sm:inline-flex">
            Start exploring
          </Link>
          <button
            type="button"
            className="btn-ghost !px-3 lg:hidden"
            aria-expanded={menu}
            aria-controls="mobile-nav"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            onClick={() => setMenu((v) => !v)}
          >
            {menu ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[calc(100vh-4rem)] overflow-auto border-t border-line/10 bg-bg lg:hidden">
          <div className="container-x space-y-1 py-4">
            <UniversalSearch variant="compact" placeholder="Search anything…" onNavigate={() => setMenu(false)} />
            <div className="pt-3">
              <Link to="/" className="block rounded-lg px-3 py-3 font-medium hover:bg-accent/10">
                Home
              </Link>
              {modules.map((m) => (
                <Link key={m.id} to={m.path} className="flex items-center justify-between rounded-lg px-3 py-3 hover:bg-accent/10">
                  <span>
                    <span className="block font-medium">{m.title}</span>
                    <span className="block text-xs text-muted">{m.tagline}</span>
                  </span>
                  {m.status === 'soon' && <span className="rounded-full border border-warm/40 px-2 py-0.5 text-[10px] text-warm">Soon</span>}
                </Link>
              ))}
              <Link to="/data-sources" className="block rounded-lg px-3 py-3 font-medium hover:bg-accent/10">
                Data sources
              </Link>
              <Link to="/about" className="block rounded-lg px-3 py-3 font-medium hover:bg-accent/10">
                About
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
