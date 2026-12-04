import { useMemo, useState } from 'react'
import { useStandings, usePostseason } from '../hooks/useNfl.js'
import { useBracket, useFavorite, setBracketPick, replaceBracket } from '../lib/store.js'
import { playoffPicture, buildBracket, simulateBracket, realResults, bracketProgress, ROUNDS } from '../lib/playoffs.js'
import { confetti, toast } from '../lib/fun.js'
import { deep } from '../lib/color.js'
import { SourceNotice, Skeleton, TeamLogo, Icon } from './ui.jsx'

const record = (t) => (t.t ? `${t.w}-${t.l}-${t.t}` : `${t.w}-${t.l}`)
const CONF_GRAD = { AFC: 'from-coral to-pink', NFC: 'from-electric to-cyan' }

export default function PlayoffsView({ current }) {
  const { data, loading, refresh } = useStandings()
  const picks = useBracket()
  const fav = useFavorite()
  const boards = usePostseason(current?.data)
  const real = useMemo(() => realResults(boards), [boards])
  const picture = useMemo(() => (data ? playoffPicture(data) : null), [data])
  const bracket = useMemo(() => (picture ? buildBracket(picture, picks, real) : null), [picture, picks, real])
  const [tab, setTab] = useState('AFC')
  const progress = bracket ? bracketProgress(bracket) : { done: 0, total: 13 }
  const userPicks = bracket ? Object.keys(picks).length : 0

  const onPick = (m, team) => {
    if (!m.key || m.source === 'real') return
    const undo = picks[m.key] === team.abbr
    setBracketPick(m.key, team.abbr)
    if (m.round === 'SB' && !undo) {
      confetti({ colors: [team.color, team.alt, '#ffc21a', '#ffffff'], count: 220 })
      toast({ icon: 'star', title: `${team.short} champions !`, message: 'Ton Super Bowl est bouclé.', colors: [team.color, team.alt] })
    }
  }

  const simulate = () => {
    const sim = simulateBracket(picture, real)
    replaceBracket(sim)
    const champ = buildBracket(picture, sim, real).champion
    if (champ) {
      confetti({ colors: [champ.color, champ.alt, '#ffc21a', '#ffffff'], count: 200 })
      toast({ icon: 'bolt', title: `Simulation : ${champ.short} !`, message: 'Relance pour une autre saison parallèle.', colors: [champ.color, champ.alt] })
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-punch text-5xl leading-[0.9] sm:text-7xl">
            <span className="text-gradient pr-2">Playoffs</span>
          </h1>
          <p className="mt-2 text-sm font-semibold text-muted">
            À toi de jouer : clique sur une équipe pour la qualifier, tour après tour. Les têtes de série suivent le classement actuel{data?.season ? ` (saison ${data.season})` : ''}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-bold ring-1 ring-line">
            <span className="font-display text-lg font-black italic tabular-nums">
              {progress.done}/{progress.total}
            </span>
            <span className="text-muted">pronostics</span>
          </span>
          <ActionButton onClick={simulate} disabled={!picture} className="bg-gradient-to-r from-violet to-pink text-white shadow-lg shadow-violet/30">
            <Icon.Bolt className="size-4 text-sun" /> Remplir au hasard
          </ActionButton>
          <ActionButton onClick={() => replaceBracket({})} disabled={!userPicks} className="bg-white text-ink ring-1 ring-line">
            <Icon.Refresh className="size-4" /> Tout effacer
          </ActionButton>
        </div>
      </div>

      <SourceNotice data={data} onRetry={refresh} />

      {loading && !data ? (
        <Skeleton className="h-[560px] rounded-3xl" />
      ) : bracket ? (
        <>
          <Legend computed={data?.seedsComputed} />

          {/* ---------- Desktop : tableau complet ---------- */}
          <div className="hidden overflow-hidden rounded-[32px] bg-white/70 p-4 shadow-xl shadow-ink/5 ring-1 ring-line backdrop-blur lg:block">
            <div className="grid grid-cols-7 gap-3">
              <Column title="Wild Card" conf="AFC">
                <ByeCard team={bracket.AFC.bye} conf="AFC" fav={fav} />
                {bracket.AFC.wc.map((m) => <MatchCard key={m.key} m={m} onPick={onPick} fav={fav} compact />)}
              </Column>
              <Column title="Division" conf="AFC">
                {bracket.AFC.div.map((m, i) => <MatchCard key={m.key ?? i} m={m} onPick={onPick} fav={fav} compact />)}
              </Column>
              <Column title="Finale AFC" conf="AFC">
                <MatchCard m={bracket.AFC.final} onPick={onPick} fav={fav} compact />
              </Column>
              <Column title="Super Bowl" conf="SB">
                <MatchCard m={bracket.sb} onPick={onPick} fav={fav} compact />
                <Champion m={bracket.sb} />
              </Column>
              <Column title="Finale NFC" conf="NFC">
                <MatchCard m={bracket.NFC.final} onPick={onPick} fav={fav} compact />
              </Column>
              <Column title="Division" conf="NFC">
                {bracket.NFC.div.map((m, i) => <MatchCard key={m.key ?? i} m={m} onPick={onPick} fav={fav} compact />)}
              </Column>
              <Column title="Wild Card" conf="NFC">
                <ByeCard team={bracket.NFC.bye} conf="NFC" fav={fav} />
                {bracket.NFC.wc.map((m) => <MatchCard key={m.key} m={m} onPick={onPick} fav={fav} compact />)}
              </Column>
            </div>
          </div>

          {/* ---------- Mobile / tablette : une conférence à la fois ---------- */}
          <div className="lg:hidden">
            <div role="tablist" className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-line">
              {['AFC', 'NFC', 'SB'].map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`-skew-x-6 rounded-xl py-2 font-punch text-base transition ${
                    tab === t ? `bg-gradient-to-r text-white shadow-md ${t === 'SB' ? 'from-sun to-coral' : CONF_GRAD[t]}` : 'text-muted'
                  }`}
                >
                  <span className="inline-block skew-x-6">{t === 'SB' ? 'Super Bowl' : t}</span>
                </button>
              ))}
            </div>
            {tab === 'SB' ? (
              <div className="space-y-4">
                <MatchCard m={bracket.sb} onPick={onPick} fav={fav} />
                <Champion m={bracket.sb} />
              </div>
            ) : (
              <div key={tab} className="animate-rise space-y-6">
                <Round title={ROUNDS.WC}>
                  <ByeCard team={bracket[tab].bye} conf={tab} fav={fav} />
                  {bracket[tab].wc.map((m) => <MatchCard key={m.key} m={m} onPick={onPick} fav={fav} />)}
                </Round>
                <Round title={ROUNDS.DIV}>
                  {bracket[tab].div.map((m, i) => <MatchCard key={m.key ?? i} m={m} onPick={onPick} fav={fav} />)}
                </Round>
                <Round title={`Finale ${tab}`}>
                  <MatchCard m={bracket[tab].final} onPick={onPick} fav={fav} />
                </Round>
              </div>
            )}
          </div>

          <Race picture={picture} fav={fav} />
        </>
      ) : null}
    </>
  )
}

