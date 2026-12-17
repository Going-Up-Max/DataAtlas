import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from '../../router';
import { allDatasetMeta } from '../../data';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/SourceCitation';

const REPO = 'https://github.com/Going-Up-Max/DataAtlas';

function Prose({ children }: { children: ReactNode }) {
  return <div className="container-x prose-da max-w-3xl pb-8">{children}</div>;
}

export function About() {
  return (
    <>
      <PageHeader eyebrow="About" title="DataAtlas">
        Explore the world through data, patterns, comparisons and imagination.
      </PageHeader>
      <Prose>
        <p>
          DataAtlas is an interactive discovery site for curious people. It is built to make big numbers understandable, to let you compare countries, and to let you run simple, clearly labelled thought experiments.
        </p>
        <h2>The rules it follows</h2>
        <ul>
          <li>No paid APIs, no API keys, no backend, no accounts. Everything runs in your browser from data bundled with the site.</li>
          <li>No invented statistics. Each dataset records its source, licence, year, method and whether it has been verified. Missing values are shown as missing, never as zero.</li>
          <li>No fake “live” counters. Every figure is a static dataset labelled with its year.</li>
          <li>Hypothetical scenarios are labelled as arithmetic, not forecasts, and show their assumptions.</li>
          <li>Unfinished modules are marked “not built yet” instead of pretending to work.</li>
        </ul>
        <h2>Where it stands</h2>
        <p>
          Four of the nine modules are working: World Compare, What If Engine, Big Numbers Lab and World Records. The rest are planned and listed on the <Link to="/">homepage</Link>. The datasets are currently <strong>provisional</strong>: see <Link to="/data-sources">Data sources</Link> for exactly what that means.
        </p>
        <p>
          The code is open source at{' '}
          <a href={REPO} target="_blank" rel="noopener noreferrer">
            {REPO}
          </a>
          .
        </p>
      </Prose>
    </>
  );
}

