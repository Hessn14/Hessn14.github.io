import { highlightLinks } from '../lib/highlights.js'
import { deep } from '../lib/color.js'
import { StadiumPhoto } from './Stadium.jsx'
import { Icon, TeamLogo } from './ui.jsx'

const Play = (p) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
  </svg>
)

/** Carte « Highlights » d'un match terminé : vidéo ESPN si publiée, sinon recherche YouTube NFL. */
export function HighlightsCard({ game, weekLabel, videos, venue }) {
  const { video, youtube, espn } = highlightLinks(game, weekLabel, videos)
  const main = video?.href ?? youtube
  const { away, home } = game

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 font-punch text-2xl">
        <span className="grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br from-live to-pink text-white shadow-md">
          <Play className="size-4" />
        </span>
        Highlights
      </h3>

      <a
        href={main}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative isolate block aspect-[16/8] overflow-hidden rounded-3xl text-white shadow-xl shadow-ink/15 sm:aspect-[16/7]"
      >
        {video?.thumbnail ? (
          <img src={video.thumbnail} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <>
            <StadiumPhoto venue={venue} kind="interior" colors={[away.color, home.color]} className="absolute inset-0 -z-20 transition duration-700 group-hover:scale-105" />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 opacity-80 mix-blend-multiply"
              style={{ background: `linear-gradient(115deg, ${deep(away.color)} 0 48%, ${deep(home.color)} 52% 100%)` }}
            />
          </>
        )}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        <span className="absolute inset-0 grid place-items-center">
          <span className="relative grid size-20 place-items-center rounded-full bg-white text-live shadow-2xl transition duration-300 group-hover:scale-110 sm:size-24">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-white/40 [animation-duration:2s]" />
            <Play className="relative ml-1 size-9 sm:size-11" />
          </span>
        </span>

        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
          <span className="min-w-0">
            <span className="block font-punch text-2xl leading-none text-shadow sm:text-3xl">
              {video?.headline ?? `${away.short} - ${home.short}`}
            </span>
            <span className="mt-1.5 flex items-center gap-2 text-xs font-bold text-white/85">
              <span className="rounded bg-live px-1.5 py-0.5 text-[10px] font-black text-white uppercase">{video ? 'ESPN' : 'YouTube'}</span>
              {weekLabel}
              {!video && ' · résumé vidéo officiel NFL'}
            </span>
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
            {[away, home].map((t) => (
              <span key={t.abbr} className="grid size-10 place-items-center rounded-xl bg-white shadow-lg">
                <TeamLogo team={t} size={28} />
              </span>
            ))}
          </span>
        </span>
      </a>

      <div className="mt-3 flex flex-wrap gap-2">
        {video && (
          <ExtLink href={youtube} className="bg-live text-white">
            Chercher sur YouTube
          </ExtLink>
        )}
        {espn && (
          <ExtLink href={espn} className="bg-ink text-white">
            Page du match sur ESPN
          </ExtLink>
        )}
      </div>
    </section>
  )
}

function ExtLink({ href, className, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex -skew-x-6 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:-translate-y-0.5 hover:shadow-lg ${className}`}
    >
      <span className="inline-flex skew-x-6 items-center gap-1.5">
        {children} <Icon.ChevronRight className="size-3.5" />
      </span>
    </a>
  )
}
