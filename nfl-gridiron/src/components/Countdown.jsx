import { useEffect, useRef } from 'react'
import { deep } from '../lib/color.js'
import { useCountdown } from '../hooks/useCountdown.js'
import { pad2, formatKickoff } from '../lib/format.js'
import { TeamLogo, Icon, Channels } from './ui.jsx'
import { StadiumPhoto } from './Stadium.jsx'

/** Chiffres J / H / M / S, chaque changement « bascule » (flip). */
export function CountdownDigits({ target, size = 'lg', onDone }) {
  const cd = useCountdown(target)
  const fired = useRef(false)

  useEffect(() => {
    if (cd?.done && !fired.current) {
      fired.current = true
      onDone?.()
    }
  }, [cd?.done, onDone])

  if (!cd) return null
  if (cd.done) return <p className="font-punch text-4xl text-white text-shadow">Coup d'envoi !</p>

  const units = [
    { v: cd.days, l: 'jours' },
    { v: cd.hours, l: 'heures' },
    { v: cd.minutes, l: 'min' },
    { v: cd.seconds, l: 'sec', accent: true },
  ]
  const dims =
    size === 'lg'
      ? 'h-[68px] min-w-[62px] text-[44px] sm:h-[88px] sm:min-w-[82px] sm:text-[60px]'
      : 'h-12 min-w-11 text-3xl sm:h-14 sm:min-w-14 sm:text-4xl'

  return (
    <div className="flex items-start gap-2 sm:gap-2.5" role="timer" aria-label={`${cd.days} jours ${cd.hours} heures ${cd.minutes} minutes`}>
      {units.map((u) => (
        <div key={u.l} className="flex flex-col items-center gap-1.5">
          <span
            className={`relative grid place-items-center overflow-hidden rounded-2xl font-display font-black italic tabular-nums leading-none [perspective:400px] ${dims} ${
              u.accent
                ? 'bg-gradient-to-br from-sun via-coral to-pink text-white shadow-lg shadow-coral/40'
                : 'bg-white/95 text-ink shadow-lg shadow-black/15'
            }`}
          >
            <span key={u.v} className="block animate-flip px-1.5">
              {pad2(u.v)}
            </span>
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-black/10" />
          </span>
          <span className="text-[10px] font-bold tracking-[0.16em] text-white/85 uppercase text-shadow">{u.l}</span>
        </div>
      ))}
    </div>
  )
}

/** Bandeau « Prochain coup d'envoi » : photo du stade + couleurs des deux équipes. */
export function CountdownHero({ next, favGame, favorite, loading, onOpen, onKickoff }) {
  const { game, entry, liveGames } = next
  const a = deep(game?.away.color ?? '#2457ff')
  const b = deep(game?.home.color ?? '#8b3dff')

  return (
    <section className="relative isolate mb-8 overflow-hidden rounded-[32px] text-white shadow-2xl shadow-violet/25">
      <StadiumPhoto venue={game?.venue} kind="exterior" colors={[a, b]} className="absolute inset-0 -z-20" alt="" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-85 mix-blend-multiply"
        style={{ background: `linear-gradient(110deg, ${a} 0%, ${a} 42%, ${b} 58%, ${b} 100%)` }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />
      <div aria-hidden className="yard-lines absolute inset-0 -z-10" />
      <div aria-hidden className="absolute inset-y-0 -left-1/3 -z-10 w-1/3 animate-sheen bg-white/10" />

      <div className="flex min-h-[300px] flex-col justify-between gap-6 p-5 sm:p-8 lg:min-h-[320px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex -skew-x-6 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-punch text-sm text-ink">
            <Icon.Bolt className="size-3.5 text-coral" /> Prochain coup d'envoi
          </span>
          {entry && <span className="rounded-lg bg-black/30 px-2.5 py-1 text-xs font-bold backdrop-blur">{entry.label}</span>}
          {favGame && favGame.id !== game?.id && (
            <button
              onClick={() => onOpen(favGame)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sun px-2.5 py-1 text-xs font-black text-ink shadow-md transition hover:scale-105"
            >
              <Icon.Star className="size-3.5" />
              {(favGame.away.abbr === favorite ? favGame.away : favGame.home).short} :{' '}
              {favGame.state === 'in' ? `en direct ${favGame.away.score}-${favGame.home.score}` : formatKickoff(favGame.date)}
            </button>
          )}
          {liveGames.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-live px-2.5 py-1 text-xs font-bold">
              <span className="size-1.5 animate-pulse rounded-full bg-white" />
              {liveGames.length} en direct
            </span>
          )}
        </div>

        {loading && !game ? (
          <div className="h-24 w-72 animate-pulse rounded-2xl bg-white/20" />
        ) : game ? (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <button onClick={() => onOpen(game)} className="group min-w-0 text-left">
              <span className="flex items-center gap-3">
                {[game.away, game.home].map((t, i) => (
                  <span
                    key={t.abbr}
                    className={`grid size-16 place-items-center rounded-2xl bg-white shadow-xl transition duration-300 group-hover:rotate-0 sm:size-20 ${
                      i ? 'rotate-6 group-hover:scale-105' : '-rotate-6 group-hover:scale-105'
                    }`}
                  >
                    <TeamLogo team={t} size={52} className="size-11! sm:size-[52px]!" />
                  </span>
                ))}
              </span>
              <span className="mt-4 block font-punch text-[34px] leading-[0.95] text-balance text-shadow sm:text-6xl">
                {game.away.short} <span className="text-sun">@</span> {game.home.short}
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white/90 text-shadow">
                <span>{formatKickoff(game.date)}</span>
                {game.venue?.name && (
                  <span className="flex items-center gap-1">
                    <Icon.Pin className="size-3.5" /> {game.venue.name}
                  </span>
                )}
                <Channels game={game} />
                <span className="flex items-center gap-1 text-sun group-hover:underline">
                  Voir le match <Icon.ChevronRight className="size-3.5" />
                </span>
              </span>
            </button>
            <CountdownDigits target={game.date} onDone={onKickoff} />
          </div>
        ) : (
          <p className="font-punch text-4xl text-shadow">Aucun match programmé</p>
        )}
      </div>
    </section>
  )
}
