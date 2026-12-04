import { usePicks, setPick, isLocked, pickStats, coinFlipAll, POINTS_PER_WIN } from '../lib/store.js'
import { confetti, toast } from '../lib/fun.js'
import { deep } from '../lib/color.js'
import { Icon, TeamLogo } from './ui.jsx'

/* ------------------------------------------------------ Sur la carte match */

/** Bande « Ton prono » sur une carte de match à venir. */
export function PickStrip({ game }) {
  const picks = usePicks()
  const mine = picks[game.id]?.pick
  return (
    <div className="relative z-10 flex items-center gap-2 border-t border-white/15 bg-white/12 px-3 py-2 backdrop-blur-sm">
      <span className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-white/85 uppercase">
        <Icon.Target className="size-3.5 text-sun" /> Prono
      </span>
      <div className="ml-auto flex gap-1.5">
        {[game.away, game.home].map((t) => {
          const on = mine === t.abbr
          return (
            <button
              key={t.abbr}
              onClick={(e) => {
                e.stopPropagation()
                setPick(game, t.abbr)
              }}
              aria-pressed={on}
              aria-label={`Pronostiquer ${t.name}`}
              className={`flex h-8 -skew-x-6 items-center gap-1.5 rounded-lg px-2.5 text-xs font-black transition active:scale-95 ${
                on ? 'scale-105 bg-sun text-ink shadow-lg shadow-black/25' : 'bg-black/30 text-white hover:bg-white hover:text-ink'
              }`}
            >
              <span className="flex skew-x-6 items-center gap-1">
                {on && <Icon.Check className="size-3.5" />}
                {t.abbr}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Pastille de résultat sur une carte (match en cours ou terminé). */
export function PickBadge({ game }) {
  const p = usePicks()[game.id]
  if (!p) return null
  if (p.result === 'win')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-win px-2 py-1 text-[11px] font-black text-white shadow-md">
        <Icon.Check className="size-3" /> +{POINTS_PER_WIN}
      </span>
    )
  if (p.result === 'loss')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[11px] font-bold text-white/85 line-through decoration-coral decoration-2">
        {p.pick}
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sun px-2 py-1 text-[11px] font-black text-ink">
      <Icon.Target className="size-3" /> {p.pick}
    </span>
  )
}

/* -------------------------------------------------------- Dans la fiche */

export function PickPanel({ game }) {
  const p = usePicks()[game.id]
  const locked = isLocked(game)
  const leader = game.home.score === game.away.score ? null : game.home.score > game.away.score ? game.home.abbr : game.away.abbr
  // Match commencé ou terminé sans prono : rien à montrer.
  if (!p && locked) return null

  let status = null
  if (p && game.state === 'post')
    status =
      p.result === 'win' || leader === p.pick
        ? { text: `Bien vu ! +${POINTS_PER_WIN} points`, cls: 'bg-win text-white' }
        : leader
          ? { text: 'Raté cette fois…', cls: 'bg-ink text-white' }
          : { text: 'Match nul : ni gagné ni perdu', cls: 'bg-amber text-ink' }
  else if (p && game.state === 'in')
    status = leader
      ? leader === p.pick
        ? { text: 'Ton équipe mène, tiens bon\u00a0!', cls: 'bg-win text-white' }
        : { text: 'Ton équipe est menée… remontada ?', cls: 'bg-coral text-white' }
      : { text: 'Égalité pour l’instant', cls: 'bg-amber text-ink' }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-punch text-2xl">
          <span className="grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br from-sun to-coral text-white shadow-md">
            <Icon.Target className="size-4" />
          </span>
          Ton prono
        </h3>
        {!locked && <span className="text-xs font-semibold text-muted">Qui gagne ? Re-clique pour annuler.</span>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[game.away, game.home].map((t) => {
          const on = p?.pick === t.abbr
          return (
            <button
              key={t.abbr}
              disabled={locked}
              aria-pressed={on}
              onClick={(e) => {
                setPick(game, t.abbr)
                if (!on) {
                  const r = e.currentTarget.getBoundingClientRect()
                  confetti({ colors: [t.color, t.alt, '#ffffff'], count: 60, x: (r.left + r.width / 2) / innerWidth, y: r.top / innerHeight, spread: 0.6 })
                }
              }}
              className={`group relative isolate flex items-center gap-3 overflow-hidden rounded-2xl p-3 text-left text-white transition disabled:cursor-default sm:p-4 ${
                on ? 'scale-[1.02] shadow-xl ring-4 ring-sun' : locked ? 'opacity-55 grayscale-[40%]' : 'opacity-80 hover:-translate-y-0.5 hover:opacity-100'
              }`}
              style={{ background: `linear-gradient(120deg, ${deep(t.color)}, ${deep(t.alt)})` }}
            >
              <span aria-hidden className="diag-stripes absolute inset-0 -z-10" />
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white shadow-md transition group-hover:-rotate-6">
                <TeamLogo team={t} size={34} />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-punch text-xl leading-none text-shadow sm:text-2xl">{t.short}</span>
                <span className="mt-1 block text-xs font-bold text-white/85">{on ? 'Ton choix' : locked ? '—' : 'Choisir'}</span>
              </span>
              {on && (
                <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-sun text-ink shadow">
                  <Icon.Check className="size-4" />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {status && <p className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-bold ${status.cls}`}>{status.text}</p>}
    </section>
  )
}

/* ---------------------------------------------------- Bilan « Mes pronos » */

export function MyPicks({ games = [] }) {
  const picks = usePicks()
  const s = pickStats(picks)
  const open = games.filter((g) => !isLocked(g))
  const done = open.filter((g) => picks[g.id]).length

  const flip = () => {
    const n = coinFlipAll(open)
    if (n) {
      confetti({ count: 90, y: 0.35 })
      toast({ icon: 'star', title: 'Pile ou face\u00a0!', message: `${n} prono${n > 1 ? 's' : ''} tiré${n > 1 ? 's' : ''} au sort. Bonne chance.` })
    }
  }

  const stats = [
    { label: 'Points', value: s.points, tone: 'from-electric to-violet' },
    { label: 'Bilan', value: `${s.wins}-${s.losses}`, tone: 'from-violet to-pink' },
    { label: 'Réussite', value: s.pct == null ? '—' : `${Math.round(s.pct * 100)}%`, tone: 'from-cyan to-electric' },
    { label: 'Série', value: s.streak, tone: 'from-sun to-coral', flame: s.streak >= 3 },
  ]

  return (
    <section className="mb-7 overflow-hidden rounded-3xl bg-white shadow-lg shadow-ink/5 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <h2 className="flex items-center gap-2 font-punch text-2xl">
          <span className="grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br from-sun to-coral text-white shadow-md">
            <Icon.Target className="size-4" />
          </span>
          Mes pronos
        </h2>
        {open.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-muted tabular-nums">
              {done}/{open.length} cette semaine
            </span>
            <button
              onClick={flip}
              disabled={done === open.length}
              className="flex -skew-x-6 items-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-xs font-bold text-white transition hover:bg-violet disabled:opacity-35"
            >
              <span className="flex skew-x-6 items-center gap-1.5">
                <Icon.Coin className="size-4 text-sun" /> Pile ou face
              </span>
            </button>
          </div>
        )}
      </div>
      {open.length > 0 && (
        <div className="mx-5 mt-3 h-2 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-gradient-to-r from-sun via-coral to-pink transition-all duration-500" style={{ width: `${(done / open.length) * 100}%` }} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br px-4 py-3 text-white ${x.tone}`}>
            <p className="flex items-center gap-1 font-display text-4xl leading-none font-black italic tabular-nums">
              {x.value}
              {x.flame && <Icon.Flame className="size-7 animate-pulse text-sun" />}
            </p>
            <p className="mt-1 text-[11px] font-bold tracking-[0.12em] text-white/85 uppercase">{x.label}</p>
          </div>
        ))}
      </div>
      {s.best > 1 && <p className="px-5 pb-3 text-xs font-semibold text-muted">Meilleure série : {s.best} pronos gagnants d'affilée.</p>}
    </section>
  )
}
