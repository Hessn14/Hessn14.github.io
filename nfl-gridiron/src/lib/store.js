/**
 * État utilisateur persistant (localStorage) : pronostics, équipe favorite.
 * Petit store maison + useSyncExternalStore : pas de dépendance.
 */
import { useSyncExternalStore } from 'react'

const KEY = 'gridiron:v1'
const listeners = new Set()

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

let state = { picks: {}, favorite: null, bracket: {}, ...load() }

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* navigation privée, quota… : l'état reste en mémoire */
  }
}

function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  save()
  listeners.forEach((l) => l())
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

// Synchronisation entre onglets.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    state = { picks: {}, favorite: null, bracket: {}, ...load() }
    listeners.forEach((l) => l())
  })
}

/** Le sélecteur doit renvoyer une valeur stable (un champ de l'état, pas un objet neuf). */
export const useStore = (selector) => useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
export const usePicks = () => useStore((s) => s.picks)
export const useFavorite = () => useStore((s) => s.favorite)
export const useBracket = () => useStore((s) => s.bracket)

/* ------------------------------------------------------------- Pronostics */

export const isLocked = (game) => game.state !== 'pre' || new Date(game.date).getTime() <= Date.now()

export function setPick(game, abbr) {
  if (isLocked(game)) return
  setState((s) => {
    const picks = { ...s.picks }
    if (picks[game.id]?.pick === abbr) delete picks[game.id] // re-cliquer annule
    else
      picks[game.id] = {
        pick: abbr,
        away: game.away.abbr,
        home: game.home.abbr,
        date: game.date,
        week: game.week,
        seasontype: game.seasontype,
        result: null,
      }
    return { picks }
  })
}

/** Pile ou face pour tous les matchs à venir sans prono. Renvoie le nombre de choix faits. */
export function coinFlipAll(games) {
  const open = games.filter((g) => !isLocked(g) && !state.picks[g.id])
  if (!open.length) return 0
  setState((s) => {
    const picks = { ...s.picks }
    for (const g of open) {
      const abbr = Math.random() < 0.5 ? g.away.abbr : g.home.abbr
      picks[g.id] = { pick: abbr, away: g.away.abbr, home: g.home.abbr, date: g.date, week: g.week, seasontype: g.seasontype, result: null, random: true }
    }
    return { picks }
  })
  return open.length
}

const winnerOf = (g) => (g.home.score === g.away.score ? null : g.home.score > g.away.score ? g.home.abbr : g.away.abbr)

/**
 * Note les pronos des matchs terminés qui ne l'ont pas encore été.
 * Renvoie les pronos nouvellement résolus : [{ game, result: 'win' | 'loss' | 'tie' }].
 */
export function resolvePicks(events = []) {
  const resolved = []
  for (const g of events) {
    const p = state.picks[g.id]
    if (!p || p.result || g.state !== 'post' || g.home.score == null) continue
    const w = winnerOf(g)
    resolved.push({ game: g, result: w == null ? 'tie' : w === p.pick ? 'win' : 'loss' })
  }
  if (resolved.length) {
    setState((s) => {
      const picks = { ...s.picks }
      for (const r of resolved) picks[r.game.id] = { ...picks[r.game.id], result: r.result }
      return { picks }
    })
  }
  return resolved
}

export const POINTS_PER_WIN = 10

/** Bilan : réussite, points, série en cours, meilleure série. */
export function pickStats(picks) {
  const list = Object.values(picks)
  const decided = list.filter((p) => p.result === 'win' || p.result === 'loss').sort((a, b) => new Date(a.date) - new Date(b.date))
  const wins = decided.filter((p) => p.result === 'win').length
  let best = 0
  let run = 0
  for (const p of decided) {
    run = p.result === 'win' ? run + 1 : 0
    best = Math.max(best, run)
  }
  let streak = 0
  for (let i = decided.length - 1; i >= 0 && decided[i].result === 'win'; i--) streak++
  return {
    wins,
    losses: decided.length - wins,
    pct: decided.length ? wins / decided.length : null,
    points: wins * POINTS_PER_WIN,
    streak,
    best,
    pending: list.filter((p) => !p.result).length,
  }
}

export function resetPicks() {
  setState({ picks: {} })
}

/* --------------------------------------------------------- Équipe favorite */

export function setFavorite(abbr) {
  setState((s) => ({ favorite: s.favorite === abbr ? null : abbr }))
}

export const getFavorite = () => state.favorite
export const getState = () => state

/* ------------------------------------------------- Playoffs prévisionnels */

/** Choix du vainqueur d'un duel du tableau (re-cliquer revient à la projection). */
export function setBracketPick(key, abbr) {
  setState((s) => {
    const bracket = { ...s.bracket }
    if (bracket[key] === abbr) delete bracket[key]
    else bracket[key] = abbr
    return { bracket }
  })
}

export const replaceBracket = (bracket) => setState({ bracket })
