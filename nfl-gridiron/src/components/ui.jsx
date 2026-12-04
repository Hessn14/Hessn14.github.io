import { useState } from 'react'
import { formatTime } from '../lib/format.js'
import { channelsFor } from '../lib/broadcasts.js'

/* ------------------------------------------------------------------ Icônes */

const Svg = ({ children, className = 'size-4', ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...p}>
    {children}
  </svg>
)
export const Icon = {
  Calendar: (p) => (
    <Svg {...p}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  ),
  Trophy: (p) => (
    <Svg {...p}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4" />
    </Svg>
  ),
  Stadium: (p) => (
    <Svg {...p}>
      <ellipse cx="12" cy="8" rx="9" ry="3.5" />
      <path d="M3 8v8c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5V8" />
      <path d="M8 19.3v-4M16 19.3v-4" />
    </Svg>
  ),
  Clock: (p) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  ),
  Flag: (p) => (
    <Svg {...p}>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </Svg>
  ),
  Star: (p) => (
    <Svg {...p}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" fill="currentColor" />
    </Svg>
  ),
  Eye: (p) => (
    <Svg {...p}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  ),
  ChevronLeft: (p) => (
    <Svg {...p}>
      <path d="m15 18-6-6 6-6" />
    </Svg>
  ),
  ChevronRight: (p) => (
    <Svg {...p}>
      <path d="m9 18 6-6-6-6" />
    </Svg>
  ),
  Close: (p) => (
    <Svg {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  ),
  Refresh: (p) => (
    <Svg {...p}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />
    </Svg>
  ),
  Pin: (p) => (
    <Svg {...p}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </Svg>
  ),
  Bolt: (p) => (
    <Svg {...p}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="currentColor" />
    </Svg>
  ),
  Tv: (p) => (
    <Svg {...p}>
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <path d="m8 2 4 4 4-4M8 21h8" />
    </Svg>
  ),
  Bars: (p) => (
    <Svg {...p}>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    </Svg>
  ),
  Users: (p) => (
    <Svg {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.6 3 5.2" />
    </Svg>
  ),
  Cross: (p) => (
    <Svg {...p}>
      <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z" fill="currentColor" stroke="none" />
    </Svg>
  ),
  Expand: (p) => (
    <Svg {...p}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </Svg>
  ),
  Shrink: (p) => (
    <Svg {...p}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </Svg>
  ),
  Ball: (p) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={p.className}>
      <ellipse cx="12" cy="12" rx="10" ry="6.2" fill="#8a4a1f" />
      <path d="M7 12h10M9.5 10.5v3M12 10.3v3.4M14.5 10.5v3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  Bracket: (p) => (
    <Svg {...p}>
      <path d="M3 5h5v5H3M3 14h5v5H3M8 7.5h3v9H8M11 12h4M16 9h5v6h-5z" />
    </Svg>
  ),
  Check: (p) => (
    <Svg {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  ),
  Flame: (p) => (
    <Svg {...p}>
      <path d="M12 22c4 0 7-2.8 7-6.8 0-3.6-2.4-5.6-3.6-8.7-.3 2-1.3 3.3-2.6 3.9C13 6.6 11.4 4 8.8 2c.3 3.3-1 5.4-2.4 7.3C5.3 10.9 5 12.4 5 15.2 5 19.2 8 22 12 22Z" fill="currentColor" />
    </Svg>
  ),
  Coin: (p) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.7-2.5 2.2-2.5 1-2.5 2.3 1.1 2 2.5 2 2.5-.8 2.5-2" />
    </Svg>
  ),
  Target: (p) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </Svg>
  ),
  Alert: (p) => (
    <Svg {...p}>
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17h.01" />
    </Svg>
  ),
}

/* ----------------------------------------------------------- Logos & avatars */

export function TeamLogo({ team, size = 40, className = '' }) {
  const [failed, setFailed] = useState(false)
  if (!team) return null
  const style = { width: size, height: size }
  if (failed || !team.logo) {
    return (
      <span
        style={{ ...style, background: team.color, fontSize: size * 0.32 }}
        className={`inline-grid shrink-0 place-items-center rounded-full font-display font-bold text-white ${className}`}
        aria-hidden="true"
      >
        {team.abbr}
      </span>
    )
  }
  return (
    <img
      src={team.logo}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={style}
      className={`shrink-0 object-contain ${className}`}
    />
  )
}

