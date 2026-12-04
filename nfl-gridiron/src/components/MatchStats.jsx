import { useState } from 'react'
import { comparisonRows, playerTables, byPosition } from '../lib/matchStats.js'
import { STATUS_FR } from '../lib/mvp.js'
import { deep } from '../lib/color.js'
import { Avatar, Icon, TeamLogo } from './ui.jsx'

/**
 * Composants de stats partagés entre la fiche match (fond clair)
 * et le mode plein écran live (fond sombre : dark).
 */

function Title({ icon: I, tone, children, dark, aside }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className={`flex items-center gap-2 font-punch text-2xl ${dark ? 'text-white' : ''}`}>
        <span className={`grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br text-white shadow-md ${tone}`}>
          <I className="size-4" />
        </span>
        {children}
      </h3>
      {aside}
    </div>
  )
}

/* ------------------------------------------------------------ Comparatif */

export function TeamComparison({ teamStats, game, dark = false }) {
  const rows = comparisonRows(teamStats, game)
  if (!rows.length) return null
  const { away, home } = game
  const card = dark ? 'bg-white/5 ring-white/10' : 'bg-white ring-line shadow-lg shadow-ink/5'
  return (
    <section>
      <Title icon={Icon.Bars} tone="from-electric to-violet" dark={dark}>
        Stats du match
      </Title>
      <div className={`overflow-hidden rounded-3xl ring-1 ${card}`}>
        <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 sm:px-5 ${dark ? 'bg-white/5' : 'bg-paper/70'}`}>
          {[away, home].map((t, i) => (
            <span key={t.abbr} className={`flex items-center gap-2 font-punch text-lg ${i ? 'order-3 justify-end' : ''} ${dark ? 'text-white' : ''}`}>
              {i === 0 && <TeamLogo team={t} size={24} />}
              {t.abbr}
              {i === 1 && <TeamLogo team={t} size={24} />}
            </span>
          ))}
          <span className={`order-2 text-[10px] font-bold tracking-widest uppercase ${dark ? 'text-white/50' : 'text-muted'}`}>vs</span>
        </div>
        <ul className={dark ? 'divide-y divide-white/10' : 'divide-y divide-line/70'}>
          {rows.map((r) => (
            <li key={r.key} className="px-4 py-2.5 sm:px-5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
                <Value cell={r.away} lead={r.lead === 'away'} color={away.color} dark={dark} strong={r.strong} />
                <span className={`text-center text-xs font-semibold ${dark ? 'text-white/70' : 'text-muted'}`}>{r.label}</span>
                <Value cell={r.home} lead={r.lead === 'home'} color={home.color} dark={dark} strong={r.strong} right />
              </div>
              <div className={`mt-1.5 flex h-1.5 gap-1 overflow-hidden rounded-full ${dark ? 'bg-white/10' : 'bg-paper'}`}>
                <span className="rounded-full transition-all duration-700" style={{ width: `${r.share * 100}%`, background: deep(away.color), opacity: r.lead === 'home' ? 0.45 : 1 }} />
                <span className="flex-1 rounded-full transition-all duration-700" style={{ background: deep(home.color), opacity: r.lead === 'away' ? 0.45 : 1 }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Value({ cell, lead, color, dark, strong, right }) {
  return (
    <span className={`flex items-baseline gap-1.5 ${right ? 'justify-end' : ''}`}>
      <span
        className={`font-display font-black italic tabular-nums ${strong ? 'text-2xl' : 'text-xl'} ${lead ? '' : dark ? 'text-white/55' : 'text-ink/55'}`}
        style={lead ? { color: dark ? '#fff' : deep(color) } : undefined}
      >
        {cell.display}
      </span>
      {cell.sub && <span className={`text-[11px] font-semibold ${dark ? 'text-white/50' : 'text-muted'}`}>{cell.sub}</span>}
    </span>
  )
}

/* ---------------------------------------------------------- Stats joueurs */

export function PlayerTables({ boxPlayers, game, dark = false, limit = 4 }) {
  const tables = playerTables(boxPlayers, game, limit)
  const [tab, setTab] = useState(0)
  if (!tables.length) return null
  const t = tables[Math.min(tab, tables.length - 1)]
  const card = dark ? 'bg-white/5 ring-white/10' : 'bg-white ring-line shadow-lg shadow-ink/5'
  return (
    <section>
      <Title icon={Icon.Users} tone="from-coral to-pink" dark={dark}>
        Stats joueurs
      </Title>
      <div className={`overflow-hidden rounded-3xl ring-1 ${card}`}>
        <div role="tablist" className={`no-scrollbar flex gap-1 overflow-x-auto p-1.5 ${dark ? 'bg-white/5' : 'bg-paper/70'}`}>
          {tables.map((x, i) => (
            <button
              key={x.name}
              role="tab"
              aria-selected={i === tab}
              onClick={() => setTab(i)}
              className={`-skew-x-6 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                i === tab ? 'bg-gradient-to-r from-coral to-pink text-white shadow' : dark ? 'text-white/70 hover:text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <span className="inline-block skew-x-6">{x.title}</span>
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-sm tabular-nums">
            <thead className={`text-[10px] tracking-wider uppercase ${dark ? 'text-white/50' : 'text-muted'}`}>
              <tr>
                <th className="py-2 pl-4 text-left font-bold">Joueur</th>
                {t.cols.map((c) => (
                  <th key={c} className="px-2 py-2 text-right font-bold">
                    {c}
                  </th>
                ))}
                <th className="w-3" />
              </tr>
            </thead>
            {t.teams.map((tm) => {
              const team = tm.abbr === game.away.abbr ? game.away : game.home
              return (
                <tbody key={tm.abbr} className={dark ? 'border-t border-white/10' : 'border-t border-line'}>
                  {tm.rows.map((r, i) => (
                    <tr key={r.player.id ?? r.player.name} className={dark ? 'text-white' : ''}>
                      <td className="py-2 pl-4">
                        <span className="flex items-center gap-2">
                          <span aria-hidden className="h-6 w-1 rounded-full" style={{ background: team.color, opacity: i ? 0.4 : 1 }} />
                          <Avatar src={r.player.headshot} name={r.player.name} color={team.color} size={26} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{r.player.shortName ?? r.player.name}</span>
                            <span className={`block text-[10px] font-bold ${dark ? 'text-white/50' : 'text-muted'}`}>
                              {team.abbr}
                              {r.player.position ? ` · ${r.player.position}` : ''}
                            </span>
                          </span>
                        </span>
                      </td>
                      {r.values.map((v, j) => (
                        <td key={j} className={`px-2 text-right ${j === 1 ? 'font-black' : 'font-semibold'}`}>
                          {v}
                        </td>
                      ))}
                      <td />
                    </tr>
                  ))}
                </tbody>
              )
            })}
          </table>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------- Actions de points */

const KIND_TONE = { TD: 'bg-gradient-to-br from-sun to-coral text-white', FG: 'bg-electric-soft text-electric', SF: 'bg-violet text-white' }

export function ScoringFeed({ plays, game, dark = false, newestFirst = false, onReplay }) {
  if (!plays?.length) return null
  const list = newestFirst ? [...plays].reverse() : plays
  const card = dark ? 'bg-white/5 ring-white/10' : 'bg-white ring-line shadow-lg shadow-ink/5'
  return (
    <section>
      <Title icon={Icon.Flag} tone="from-sun to-coral" dark={dark}>
        Actions de points
      </Title>
      <ol className={`overflow-hidden rounded-3xl ring-1 ${card}`}>
        {list.map((p, i) => {
          const team = p.team === game.home.abbr ? game.home : game.away
          return (
            <li
              key={p.id || i}
              className={`flex items-center gap-3 px-4 py-3 ${i ? (dark ? 'border-t border-white/10' : 'border-t border-line/70') : ''} ${newestFirst && i === 0 ? 'animate-rise' : ''}`}
            >
              <span className={`w-11 shrink-0 text-center text-[11px] font-bold ${dark ? 'text-white/55' : 'text-muted'}`}>
                Q{p.period}
                <span className="block font-semibold tabular-nums">{p.clock}</span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white shadow-sm ring-1 ring-line">
                <TeamLogo team={team} size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`mr-1.5 inline-block rounded px-1.5 py-px text-[10px] font-black uppercase ${KIND_TONE[p.kind] ?? 'bg-paper text-ink'}`}>
                  {p.kindLabel || p.kind}
                </span>
                <span className={`text-sm font-medium ${dark ? 'text-white/85' : ''}`}>{p.text}</span>
              </span>
              <span className={`shrink-0 font-display text-lg font-black italic tabular-nums ${dark ? 'text-white' : ''}`}>
                {p.awayScore}-{p.homeScore}
              </span>
              {onReplay && (p.kind === 'TD' || p.kind === 'FG') && (
                <button
                  onClick={() => onReplay(p)}
                  aria-label="Revoir la célébration"
                  title="Revoir"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-sun transition hover:scale-110 hover:bg-white/20"
                >
                  <Icon.Bolt className="size-4" />
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ---------------------------------------------------------- Infirmerie */

/** Absents et incertains de chaque équipe (avant-match). */
export function InjuryReport({ injuries, game }) {
  const teams = [game.away, game.home].map((t) => ({ team: t, players: (injuries?.find((x) => x.abbr === t.abbr)?.players ?? []).slice().sort(byPosition) }))
  if (!teams.some((t) => t.players.length)) return null
  return (
    <section>
      <Title icon={Icon.Cross} tone="from-live to-coral">
        Infirmerie
      </Title>
      <div className="grid gap-3 sm:grid-cols-2">
        {teams.map(({ team, players }) => (
          <div key={team.abbr} className="overflow-hidden rounded-2xl bg-white shadow-md shadow-ink/5 ring-1 ring-line">
            <p className="flex items-center gap-2 px-4 py-2.5 font-punch text-lg text-white" style={{ background: `linear-gradient(110deg, ${deep(team.color)}, ${deep(team.alt)})` }}>
              <span className="grid size-7 place-items-center rounded-lg bg-white">
                <TeamLogo team={team} size={20} />
              </span>
              {team.short}
              <span className="ml-auto text-xs font-bold text-white/80 normal-case not-italic">{players.length || 'Aucun'} {players.length > 1 ? 'joueurs' : players.length ? 'joueur' : 'blessé'}</span>
            </p>
            <ul className="divide-y divide-line/70">
              {players.slice(0, 7).map((p) => {
                const s = STATUS_FR(p.status)
                const tone = /Incertain/.test(s) ? 'bg-amber-soft text-amber-800' : /Douteux/.test(s) ? 'bg-coral-soft text-coral' : 'bg-live text-white'
                return (
                  <li key={p.id ?? p.name} className="flex items-center gap-2.5 px-4 py-2">
                    <span className="w-8 shrink-0 rounded bg-ink px-1 py-px text-center text-[10px] font-black text-white">{p.position || '—'}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      {p.injury && <span className="block text-[11px] text-muted">{p.injury}</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{s}</span>
                  </li>
                )
              })}
              {players.length > 7 && <li className="px-4 py-2 text-xs font-semibold text-muted">+ {players.length - 7} autres</li>}
              {!players.length && <li className="px-4 py-3 text-sm text-muted">Aucun joueur signalé.</li>}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------------------------------------------------- Probabilité de victoire */

export function WinProbability({ series, game, dark = false }) {
  if (!series?.length) return null
  const last = series[series.length - 1]
  const W = 300
  const H = 64
  const pts = series.map((v, i) => `${(i / Math.max(1, series.length - 1)) * W},${H - v * H}`).join(' ')
  const homeLead = last >= 0.5
  const fav = homeLead ? game.home : game.away
  const pct = Math.round((homeLead ? last : 1 - last) * 100)
  return (
    <div className={`rounded-3xl p-4 ring-1 ${dark ? 'bg-white/5 ring-white/10' : 'bg-white ring-line'}`}>
      <div className="mb-2 flex items-center justify-between text-xs font-bold">
        <span className={dark ? 'text-white/70' : 'text-muted'}>Probabilité de victoire</span>
        <span className={`flex items-center gap-1.5 ${dark ? 'text-white' : ''}`}>
          <TeamLogo team={fav} size={18} /> {fav.abbr} <span className="font-display text-lg font-black italic">{pct} %</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-16 w-full" aria-hidden="true">
        <rect width={W} height={H / 2} fill={deep(game.home.color)} opacity="0.12" />
        <rect y={H / 2} width={W} height={H / 2} fill={deep(game.away.color)} opacity="0.12" />
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke={dark ? '#fff' : '#0a1030'} strokeOpacity="0.2" strokeDasharray="3 3" />
        <polyline points={pts} fill="none" stroke={dark ? '#fff' : '#0a1030'} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className={`mt-1 flex justify-between text-[10px] font-bold ${dark ? 'text-white/50' : 'text-muted'}`}>
        <span>▲ {game.home.abbr}</span>
        <span>▼ {game.away.abbr}</span>
      </div>
    </div>
  )
}
