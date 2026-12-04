import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGameSummary } from '../hooks/useNfl.js'
import { parseStats } from '../lib/mvp.js'
import { deep, vivid } from '../lib/color.js'
import { fireworks, confetti } from '../lib/fun.js'
import Celebration from './Celebration.jsx'
import { TeamComparison, PlayerTables, ScoringFeed, WinProbability } from './MatchStats.jsx'
import { Avatar, Icon, TeamLogo, Channels } from './ui.jsx'

const REFRESH_MS = 15e3

/**
 * Mode plein écran d'un match en direct.
 * - Plein écran natif (API Fullscreen) si le navigateur l'autorise, sinon surcouche plein cadre.
 * - Rafraîchit le score (scoreboard) et les stats (résumé) toutes les 15 s.
 * - Garde l'écran allumé (Wake Lock) quand c'est possible.
 */
export default function LiveMode({ game, weekLabel, onRefresh, onClose }) {
  const root = useRef(null)
  const [fs, setFs] = useState(false)
  const summary = useGameSummary(game, { pollMs: REFRESH_MS })
  const [updatedAt, setUpdatedAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())

  // Rafraîchissement : scoreboard (score, horloge, situation) + résumé (stats).
  useEffect(() => {
    const id = setInterval(() => onRefresh?.(), REFRESH_MS)
    return () => clearInterval(id)
  }, [onRefresh])
  useEffect(() => setUpdatedAt(Date.now()), [game, summary.data])
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Plein écran natif + écran toujours allumé + scroll de la page bloqué.
  useEffect(() => {
    const el = root.current
    const onFs = () => setFs(document.fullscreenElement === el)
    document.addEventListener('fullscreenchange', onFs)
    el?.requestFullscreen?.().catch(() => {})
    let lock = null
    navigator.wakeLock?.request?.('screen').then((l) => (lock = l)).catch(() => {})
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && !document.fullscreenElement && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('keydown', onKey)
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
      lock?.release?.().catch(() => {})
      document.body.style.overflow = prev
    }
  }, [onClose])

  /* ---------------------------------------------------- Célébrations */
  const [celebration, setCelebration] = useState(null)
  const [shakeKey, setShakeKey] = useState(0)
  const seenPlays = useRef(null)
  const lastPlaySeen = useRef(undefined)
  const scores = useRef({ a: game.away.score, h: game.home.score })
  const lastCelebrated = useRef(0)

  const celebrate = useCallback(
    (play) => {
      const team = play.team === game.home.abbr ? game.home : game.away
      const athlete = findAthlete(summary.data?.boxPlayers, play.scorer)
      const kind = play.kind === 'FG' || play.how === 'fg' ? 'FG' : play.kind === 'SF' || play.how === 'safety' ? 'SF' : 'TD'
      setCelebration({
        id: `${play.id}-${Date.now()}`,
        kind,
        team,
        scorer: play.scorer ? { name: play.scorer, headshot: athlete?.headshot, position: athlete?.position || POS_BY_HOW[play.how] || '' } : null,
        detail: describePlay(play),
        score: play.awayScore != null ? { away: play.awayScore, home: play.homeScore } : null,
      })
      setShakeKey((k) => k + 1)
      lastCelebrated.current = Date.now()
      if (kind === 'TD') {
        fireworks({ colors: vivid(team), bursts: 9, duration: 3600 })
        setTimeout(() => confetti({ colors: vivid(team), count: 140, y: 0.75 }), 900)
      } else if (kind === 'FG') {
        setTimeout(() => fireworks({ colors: vivid(team), bursts: 3, duration: 1200 }), 2100)
      }
    },
    [game.away, game.home, summary.data],
  )

  // Nouvelle action de points dans le résumé → célébration (pas au premier chargement).
  useEffect(() => {
    const plays = summary.data?.scoringPlays
    if (!plays) return
    if (seenPlays.current == null) {
      seenPlays.current = new Set(plays.map((p) => p.id))
      return
    }
    const fresh = plays.filter((p) => !seenPlays.current.has(p.id))
    fresh.forEach((p) => seenPlays.current.add(p.id))
    if (fresh.length) celebrate(fresh[fresh.length - 1])
  }, [summary.data, celebrate])

  // Repli : le score bondit de 6+ sans que le résumé ait encore l'action → touchdown sans marqueur.
  useEffect(() => {
    const prev = scores.current
    scores.current = { a: game.away.score, h: game.home.score }
    if (prev.a == null || game.state !== 'in') return
    const side = (game.away.score ?? 0) - (prev.a ?? 0) >= 6 ? 'away' : (game.home.score ?? 0) - (prev.h ?? 0) >= 6 ? 'home' : null
    if (!side) return
    const t = setTimeout(() => {
      if (Date.now() - lastCelebrated.current < 20e3) return
      celebrate({ id: `score-${Date.now()}`, kind: 'TD', team: game[side].abbr, awayScore: game.away.score, homeScore: game.home.score })
    }, 6000)
    return () => clearTimeout(t)
  }, [game.away.score, game.home.score]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ballon perdu (interception, fumble) repéré dans la dernière action.
  useEffect(() => {
    const lp = game.situation?.lastPlay ?? null
    if (lastPlaySeen.current === undefined) {
      lastPlaySeen.current = lp
      return
    }
    if (!lp || lp === lastPlaySeen.current) return
    lastPlaySeen.current = lp
    const m = /intercept|fumble/i.exec(lp)
    if (!m || Date.now() - lastCelebrated.current < 8e3) return
    // L'équipe qui récupère le ballon est celle qui défendait.
    const def = game.situation?.possession === game.home.abbr ? game.away : game.home
    setCelebration({ id: `to-${Date.now()}`, kind: 'TO', label: /intercept/i.test(m[0]) ? 'Interception' : 'Fumble', team: def, scorer: null, detail: lp, score: null })
    setShakeKey((k) => k + 1)
    lastCelebrated.current = Date.now()
  }, [game.situation?.lastPlay]) // eslint-disable-line react-hooks/exhaustive-deps

  const endCelebration = useCallback(() => setCelebration(null), [])

  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    else root.current?.requestFullscreen?.().catch(() => {})
  }

  const { away, home } = game
  const sit = game.situation
  const ended = game.state === 'post'
  const ago = Math.max(0, Math.round((now - updatedAt) / 1000))

  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label={`Direct : ${away.name} – ${home.name}`} className="fixed inset-0 z-[70] overflow-y-auto bg-[#060a1f] text-white">
      {/* Halo aux couleurs des équipes */}
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 -left-40 size-[42rem] rounded-full opacity-45 blur-3xl" style={{ background: deep(away.color) }} />
        <div className="absolute -top-40 -right-40 size-[42rem] rounded-full opacity-45 blur-3xl" style={{ background: deep(home.color) }} />
        <div className="yard-lines absolute inset-0 opacity-60" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        {/* ---------- Barre du haut ---------- */}
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 bg-[#060a1f]/70 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {ended ? (
              <span className="rounded-lg bg-white px-2.5 py-1 font-punch text-sm text-ink">Final</span>
            ) : (
              <span className="flex items-center gap-1.5 rounded-lg bg-live px-2.5 py-1 font-punch text-sm shadow-lg shadow-live/40">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-white" />
                </span>
                Live
              </span>
            )}
            <span className="truncate text-sm font-bold text-white/80">
              {ended ? game.detail : `${game.period ? `Q${game.period}` : ''} ${game.clock ?? ''}`.trim()}
              {weekLabel ? ` · ${weekLabel}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Channels game={game} className="hidden sm:flex" />
            <span className="hidden text-xs font-semibold text-white/55 sm:inline">
              <Icon.Refresh className="mr-1 inline size-3.5" />
              MAJ il y a {ago} s
            </span>
            <button onClick={toggleFs} aria-label={fs ? 'Quitter le plein écran' : 'Plein écran'} className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
              {fs ? <Icon.Shrink className="size-5" /> : <Icon.Expand className="size-5" />}
            </button>
            <button onClick={onClose} aria-label="Fermer le direct" className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:rotate-90 hover:bg-white/20">
              <Icon.Close className="size-5" />
            </button>
          </div>
        </div>

        {/* ---------- Tableau d'affichage ---------- */}
        <div key={shakeKey} className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-6 sm:gap-8 sm:py-10 ${shakeKey ? 'animate-shake' : ''}`}>
          <ScoreSide team={away} possession={sit?.possession === away.abbr} timeouts={sit?.timeouts?.away} />
          <div className="text-center">
            <p className="font-display leading-none font-black italic whitespace-nowrap tabular-nums text-[56px] sm:text-[120px] lg:text-[150px]">
              <Score value={away.score} win={ended && away.winner} />
              <span className="px-2 text-white/25 sm:px-5">-</span>
              <Score value={home.score} win={ended && home.winner} />
            </p>
            <p className="mt-2 font-punch text-base text-white/80 sm:text-2xl">
              {ended ? (
                'Score final'
              ) : (
                <>
                  <span className="sm:hidden">{`Q${game.period ?? ''} · ${game.clock ?? ''}`}</span>
                  <span className="hidden sm:inline">{`${game.period ? `${game.period}e quart-temps` : ''} · ${game.clock ?? ''}`}</span>
                </>
              )}
            </p>
          </div>
          <ScoreSide team={home} possession={sit?.possession === home.abbr} timeouts={sit?.timeouts?.home} right />
        </div>

        {/* ---------- Terrain ---------- */}
        {!ended && <Field game={game} />}

        {sit?.lastPlay && !ended && (
          <div key={sit.lastPlay} className="mt-4 flex animate-rise items-start gap-3 rounded-3xl bg-white/[0.07] p-4 ring-1 ring-white/10 sm:p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sun to-coral shadow-lg">
              <Icon.Bolt className="size-5" />
            </span>
            <span>
              <span className="block text-[11px] font-black tracking-[0.16em] text-sun uppercase">Dernière action</span>
              <span className="mt-0.5 block text-base font-semibold sm:text-lg">{sit.lastPlay}</span>
            </span>
          </div>
        )}

        {ended && (
          <div className="rounded-3xl bg-white/[0.07] p-5 text-center ring-1 ring-white/10">
            <p className="font-punch text-3xl">Match terminé</p>
            <button onClick={onClose} className="mt-3 rounded-xl bg-white px-4 py-2 text-sm font-bold text-ink">
              Voir le résumé et les highlights
            </button>
          </div>
        )}

        {/* ---------- Stats en direct ---------- */}
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            {summary.data?.teamStats?.length ? (
              <TeamComparison teamStats={summary.data.teamStats} game={game} dark />
            ) : (
              <p className="rounded-3xl bg-white/5 p-5 text-sm text-white/60 ring-1 ring-white/10">Stats d'équipe en attente…</p>
            )}
            <PlayerTables boxPlayers={summary.data?.boxPlayers} game={game} dark limit={3} />
          </div>
          <div className="space-y-6">
            {summary.data?.winProb?.length > 1 && <WinProbability series={summary.data.winProb} game={game} dark />}
            <TopPerformers boxPlayers={summary.data?.boxPlayers} game={game} />
            <ScoringFeed plays={summary.data?.scoringPlays} game={game} dark newestFirst onReplay={celebrate} />
          </div>
        </div>
      </div>

      {celebration && <Celebration key={celebration.id} c={celebration} game={game} onDone={endCelebration} />}
    </div>,
    document.body,
  )
}

