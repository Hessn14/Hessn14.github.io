import { useEffect, useMemo, useState } from 'react'
import { fetchScoreboard, fetchStandings, fetchSummary } from '../lib/api.js'
import { useAsync } from './useAsync.js'

const hasLive = (events) => events?.some((e) => e.state === 'in')
/** Un match doit commencer dans les 15 min (ou aurait dû commencer) : on surveille. */
const kickoffSoon = (events) => events?.some((e) => e.state === 'pre' && new Date(e.date).getTime() - Date.now() < 15 * 60e3)

/** Matchs d'une semaine (sel = null → semaine en cours). Rafraîchi toutes les 30 s s'il y a du live. */
export function useScoreboard(sel, { enabled = true } = {}) {
  const key = !enabled ? null : sel ? `${sel.year ?? ''}-${sel.seasontype}-${sel.week}` : 'current'
  return useAsync(key, (opts) => fetchScoreboard(sel, opts), {
    pollMs: (d) => (hasLive(d.events) ? 30e3 : kickoffSoon(d.events) ? 60e3 : 0),
  })
}

export function useStandings() {
  return useAsync('standings', (opts) => fetchStandings(opts))
}

export function useGameSummary(game, { pollMs } = {}) {
  return useAsync(game ? `${game.id}:${game.state}` : null, (opts) => fetchSummary(game, opts), {
    pollMs: () => (game?.state === 'in' ? pollMs ?? 30e3 : 0),
  })
}

const nextPre = (events) =>
  (events ?? [])
    .filter((e) => e.state === 'pre' && !e.postponed && new Date(e.date).getTime() > Date.now())
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0] ?? null

/**
 * Prochain coup d'envoi : cherché dans la semaine en cours, sinon dans la
 * semaine suivante du calendrier (ex. lundi soir après le dernier match).
 */
export function useNextKickoff(current) {
  const [following, setFollowing] = useState(null)
  const fromCurrent = useMemo(() => nextPre(current?.events), [current])

  useEffect(() => {
    if (!current || fromCurrent) return
    const idx = current.calendar.findIndex((c) => c.seasontype === current.seasontype && c.week === current.week)
    const nextEntry = current.calendar[idx + 1]
    if (!nextEntry) return
    let alive = true
    fetchScoreboard({ seasontype: nextEntry.seasontype, week: nextEntry.week, year: current.season }).then(
      (d) => alive && setFollowing({ data: d, entry: nextEntry }),
    )
    return () => {
      alive = false
    }
  }, [current, fromCurrent])

  const game = fromCurrent ?? nextPre(following?.data?.events)
  const entry = fromCurrent
    ? current.calendar.find((c) => c.seasontype === current.seasontype && c.week === current.week)
    : following?.entry
  return { game, entry, liveGames: (current?.events ?? []).filter((e) => e.state === 'in') }
}

/**
 * Scoreboards de la phase finale déjà commencée (pour intégrer les vrais résultats
 * au tableau des playoffs). Rien avant le début des playoffs ; jamais en mode démo.
 */
export function usePostseason(current) {
  const [boards, setBoards] = useState([])
  useEffect(() => {
    if (!current || current.source === 'demo') return
    const now = Date.now()
    const entries = current.calendar.filter((e) => e.seasontype === 3 && new Date(e.start).getTime() <= now)
    if (!entries.length) return
    let alive = true
    Promise.all(entries.map((e) => fetchScoreboard({ seasontype: 3, week: e.week, year: current.season }))).then(
      (list) => alive && setBoards(list.filter((b) => b.source !== 'demo')),
    )
    return () => {
      alive = false
    }
  }, [current])
  return boards
}
