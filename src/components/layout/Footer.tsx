import { Link } from '../../router';
import { Logo } from './Header';

const links: [string, string][] = [
  ['/about', 'About'],
  ['/data-sources', 'Data sources'],
  ['/methodology', 'Methodology'],
  ['/privacy', 'Privacy'],
  ['/terms', 'Terms'],
  ['/contact', 'Contact'],
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line/10 bg-elev/40">
      <div className="container-x grid gap-8 py-10 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Understand the World. Discover the Unexpected.</p>
          <p className="mt-3 max-w-sm text-xs text-muted">
            DataAtlas runs entirely in your browser. No accounts, no tracking, no paid services. Static datasets are labelled with their year; nothing here is live.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-3 text-sm md:justify-end">
          {links.map(([to, label]) => (
            <Link key={to} to={to} className="text-muted hover:text-accent">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-line/10 py-4 text-center text-xs text-muted">© {new Date().getFullYear()} DataAtlas contributors. Underlying data belongs to its sources; see Data sources.</div>
    </footer>
  );
}
