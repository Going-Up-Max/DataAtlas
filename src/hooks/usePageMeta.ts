import { useEffect } from 'react';
import { href } from '../router';

function setMeta(selector: string, attr: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    const m = selector.match(/\[(name|property)="([^"]+)"\]/);
    if (m) el.setAttribute(m[1], m[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/** Sets the document title, description, canonical URL and Open Graph tags for the current page. */
export function usePageMeta(title: string, description: string, path: string, opts: { indexable?: boolean } = {}) {
  const indexable = opts.indexable !== false;
  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[name="robots"]', 'content', indexable ? 'index,follow' : 'noindex,follow');
    const canonical = document.getElementById('canonical-link') as HTMLLinkElement | null;
    const url = window.location.origin + href(path);
    if (canonical) canonical.setAttribute('href', url);
    setMeta('meta[property="og:url"]', 'content', url);
  }, [title, description, path, indexable]);
}
