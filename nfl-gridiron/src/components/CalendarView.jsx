import { useCallback, useMemo, useState } from 'react'
import { useScoreboard, useNextKickoff } from '../hooks/useNfl.js'
import { dayKey, formatDayLong, formatTime } from '../lib/format.js'
import { CountdownHero } from './Countdown.jsx'
import WeekSelector from './WeekSelector.jsx'
import GameCard from './GameCard.jsx'
import GameDetail from './GameDetail.jsx'
import LiveMode from './LiveMode.jsx'
import { SourceNotice, Skeleton, EmptyState, Channels, TeamLogo, Icon } from './ui.jsx'
import { MyPicks } from './Picks.jsx'
import { usePickResults } from '../hooks/useFun.js'
import { useFavorite } from '../lib/store.js'
import { weekBroadcasts, CHANNELS } from '../lib/broadcasts.js'
import { TEAMS, logoUrl } from '../lib/teams.js'

/** Sélection par défaut : semaine en cours (ou Week 1 hors saison). */
function defaultSelection(current) {
  const st = Number(current.seasontype)
  if (st === 2 || st === 3) return { seasontype: st, week: current.week, year: current.season }
  const first = current.calendar.find((e) => e.seasontype === 2)
  return first ? { seasontype: 2, week: first.week, year: current.season } : null
}

function groupByDay(events) {
  const groups = []
  for (const e of events) {
    const k = dayKey(e.date)
    const last = groups[groups.length - 1]
    if (last?.key === k) last.events.push(e)
    else groups.push({ key: k, label: formatDayLong(e.date), events: [e] })
  }
  return groups
}

const DAY_COLORS = [
  'bg-gradient-to-r from-electric to-violet shadow-electric/30',
  'bg-gradient-to-r from-coral to-pink shadow-coral/30',
  'bg-gradient-to-r from-violet to-pink shadow-violet/30',
  'bg-gradient-to-r from-cyan to-electric shadow-cyan/30',
]

