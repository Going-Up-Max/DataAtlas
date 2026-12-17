import { Clock, Star } from 'lucide-react';
import { Link, useLocation } from '../../router';
import { discoveries } from '../../data';
import { getModule } from '../../data/modules';
import { search, suggestions } from '../../engines/search';
import { useFavorites, useRecents } from '../../hooks/useFavorites';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/States';
import { UniversalSearch } from '../../components/search/UniversalSearch';
import { DiscoveryCard } from '../../components/cards/DiscoveryCard';

/* ------------------------------ Search ------------------------------ */
export function SearchPage() {
  const { params } = useLocation();
  const q = params.get('q') ?? '';
  const res = search(q, 20);
  return (
    <>
      <PageHeader eyebrow="Search" title={q ? `Results for “${q}”` : 'Search DataAtlas'}>
        Countries, rankings, discoveries and tools, searched locally in your browser. Try “India vs Japan” or “what is one trillion”.
      </PageHeader>
      <div className="container-x max-w-4xl space-y-8">
        <UniversalSearch key={q} variant="hero" initialQuery={q} />
        {res.intent && (
          <Link to={res.intent.to} className="glass flex items-center justify-between gap-3 border-warm/40 p-4 hover:border-warm">
            <span>
              <span className="eyebrow !text-warm">Suggested</span>
              <span className="block text-lg font-bold">{res.intent.label}</span>
            </span>
            <span className="btn-warm">Open</span>
          </Link>
        )}
        {q && res.total === 0 && !res.intent && (
          <EmptyState title={`Nothing found for “${q}”`}>
            Try a country name, “largest”, “density”, or a number such as “1 billion”.
          </EmptyState>
        )}
        {!q && (
          <div>
            <h2 className="mb-3 text-lg font-bold">Ideas</h2>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <Link key={s.query} to={`/search?q=${encodeURIComponent(s.query)}`} className="chip">
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        )}
        {res.groups.map((g) => (
          <section key={g.kind} aria-label={g.kind}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">{g.kind === 'Country' ? 'Countries' : g.kind === 'Record' ? 'Rankings' : g.kind === 'Discovery' ? 'Discoveries' : g.kind === 'Tool' ? 'Tools' : 'Concepts'}</h2>
            <ul className="space-y-2" role="list">
              {g.items.map((it) => (
                <li key={it.id}>
                  <Link to={it.to} className="glass-flat block p-4 hover:border-accent/50">
                    <span className="block font-semibold">{it.title}</span>
                    <span className="block text-sm text-muted">{it.subtitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

/* ----------------------------- Favorites ---------------------------- */
export function FavoritesPage() {
  const { ids } = useFavorites();
  const { items, clear } = useRecents();
  const saved = ids.map((id) => discoveries.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
  return (
    <>
      <PageHeader eyebrow="Saved on this device" title="Your favorites">
        Saved discoveries and recently explored pages live only in this browser’s local storage. Nothing is uploaded, and clearing your browser data removes them.
      </PageHeader>
      <div className="container-x space-y-10">
        {saved.length === 0 ? (
          <EmptyState title="No favorites yet" action={<Link to="/" className="btn-primary">Find something to save</Link>}>
            Press the star on any discovery to keep it here.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2" role="list">
            {saved.map((d) => (
              <li key={d.id}>
                <DiscoveryCard d={d} variant="compact" />
              </li>
            ))}
          </ul>
        )}
        <section aria-labelledby="rec-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="rec-h" className="flex items-center gap-2 text-xl font-bold">
              <Clock size={18} className="text-accent" aria-hidden="true" /> Recently explored
            </h2>
            {items.length > 0 && (
              <button type="button" className="text-xs text-muted underline hover:text-accent" onClick={clear}>
                Clear
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-muted">Pages you open will appear here.</p>
          ) : (
            <ul className="flex flex-wrap gap-2" role="list">
              {items.map((r) => (
                <li key={r.to}>
                  <Link to={r.to} className="chip">
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

/* --------------------------- Coming soon ---------------------------- */
const ALTERNATIVES: Record<string, { label: string; to: string }[]> = {
  '/world-pulse': [
    { label: 'Compare countries now', to: '/compare' },
    { label: 'Browse rankings', to: '/records' },
  ],
  '/time-machine': [
    { label: 'See how fast each billion arrived', to: '/discovery/world-population-billions' },
    { label: 'Urban share of humanity', to: '/discovery/world-became-urban' },
  ],
  '/human-story': [
    { label: 'See how fast each billion arrived', to: '/discovery/world-population-billions' },
    { label: 'Humanity became mostly urban', to: '/discovery/world-became-urban' },
  ],
  '/earth-space': [
    { label: 'Pluto vs Russia', to: '/discovery/pluto-bigger-than-russia' },
    { label: 'Sunlight takes 8 minutes', to: '/discovery/sunlight-takes-eight-minutes' },
    { label: 'Distances in the Big Numbers Lab', to: '/big-numbers?n=384400&u=km' },
  ],
  '/stories': [
    { label: 'Read the curated discoveries', to: '/' },
    { label: 'How big is the Pacific?', to: '/discovery/pacific-bigger-than-all-land' },
  ],
};

export function ComingSoonPage() {
  const { path } = useLocation();
  const m = getModule(path);
  if (!m) return <NotFoundPage />;
  const alts = ALTERNATIVES[path] ?? [];
  return (
    <>
      <PageHeader eyebrow={`${m.title} · not built yet`} title={m.title}>
        {m.description}
      </PageHeader>
      <div className="container-x max-w-3xl space-y-6">
        <div role="note" className="rounded-xl border border-warm/40 bg-warm/10 p-4 text-sm">
          <strong className="text-warm">This module is not built yet.</strong> It is listed so you can see where DataAtlas is heading. Nothing on this page is interactive, and no data is shown for it.
        </div>
        {m.planned && (
          <section className="glass p-5">
            <h2 className="mb-2 text-lg font-bold">Planned</h2>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              {m.planned.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {m.needs && (
              <p className="mt-3 text-sm text-muted">
                <strong className="text-ink">What it needs:</strong> {m.needs}
              </p>
            )}
          </section>
        )}
        {alts.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
              <Star size={16} className="text-warm" aria-hidden="true" /> Meanwhile, try
            </h2>
            <div className="flex flex-wrap gap-2">
              {alts.map((a) => (
                <Link key={a.to} to={a.to} className="btn-ghost">
                  {a.label}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

/* ------------------------------ 404 --------------------------------- */
export function NotFoundPage() {
  return (
    <div className="container-x py-20">
      <h1 className="mb-4 text-4xl font-extrabold" tabIndex={-1} data-page-heading>
        Page not found
      </h1>
      <p className="mb-6 max-w-lg text-muted">That address is not part of DataAtlas. Try the search or head back to the start.</p>
      <div className="mb-6 max-w-xl">
        <UniversalSearch variant="hero" />
      </div>
      <Link to="/" className="btn-primary">
        Go to the homepage
      </Link>
    </div>
  );
}