const POS_BY_HOW = { pass: 'WR', rush: 'RB', fg: 'K' }

/** Retrouve un joueur du boxscore par son nom (photo, poste). */
function findAthlete(boxPlayers, name) {
  if (!name) return null
  const n = name.toLowerCase()
  for (const team of boxPlayers ?? []) {
    for (const cat of team.categories) {
      const a = cat.athletes.find((x) => x.name?.toLowerCase() === n || x.shortName?.toLowerCase() === n)
      if (a) return a
    }
  }
  return null
}

/** Phrase courte en français décrivant l'action de points. */
function describePlay(p) {
  const yd = p.yards != null ? `${p.yards} yard${p.yards > 1 ? 's' : ''}` : null
  switch (p.how) {
    case 'pass':
      return `Passe de ${yd ?? '?'}${p.passer ? ` de ${p.passer}` : ''}`
    case 'rush':
      return `Course de ${yd ?? '?'}`
    case 'fg':
      return `Field goal de ${yd ?? '?'}`
    case 'return':
      return `Retour de ${yd ?? '?'} jusqu'à l'en-but`
    case 'safety':
      return 'Safety : 2 points'
    default:
      return p.text || null
  }
}

/* ------------------------------------------------------------------ Pièces */

function Score({ value, win }) {
  // La clé change avec le score : l'animation « pop » rejoue à chaque point marqué.
  return (
    <span key={value} className={`inline-block animate-pop ${win ? 'text-sun' : ''}`}>
      {value ?? 0}
    </span>
  )
}

