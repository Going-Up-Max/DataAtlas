import { useId, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { countries } from '../../engines/comparison/metrics';
import { normalize } from '../../engines/search';

interface Props {
  selected: string[];
  max: number;
  onAdd: (id: string) => void;
  label?: string;
}

/** Searchable country selector (combobox + listbox) that hides countries already chosen. */
export function CountryPicker({ selected, max, onAdd, label = 'Add a country' }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const full = selected.length >= max;

  const options = useMemo(() => {
    const t = normalize(q);
    return countries
      .filter((c) => !selected.includes(c.id))
      .filter((c) => !t || normalize(c.name).includes(t) || normalize(c.continent).includes(t))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 12);
  }, [q, selected]);

  const choose = (id: string) => {
    onAdd(id);
    setQ('');
    setActive(0);
    inputRef.current?.focus();
  };

  return (
    <div
      className="relative w-full max-w-sm"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <label htmlFor={`${uid}-in`} className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
        {label} {full && <span className="normal-case text-warm">(maximum of {max} reached)</span>}
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-line/25 bg-elev/70 px-3">
        <Plus size={16} className="text-muted" aria-hidden="true" />
        <input
          id={`${uid}-in`}
          ref={inputRef}
          value={q}
          disabled={full}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(options.length - 1, a + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === 'Enter' && open && options[active]) {
              e.preventDefault();
              choose(options[active].id);
            } else if (e.key === 'Escape') setOpen(false);
          }}
          role="combobox"
          aria-expanded={open && !full}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${uid}-o-${options[active].id}` : undefined}
          placeholder={full ? 'Remove a country to add another' : 'Type a country or continent…'}
          autoComplete="off"
          className="min-h-[44px] flex-1 bg-transparent py-2 text-sm placeholder:text-muted/80 focus:outline-none disabled:cursor-not-allowed"
        />
      </div>
      {open && !full && (
        <ul id={`${uid}-list`} role="listbox" aria-label="Countries" className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-line/20 bg-elev p-1 shadow-2xl">
          {options.length === 0 && <li className="px-3 py-2 text-sm text-muted">No matching country in DataAtlas.</li>}
          {options.map((c, i) => (
            <li
              key={c.id}
              id={`${uid}-o-${c.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(c.id)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm ${i === active ? 'bg-accent/15' : ''}`}
            >
              <span>{c.name}</span>
              <span className="text-xs text-muted">{c.continent}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
