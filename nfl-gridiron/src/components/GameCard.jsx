import { StatusBadge, TeamLogo, Icon, Channels } from './ui.jsx'
import { StadiumPhoto } from './Stadium.jsx'
import { PickStrip, PickBadge } from './Picks.jsx'
import { deep } from '../lib/color.js'
import { useFavorite } from '../lib/store.js'

function Side({ team, game, align, fav }) {
  const lost = game.state === 'post' && !team.winner && game.home.score !== game.away.score
  return (
    <div className={`flex min-w-0 flex-col items-center gap-1.5 text-center ${lost ? 'opacity-60' : ''}`}>
      <span
        className={`relative grid size-14 place-items-center rounded-2xl bg-white shadow-lg shadow-black/25 transition duration-300 group-hover:scale-110 ${
          align === 'left' ? '-rotate-3 group-hover:-rotate-6' : 'rotate-3 group-hover:rotate-6'
        } ${fav ? 'ring-4 ring-sun' : ''}`}
      >
        <TeamLogo team={team} size={40} />
        {fav && (
          <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-sun text-ink shadow">
            <Icon.Star className="size-3" />
          </span>
        )}
      </span>
      <span className="w-full truncate font-punch text-lg leading-none text-shadow">{team.short}</span>
      {team.record && <span className="text-[11px] font-semibold text-white/80 tabular-nums text-shadow">{team.record}</span>}
    </div>
  )
}

/**
 * Carte match. Le clic sur la carte ouvre la fiche (bouton plein cadre) ;
 * la bande « Prono » au-dessus reste cliquable séparément.
 */
export default function GameCard({ game, onOpen, onLive, index = 0 }) {
  const fav = useFavorite()
  const played = game.state !== 'pre'
  const { away, home } = game
  const isFav = fav && (away.abbr === fav || home.abbr === fav)

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
      className={`group relative isolate flex animate-rise flex-col overflow-hidden rounded-3xl text-white shadow-lg shadow-ink/10 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-ink/20 ${
        isFav ? 'ring-4 ring-sun ring-offset-2 ring-offset-paper' : ''
      }`}
    >
      <StadiumPhoto venue={game.venue} colors={[away.color, home.color]} className="absolute inset-0 -z-20 transition duration-700 group-hover:scale-105" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.88] mix-blend-multiply"
        style={{ background: `linear-gradient(105deg, ${deep(away.color)} 0 49%, ${deep(home.color)} 51% 100%)` }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/5 via-black/10 to-black/45" />

      <button onClick={() => onOpen(game)} className="absolute inset-0 z-0 rounded-3xl" aria-label={`${away.name} à ${home.name}`} />

      <div className="pointer-events-none flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <span className="flex items-center gap-1.5">
            <StatusBadge game={game} tone="glass" />
            {played && <PickBadge game={game} />}
          </span>
          <span className="flex items-center gap-1.5">
            {isFav && <span className="rounded-full bg-sun px-2 py-0.5 text-[10px] font-black text-ink uppercase">Ton équipe</span>}
            <span className="grid size-7 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-white group-hover:text-ink">
              <Icon.ChevronRight className="size-4" />
            </span>
          </span>
        </div>

        <div className="grid flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 pt-3 pb-4">
          <Side team={away} game={game} align="left" fav={away.abbr === fav} />
          <div className="flex flex-col items-center">
            {played ? (
              <p className="font-display text-[40px] leading-none font-black italic whitespace-nowrap tabular-nums text-shadow">
                <span className={away.winner ? 'text-sun' : ''}>{away.score ?? 0}</span>
                <span className="mx-1 text-white/50">-</span>
                <span className={home.winner ? 'text-sun' : ''}>{home.score ?? 0}</span>
              </p>
            ) : (
              <span className="grid size-11 -skew-x-6 place-items-center rounded-xl bg-white/20 font-punch text-xl ring-1 ring-white/40 backdrop-blur">VS</span>
            )}
          </div>
          <Side team={home} game={game} align="right" fav={home.abbr === fav} />
        </div>
      </div>

      {!played && !game.postponed && <PickStrip game={game} />}

      {game.state === 'in' && onLive && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onLive(game)
          }}
          className="relative z-10 flex items-center justify-center gap-2 border-t border-white/15 bg-live/85 px-3 py-2 text-xs font-black tracking-wide text-white uppercase backdrop-blur-sm transition hover:bg-live"
        >
          <Icon.Expand className="size-4" /> Suivre en plein écran
        </button>
      )}

      <div className="pointer-events-none flex min-h-10 items-center gap-1.5 border-t border-white/15 bg-black/25 py-1.5 pr-2 pl-4 text-xs font-semibold text-white/90 backdrop-blur-sm">
        {game.venue?.name && (
          <>
            <Icon.Pin className="size-3.5 shrink-0 text-sun" />
            <span className="min-w-0 truncate">{game.venue.name}</span>
          </>
        )}
        <Channels game={game} className="ml-auto pl-2" />
      </div>
    </article>
  )
}