/** `current` (semaine en cours) est chargé une seule fois dans App et partagé. */
export default function CalendarView({ current }) {
  const [picked, setPicked] = useState(null)
  const [openGame, setOpenGame] = useState(null)
  const [liveId, setLiveId] = useState(null)

  const sel = picked ?? (current.data ? defaultSelection(current.data) : null)
  // Semaine en cours : on réutilise directement `current` (une seule source, même rafraîchissement).
  const isCurrentSel = Boolean(sel && current.data && sel.seasontype === current.data.seasontype && sel.week === current.data.week)
  const other = useScoreboard(sel, { enabled: Boolean(sel) && !isCurrentSel })
  const week = isCurrentSel ? current : other
  const next = useNextKickoff(current.data)
  usePickResults(week.data?.events)
  const fav = useFavorite()
  const favGame = fav ? (current.data?.events ?? []).find((e) => (e.away.abbr === fav || e.home.abbr === fav) && e.state !== 'post') : null

  const calendar = current.data?.calendar ?? []
  const currentKey = current.data && `${current.data.seasontype}-${current.data.week}`
  const selectedKey = sel && `${sel.seasontype}-${sel.week}`

  const groups = useMemo(() => groupByDay(week.data?.events ?? []), [week.data])
  const entry = calendar.find((e) => e.key === selectedKey)
  const program = sel ? weekBroadcasts(sel.year ?? current.data?.season, sel.seasontype, sel.week) : null
  const byes = program?.byes?.length ? program.byes : week.data?.byes ?? []
  const redzoneDay = program?.redzone ? dayKey(program.redzone.kickoff) : null

  const allEvents = [...(week.data?.events ?? []), ...(current.data?.events ?? [])]
  const liveGame = liveId ? allEvents.find((g) => g.id === liveId) : null
  const openLive = useCallback((g) => setLiveId(g.id), [])
  const closeLive = useCallback(() => setLiveId(null), [])
  // Le match ouvert est toujours relu dans les données fraîches (score live).
  const liveOpenGame = openGame && ([...(week.data?.events ?? []), ...(current.data?.events ?? [])].find((g) => g.id === openGame.id) ?? openGame)

  const { refresh: refreshCurrent } = current
  const { refresh: refreshWeek } = week
  const refreshAll = useCallback(() => {
    refreshCurrent()
    refreshWeek()
  }, [refreshCurrent, refreshWeek])

  const onKickoff = useCallback(() => setTimeout(refreshAll, 5000), [refreshAll])

  return (
    <>
      <CountdownHero next={next} favGame={favGame} favorite={fav} loading={current.loading} onOpen={setOpenGame} onKickoff={onKickoff} />

      {calendar.length > 0 ? (
        <WeekSelector
          calendar={calendar}
          selectedKey={selectedKey}
          currentKey={currentKey}
          onSelect={(e) => setPicked({ seasontype: e.seasontype, week: e.week, year: current.data?.season })}
        />
      ) : (
        <Skeleton className="mb-6 h-24" />
      )}

      <SourceNotice data={week.data ?? current.data} onRetry={refreshAll} />

      {week.data && <MyPicks games={week.data.events} />}

      {week.loading && !week.data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-52 rounded-3xl" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState title="Aucun match cette semaine">Choisissez une autre semaine dans le sélecteur.</EmptyState>
      ) : (
        <div className="space-y-9">
          {groups.map((g, gi) => (
            <section key={g.key} aria-labelledby={`day-${g.key}`}>
              <h2 id={`day-${g.key}`} className="mb-3.5 flex items-center gap-3">
                <span className={`-skew-x-6 rounded-lg px-3 py-1 font-punch text-lg text-white shadow-md ${DAY_COLORS[gi % DAY_COLORS.length]}`}>
                  <span className="inline-block skew-x-6">{g.label}</span>
                </span>
                <span className="h-0.5 flex-1 rounded-full bg-gradient-to-r from-line to-transparent" />
                <span className="text-xs font-bold text-muted">
                  {g.events.length} match{g.events.length > 1 ? 's' : ''}
                </span>
              </h2>
              {g.key === redzoneDay && <RedZoneBanner redzone={program.redzone} />}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.events.map((game, i) => (
                  <GameCard key={game.id} game={game} onOpen={setOpenGame} onLive={openLive} index={i} />
                ))}
              </div>
            </section>
          ))}
          {byes.length > 0 && <ByeWeek byes={byes} />}
        </div>
      )}

      {liveOpenGame && (
        <GameDetail
          game={liveOpenGame}
          weekLabel={calendar.find((e) => e.seasontype === liveOpenGame.seasontype && e.week === liveOpenGame.week)?.label ?? entry?.label}
          onClose={() => setOpenGame(null)}
          onLive={openLive}
        />
      )}

      {liveGame && (
        <LiveMode
          game={liveGame}
          weekLabel={calendar.find((e) => e.seasontype === liveGame.seasontype && e.week === liveGame.week)?.label}
          onRefresh={refreshAll}
          onClose={closeLive}
        />
      )}
    </>
  )
}

/** Multiplex RedZone du dimanche (si présent dans le programme de la semaine). */
function RedZoneBanner({ redzone }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-[#03112a] px-4 py-3 text-white shadow-lg shadow-ink/10">
      <img src={CHANNELS.redzone.logo} alt="NFL RedZone" className="h-8 w-auto rounded-md" />
      <span className="min-w-0 flex-1 text-sm font-semibold text-white/85">
        Multiplex avec toutes les affiches · <span className="font-black text-white">{formatTime(redzone.kickoff)}</span>
      </span>
      <Channels list={redzone.channels.map((c) => CHANNELS[c]).filter(Boolean)} size="md" />
    </div>
  )
}

/** Équipes au repos cette semaine. */
function ByeWeek({ byes }) {
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl bg-white px-5 py-4 shadow-sm ring-1 ring-line">
      <h2 className="font-punch text-2xl leading-none">
        Bye week
        <span className="block text-xs font-bold tracking-wide text-electric normal-case not-italic">Équipes au repos</span>
      </h2>
      <ul className="flex flex-wrap gap-2">
        {byes.map((abbr) => {
          const m = TEAMS[abbr]
          if (!m) return null
          return (
            <li key={abbr} className="flex items-center gap-2 rounded-xl bg-paper px-2.5 py-1.5 text-sm font-bold">
              <TeamLogo team={{ abbr, logo: logoUrl(abbr), color: `#${m.color}` }} size={26} />
              {m.short}
            </li>
          )
        })}
      </ul>
      <Icon.Calendar className="ml-auto hidden size-5 text-muted sm:block" />
    </section>
  )
}