function ScoreSide({ team, possession, timeouts, right }) {
  return (
    <div className={`flex min-w-0 flex-col items-center text-center`}>
      <span className="relative">
        <span
          className={`grid size-20 place-items-center rounded-3xl bg-white shadow-2xl sm:size-36 ${right ? 'rotate-3' : '-rotate-3'} ${possession ? 'ring-4 ring-sun' : ''}`}
          style={{ boxShadow: `0 20px 60px -10px ${deep(team.color)}` }}
        >
          <span className="size-14 sm:size-24">
            <TeamLogo team={team} size={96} className="size-full! text-[14px]! sm:text-[30px]!" />
          </span>
        </span>
        {possession && (
          <span className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-sun px-2 py-0.5 text-[10px] font-black whitespace-nowrap text-ink shadow-lg">
            <Icon.Ball className="size-4" /> Ballon
          </span>
        )}
      </span>
      <p className="mt-4 w-full truncate font-punch text-xl sm:text-4xl">{team.short}</p>
      <p className="text-xs font-semibold text-white/60 tabular-nums">{team.record}</p>
      {timeouts != null && (
        <span className="mt-2 flex gap-1" aria-label={`${timeouts} temps morts restants`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 w-5 rounded-full ${i < timeouts ? 'bg-sun' : 'bg-white/15'}`} />
          ))}
        </span>
      )}
    </div>
  )
}

/** Terrain : zones d'en-but aux couleurs des équipes, ballon, ligne de mêlée et ligne du 1er down. */
function Field({ game }) {
  const { away, home } = game
  const sit = game.situation
  const x = (yd) => ((10 + yd) / 120) * 100 // 0 = ligne de but de l'équipe à l'extérieur
  const spot = sit?.spot
  const attackingRight = sit?.possession === away.abbr
  const goalToGo = /goal/i.test(sit?.text ?? '')
  const firstDown = spot != null && sit?.distance && !goalToGo ? Math.max(0, Math.min(100, spot + (attackingRight ? sit.distance : -sit.distance))) : null
  const attacker = sit?.possession === home.abbr ? home : sit?.possession === away.abbr ? away : null
  const ord = ['', '1re', '2e', '3e', '4e'][sit?.down ?? 0]

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
        <span className="flex items-center gap-2">
          {attacker ? (
            <>
              <TeamLogo team={attacker} size={22} />
              {attacker.short} en attaque
              <span className="text-sun">{attackingRight ? '→' : '←'}</span>
            </>
          ) : (
            <span className="text-white/60">Possession indisponible</span>
          )}
        </span>
        {sit?.down ? (
          <span className={`rounded-lg px-2.5 py-1 font-display text-base font-black italic ${sit.isRedZone ? 'animate-pulse bg-live' : 'bg-white/10'}`}>
            {ord} & {goalToGo ? 'but' : sit.distance} {sit.isRedZone && '· zone rouge'}
          </span>
        ) : null}
      </div>

      <div className="relative aspect-[100/26] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15 sm:aspect-[100/20]">
        <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(90deg, #1f9a52 0 8.333%, #1b8a49 8.333% 16.666%)' }} />
        {[
          [away, 0],
          [home, 100 - (10 / 120) * 100],
        ].map(([t, left]) => (
          <div key={t.abbr} className="absolute inset-y-0 grid place-items-center" style={{ left: `${left}%`, width: `${(10 / 120) * 100}%`, background: deep(t.color) }}>
            <span className="font-punch text-xs tracking-widest text-white/90 [writing-mode:vertical-rl] sm:text-lg">{t.abbr}</span>
          </div>
        ))}
        {Array.from({ length: 11 }, (_, i) => i * 10).map((yd) => (
          <div key={yd} className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${x(yd)}%` }}>
            {yd > 0 && yd < 100 && (
              <span className="absolute top-1 -translate-x-1/2 font-display text-[10px] font-black text-white/70 sm:text-sm">{yd <= 50 ? yd : 100 - yd}</span>
            )}
          </div>
        ))}
        {sit?.isRedZone && (
          <div className="absolute inset-y-0 animate-pulse bg-live/25" style={attackingRight ? { left: `${x(80)}%`, right: `${(10 / 120) * 100}%` } : { left: `${(10 / 120) * 100}%`, width: `${(20 / 120) * 100}%` }} />
        )}
        {firstDown != null && <div className="absolute inset-y-0 w-1 bg-sun shadow-[0_0_12px_rgba(255,194,26,0.9)]" style={{ left: `${x(firstDown)}%` }} />}
        {spot != null && (
          <>
            <div className="absolute inset-y-0 w-1 bg-cyan shadow-[0_0_12px_rgba(18,194,255,0.9)] transition-all duration-700" style={{ left: `${x(spot)}%` }} />
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700" style={{ left: `${x(spot)}%` }}>
              <span className="absolute inset-0 -m-2 animate-ping rounded-full bg-white/40" />
              <Icon.Ball className={`relative size-7 drop-shadow-lg sm:size-9 ${attackingRight ? '' : '-scale-x-100'}`} />
            </div>
          </>
        )}
        {spot == null && <p className="absolute inset-0 grid place-items-center text-sm font-bold text-white/80">Position du ballon indisponible</p>}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-white/60">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-1 rounded bg-cyan" /> Ligne de mêlée
        </span>
        {firstDown != null && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-1 rounded bg-sun" /> Ligne du 1er down
          </span>
        )}
        {sit?.text && <span className="ml-auto font-bold text-white/80">{sit.text}</span>}
      </div>
    </section>
  )
}

