import { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, Scale } from 'lucide-react';
import { absoluteUrl, useQueryState } from '../../router';
import { allRecordCategories, getRecordCategory } from '../../engines/statistics/records';
import { normalize } from '../../engines/search';
import { formatRatio } from '../../engines/statistics/format';
import { formatRecordLong, formatRecordValue } from '../../utils/recordFormat';
import type { RecordCategory } from '../../types';
import { PageHeader } from '../../components/common/PageHeader';
import { ShareButton } from '../../components/common/ShareButton';
import { SourceLine } from '../../components/common/SourceCitation';
import { AnimatedBarChart } from '../../components/charts/AnimatedBarChart';
import { EmptyState } from '../../components/common/States';

const GROUPS: { label: string; ids: string[] }[] = [
  { label: 'Countries', ids: ['largest-countries', 'smallest-countries', 'most-populous', 'densest'] },
  { label: 'Land', ids: ['mountains', 'rivers', 'islands', 'lakes', 'deserts'] },
  { label: 'Oceans', ids: ['oceans', 'ocean-depths'] },
];

type SortKey = 'rank' | 'name' | 'value';

interface Row {
  rank: number;
  name: string;
  location?: string;
  note?: string;
  value: number;
  cat: RecordCategory;
}

export default function WorldRecords() {
  const [params, setParams] = useQueryState();
  const cats = useMemo(allRecordCategories, []);
  const cat = getRecordCategory(params.get('c')) ?? cats[0];
  const q = params.get('q') ?? '';
  const [searchAll, setSearchAll] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [asc, setAsc] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    setPicked([]);
    setSortKey('rank');
    setAsc(true);
  }, [cat.id]);

  const rows: Row[] = useMemo(() => {
    const pool = searchAll && q.trim() ? cats : [cat];
    const t = normalize(q);
    const out: Row[] = [];
    for (const c of pool) {
      c.entries.forEach((e, i) => {
        if (!t || normalize(`${e.name} ${e.location ?? ''}`).includes(t)) out.push({ rank: i + 1, name: e.name, location: e.location, note: e.note, value: e.value, cat: c });
      });
    }
    const dir = asc ? 1 : -1;
    out.sort((a, b) => {
      if (searchAll && q.trim() && a.cat.id !== b.cat.id) return cats.indexOf(a.cat) - cats.indexOf(b.cat);
      if (sortKey === 'name') return dir * a.name.localeCompare(b.name);
      if (sortKey === 'value') return dir * (a.value - b.value);
      return dir * (a.rank - b.rank);
    });
    return out;
  }, [cats, cat, q, searchAll, sortKey, asc]);

  const crossCategory = searchAll && q.trim() !== '';
  const compareRows = cat.entries.filter((e) => picked.includes(e.name));

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setAsc((a) => !a);
    else {
      setSortKey(k);
      setAsc(k === 'name' || k === 'rank');
    }
  };
  const sortLabel = (k: SortKey) => (sortKey === k ? (asc ? 'ascending' : 'descending') : 'not sorted');

  const max = Math.max(...cat.entries.map((e) => e.value));

  return (
    <>
      <PageHeader
        eyebrow="Module 6 · World Records"
        title="Extremes of the world, with the fine print"
        actions={<ShareButton mode="copy" title={`${cat.title} on DataAtlas`} text={cat.description} getUrl={() => absoluteUrl(`/records?c=${cat.id}`)} label="Copy link to this ranking" />}
      >
        Rankings only mean something if the definition is clear, so every list says what is being measured, where the data comes from, and where experts disagree.
      </PageHeader>

      <div className="container-x space-y-6">
        <nav aria-label="Ranking categories" className="glass space-y-3 p-4">
          {GROUPS.map((g) => (
            <div key={g.label} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-xs font-semibold uppercase tracking-wider text-muted">{g.label}</span>
              {g.ids.map((id) => {
                const c = cats.find((x) => x.id === id);
                if (!c) return null;
                return (
                  <button key={id} type="button" className="chip" aria-pressed={id === cat.id} onClick={() => setParams({ c: id, q: null })}>
                    {c.title}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <section aria-labelledby="rec-title" className="glass p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="rec-title" className="text-2xl font-bold">
                {cat.title}
              </h2>
              <p className="text-sm text-muted">{cat.description}</p>
            </div>
            {cat.disputed && <span className="rounded-full border border-warm/50 px-3 py-1 text-xs font-semibold text-warm">Definitions are contested</span>}
          </div>

          <div role="note" className="mt-4 rounded-xl border border-line/20 bg-elev/50 p-4 text-sm">
            <strong>What is being measured.</strong> <span className="text-muted">{cat.definitionNote}</span>
            {cat.scopeNote && <p className="mt-2 text-warm">{cat.scopeNote}</p>}
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-4">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="rec-q" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                Search
              </label>
              <input
                id="rec-q"
                type="search"
                value={q}
                onChange={(e) => setParams({ q: e.target.value })}
                placeholder="Filter by name or place…"
                className="min-h-[44px] w-full rounded-xl border border-line/25 bg-elev/70 px-3 text-sm"
              />
            </div>
            <label className="flex min-h-[44px] items-center gap-2 text-sm">
              <input type="checkbox" checked={searchAll} onChange={(e) => setSearchAll(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--c-accent))]" />
              Search all rankings
            </label>
          </div>

          {rows.length === 0 ? (
            <div className="mt-5">
              <EmptyState title="Nothing matches" action={<button type="button" className="btn-ghost" onClick={() => setParams({ q: null })}>Clear search</button>}>
                No entry in {searchAll ? 'any ranking' : cat.title.toLowerCase()} matches “{q}”.
              </EmptyState>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <caption className="sr-only">
                  {cat.title}. Use the column buttons to sort.
                </caption>
                <thead>
                  <tr className="border-b border-line/15 text-xs uppercase tracking-wider text-muted">
                    {!crossCategory && (
                      <th scope="col" className="w-10 py-2 pr-2">
                        <span className="sr-only">Compare</span>
                      </th>
                    )}
                    <th scope="col" className="py-2 pr-3" aria-sort={sortKey === 'rank' ? (asc ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="inline-flex items-center gap-1 hover:text-accent" onClick={() => toggleSort('rank')} aria-label={`Rank, ${sortLabel('rank')}. Activate to sort`}>
                        # <ArrowDownUp size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="py-2 pr-3" aria-sort={sortKey === 'name' ? (asc ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="inline-flex items-center gap-1 hover:text-accent" onClick={() => toggleSort('name')} aria-label={`Name, ${sortLabel('name')}. Activate to sort`}>
                        Name <ArrowDownUp size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="py-2 pr-3">Where</th>
                    <th scope="col" className="py-2 pr-3 text-right" aria-sort={sortKey === 'value' ? (asc ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="inline-flex items-center gap-1 hover:text-accent" onClick={() => toggleSort('value')} aria-label={`Value, ${sortLabel('value')}. Activate to sort`}>
                        Value {crossCategory ? '' : `(${cat.unit})`} <ArrowDownUp size={12} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="hidden w-40 py-2 md:table-cell">
                      <span className="sr-only">Relative size</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const checked = picked.includes(r.name);
                    return (
                      <tr key={`${r.cat.id}-${r.name}`} className="border-b border-line/10 last:border-0 hover:bg-accent/5">
                        {!crossCategory && (
                          <td className="py-2 pr-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!checked && picked.length >= 4}
                              onChange={() => setPicked((p) => (checked ? p.filter((x) => x !== r.name) : [...p, r.name]))}
                              aria-label={`Compare ${r.name}`}
                              className="h-4 w-4 accent-[rgb(var(--c-accent))]"
                            />
                          </td>
                        )}
                        <td className="py-2 pr-3 tabular-nums text-muted">{r.rank}</td>
                        <td className="py-2 pr-3 font-medium">
                          {r.name}
                          {crossCategory && <span className="block text-xs font-normal text-accent">{r.cat.title}</span>}
                          {r.note && <span className="block text-xs font-normal text-muted">{r.note}</span>}
                        </td>
                        <td className="py-2 pr-3 text-muted">{r.location ?? '—'}</td>
                        <td className="py-2 pr-3 text-right font-semibold tabular-nums">
                          {formatRecordValue(r.cat, r.value)}
                          {crossCategory && <span className="ml-1 text-xs font-normal text-muted">{r.cat.unit}</span>}
                        </td>
                        <td className="hidden py-2 md:table-cell" aria-hidden="true">
                          {!crossCategory && (
                            <div className="h-2 overflow-hidden rounded bg-line/10">
                              <div className="h-full rounded bg-accent" style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }} />
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 space-y-1">
            <SourceLine name={cat.source.name} url={cat.source.url} year={cat.dataYear} />
            <p className="text-xs text-muted">Licence / terms: {cat.source.license}</p>
          </div>
        </section>

        {!crossCategory && (
          <section aria-labelledby="cmp-title" className="glass p-5 sm:p-6">
            <h2 id="cmp-title" className="mb-1 flex items-center gap-2 text-xl font-bold">
              <Scale size={20} className="text-accent" aria-hidden="true" /> Compare entries
            </h2>
            {compareRows.length < 2 ? (
              <p className="text-sm text-muted">Tick two to four rows in the table above to compare them here.</p>
            ) : (
              <>
                <AnimatedBarChart
                  ariaLabel={`Comparison of ${compareRows.map((r) => r.name).join(', ')}`}
                  items={compareRows.map((r) => ({ id: r.name, label: r.name, value: r.value, display: formatRecordValue(cat, r.value), detail: formatRecordLong(cat, r.value) }))}
                />
                <ul className="mt-4 space-y-1 text-sm text-muted" role="list">
                  {compareRows.slice(1).map((r) => (
                    <li key={r.name}>
                      <strong className="text-ink">{compareRows[0].name}</strong> is {formatRatio(compareRows[0].value / r.value)} the value of <strong className="text-ink">{r.name}</strong>.
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
    </>
  );
}