export function Avatar({ src, name, color = '#1f5bff', size = 56, className = '' }) {
  const [failed, setFailed] = useState(false)
  const initials = (name ?? '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
  const style = { width: size, height: size }
  if (!src || failed) {
    return (
      <span
        style={{ ...style, background: `linear-gradient(135deg, ${color}, ${color}cc)`, fontSize: size * 0.36 }}
        className={`inline-grid shrink-0 place-items-center rounded-full font-display font-bold text-white ${className}`}
        aria-hidden="true"
      >
        {initials}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      style={{ ...style, background: `${color}22` }}
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover object-top ${className}`}
    />
  )
}

/* --------------------------------------------------------------- Statut */

/**
 * Badge de statut. tone="solid" sur fond clair, tone="glass" sur photo / couleurs d'équipe.
 */
export function StatusBadge({ game, tone = 'solid', className = '' }) {
  const glass = tone === 'glass'
  const base = `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums whitespace-nowrap ${className}`
  if (game.postponed) return <span className={`${base} bg-amber text-ink`}>Reporté</span>
  if (game.state === 'in') {
    return (
      <span className={`${base} bg-live text-white shadow-md shadow-live/40`}>
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
          <span className="relative inline-flex size-1.5 rounded-full bg-white" />
        </span>
        LIVE{game.detail ? ` · ${game.detail}` : ''}
      </span>
    )
  }
  if (game.state === 'post') {
    const ot = /OT/i.test(game.detail) ? ' · Prol.' : ''
    return <span className={`${base} ${glass ? 'bg-white text-ink' : 'bg-ink text-white'}`}>Final{ot}</span>
  }
  return (
    <span className={`${base} ${glass ? 'bg-black/35 text-white ring-1 ring-white/30 backdrop-blur' : 'bg-electric-soft text-electric'}`}>
      {formatTime(game.date)}
    </span>
  )
}

/* ------------------------------------------------------- Bannière source */

export function SourceNotice({ data, onRetry }) {
  if (!data || data.source === 'espn') return null
  const demo = data.source === 'demo'
  return (
    <div
      role="status"
      className={`mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3 text-sm ${
        demo ? 'bg-amber-soft text-amber-900' : 'bg-electric-soft text-electric'
      }`}
    >
      <Icon.Alert className="size-4 shrink-0" />
      <p className="min-w-0 flex-1" title={data.error}>
        {demo ? (
          <>
            <strong className="font-semibold">Mode démo</strong> — API ESPN injoignable, données fictives affichées.
            {data.error && <span className="ml-1 hidden opacity-70 sm:inline">({data.error})</span>}
          </>
        ) : (
          <>
            <strong className="font-semibold">Source de secours :</strong> BALLDONTLIE (ESPN indisponible).
          </>
        )}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 font-semibold transition hover:bg-white"
        >
          <Icon.Refresh className="size-3.5" /> Réessayer
        </button>
      )}
    </div>
  )
}

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-line/70 ${className}`} />

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <p className="font-display text-2xl font-bold">{title}</p>
      {children && <p className="mt-1 text-sm text-muted">{children}</p>}
    </div>
  )
}

/* ------------------------------------------------------- Chaînes TV */

const TALL = new Set(['Gratuit sur DAZN', 'NFL Game Pass', 'DAZN', 'NFL RedZone'])
const CH_SIZE = {
  sm: { wide: 'h-[18px]', tall: 'h-7' },
  md: { wide: 'h-6', tall: 'h-10' },
  lg: { wide: 'h-7', tall: 'h-11' },
}

/** Logos des diffuseurs (France) d'un match ; NFL Game Pass si aucune chaîne. */
export function Channels({ game, list, size = 'sm', className = '' }) {
  const channels = list ?? channelsFor(game).channels
  return (
    <span className={`flex shrink-0 items-center gap-1 ${className}`}>
      {channels.map((c) => (
        <img
          key={c.name}
          src={c.logo}
          alt={c.name}
          title={c.name}
          className={`w-auto rounded-[5px] bg-[#03112a] shadow-sm ring-1 ring-white/15 ${TALL.has(c.name) ? CH_SIZE[size].tall : CH_SIZE[size].wide}`}
        />
      ))}
    </span>
  )
}
