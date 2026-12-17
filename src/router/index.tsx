/**
 * A tiny History-API router. It is deliberately small: no dependency, clean
 * URLs, works under a sub-path (GitHub Pages) via Vite's BASE_URL, and keeps
 * share-able state in the query string.
 */
import { useCallback, useMemo, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

const BASE = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('popstate', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('popstate', cb);
  };
}
function getSnapshot(): string {
  return window.location.pathname + window.location.search;
}
function getServerSnapshot(): string {
  // No window during server rendering or Node-based tests: default to the home route.
  return typeof window === 'undefined' ? '/' : getSnapshot();
}

function stripBase(pathname: string): string {
  let p = pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  if (!p.startsWith('/')) p = '/' + p;
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
}

export interface Loc {
  path: string;
  search: string;
  params: URLSearchParams;
}

export function useLocation(): Loc {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => {
    const i = snap.indexOf('?');
    const rawPath = i === -1 ? snap : snap.slice(0, i);
    const search = i === -1 ? '' : snap.slice(i);
    return { path: stripBase(rawPath), search, params: new URLSearchParams(search) };
  }, [snap]);
}

export function href(to: string): string {
  return BASE + (to.startsWith('/') ? to : '/' + to);
}

export function navigate(to: string, opts: { replace?: boolean; scroll?: boolean } = {}) {
  const url = href(to);
  if (url === window.location.pathname + window.location.search) return;
  if (opts.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  emit();
  if (!opts.replace && opts.scroll !== false) window.scrollTo(0, 0);
}

/** Updates query parameters in place (no new history entry), dropping empty values. */
export function useQueryState() {
  const loc = useLocation();
  const set = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(updates)) {
        if (v == null || v === '') next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      const path = stripBase(window.location.pathname);
      navigate(path + (qs ? '?' + qs : ''), { replace: true, scroll: false });
    },
    [],
  );
  return [loc.params, set] as const;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children?: ReactNode;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target && rest.target !== '_self') return;
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={href(to)} onClick={handle} {...rest}>
      {children}
    </a>
  );
}

/** Absolute URL for sharing. */
export function absoluteUrl(to: string): string {
  return window.location.origin + href(to);
}

/** Matches '/discovery/:slug' style patterns. Returns params or null. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