/* ----------------------------------------------------------------- Pièces */

function ActionButton({ children, className = '', ...p }) {
  return (
    <button {...p} className={`-skew-x-6 rounded-xl px-4 py-2.5 text-sm font-bold transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 ${className}`}>
      <span className="flex skew-x-6 items-center gap-1.5">{children}</span>
    </button>
  )
}

function Column({ title, conf, children }) {
  const grad = conf === 'SB' ? 'from-sun to-coral' : CONF_GRAD[conf]
  return (
    <div className="flex min-w-0 flex-col">
      <p className={`mb-3 -skew-x-6 rounded-lg bg-gradient-to-r px-2 py-1 text-center font-punch text-sm text-white ${grad}`}>
        <span className="inline-block skew-x-6">{title}</span>
      </p>
      <div className="flex flex-1 flex-col justify-around gap-3">{children}</div>
    </div>
  )
}

function Round({ title, children }) {
  return (
    <section>
      <h3 className="mb-2.5 font-punch text-xl">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function TeamRow({ m, team, onPick, fav, compact }) {
  if (!team) {
    return <div className={`flex items-center px-3 text-xs font-semibold text-muted ${compact ? 'h-11' : 'h-14'}`}>À déterminer</div>
  }
  const won = m.winner?.abbr === team.abbr
  const lost = Boolean(m.winner) && !won
  const locked = m.source === 'real' || !m.key
  const style = won ? { background: `linear-gradient(110deg, ${deep(team.color)}, ${deep(team.color)} 60%, ${deep(team.alt)})` } : undefined
  return (
    <button
      onClick={() => onPick(m, team)}
      disabled={locked}
      aria-pressed={won}
      aria-label={`${team.name}${won ? ' (qualifié)' : ''}`}
      style={style}
      className={`group relative flex w-full items-center text-left transition ${compact ? 'h-11 gap-1.5 px-2' : 'h-14 gap-2 px-3'} ${
        won ? 'text-white' : lost ? 'text-ink opacity-50 hover:bg-paper hover:opacity-100' : 'text-ink hover:bg-electric-soft'
      } ${locked ? 'cursor-default' : ''}`}
    >
      <span className={`w-4 shrink-0 text-center font-display text-sm font-black italic ${won ? 'text-white/80' : 'text-muted'}`}>{team.seed}</span>
      <span className={`grid shrink-0 place-items-center rounded-lg bg-white ${compact ? 'size-7' : 'size-9'} ${won ? 'shadow' : 'ring-1 ring-line'}`}>
        <TeamLogo team={team} size={compact ? 20 : 26} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`flex items-center gap-1 truncate font-bold leading-tight ${compact ? 'text-[13px]' : 'text-sm'}`}>
          <span className="truncate">{compact ? team.abbr : team.short}</span>
          {team.abbr === fav && <Icon.Star className="size-3 shrink-0 text-sun" />}
        </span>
        <span className={`block text-[10px] font-semibold whitespace-nowrap tabular-nums ${won ? 'text-white/75' : 'text-muted'}`}>{record(team)}</span>
      </span>
      {won && m.source === 'pick' && (
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-sun text-ink shadow">
          <Icon.Check className="size-3.5" />
        </span>
      )}
      {won && m.source === 'real' && <span className="shrink-0 rounded bg-win px-1 text-[9px] font-black uppercase">final</span>}
    </button>
  )
}

function MatchCard({ m, onPick, fav, compact = false }) {
  const ring = m.source === 'pick' ? 'ring-2 ring-sun' : m.source === 'real' ? 'ring-2 ring-win' : 'ring-1 ring-line'
  return (
    <div className={`overflow-hidden rounded-2xl bg-white shadow-md shadow-ink/5 transition hover:shadow-lg ${ring}`}>
      <TeamRow m={m} team={m.a} onPick={onPick} fav={fav} compact={compact} />
      <div className="h-px bg-line" />
      <TeamRow m={m} team={m.b} onPick={onPick} fav={fav} compact={compact} />
      {m.score && <p className="bg-win-soft px-2 py-1 text-center text-[10px] font-bold text-win tabular-nums">{m.score}</p>}
    </div>
  )
}

function ByeCard({ team, conf, fav }) {
  if (!team) return null
  return (
    <div
      className="relative flex items-center gap-2 overflow-hidden rounded-2xl px-3 py-2.5 text-white shadow-md"
      style={{ background: `linear-gradient(110deg, ${deep(team.color)}, ${deep(team.alt)})` }}
    >
      <span aria-hidden className="diag-stripes absolute inset-0" />
      <span className="relative grid size-8 shrink-0 place-items-center rounded-lg bg-white">
        <TeamLogo team={team} size={22} />
      </span>
      <span className="relative min-w-0">
        <span className="flex items-center gap-1 truncate text-sm font-bold">
          {team.short} {team.abbr === fav && <Icon.Star className="size-3 text-sun" />}
        </span>
        <span className="block text-[10px] font-bold text-white/80 uppercase">Seed 1 {conf} · exempté</span>
      </span>
    </div>
  )
}

function Champion({ m }) {
  const c = m.winner
  if (!c) {
    return (
      <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-line bg-white/60 px-3 py-6 text-center">
        <Icon.Trophy className="size-8 text-muted/50" />
        <p className="mt-2 font-punch text-xl text-muted">Ton champion ?</p>
        <p className="mt-1 text-xs font-medium text-muted">Remplis le tableau jusqu'au Super Bowl.</p>
      </div>
    )
  }
  const label = m.source === 'real' ? 'Champion' : 'Ton champion'
  return (
    <div
      className="relative isolate flex animate-pop flex-col items-center overflow-hidden rounded-3xl px-3 py-5 text-center text-white shadow-xl"
      style={{ background: `linear-gradient(150deg, ${deep(c.color)}, ${deep(c.color)} 55%, ${deep(c.alt)})` }}
      key={c.abbr}
    >
      <span aria-hidden className="diag-stripes absolute inset-0 -z-10" />
      <span aria-hidden className="absolute inset-y-0 -left-1/3 -z-10 w-1/3 animate-sheen bg-white/15" />
      <Icon.Trophy className="size-8 text-sun drop-shadow" />
      <span className="mt-2 grid size-20 place-items-center rounded-2xl bg-white shadow-xl">
        <TeamLogo team={c} size={56} />
      </span>
      <p className="mt-3 text-[10px] font-black tracking-[0.18em] text-sun uppercase">{label}</p>
      <p className="font-punch text-2xl leading-none text-shadow">{c.short}</p>
    </div>
  )
}

function Legend({ computed }) {
  const item = 'flex items-center gap-1.5'
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-muted">
      <span className={item}>
        <span className="h-3 w-5 rounded bg-gradient-to-r from-electric to-violet" /> Clique sur une équipe pour la qualifier
      </span>
      <span className={item}>
        <span className="grid size-4 place-items-center rounded-full bg-sun text-ink">
          <Icon.Check className="size-3" />
        </span>
        Ton choix
      </span>
      <span className={item}>
        <span className="rounded bg-win px-1 text-[9px] font-black text-white uppercase">final</span> Résultat réel
      </span>
      {computed && <span>Seeds calculés (départages officiels simplifiés).</span>}
    </div>
  )
}

