import { useEffect, useMemo, useRef } from 'react'
import { deep } from '../lib/color.js'
import { createPortal } from 'react-dom'
import { useGameSummary } from '../hooks/useNfl.js'
import { computeMvp, playersToWatch } from '../lib/mvp.js'
import { formatKickoff, tzShortName, userTimeZone } from '../lib/format.js'
import { CountdownDigits } from './Countdown.jsx'
import { MvpCard, PlayersToWatch } from './Players.jsx'
import { StadiumPhoto, StadiumGallery } from './Stadium.jsx'
import { PickPanel } from './Picks.jsx'
import { HighlightsCard } from './Highlights.jsx'
import { TeamComparison, PlayerTables, ScoringFeed, InjuryReport, WinProbability } from './MatchStats.jsx'
import { Icon, StatusBadge, TeamLogo, Skeleton, Channels } from './ui.jsx'
import { channelsFor } from '../lib/broadcasts.js'

/** Le résumé ESPN est plus riche (photos officielles, pelouse) : on complète le stade du scoreboard. */
function mergeVenue(base = {}, extra) {
  if (!extra) return base
  const out = { ...base }
  for (const k of ['id', 'name', 'city', 'indoor', 'grass']) if (extra[k] != null && extra[k] !== '') out[k] = extra[k]
  out.photos = {
    exterior: extra.photos?.exterior ?? base.photos?.exterior ?? null,
    interior: extra.photos?.interior ?? base.photos?.interior ?? null,
  }
  return out
}

export default function GameDetail({ game, weekLabel, onClose, onLive }) {
  const closeBtn = useRef(null)
  const summary = useGameSummary(game)

  // Échap pour fermer, scroll de la page bloqué, focus sur « fermer ».
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const venue = useMemo(() => mergeVenue(game.venue, summary.data?.event?.venue), [game.venue, summary.data])
  const played = game.state !== 'pre'
  const { away, home } = game

  const mvp = useMemo(() => (played && summary.data ? computeMvp(summary.data, game) : null), [played, summary.data, game])
  const watch = useMemo(() => (!played ? playersToWatch(summary.data, game) : { players: [], skipped: [] }), [played, summary.data, game])
  const live = game.state === 'in'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/65 backdrop-blur-md sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-title"
        className="max-h-[94dvh] w-full animate-rise overflow-y-auto rounded-t-[32px] bg-paper shadow-2xl sm:max-w-3xl sm:animate-pop sm:rounded-[32px]"
      >
        {/* ---------- Bannière : photo du stade + couleurs des équipes ---------- */}
        <div className="relative isolate overflow-hidden text-white">
          <StadiumPhoto venue={venue} kind="interior" colors={[away.color, home.color]} className="absolute inset-0 -z-20" />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 opacity-85 mix-blend-multiply"
            style={{ background: `linear-gradient(115deg, ${deep(away.color)} 0%, ${deep(away.color)} 46%, ${deep(home.color)} 54%, ${deep(home.color)} 100%)` }}
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/15 via-transparent to-black/55" />
          <div aria-hidden className="yard-lines absolute inset-0 -z-10" />

          <div className="flex items-center justify-between px-4 pt-4 sm:px-6">
            <StatusBadge game={game} tone="glass" />
            <span className="flex items-center gap-2">
            {live && onLive && (
              <button
                onClick={() => onLive(game)}
                className="flex -skew-x-6 items-center gap-1.5 rounded-xl bg-live px-3 py-2 text-xs font-black text-white shadow-lg shadow-live/40 transition hover:scale-105"
              >
                <span className="flex skew-x-6 items-center gap-1.5">
                  <Icon.Expand className="size-4" /> Plein écran live
                </span>
              </button>
            )}
            <button
              ref={closeBtn}
              onClick={onClose}
              aria-label="Fermer"
              className="grid size-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur transition hover:rotate-90 hover:bg-black/50"
            >
              <Icon.Close className="size-5" />
            </button>
            </span>
          </div>

          <h2 id="game-title" className="sr-only">
            {away.name} à {home.name}
          </h2>

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 pt-5 pb-16 sm:gap-6 sm:px-10 sm:pb-20">
            <TeamSide team={away} label="Extérieur" tilt="-rotate-6" />
            <div className="flex flex-col items-center text-center">
              {played ? (
                <>
                  <p className="font-display text-4xl leading-none font-black italic whitespace-nowrap tabular-nums text-shadow sm:text-7xl">
                    <span className={away.winner ? 'text-sun' : ''}>{away.score ?? 0}</span>
                    <span className="px-1.5 text-white/45 sm:px-3">-</span>
                    <span className={home.winner ? 'text-sun' : ''}>{home.score ?? 0}</span>
                  </p>
                  <p className="mt-2 rounded-full bg-black/30 px-3 py-1 text-[11px] font-bold tracking-[0.18em] uppercase backdrop-blur">
                    {game.state === 'in' ? 'Score en direct' : 'Score final'}
                  </p>
                </>
              ) : (
                <>
                  <p className="mb-4 grid size-14 -skew-x-6 place-items-center rounded-2xl bg-white/20 font-punch text-2xl ring-1 ring-white/40 backdrop-blur">VS</p>
                  <div className="hidden sm:block">
                    <CountdownDigits target={game.date} size="sm" />
                  </div>
                </>
              )}
            </div>
            <TeamSide team={home} label="Domicile" tilt="rotate-6" />
          </div>

          {!played && (
            <div className="-mt-8 flex justify-center px-4 pb-16 sm:hidden">
              <CountdownDigits target={game.date} size="sm" />
            </div>
          )}
        </div>

        {/* ---------- Infos essentielles ---------- */}
        <div className="space-y-8 p-4 sm:p-7">
          <dl className="-mt-12 grid grid-cols-1 gap-3 sm:-mt-14 sm:grid-cols-3">
            <Info tone="from-cyan to-electric" icon={Icon.Stadium} label="Stade" value={venue?.name || '—'} sub={venue?.city} />
            <Info tone="from-violet to-pink" icon={Icon.Flag} label="Week" value={weekLabel ?? `Week ${game.week}`} />
            <Info tone="from-sun to-coral" icon={Icon.Clock} label="Heure" value={formatKickoff(game.date)} sub={`${userTimeZone} (${tzShortName(game.date)})`} />
          </dl>

          <Broadcast game={game} />

          {game.state === 'post' && <HighlightsCard game={game} weekLabel={weekLabel} videos={summary.data?.videos} venue={venue} />}

          {live && onLive && (
            <button
              onClick={() => onLive(game)}
              className="group relative isolate flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-ink p-4 text-left text-white shadow-xl shadow-live/20 sm:p-5"
            >
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-live/40 via-violet/30 to-transparent" />
              <span aria-hidden className="absolute inset-y-0 -left-1/3 -z-10 w-1/3 animate-sheen bg-white/10" />
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-live shadow-lg shadow-live/50">
                <Icon.Expand className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-punch text-2xl leading-none">Suivre en plein écran</span>
                <span className="mt-1 block text-sm font-medium text-white/75">Score, terrain, dernière action et stats en direct, rafraîchis toutes les 15 s.</span>
              </span>
              <Icon.ChevronRight className="size-6 shrink-0 transition group-hover:translate-x-1" />
            </button>
          )}

          {!game.postponed && <PickPanel game={game} />}

          {summary.loading && !summary.data ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-44 rounded-3xl" />
            </div>
          ) : played ? (
            <>
              <MvpCard mvp={mvp} live={live} />
              <TeamComparison teamStats={summary.data?.teamStats} game={game} />
              {summary.data?.winProb?.length > 1 && <WinProbability series={summary.data.winProb} game={game} />}
              <ScoringFeed plays={summary.data?.scoringPlays} game={game} />
              <PlayerTables boxPlayers={summary.data?.boxPlayers} game={game} />
            </>
          ) : (
            <>
              <PlayersToWatch players={watch.players} skipped={watch.skipped} />
              <InjuryReport injuries={summary.data?.injuries} game={game} />
            </>
          )}

          <StadiumGallery venue={venue} home={home} away={away} />
        </div>
      </div>
    </div>,
    document.body,
  )
}

