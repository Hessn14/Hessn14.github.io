import { useState } from 'react'
import { useStandings } from '../hooks/useNfl.js'
import { formatDiff, formatPct } from '../lib/format.js'
import { SourceNotice, Skeleton, TeamLogo, Icon } from './ui.jsx'
import { useFavorite } from '../lib/store.js'

const FILTERS = [
  { id: 'ALL', label: 'Toutes', on: 'bg-gradient-to-r from-electric via-violet to-pink' },
  { id: 'AFC', label: 'AFC', on: 'bg-gradient-to-r from-coral to-pink' },
  { id: 'NFC', label: 'NFC', on: 'bg-gradient-to-r from-electric to-cyan' },
]
const CONF = {
  AFC: { grad: 'from-coral to-pink', name: 'American Football Conference', head: 'bg-gradient-to-r from-coral to-pink' },
  NFC: { grad: 'from-electric to-cyan', name: 'National Football Conference', head: 'bg-gradient-to-r from-electric to-cyan' },
}

export default function StandingsView() {
  const { data, loading, refresh } = useStandings()
  const [filter, setFilter] = useState('ALL')
  const confs = filter === 'ALL' ? ['AFC', 'NFC'] : [filter]

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-punch text-5xl leading-[0.9] sm:text-7xl">
            <span className="text-gradient pr-2">Classement</span>
          </h1>
          <p className="mt-2 text-sm font-semibold text-muted">Saison régulière{data?.season ? ` ${data.season}` : ''} · conférences et divisions</p>
        </div>
        <div role="radiogroup" aria-label="Filtrer par conférence" className="flex gap-1 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-line">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`-skew-x-6 rounded-xl px-4 py-2 font-punch text-base transition ${
                filter === f.id ? `${f.on} text-white shadow-md` : 'text-muted hover:bg-paper hover:text-ink'
              }`}
            >
              <span className="inline-block skew-x-6">{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      <SourceNotice data={data} onRetry={refresh} />

      {loading && !data ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-72 rounded-3xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-12">
          {confs.map((conf) => (
            <section key={conf} aria-labelledby={`conf-${conf}`} className="animate-rise">
              <div className="mb-5 flex items-center gap-3">
                <span className={`-skew-x-12 rounded-xl bg-gradient-to-br px-4 py-1.5 font-punch text-3xl text-white shadow-lg ${CONF[conf].grad}`}>
                  <span className="inline-block skew-x-12">{conf}</span>
                </span>
                <h2 id={`conf-${conf}`} className="text-sm font-bold text-muted">
                  {CONF[conf].name}
                </h2>
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                {data?.conferences[conf]?.divisions.map((d, i) => (
                  <DivisionTable key={d.name} division={d} head={CONF[conf].head} delay={i * 70} />
                ))}
              </div>
            </section>
          ))}
          <Legend computed={data?.seedsComputed} />
        </div>
      )}
    </>
  )
}

function SeedBadge({ team }) {
  if (!team.status) return <span className="text-muted/50">—</span>
  const division = team.status === 'division'
  return (
    <span
      title={division ? 'Leader de division' : 'Wild card'}
      className={`inline-grid h-7 min-w-7 -skew-x-6 place-items-center rounded-lg px-1 font-display text-sm font-black italic text-white shadow-sm ${
        division ? 'bg-gradient-to-br from-win to-cyan' : 'bg-gradient-to-br from-electric to-violet'
      }`}
    >
      {team.seed}
    </span>
  )
}

