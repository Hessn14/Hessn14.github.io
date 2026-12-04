/**
 * Normalisation : transforme les réponses brutes (ESPN, BALLDONTLIE) en un
 * modèle unique et stable, consommé par toute l'interface.
 *
 * Game        { id, date, week, seasontype, state: 'pre'|'in'|'post', detail,
 *               clock, period, postponed, venue: Venue, home: Team, away: Team }
 * Venue       { id, name, city, indoor, grass, photos: { exterior, interior } }
 * Team        { abbr, name, short, logo, color, alt, score, record, winner, leaders: LeaderCat[] }
 * LeaderCat   { kind: 'passing'|'rushing'|'receiving'|..., label, players: Leader[] }
 * Leader      { name, headshot, position, jersey, value, numeric }
 * WeekEntry   { key, seasontype, week, label, short, start, end }
 */
import { TEAMS, CONFERENCES, DIVISIONS, canonicalAbbr, logoUrl } from './teams.js'

const hex = (c, fallback = '1f2937') => `#${String(c || fallback).replace('#', '')}`
const num = (v) => {
  if (v == null || v === '') return null
  const n = Number(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

/* ----------------------------------------------------------------- Semaines */

const POST_LABELS = [
  { re: /wild/i, label: 'Wild Card', short: 'WC' },
  { re: /div/i, label: 'Tour de division', short: 'DIV' },
  { re: /conf/i, label: 'Finales de conférence', short: 'CONF' },
  { re: /super/i, label: 'Super Bowl', short: 'SB' },
]

export function makeWeekEntry(seasontype, week, rawLabel, start, end) {
  let label = `Week ${week}`
  let short = String(week)
  if (seasontype === 3) {
    const m = POST_LABELS.find((p) => p.re.test(rawLabel ?? ''))
    label = m?.label ?? rawLabel ?? `Playoffs ${week}`
    short = m?.short ?? `P${week}`
  }
  return { key: `${seasontype}-${week}`, seasontype, week, label, short, start, end }
}

export function normalizeCalendar(raw) {
  const blocks = raw?.leagues?.[0]?.calendar ?? []
  const out = []
  for (const block of blocks) {
    const st = Number(block?.value)
    if (st !== 2 && st !== 3) continue // ni présaison, ni intersaison
    for (const e of block.entries ?? []) {
      if (/pro\s*bowl/i.test(e?.label ?? '')) continue
      out.push(makeWeekEntry(st, Number(e.value), e.label, e.startDate, e.endDate))
    }
  }
  return out
}

/* ------------------------------------------------------------------ Leaders */

const LEADER_KIND = (name = '') => {
  const n = name.toLowerCase()
  if (n.startsWith('passing')) return 'passing'
  if (n.startsWith('rushing')) return 'rushing'
  if (n.startsWith('receiving')) return 'receiving'
  if (n.includes('sack')) return 'sacks'
  if (n.includes('tackle')) return 'tackles'
  if (n.includes('interception')) return 'interceptions'
  return null
}

export const KIND_LABEL = {
  passing: 'Passes',
  rushing: 'Course',
  receiving: 'Réception',
  sacks: 'Sacks',
  tackles: 'Plaquages',
  interceptions: 'Interceptions',
}

function normalizeAthlete(a = {}) {
  return {
    id: a.id ? String(a.id) : undefined,
    name: a.displayName ?? a.fullName ?? a.shortName ?? 'Joueur',
    shortName: a.shortName ?? a.displayName,
    headshot: typeof a.headshot === 'string' ? a.headshot : a.headshot?.href,
    position: a.position?.abbreviation ?? a.position?.name ?? '',
    jersey: a.jersey ?? '',
  }
}

export function normalizeLeaderCategory(cat) {
  const kind = LEADER_KIND(cat?.name)
  if (!kind) return null
  const players = (cat.leaders ?? []).map((l) => ({
    ...normalizeAthlete(l.athlete),
    value: l.displayValue ?? '',
    numeric: num(l.value) ?? 0,
  }))
  if (!players.length) return null
  return { kind, label: KIND_LABEL[kind], players }
}

/* -------------------------------------------------------------------- Matchs */

function normalizeCompetitor(c = {}) {
  const t = c.team ?? {}
  const abbr = canonicalAbbr(t.abbreviation)
  const meta = TEAMS[abbr]
  const records = Array.isArray(c.records) ? c.records : Array.isArray(c.record) ? c.record : []
  const rec = records.find((r) => r.type === 'total' || r.name === 'overall') ?? records[0]
  const record = rec?.summary ?? rec?.displayValue ?? ''
  return {
    id: t.id ? String(t.id) : abbr,
    abbr,
    name: meta?.name ?? t.displayName ?? abbr,
    short: meta?.short ?? t.shortDisplayName ?? t.name ?? abbr,
    logo: t.logo ?? t.logos?.[0]?.href ?? logoUrl(abbr),
    color: hex(meta?.color ?? t.color),
    alt: hex(meta?.alt ?? t.alternateColor, 'ffffff'),
    score: num(c.score?.value ?? c.score),
    record,
    winner: c.winner === true,
    leaders: (c.leaders ?? []).map(normalizeLeaderCategory).filter(Boolean),
  }
}

/**
 * Photos ESPN : chaque stade a une vue extérieure et une vue intérieure,
 * construites sur son identifiant (présent dans le scoreboard et le résumé).
 */
export function venuePhotos(id) {
  if (!id) return { exterior: null, interior: null }
  return {
    exterior: `https://a.espncdn.com/i/venues/nfl/day/${id}.jpg`,
    interior: `https://a.espncdn.com/i/venues/nfl/day/interior/${id}.jpg`,
  }
}

export function normalizeVenue(v, homeAbbr) {
  const meta = TEAMS[homeAbbr]
  if (!v) {
    return { id: null, name: meta?.stadium ?? '', city: meta?.city ?? '', indoor: null, grass: null, photos: venuePhotos(null) }
  }
  const addr = v.address ?? {}
  const built = venuePhotos(v.id)
  const imgs = (v.images ?? []).filter((i) => i?.href)
  const interior = imgs.find((i) => i.rel?.includes('interior'))?.href
  const exterior = imgs.find((i) => !i.rel?.includes('interior'))?.href
  return {
    id: v.id ? String(v.id) : null,
    name: v.fullName ?? v.name ?? meta?.stadium ?? '',
    city: [addr.city, addr.state ?? addr.country].filter(Boolean).join(', ') || meta?.city || '',
    indoor: typeof v.indoor === 'boolean' ? v.indoor : null,
    grass: typeof v.grass === 'boolean' ? v.grass : null,
    photos: { exterior: exterior ?? built.exterior, interior: interior ?? built.interior },
  }
}

export function normalizeEvent(ev = {}, ctx = {}) {
  const comp = ev.competitions?.[0] ?? {}
  const status = comp.status ?? ev.status ?? {}
  const type = status.type ?? {}
  const list = comp.competitors ?? []
  const home = normalizeCompetitor(list.find((c) => c.homeAway === 'home') ?? list[0])
  const away = normalizeCompetitor(list.find((c) => c.homeAway === 'away') ?? list[1])
  const typeName = String(type.name ?? '')
  return {
    id: String(ev.id ?? comp.id),
    date: ev.date ?? comp.date,
    week: ev.week?.number ?? (typeof ev.week === 'number' ? ev.week : ctx.week),
    seasontype: ev.season?.type ?? ctx.seasontype,
    state: type.state ?? 'pre',
    completed: Boolean(type.completed),
    detail: type.shortDetail ?? type.detail ?? '',
    clock: status.displayClock ?? '',
    period: status.period ?? 0,
    postponed: /POSTPONED|CANCELED|CANCELLED/.test(typeName),
    venue: normalizeVenue(comp.venue, home.abbr),
    situation: normalizeSituation(comp.situation, home, away),
    home,
    away,
  }
}

/**
 * Situation de jeu en direct (scoreboard ESPN, competitions[0].situation) :
 * possession, tentative, distance, position du ballon, dernière action.
 */
export function normalizeSituation(sit, home, away) {
  if (!sit) return null
  const byId = (id) => (id == null ? null : String(id) === String(home.id) ? home.abbr : String(id) === String(away.id) ? away.abbr : null)
  const text = sit.downDistanceText ?? sit.shortDownDistanceText ?? ''
  return {
    possession: byId(sit.possession),
    down: sit.down ?? null,
    distance: sit.distance ?? null,
    yardLine: sit.yardLine ?? null,
    spot: parseSpot(sit.possessionText ?? text, home.abbr, away.abbr),
    text,
    isRedZone: Boolean(sit.isRedZone),
    lastPlay: sit.lastPlay?.text ?? null,
    timeouts: { home: sit.homeTimeouts ?? null, away: sit.awayTimeouts ?? null },
  }
}

/**
 * Position du ballon en yards depuis la ligne de but de l'équipe à l'extérieur (0–100),
 * à partir d'un texte « KC 34 » ou « 2nd & 7 at KC 34 ».
 */
export function parseSpot(text, homeAbbr, awayAbbr) {
  if (!text) return null
  const m = /([A-Z]{2,3})\s+(\d{1,2})\s*$/.exec(text.trim()) ?? /at\s+([A-Z]{2,3})\s+(\d{1,2})/.exec(text)
  if (/\b50\s*$/.test(text.trim())) return 50
  if (!m) return null
  const side = canonicalAbbr(m[1])
  const yd = Number(m[2])
  if (side === canonicalAbbr(homeAbbr)) return 100 - yd
  if (side === canonicalAbbr(awayAbbr)) return yd
  return null
}

export function normalizeScoreboard(raw, ctx = {}) {
  const seasontype = raw?.season?.type ?? ctx.seasontype ?? 2
  const week = raw?.week?.number ?? ctx.week ?? 1
  const events = (raw?.events ?? [])
    .map((e) => normalizeEvent(e, { seasontype, week }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
  return {
    season: raw?.season?.year ?? ctx.year,
    seasontype,
    week,
    calendar: normalizeCalendar(raw),
    events,
    // Équipes au repos (si ESPN les fournit).
    byes: (raw?.week?.teamsOnBye ?? []).map((t) => canonicalAbbr(t.abbreviation)).filter(Boolean),
  }
}

/* ------------------------------------------------------------ Résumé match */

export function normalizeSummary(raw) {
  const header = raw?.header ?? {}
  const comp = header.competitions?.[0] ?? {}
  const event = normalizeEvent(
    {
      id: header.id,
      date: comp.date,
      week: header.week,
      season: header.season,
      competitions: [{ ...comp, venue: raw?.gameInfo?.venue ?? comp.venue }],
    },
    {},
  )

  const boxPlayers = (raw?.boxscore?.players ?? []).map((block) => ({
    abbr: canonicalAbbr(block.team?.abbreviation),
    categories: (block.statistics ?? []).map((cat) => ({
      name: cat.name,
      keys: cat.keys ?? [],
      labels: cat.labels ?? [],
      athletes: (cat.athletes ?? []).map((a) => ({ ...normalizeAthlete(a.athlete), stats: a.stats ?? [] })),
    })),
  }))

  const leaders = (raw?.leaders ?? []).map((t) => ({
    abbr: canonicalAbbr(t.team?.abbreviation),
    categories: (t.leaders ?? []).map(normalizeLeaderCategory).filter(Boolean),
  }))

  // Vidéos (souvent vide pour les matchs anciens) : on garde celles qui ont un lien web.
  const videos = (raw?.videos ?? [])
    .map((v) => ({
      id: String(v.id ?? ''),
      headline: v.headline ?? v.title ?? 'Highlights',
      duration: v.duration ?? null,
      thumbnail: v.thumbnail ?? v.images?.[0]?.url ?? null,
      href: v.links?.web?.href ?? v.links?.source?.href ?? v.links?.mobile?.href ?? null,
    }))
    .filter((v) => v.href)

  // Stats d'équipe : { abbr, stats: { totalYards: { value: '326', label }, … } }
  const teamStats = (raw?.boxscore?.teams ?? []).map((t) => ({
    abbr: canonicalAbbr(t.team?.abbreviation),
    stats: Object.fromEntries((t.statistics ?? []).map((st) => [st.name, { value: st.displayValue ?? String(st.value ?? ''), label: st.label ?? st.name }])),
  }))

  const injuries = (raw?.injuries ?? []).map((t) => ({
    abbr: canonicalAbbr(t.team?.abbreviation),
    players: (t.injuries ?? []).map((i) => ({
      ...normalizeAthlete(i.athlete),
      status: i.status ?? i.type?.description ?? '',
      code: i.type?.name ?? '',
      injury: i.details?.type ?? '',
      returnDate: i.details?.returnDate ?? null,
    })),
  }))

  const scoringPlays = (raw?.scoringPlays ?? []).map((p) => ({
    id: String(p.id ?? ''),
    text: p.text ?? '',
    kind: p.scoringType?.abbreviation ?? p.type?.abbreviation ?? '',
    kindLabel: p.scoringType?.displayName ?? p.type?.text ?? '',
    period: p.period?.number ?? p.period ?? null,
    clock: p.clock?.displayValue ?? p.clock ?? '',
    team: canonicalAbbr(p.team?.abbreviation),
    awayScore: num(p.awayScore),
    homeScore: num(p.homeScore),
    ...parseScoringText(p.text ?? ''),
  }))

  const winProb = (raw?.winprobability ?? []).map((w) => Number(w.homeWinPercentage)).filter((n) => Number.isFinite(n))

  return { event, boxPlayers, leaders, videos, teamStats, injuries, scoringPlays, winProb }
}

/**
 * Décompose un texte d'action de points ESPN :
 * « Travis Kelce 12 Yd pass from Patrick Mahomes (Harrison Butker Kick) »
 * « Kareem Hunt 1 Yd Rush (Harrison Butker Kick) », « Harrison Butker 45 Yd Field Goal ».
 */
export function parseScoringText(text = '') {
  const scorer = /^(.+?)\s+\d+\s+(?:Yd|Yard)/i.exec(text)?.[1]?.trim() ?? /^([^,(]+),/.exec(text)?.[1]?.trim() ?? null
  const passer = /pass from\s+(.+?)(?:\s*\(|$)/i.exec(text)?.[1]?.trim() ?? /passe de \d+ yards de\s+(.+?)(?:\s*\(|$)/i.exec(text)?.[1]?.trim() ?? null
  const yards = /(\d+)\s*(?:Yd|yards?)/i.exec(text)?.[1]
  const how = /field goal/i.test(text)
    ? 'fg'
    : /safety/i.test(text)
      ? 'safety'
      : /pass/i.test(text)
        ? 'pass'
        : /interception|fumble|return|retour|blocked/i.test(text)
          ? 'return'
          : /rush|run|course/i.test(text)
            ? 'rush'
            : null
  return { scorer, passer, yards: yards ? Number(yards) : null, how }
}

/* --------------------------------------------------------------- Classement */

function statOf(entry, ...names) {
  for (const n of names) {
    const s = entry.stats?.find((x) => x.name === n || x.type === n || x.abbreviation === n)
    if (s && s.value != null && s.value !== '') return Number(s.value)
  }
  return null
}

/** Parcourt récursivement n'importe quelle forme de réponse ESPN standings. */
export function normalizeStandings(raw) {
  const rows = new Map()
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(walk)
    if (Array.isArray(node.entries) && node.entries.some((e) => e?.team && e?.stats)) {
      node.entries.forEach((e) => {
        const abbr = canonicalAbbr(e.team.abbreviation)
        if (!TEAMS[abbr] || rows.has(abbr)) return
        const w = statOf(e, 'wins') ?? 0
        const l = statOf(e, 'losses') ?? 0
        const t = statOf(e, 'ties') ?? 0
        const gp = w + l + t
        const pf = statOf(e, 'pointsFor') ?? 0
        const pa = statOf(e, 'pointsAgainst') ?? 0
        rows.set(abbr, {
          abbr,
          logo: e.team.logos?.[0]?.href ?? e.team.logo ?? logoUrl(abbr),
          w,
          l,
          t,
          pct: statOf(e, 'winPercent', 'winpercent') ?? (gp ? (w + t / 2) / gp : 0),
          pf,
          pa,
          diff: statOf(e, 'pointDifferential', 'differential') ?? pf - pa,
          seed: statOf(e, 'playoffSeed') || null,
        })
      })
      return
    }
    Object.values(node).forEach(walk)
  }
  walk(raw)
  if (rows.size < 20) throw new Error('Classement incomplet')
  return groupStandings([...rows.values()])
}

export const byRecord = (a, b) => b.pct - a.pct || b.w - a.w || b.diff - a.diff || b.pf - a.pf

/**
 * Regroupe par conférence/division et attribue les seeds playoffs (1-7).
 * Si l'API ne fournit pas de seed, calcul simplifié : 4 leaders de division
 * puis 3 meilleures équipes restantes (sans les départages officiels).
 */
export function groupStandings(rows) {
  let computed = false
  const conferences = {}
  for (const conf of CONFERENCES) {
    const confRows = rows
      .filter((r) => TEAMS[r.abbr]?.conf === conf)
      .map((r) => ({ ...r, name: TEAMS[r.abbr].name, short: TEAMS[r.abbr].short, color: hex(TEAMS[r.abbr].color), alt: hex(TEAMS[r.abbr].alt) }))

    const divisions = DIVISIONS.map((div) => ({
      name: `${conf} ${div}`,
      teams: confRows.filter((r) => TEAMS[r.abbr].div === div).sort(byRecord),
    }))

    const hasSeeds = confRows.some((r) => r.seed && r.seed <= 7)
    if (!hasSeeds) {
      computed = true
      const leaders = divisions.map((d) => d.teams[0]).filter(Boolean).sort(byRecord)
      const rest = confRows.filter((r) => !leaders.includes(r)).sort(byRecord)
      leaders.forEach((r, i) => (r.seed = i + 1))
      rest.forEach((r, i) => (r.seed = i < 3 ? i + 5 : null))
    }
    divisions.forEach((d) =>
      d.teams.forEach((r) => {
        r.status = r.seed && r.seed <= 4 ? 'division' : r.seed && r.seed <= 7 ? 'wildcard' : null
      }),
    )
    conferences[conf] = { divisions }
  }
  return { conferences, seedsComputed: computed }
}

/* ---------------------------------------------------- BALLDONTLIE (option) */

/** Adaptateur best-effort pour https://nfl.balldontlie.io (v1 /games). */
export function normalizeBdlGames(raw, ctx) {
  const toTeam = (t = {}, score, isWinner) => {
    const abbr = canonicalAbbr(t.abbreviation)
    const meta = TEAMS[abbr]
    return {
      id: String(t.id ?? abbr),
      abbr,
      name: meta?.name ?? t.full_name ?? abbr,
      short: meta?.short ?? t.name ?? abbr,
      logo: logoUrl(abbr),
      color: hex(meta?.color),
      alt: hex(meta?.alt, 'ffffff'),
      score: num(score),
      record: '',
      winner: isWinner,
      leaders: [],
    }
  }
  const events = (raw?.data ?? []).map((g) => {
    const status = String(g.status ?? '')
    const final = /final/i.test(status)
    const live = !final && /(1st|2nd|3rd|4th|quarter|half|OT|Q\d)/i.test(status)
    const hs = num(g.home_team_score)
    const vs = num(g.visitor_team_score)
    const homeAbbr = canonicalAbbr(g.home_team?.abbreviation)
    return {
      id: `bdl-${g.id}`,
      date: g.date,
      week: g.week ?? ctx.week,
      seasontype: g.postseason ? 3 : 2,
      state: final ? 'post' : live ? 'in' : 'pre',
      completed: final,
      detail: final ? 'Final' : status,
      clock: '',
      period: 0,
      postponed: /postponed|canceled/i.test(status),
      venue: { ...normalizeVenue(null, homeAbbr), ...(g.venue ? { name: g.venue } : {}) },
      home: toTeam(g.home_team, hs, final && hs > vs),
      away: toTeam(g.visitor_team, vs, final && vs > hs),
    }
  })
  return { season: ctx.year, seasontype: ctx.seasontype, week: ctx.week, events }
}