function TeamSide({ team, label, tilt }) {
  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <span className={`grid size-[72px] place-items-center rounded-3xl bg-white shadow-2xl shadow-black/30 sm:size-32 ${tilt}`}>
        <span className="size-12 sm:size-[88px]">
          <TeamLogo team={team} size={88} className="size-full! text-[14px]! sm:text-[28px]!" />
        </span>
      </span>
      <p className="mt-4 w-full truncate font-punch text-lg leading-none text-shadow sm:text-3xl">{team.short}</p>
      <p className="mt-1 text-xs font-semibold text-white/85 tabular-nums text-shadow">
        {label}
        {team.record ? ` · ${team.record}` : ''}
      </p>
    </div>
  )
}

function Info({ icon: I, label, value, sub, tone }) {
  return (
    <div className="relative flex items-start gap-3 overflow-hidden rounded-2xl bg-white p-4 shadow-lg shadow-ink/5 ring-1 ring-line">
      <span className={`grid size-10 shrink-0 -rotate-6 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ${tone}`}>
        <I className="size-5" />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{label}</dt>
        <dd className="font-bold leading-snug">{value}</dd>
        {sub && <dd className="mt-0.5 text-xs text-muted">{sub}</dd>}
      </div>
    </div>
  )
}

/** Diffusion en France (programme de la semaine) ; NFL Game Pass par défaut. */
function Broadcast({ game }) {
  const { channels, gamePassOnly } = channelsFor(game)
  return (
    <div className="-mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-[#03112a] px-4 py-3 text-white shadow-lg shadow-ink/10">
      <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">
        <Icon.Tv className="size-4 text-sun" /> {game.state === 'post' ? 'Diffusé sur' : game.state === 'in' ? 'En direct sur' : 'À suivre sur'}
      </span>
      <Channels list={channels} size="md" />
      <span className="ml-auto text-xs font-medium text-white/60">
        {gamePassOnly ? 'Pas de diffusion TV en France : en direct et en replay sur NFL Game Pass.' : 'Aussi en direct et en replay sur NFL Game Pass.'}
      </span>
    </div>
  )
}
