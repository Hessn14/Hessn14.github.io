import { useId, useState } from 'react'
import { Icon } from './ui.jsx'

/**
 * Illustration de stade aux couleurs des deux équipes.
 * Toujours dessinée sous la photo : elle sert de fond pendant le chargement
 * et de repli si la photo est indisponible (mode démo, image bloquée…).
 */
export function StadiumArt({ a = '#2457ff', b = '#8b3dff', className = '' }) {
  const id = useId().replace(/:/g, '')
  // Bandes de tonte : trapèzes entre deux lignes de yards en perspective.
  const top = [150, 490]
  const bottom = [20, 620]
  const at = (t, y) => (y === 'top' ? top[0] + (top[1] - top[0]) * t : bottom[0] + (bottom[1] - bottom[0]) * t)
  const n = 12
  const stripes = Array.from({ length: n }, (_, i) => {
    const t0 = i / n
    const t1 = (i + 1) / n
    const fill = i === 0 ? a : i === n - 1 ? b : i % 2 ? '#22a35c' : '#1c934f'
    return <polygon key={i} points={`${at(t0, 'top')},200 ${at(t1, 'top')},200 ${at(t1, 'bot')},340 ${at(t0, 'bot')},340`} fill={fill} />
  })
  return (
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={`glow${id}`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#sky${id})`} />
      <rect width="640" height="360" fill="#000" opacity="0.18" />
      {[70, 570].map((x) => (
        <g key={x}>
          <circle cx={x} cy="58" r="120" fill={`url(#glow${id})`} opacity="0.45" />
          <rect x={x - 3} y="60" width="6" height="120" fill="#0a1030" opacity="0.55" />
          <rect x={x - 22} y="44" width="44" height="18" rx="3" fill="#fff" opacity="0.9" />
        </g>
      ))}
      <ellipse cx="320" cy="270" rx="360" ry="140" fill="#0a1030" opacity="0.55" />
      <ellipse cx="320" cy="262" rx="330" ry="118" fill="#0a1030" opacity="0.35" />
      {[110, 98, 86].map((ry, i) => (
        <ellipse key={ry} cx="320" cy="262" rx={318 - i * 12} ry={ry} fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="2" />
      ))}
      {stripes}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <line key={i} x1={at(i / n, 'top')} y1="200" x2={at(i / n, 'bot')} y2="340" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      ))}
      <ellipse cx="320" cy="262" rx="34" ry="14" fill="#fff" opacity="0.3" />
    </svg>
  )
}

/**
 * Photo ESPN du stade (vue extérieure ou intérieure), en fondu par-dessus l'illustration.
 */
export function StadiumPhoto({ venue, kind = 'exterior', colors = [], className = '', alt = '' }) {
  const src = venue?.photos?.[kind] ?? null
  const [failed, setFailed] = useState(null)
  const [loaded, setLoaded] = useState(null)
  const ok = src && failed !== src
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <StadiumArt a={colors[0]} b={colors[1]} className="absolute inset-0 size-full" />
      {ok && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${loaded === src ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}

/** Section « Le stade » de la fiche match : photos extérieure + intérieure et repères. */
export function StadiumGallery({ venue, home, away }) {
  const colors = [away.color, home.color]
  const hasPhotos = Boolean(venue.photos?.exterior || venue.photos?.interior)
  // Sans photo (mode démo, stade inconnu) : une seule illustration, clairement libellée.
  const shots = hasPhotos
    ? [
        { kind: 'exterior', label: 'Extérieur' },
        { kind: 'interior', label: 'Intérieur' },
      ]
    : [{ kind: 'exterior', label: 'Illustration · photo indisponible', wide: true }]
  const facts = [
    venue.indoor != null && (venue.indoor ? 'Stade couvert' : 'Plein air'),
    venue.grass != null && (venue.grass ? 'Gazon naturel' : 'Pelouse synthétique'),
    `Domicile : ${home.short}`,
  ].filter(Boolean)

  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="flex items-center gap-2 font-punch text-2xl">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan to-electric text-white">
            <Icon.Stadium className="size-4" />
          </span>
          Le stade
        </h3>
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
        {shots.map((s) => (
          <figure key={s.kind} className={`relative shrink-0 snap-center ${s.wide ? 'w-full sm:col-span-2' : 'w-[84%] sm:w-auto'}`}>
            <StadiumPhoto
              venue={venue}
              kind={s.kind}
              colors={colors}
              alt={s.wide ? '' : `${venue.name} — vue ${s.label.toLowerCase()}`}
              className={`rounded-3xl shadow-lg shadow-ink/10 ring-1 ring-black/5 ${s.wide ? 'aspect-[21/9]' : 'aspect-video'}`}
            />
            <figcaption className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
              {s.label}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="font-punch text-3xl leading-none">{venue.name || 'Stade'}</p>
        {venue.city && (
          <p className="flex items-center gap-1 text-sm font-medium text-muted">
            <Icon.Pin className="size-4 text-coral" />
            {venue.city}
          </p>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {facts.map((f, i) => (
          <li
            key={f}
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              ['bg-electric-soft text-electric', 'bg-win-soft text-win', 'bg-coral-soft text-coral'][i % 3]
            }`}
          >
            {f}
          </li>
        ))}
      </ul>
    </section>
  )
}
