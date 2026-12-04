/**
 * Couche d'accès aux données.
 * Ordre de priorité : ESPN (live) → BALLDONTLIE (si clé) → jeu de démo.
 * Chaque réponse porte `source` ('espn' | 'balldontlie' | 'demo') et, en cas
 * de repli, `error` (message lisible) pour l'afficher dans l'interface.
 */
import { normalizeScoreboard, normalizeSummary, normalizeStandings, normalizeBdlGames } from './normalize.js'
import { demoScoreboard, demoSummary, demoStandings, demoCalendar, demoSeasonYear } from './fallback.js'

const env = import.meta.env ?? {}
const DEV = Boolean(env.DEV)
const FORCE_DEMO = String(env.VITE_FORCE_DEMO ?? '') === 'true'

/**
 * Bases d'URL ESPN, essayées dans l'ordre :
 * 1. le proxy du site (/api/espn-…) : Vite en local, règles de réécriture sur Vercel / Netlify
 *    (vercel.json, netlify.toml) → aucun problème de CORS ;
 * 2. l'appel direct à ESPN (hébergement sans proxy, ex. GitHub Pages).
 * La première base qui répond est mémorisée pour la suite.
 */
const BASES = {
  site: env.VITE_ESPN_SITE_BASE ? [env.VITE_ESPN_SITE_BASE] : DEV ? ['/api/espn-site'] : ['/api/espn-site', 'https://site.api.espn.com'],
  cdn: env.VITE_ESPN_CDN_BASE ? [env.VITE_ESPN_CDN_BASE] : DEV ? ['/api/espn-cdn'] : ['/api/espn-cdn', 'https://cdn.espn.com'],
}
const working = {}

async function espnGet(kind, path) {
  const list = working[kind] ? [working[kind], ...BASES[kind].filter((b) => b !== working[kind])] : BASES[kind]
  let last
  for (const base of list) {
    try {
      const data = await getJSON(`${base}${path}`)
      working[kind] = base
      return data
    } catch (err) {
      last = err
    }
  }
  throw last
}
// eslint-disable-next-line no-undef
const BDL_ENABLED = typeof __BDL_ENABLED__ !== 'undefined' && __BDL_ENABLED__ === true

const TIMEOUT_MS = 9000

export class ApiError extends Error {
  constructor(kind, message, status) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

async function getJSON(url, headers = {}) {
  if (FORCE_DEMO) throw new ApiError('forced', 'Mode démo forcé (VITE_FORCE_DEMO)')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json', ...headers } })
    if (!res.ok) throw new ApiError('http', `Le serveur a répondu ${res.status}`, res.status)
    try {
      return await res.json()
    } catch {
      throw new ApiError('parse', 'Réponse illisible (JSON invalide)')
    }
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (ctrl.signal.aborted) throw new ApiError('timeout', "Délai d'attente dépassé")
    throw new ApiError('network', 'Réseau indisponible ou requête bloquée (CORS)')
  } finally {
    clearTimeout(timer)
  }
}

/* --------------------------------------------------------------------- Cache */

const cache = new Map()

/** Mémoïse une promesse ; la durée de vie dépend du résultat (live = court). */
function cached(key, loader, ttlFor, force = false) {
  const hit = cache.get(key)
  if (!force && hit && Date.now() < hit.expires) return hit.promise
  const entry = { expires: Infinity, promise: null }
  entry.promise = loader().then(
    (value) => {
      entry.expires = Date.now() + ttlFor(value)
      return value
    },
    (err) => {
      cache.delete(key)
      throw err
    },
  )
  cache.set(key, entry)
  return entry.promise
}

const scoreboardTtl = (data) => {
  if (data.source === 'demo') return 30e3
  if (data.events.some((e) => e.state === 'in')) return 20e3
  const soon = data.events.some((e) => e.state === 'pre' && new Date(e.date) - Date.now() < 3600e3)
  return soon ? 60e3 : 5 * 60e3
}

/* ------------------------------------------------------------- Scoreboard */

