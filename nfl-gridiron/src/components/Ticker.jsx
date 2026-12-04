import { formatDayShort, formatTime } from '../lib/format.js'
import { Icon } from './ui.jsx'

/** Bandeau défilant des matchs de la semaine en cours : live d'abord, puis finals, puis à venir. */
export default function Ticker({ events, favorite }) {
  if (!events?.length) return <div className="h-9 bg-ink" />

  const order = { in: 0, post: 1, pre: 2 }
  const isFav = (g) => favorite && (g.away.abbr === favorite || g.home.abbr === favorite)
  const items = [...events].sort((a, b) => isFav(b) - isFav(a) || order[a.state] - order[b.state] || new Date(a.date) - new Date(b.date))
  const live = items.filter((e) => e.state === 'in').length

  const row = items.map((g) => {
    const played = g.state !== 'pre'
    const aWin = g.state === 'post' && g.away.score > g.home.score
    const hWin = g.state === 'post' && g.home.score > g.away.score
    return (
      <li key={g.id} className={`flex items-center gap-2 px-4 text-[13px] whitespace-nowrap ${isFav(g) ? 'bg-white/10' : ''}`}>
        {isFav(g) && <Icon.Star className="size-3.5 text-sun" />}
        <span
          className={`rounded px-1.5 py-px text-[10px] font-black tracking-wide uppercase ${
            g.state === 'in' ? 'bg-live text-white' : g.state === 'post' ? 'bg-white/15 text-white/80' : 'bg-cyan/20 text-cyan'
          }`}
        >
          {g.state === 'in' ? g.detail || 'Live' : g.state === 'post' ? 'Final' : `${formatDayShort(g.date).split(' ')[0]} ${formatTime(g.date)}`}
        </span>
        <span className="flex items-center gap-1.5 font-semibold tabular-nums">
          <span className="size-2 rounded-full" style={{ background: g.away.color }} />
          <span className={aWin ? 'text-white' : 'text-white/75'}>{g.away.abbr}</span>
          {played && <span className={`font-black ${aWin ? 'text-sun' : 'text-white'}`}>{g.away.score}</span>}
          <span className="text-white/35">{played ? '–' : '@'}</span>
          {played && <span className={`font-black ${hWin ? 'text-sun' : 'text-white'}`}>{g.home.score}</span>}
          <span className={hWin ? 'text-white' : 'text-white/75'}>{g.home.abbr}</span>
          <span className="size-2 rounded-full" style={{ background: g.home.color }} />
        </span>
        <span aria-hidden className="ml-2 text-white/20">/</span>
      </li>
    )
  })

  return (
    <div className="relative flex h-9 items-center overflow-hidden bg-ink text-white" aria-label="Scores de la semaine">
      <div className="relative z-10 flex h-full shrink-0 items-center gap-1.5 bg-gradient-to-r from-coral to-pink px-3 font-punch text-sm [clip-path:polygon(0_0,100%_0,calc(100%-10px)_100%,0_100%)] pr-5">
        {live > 0 ? (
          <>
            <span className="size-1.5 animate-pulse rounded-full bg-white" /> {live} en direct
          </>
        ) : (
          'Cette semaine'
        )}
      </div>
      <div className="group relative flex-1 overflow-hidden">
        <ul
          className="flex w-max animate-ticker group-hover:[animation-play-state:paused]"
          style={{ '--ticker-duration': `${Math.max(30, items.length * 5)}s` }}
        >
          {row}
          {row.map((el) => (
            <el.type {...el.props} key={`${el.key}-dup`} aria-hidden="true" />
          ))}
        </ul>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-ink" />
      </div>
    </div>
  )
}