export function DataSources() {
  const provisional = allDatasetMeta.filter((d) => d.status === 'provisional').length;
  return (
    <>
      <PageHeader eyebrow="Transparency" title="Data sources and verification status">
        Every dataset bundled in DataAtlas, with where it comes from and how far it has been checked.
      </PageHeader>
      <div className="container-x space-y-6 pb-8">
        <div role="note" className="max-w-3xl rounded-xl border border-warm/40 bg-warm/10 p-4 text-sm">
          <strong className="text-warm">
            {provisional} of {allDatasetMeta.length} datasets are provisional.
          </strong>{' '}
          Provisional means the values were transcribed and rounded from the named public source but have not yet been checked row by row against it, and no “last verified” date has been recorded. They are good for understanding scale and for exploring, but verify against the source before quoting them. A dataset is only marked verified once a date is recorded.
        </div>
        <ul className="grid gap-4 lg:grid-cols-2" role="list">
          {allDatasetMeta.map((d) => (
            <li key={d.id} className="glass p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">{d.name}</h2>
                <StatusBadge meta={d} />
              </div>
              <p className="mb-3 text-sm text-muted">{d.description}</p>
              <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-muted">Source</dt>
                <dd>
                  <a className="inline-flex items-center gap-1 text-accent underline underline-offset-2" href={d.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {d.sourceName} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </dd>
                <dt className="text-muted">Licence</dt>
                <dd>{d.license}</dd>
                <dt className="text-muted">Data year</dt>
                <dd>{d.dataYear}</dd>
                <dt className="text-muted">Unit</dt>
                <dd>{d.unit}</dd>
                <dt className="text-muted">Last verified</dt>
                <dd>{d.lastVerified ?? 'Not yet'}</dd>
                <dt className="text-muted">Method</dt>
                <dd>{d.methodology}</dd>
                <dt className="text-muted">Missing values</dt>
                <dd>{d.missingValueHandling}</dd>
              </dl>
            </li>
          ))}
        </ul>
        <p className="max-w-3xl text-sm text-muted">
          Found a wrong number? Please <Link to="/contact" className="text-accent underline">report it</Link>. Corrections are welcome and are the fastest way to move a dataset to verified.
        </p>
      </div>
    </>
  );
}

export function Methodology() {
  return (
    <>
      <PageHeader eyebrow="Methodology" title="How the numbers are handled" />
      <Prose>
        <h2>Rounding</h2>
        <p>Source values are rounded (usually to three or four significant figures) so the site never implies more precision than the sources have.</p>
        <h2>Derived values</h2>
        <p>Population density is population divided by total area. It mixes two datasets and therefore two reference years; the Compare page says so wherever it is shown. Percent difference is always relative to the second country named.</p>
        <h2>Percentiles on the radar chart</h2>
        <p>Each radar axis shows where a country ranks among the countries bundled in DataAtlas (0 lowest, 100 highest, ties share an average rank). It lets metrics with different units share one chart, but it says nothing about countries not in the bundle.</p>
        <h2>Rankings</h2>
        <p>Rankings for countries are computed from the bundled dataset and say so. Geography records are curated lists; where experts use different definitions (river length, whether the Caspian is a lake) the definition is written above the table.</p>
        <h2>What If Engine</h2>
        <p>Scenarios are plain arithmetic over the bundled countries. They conserve totals where stated, ignore habitability, resources and time, and are not forecasts. Each scenario prints its formulas and assumptions.</p>
        <h2>Big Numbers Lab</h2>
        <p>Comparisons use fixed constants shown beside each result (for example 40,075 km for Earth’s circumference). Storage uses decimal units (1 KB = 1,000 bytes). Years use 365.2425 days.</p>
        <h2>Missing data</h2>
        <p>If a value is not in a dataset it is displayed as “No data” and excluded from rankings and averages. It is never estimated or set to zero.</p>
      </Prose>
    </>
  );
}

export function Privacy() {
  return (
    <>
      <PageHeader eyebrow="Privacy" title="No accounts. No tracking." />
      <Prose>
        <p>DataAtlas has no login, no analytics, no advertising, no cookies and no server-side storage of its own. It does not send what you do on the site anywhere.</p>
        <h2>What is stored in your browser</h2>
        <ul>
          <li>
            <code>da:theme</code> — your light or dark choice.
          </li>
          <li>
            <code>da:favorites</code> — the ids of discoveries you saved.
          </li>
          <li>
            <code>da:recent</code> — the last few pages you opened (path and title).
          </li>
        </ul>
        <p>These stay on your device in local storage. You can remove them from the Favorites page or by clearing your browser’s site data.</p>
        <h2>Sharing</h2>
        <p>“Copy link” copies a URL that contains only the selections you see on screen (for example the countries in a comparison). The browser’s share sheet, if you use it, is handled by your device.</p>
        <h2>Hosting</h2>
        <p>Wherever DataAtlas is hosted, that host may keep ordinary server logs (such as IP addresses) under its own policy. DataAtlas itself loads no third-party scripts, fonts or trackers.</p>
      </Prose>
    </>
  );
}

export function Terms() {
  return (
    <>
      <PageHeader eyebrow="Terms" title="Terms of use" />
      <Prose>
        <p>This is a plain-language starting point, not legal advice, and should be reviewed by the site operator before launch.</p>
        <h2>Use of the site</h2>
        <p>DataAtlas is provided free of charge and “as is”, for education and curiosity. Figures are rounded, may be provisional (see Data sources) and may be out of date. Do not rely on them for financial, legal, medical or safety decisions.</p>
        <h2>Hypothetical scenarios</h2>
        <p>The What If Engine shows arithmetic, not predictions or recommendations.</p>
        <h2>Data and attribution</h2>
        <p>Underlying data belongs to its sources and remains under their licences, listed on the Data sources page. Please keep attribution when you reuse it.</p>
        <h2>Source code</h2>
        <p>
          The site’s code lives in the open-source repository at{' '}
          <a href={REPO} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          ; the licence is stated there.
        </p>
      </Prose>
    </>
  );
}

export function Contact() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Report an error or suggest an idea" />
      <Prose>
        <p>DataAtlas has no backend or contact form. The best way to reach the maintainers is a public issue on GitHub:</p>
        <p>
          <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer" className="btn-primary !text-bg !no-underline">
            Open the issue tracker <ExternalLink size={14} aria-hidden="true" />
          </a>
        </p>
        <p>When you report a wrong number, please include the page, the value you saw, and a link to the source that disagrees. That lets us verify and correct it quickly.</p>
      </Prose>
    </>
  );
}
