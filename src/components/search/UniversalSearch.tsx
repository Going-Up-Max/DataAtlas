import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowRight, Search as SearchIcon, Sparkles } from 'lucide-react';
import { navigate } from '../../router';
import { search, suggestions } from '../../engines/search';

interface Props {
  variant?: 'hero' | 'compact';
  placeholder?: string;
  initialQuery?: string;
  /** Called after the visitor picks a result, e.g. to close a mobile menu. */
  onNavigate?: () => void;
}

interface FlatOption {
  id: string;
  label: string;
  hint: string;
  to: string;
  group: string;
}

export function UniversalSearch({ variant = 'hero', placeholder = 'Try: India vs USA, largest country, what is one trillion…', initialQuery = '', onNavigate }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const listId = `${uid}-list`;

  const response = useMemo(() => search(query, 4), [query]);

  const options: FlatOption[] = useMemo(() => {
    const out: FlatOption[] = [];
    if (response.intent) out.push({ id: 'intent', label: response.intent.label, hint: response.intent.kind === 'compare' ? 'Open comparison' : 'Open in Big Numbers Lab', to: response.intent.to, group: 'Suggested' });
    for (const g of response.groups) for (const it of g.items) out.push({ id: it.id, label: it.title, hint: it.subtitle, to: it.to, group: g.kind });
    return out;
  }, [response]);

  useEffect(() => setActive(-1), [query]);

  // Press "/" anywhere to jump to the search box (the hero one, or the compact one if the hero is not on the page).
  useEffect(() => {
    if (variant !== 'hero' && document.querySelector('[data-search-variant="hero"]')) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === '/' && t && !/^(input|textarea|select)$/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        wrapRef.current?.querySelector('input')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [variant]);

  const go = (to: string) => {
    setOpen(false);
    onNavigate?.();
    navigate(to);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (active >= 0 && options[active]) return go(options[active].to);
    if (!q) return;
    if (response.intent) return go(response.intent.to);
    go(`/search?q=${encodeURIComponent(q)}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (options.length ? (a + 1) % options.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (options.length ? (a <= 0 ? options.length - 1 : a - 1) : -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  const hero = variant === 'hero';
  const showPanel = open && (query.trim() !== '' || hero || variant === 'compact');
  let lastGroup = '';

  return (
    <div
      ref={wrapRef}
      data-search-variant={variant}
      className="relative w-full"
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={submit}
        className={`flex items-center gap-2 border border-accent/40 bg-elev/80 backdrop-blur ${hero ? 'rounded-2xl p-1.5 pl-4 shadow-glow' : 'rounded-xl px-3'}`}
      >
        <SearchIcon size={hero ? 20 : 16} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Search DataAtlas"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className={`min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted/80 focus:outline-none ${hero ? 'py-3 text-base' : 'py-2 text-sm'}`}
        />
        {hero && (
          <button type="submit" className="btn-primary shrink-0 px-5">
            Explore <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </form>

      {showPanel && (
        <div className="absolute left-0 right-0 z-40 mt-2 max-h-[70vh] overflow-auto rounded-xl border border-line/20 bg-elev p-2 shadow-2xl">
          {query.trim() === '' ? (
            <div className="p-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Try searching for</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s.query} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => setQuery(s.query)}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : options.length === 0 ? (
            <div className="p-4 text-sm text-muted">
              No matches for “{query}”. Try a country name, “largest”, “density”, or a number like “1 billion”.
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label="Search results">
              {options.map((o, i) => {
                const header = o.group !== lastGroup ? o.group : null;
                lastGroup = o.group;
                return (
                  <li key={o.id} role="presentation">
                    {header && <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{header}</div>}
                    <div
                      id={`${uid}-opt-${i}`}
                      role="option"
                      aria-selected={i === active}
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(o.to)}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-accent/15' : 'hover:bg-accent/10'}`}
                    >
                      {o.id === 'intent' && <Sparkles size={16} className="mt-0.5 shrink-0 text-warm" aria-hidden="true" />}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink">{o.label}</div>
                        <div className="truncate text-xs text-muted">{o.hint}</div>
                      </div>
                    </div>
                  </li>
                );
              })}
              <li role="presentation" className="px-3 pt-2 text-xs text-muted">
                Press Enter to see all results
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