/** Meilleures perfs en direct, par équipe : passe, course, réception. */
function TopPerformers({ boxPlayers, game }) {
  const rows = useMemo(() => {
    const out = []
    for (const team of [game.away, game.home]) {
      const cats = boxPlayers?.find((b) => b.abbr === team.abbr)?.categories ?? []
      for (const [name, yk, fmt] of [
        ['passing', 'passingYards', (s) => `${s.completions ?? 0}/${s.passingAttempts ?? 0} · ${s.passingYards ?? 0} yds · ${s.passingTouchdowns ?? 0} TD`],
        ['rushing', 'rushingYards', (s) => `${s.rushingAttempts ?? 0} courses · ${s.rushingYards ?? 0} yds${s.rushingTouchdowns ? ` · ${s.rushingTouchdowns} TD` : ''}`],
        ['receiving', 'receivingYards', (s) => `${s.receptions ?? 0} réc. · ${s.receivingYards ?? 0} yds${s.receivingTouchdowns ? ` · ${s.receivingTouchdowns} TD` : ''}`],
      ]) {
        const cat = cats.find((c) => c.name === name)
        if (!cat) continue
        const best = cat.athletes.map((a) => ({ a, s: parseStats(name, cat.keys, cat.labels, a.stats) })).sort((x, y) => (y.s[yk] ?? 0) - (x.s[yk] ?? 0))[0]
        if (best) out.push({ team, player: best.a, line: fmt(best.s), kind: { passing: 'Passe', rushing: 'Course', receiving: 'Réception' }[name] })
      }
    }
    return out
  }, [boxPlayers, game])
  if (!rows.length) return null
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 font-punch text-2xl">
        <span className="grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br from-win to-cyan shadow-md">
          <Icon.Star className="size-4" />
        </span>
        Perfs du moment
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {rows.map((r) => (
          <li key={`${r.team.abbr}-${r.kind}`} className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10">
            <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: r.team.color }} />
            <Avatar src={r.player.headshot} name={r.player.name} color={r.team.color} size={40} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{r.player.name}</span>
              <span className="block text-[11px] font-semibold text-white/60">
                {r.team.abbr} · {r.kind}
              </span>
              <span className="block text-xs font-bold text-sun tabular-nums">{r.line}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
