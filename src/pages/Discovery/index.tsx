import { useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, matchPath, useLocation } from '../../router';
import { discoveries, getDiscovery } from '../../data';
import { usePageMeta } from '../../hooks/usePageMeta';
import { DiscoveryCard } from '../../components/cards/DiscoveryCard';
import { EmptyState } from '../../components/common/States';

/** Adds JSON-LD for the discovery and removes it again when the page changes. */
function useStructuredData(data: object | null) {
  const json = data ? JSON.stringify(data) : null;
  useEffect(() => {
    if (!json) return;
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'discovery-jsonld';
    el.textContent = json;
    document.head.appendChild(el);
    return () => el.remove();
  }, [json]);
}

export default function DiscoveryPage() {
  const { path } = useLocation();
  const slug = matchPath('/discovery/:slug', path)?.slug ?? '';
  const d = getDiscovery(slug);

  usePageMeta(
    d ? `${d.headline} | DataAtlas` : 'Discovery not found | DataAtlas',
    d ? d.summary : 'This discovery does not exist.',
    path,
    { indexable: !!d },
  );
  useStructuredData(
    d
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: d.headline,
          description: d.summary,
          inLanguage: 'en',
          citation: d.source.url,
          publisher: { '@type': 'Organization', name: 'DataAtlas' },
        }
      : null,
  );

  if (!d) {
    return (
      <div className="container-x py-16">
        <h1 className="sr-only" tabIndex={-1} data-page-heading>
          Discovery not found
        </h1>
        <EmptyState title="We could not find that discovery" action={<Link to="/" className="btn-primary">Back to the homepage</Link>}>
          The link may be mistyped. Discoveries are curated by hand, so only the ones on the homepage exist.
        </EmptyState>
      </div>
    );
  }

  const related = d.related.map(getDiscovery).filter((x): x is NonNullable<typeof x> => !!x);
  const index = discoveries.findIndex((x) => x.id === d.id);

  return (
    <div className="container-x py-10">
      <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-accent">
        <ChevronLeft size={16} aria-hidden="true" /> All discoveries
      </Link>
      <p className="mb-2 text-xs text-muted">
        Discovery {index + 1} of {discoveries.length}
      </p>
      <div className="max-w-3xl">
        <DiscoveryCard d={d} headingLevel="h2" />
      </div>
      {/* The card's heading is an h2; give the page one h1 for screen readers and outline tools. */}
      <h1 className="sr-only" tabIndex={-1} data-page-heading>
        {d.headline}
      </h1>

      {related.length > 0 && (
        <section aria-labelledby="rel-title" className="mt-14">
          <h2 id="rel-title" className="mb-4 text-2xl font-bold">
            Related discoveries
          </h2>
          <ul className="grid gap-4 md:grid-cols-2" role="list">
            {related.map((r) => (
              <li key={r.id}>
                <DiscoveryCard d={r} variant="compact" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