/* -------------------------------------------------------- Course aux playoffs */

function Race({ picture, fav }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-punch text-4xl">
        <span className="text-gradient pr-2">Course aux playoffs</span>
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        {['AFC', 'NFC'].map((conf) => (
          <div key={conf} className="overflow-hidden rounded-3xl bg-white shadow-lg shadow-ink/5 ring-1 ring-line">
            <h3 className={`relative bg-gradient-to-r px-5 py-3 font-punch text-xl text-white ${CONF_GRAD[conf]}`}>
              <span aria-hidden className="diag-stripes absolute inset-0" />
              <span className="relative">{conf}</span>
            </h3>
            <ol>
              {picture[conf].seeds.map((t) => (
                <RaceRow key={t.abbr} t={t} fav={fav} badge={t.seed} tone={t.seed <= 4 ? 'from-win to-cyan' : 'from-electric to-violet'} note={t.seed <= 4 ? 'Leader div.' : 'Wild card'} />
              ))}
            </ol>
            <p className="flex items-center gap-2 bg-paper px-5 py-2 text-[11px] font-black tracking-wider text-coral uppercase">
              <Icon.Flame className="size-3.5" /> En embuscade
            </p>
            <ol>
              {picture[conf].bubble.map((t) => (
                <RaceRow
                  key={t.abbr}
                  t={t}
                  fav={fav}
                  badge="·"
                  tone="from-line to-line"
                  dim
                  note={t.gb == null ? '' : t.gb <= 0 ? 'À égalité' : `À ${String(t.gb).replace('.', ',')} V`}
                />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}

function RaceRow({ t, fav, badge, tone, note, dim }) {
  return (
    <li
      className={`flex items-center gap-3 border-t border-line/70 px-5 py-2.5 first:border-t-0 ${t.abbr === fav ? 'bg-sun/15' : ''}`}
      style={{ backgroundImage: `linear-gradient(90deg, ${t.color}1f, transparent 60%)` }}
    >
      <span className={`grid h-7 min-w-7 -skew-x-6 place-items-center rounded-lg bg-gradient-to-br px-1 font-display text-sm font-black italic ${dim ? 'text-muted' : 'text-white'} ${tone}`}>
        {badge}
      </span>
      <span className="grid size-8 place-items-center rounded-lg bg-white shadow-sm ring-1 ring-line">
        <TeamLogo team={t} size={24} />
      </span>
      <span className="min-w-0 flex-1 truncate font-bold">
        {t.short} {t.abbr === fav && <Icon.Star className="inline size-3.5 text-sun" />}
      </span>
      <span className="font-display text-lg font-black italic tabular-nums">{record(t)}</span>
      <span className={`w-20 text-right text-xs font-bold ${dim ? 'text-coral' : 'text-muted'}`}>{note}</span>
    </li>
  )
}