/**
 * @param {{seasontype?: number, week?: number, year?: number}} [sel] – vide = semaine en cours
 */
export function fetchScoreboard(sel, { force = false } = {}) {
  const key = sel?.week ? sbKey(sel) : 'sb:current'
  const loader = sel?.week
    ? () => loadScoreboard(sel)
    : () =>
        loadScoreboard(null).then((d) => {
          // La semaine en cours est aussi mise en cache sous sa clé explicite.
          cache.set(sbKey({ year: d.season, seasontype: d.seasontype, week: d.week }), {
            expires: Date.now() + scoreboardTtl(d),
            promise: Promise.resolve(d),
          })
          return d
        })
  return cached(key, loader, scoreboardTtl, force)
}

const sbKey = (s) => `sb:${s.year ?? ''}:${s.seasontype}:${s.week}`

async function loadScoreboard(sel) {
  const qs = new URLSearchParams()
  if (sel?.seasontype) qs.set('seasontype', sel.seasontype)
  if (sel?.week) qs.set('week', sel.week)
  if (sel?.year) qs.set('dates', sel.year)

  try {
    const raw = await espnGet('site', `/apis/site/v2/sports/football/nfl/scoreboard?${qs}`)
    const data = normalizeScoreboard(raw, sel)
    if (!data.calendar.length) data.calendar = demoCalendar(data.season ?? demoSeasonYear())
    return { ...data, source: 'espn' }
  } catch (espnErr) {
    if (BDL_ENABLED && sel?.week) {
      try {
        const year = sel.year ?? demoSeasonYear()
        const p = new URLSearchParams({ 'seasons[]': year, 'weeks[]': sel.week, per_page: 100 })
        if (sel.seasontype === 3) p.set('postseason', 'true')
        const raw = await getJSON(`/api/bdl/nfl/v1/games?${p}`)
        const data = normalizeBdlGames(raw, { ...sel, year })
        if (data.events.length) return { ...data, calendar: demoCalendar(year), source: 'balldontlie', error: espnErr.message }
      } catch {
        /* on passe au mode démo */
      }
    }
    return { ...demoScoreboard(sel ?? {}), source: 'demo', error: espnErr.message }
  }
}

/* ---------------------------------------------------------------- Résumé */

export function fetchSummary(game, { force = false } = {}) {
  const live = game.state === 'in'
  return cached(
    `sum:${game.id}`,
    () => loadSummary(game),
    (d) => (d.source === 'demo' ? 30e3 : live ? 20e3 : 10 * 60e3),
    force,
  )
}

async function loadSummary(game) {
  if (/^(demo|bdl)-/.test(game.id)) return { ...demoSummary(game), source: 'demo' }
  try {
    const raw = await espnGet('site', `/apis/site/v2/sports/football/nfl/summary?event=${encodeURIComponent(game.id)}`)
    return { ...normalizeSummary(raw), source: 'espn' }
  } catch (err) {
    // Pas de stats inventées pour un vrai match : on garde les leaders du scoreboard.
    return {
      event: game,
      boxPlayers: [],
      leaders: [
        { abbr: game.away.abbr, categories: game.away.leaders },
        { abbr: game.home.abbr, categories: game.home.leaders },
      ],
      source: 'scoreboard',
      error: err.message,
    }
  }
}

/* ------------------------------------------------------------- Classement */

export function fetchStandings({ force = false } = {}) {
  return cached('standings', loadStandings, (d) => (d.source === 'demo' ? 30e3 : 10 * 60e3), force)
}

async function loadStandings() {
  let lastErr
  const attempts = [
    ['site', '/apis/v2/sports/football/nfl/standings'],
    ['cdn', '/core/nfl/standings?xhr=1'],
  ]
  for (const [kind, path] of attempts) {
    try {
      const raw = await espnGet(kind, path)
      return { ...normalizeStandings(raw), season: raw?.season?.year ?? raw?.seasons?.[0]?.year, source: 'espn' }
    } catch (err) {
      lastErr = err
    }
  }
  return { ...demoStandings(), source: 'demo', error: lastErr?.message }
}