function DivisionTable({ division, head, delay }) {
  const fav = useFavorite()
  const th = 'px-2 py-2.5 text-right font-bold'
  return (
    <div style={{ animationDelay: `${delay}ms` }} className="animate-rise overflow-hidden rounded-3xl bg-white shadow-lg shadow-ink/5 ring-1 ring-line">
      <h3 className={`relative overflow-hidden px-5 py-3 font-punch text-xl text-white ${head}`}>
        <span aria-hidden className="diag-stripes absolute inset-0" />
        <span className="relative">{division.name}</span>
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] table-fixed text-sm tabular-nums">
          <colgroup>
            <col />
            <col className="w-9" />
            <col className="w-9" />
            <col className="w-8" />
            <col className="w-14" />
            <col className="w-11" />
            <col className="w-11" />
            <col className="w-14" />
            <col className="w-12" />
          </colgroup>
          <thead className="text-[11px] tracking-wider text-muted uppercase">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-white py-2.5 pl-5 text-left font-bold">
                Équipe
              </th>
              <th scope="col" className={th}>W</th>
              <th scope="col" className={th}>L</th>
              <th scope="col" className={th}>T</th>
              <th scope="col" className={th}>PCT</th>
              <th scope="col" className={th}>PF</th>
              <th scope="col" className={th}>PA</th>
              <th scope="col" className={th}>DIFF</th>
              <th scope="col" className="py-2.5 pr-3 pl-1 text-center font-bold">Seed</th>
            </tr>
          </thead>
          <tbody>
            {division.teams.map((t, i) => (
              <tr key={t.abbr} className={`group border-t border-line/70 ${t.abbr === fav ? 'bg-sun/15' : ''}`}>
                <th scope="row" className={`sticky left-0 z-10 p-0 text-left font-normal ${t.abbr === fav ? 'bg-[#fff6d9]' : 'bg-white'}`}>
                  <div
                    className="flex items-center gap-2.5 py-2.5 pr-2 pl-5 transition group-hover:pl-6"
                    style={{ background: `linear-gradient(90deg, ${t.color}26, transparent 85%)` }}
                  >
                    <span aria-hidden className="absolute inset-y-1 left-0 w-1.5 rounded-r-full" style={{ background: t.color }} />
                    <span className="w-3 font-display text-sm font-black italic text-muted">{i + 1}</span>
                    <span className="grid size-8 place-items-center rounded-lg bg-white shadow-sm ring-1 ring-line transition group-hover:scale-110 group-hover:-rotate-6">
                      <TeamLogo team={{ abbr: t.abbr, logo: t.logo, color: t.color }} size={24} />
                    </span>
                    <span className="truncate font-bold">{t.short}</span>
                    {t.abbr === fav && <Icon.Star className="size-4 shrink-0 text-sun" />}
                  </div>
                </th>
                <td className="px-2 text-right font-black">{t.w}</td>
                <td className="px-2 text-right font-semibold">{t.l}</td>
                <td className="px-2 text-right text-muted">{t.t}</td>
                <td className="px-2 text-right">
                  <span className="font-bold">{formatPct(t.pct)}</span>
                  <span className="mt-1 ml-auto block h-1 w-10 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full" style={{ width: `${Math.round(t.pct * 100)}%`, background: t.color }} />
                  </span>
                </td>
                <td className="px-2 text-right">{t.pf}</td>
                <td className="px-2 text-right">{t.pa}</td>
                <td className="px-2 text-right">
                  <span
                    className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-black ${
                      t.diff > 0 ? 'bg-win-soft text-win' : t.diff < 0 ? 'bg-coral-soft text-coral' : 'text-muted'
                    }`}
                  >
                    {formatDiff(t.diff)}
                  </span>
                </td>
                <td className="py-2 pr-3 pl-1 text-center">
                  <SeedBadge team={t} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Legend({ computed }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-muted">
      <span className="flex items-center gap-2">
        <span className="size-3.5 -skew-x-6 rounded bg-gradient-to-br from-win to-cyan" /> Leader de division · seeds 1–4
      </span>
      <span className="flex items-center gap-2">
        <span className="size-3.5 -skew-x-6 rounded bg-gradient-to-br from-electric to-violet" /> Wild card · seeds 5–7
      </span>
      {computed && <span>Seeds calculés (départages officiels simplifiés).</span>}
    </div>
  )
}
