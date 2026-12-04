/**
 * Jeu de données de secours (mode démo).
 * Utilisé UNIQUEMENT si l'appel live échoue (réseau, CORS, timeout…).
 * Déterministe : la même semaine produit toujours les mêmes affiches/scores,
 * et l'état (à venir / en cours / terminé) dépend de l'heure réelle.
 * Les noms de joueurs sont fictifs.
 */
import { TEAMS, ALL_ABBRS, logoUrl } from './teams.js'
import { makeWeekEntry, groupStandings, KIND_LABEL, normalizeVenue } from './normalize.js'
import { weekBroadcasts } from './broadcasts.js'

const HOUR = 3600e3
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const GAME_LENGTH = 3.25 * HOUR

/* ----------------------------------------------------------- Aléatoire seedé */

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
const between = (r, min, max) => Math.round(min + r() * (max - min))
const pick = (r, arr) => arr[Math.floor(r() * arr.length)]
function shuffle(r, arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ------------------------------------------------------------- Calendrier */

export function demoSeasonYear(now = new Date()) {
  return now.getUTCMonth() < 2 ? now.getUTCFullYear() - 1 : now.getUTCFullYear()
}

function laborDay(year) {
  const d = new Date(Date.UTC(year, 8, 1))
  d.setUTCDate(1 + ((8 - d.getUTCDay()) % 7))
  return d
}

/** Mardi suivant le Labor Day = début de la Week 1. */
const seasonStart = (year) => laborDay(year).getTime() + DAY + 8 * HOUR

export function demoCalendar(year) {
  const t0 = seasonStart(year)
  const iso = (t) => new Date(t).toISOString()
  const out = []
  for (let w = 1; w <= 18; w++) {
    const s = t0 + (w - 1) * WEEK
    out.push(makeWeekEntry(2, w, `Week ${w}`, iso(s), iso(s + WEEK)))
  }
  const post = [
    ['Wild Card', 1, 18],
    ['Divisional Round', 2, 19],
    ['Conference Championship', 3, 20],
    ['Super Bowl', 5, 22], // semaine de repos (Pro Bowl) avant
  ]
  for (const [label, value, offset] of post) {
    const s = t0 + offset * WEEK
    out.push(makeWeekEntry(3, value, label, iso(s), iso(s + WEEK)))
  }
  return out
}

export function demoCurrentEntry(calendar, now = Date.now()) {
  return (
    calendar.find((e) => new Date(e.start) <= now && now < new Date(e.end)) ??
    calendar.find((e) => new Date(e.start) > now) ??
    calendar[calendar.length - 1]
  )
}

/* ------------------------------------------------------------------ Joueurs */

const FIRST = ['Jalen', 'Marcus', 'Tyler', 'Devin', 'Isaiah', 'Caleb', 'Jordan', 'Malik', 'Trey', 'Andre', 'Darius', 'Xavier', 'Brandon', 'Keenan', 'Logan', 'Elijah', 'Cole', 'Damon', 'Terrell', 'Nate']
const LAST = ['Carter', 'Brooks', 'Hayes', 'Mitchell', 'Coleman', 'Reed', 'Simmons', 'Foster', 'Jenkins', 'Bryant', 'Wallace', 'Graham', 'Price', 'Barnes', 'Hudson', 'Turner', 'Dawson', 'Holt', 'Pierce', 'Sutton']

function player(abbr, slot, position) {
  const h = hash(`${abbr}-${slot}`)
  return {
    id: `demo-${abbr}-${slot}`,
    name: `${FIRST[h % FIRST.length]} ${LAST[(h >>> 8) % LAST.length]}`,
    headshot: undefined,
    position,
    jersey: String((h % 89) + 1),
  }
}

const roster = (abbr) => ({
  qb: player(abbr, 'qb', 'QB'),
  rb: player(abbr, 'rb', 'RB'),
  wr1: player(abbr, 'wr1', 'WR'),
  wr2: player(abbr, 'te', 'TE'),
  lb: player(abbr, 'lb', 'LB'),
  de: player(abbr, 'de', 'DE'),
  cb: player(abbr, 'cb', 'CB'),
  k: player(abbr, 'k', 'K'),
})

/** Leaders « saison » (avant-match) avec des volumes cohérents. */
function seasonLeaders(abbr, gamesPlayed) {
  const r = rng(hash(`season-${abbr}`))
  const g = Math.max(gamesPlayed, 1)
  const ros = roster(abbr)
  const passYds = Math.round(g * between(r, 195, 285))
  const passTd = Math.round(g * (1 + r() * 1.2))
  const rushYds = Math.round(g * between(r, 45, 105))
  const rushTd = Math.round(g * r() * 0.8)
  const rec = Math.round(g * (4 + r() * 3.5))
  const recYds = Math.round(g * between(r, 50, 100))
  const fmt = (n) => n.toLocaleString('en-US')
  return [
    { kind: 'passing', label: KIND_LABEL.passing, players: [{ ...ros.qb, value: `${fmt(passYds)} YDS, ${passTd} TD`, numeric: passYds }] },
    { kind: 'rushing', label: KIND_LABEL.rushing, players: [{ ...ros.rb, value: `${fmt(rushYds)} YDS, ${rushTd} TD`, numeric: rushYds }] },
    { kind: 'receiving', label: KIND_LABEL.receiving, players: [{ ...ros.wr1, value: `${rec} REC, ${fmt(recYds)} YDS`, numeric: recYds }] },
    { kind: 'sacks', label: KIND_LABEL.sacks, players: [{ ...ros.de, value: `${(g * (0.3 + r() * 0.6)).toFixed(1)} SACKS`, numeric: 0 }] },
    { kind: 'tackles', label: KIND_LABEL.tackles, players: [{ ...ros.lb, value: `${Math.round(g * (5 + r() * 4))} TOT`, numeric: 0 }] },
  ]
}

/* ------------------------------------------------------------------- Matchs */

const SCORES = [3, 6, 10, 13, 14, 16, 17, 19, 20, 21, 23, 24, 26, 27, 28, 30, 31, 34, 35, 38, 41]

/**
 * Déroulé de match réaliste : le score final est découpé en actions
 * (touchdown 7, field goal 3, safety 2…) placées à des instants du match.
 * Les scores partiels montent donc par paliers de 7 ou 3, comme en vrai.
 */
function scoringPlays(final, seed) {
  const r = rng(seed)
  let plays = null
  // Le plus de touchdowns possible (7), complétés par des field goals (3),
  // avec au besoin un TD sans transformation (6), un TD + 2 pts (8) ou un safety (2).
  for (let td = Math.floor(final / 7); td >= 0 && !plays; td--) {
    const rem = final - td * 7
    for (const extra of [[], [6], [8], [2]]) {
      const left = rem - extra.reduce((a, b) => a + b, 0)
      if (left >= 0 && left % 3 === 0) {
        plays = [...Array(td).fill(7), ...extra, ...Array(left / 3).fill(3)]
        break
      }
    }
  }
  return plays.map((v) => ({ v, t: 0.04 + r() * 0.94 })).sort((a, b) => a.t - b.t)
}

function slotsFor(entry) {
  // Heures (UTC) à partir du mardi 00:00 UTC de la semaine.
  const TNF = 73.25, EARLY = 138, LATE1 = 141.083, LATE2 = 141.417, SNF = 145.333, MNF = 169.25
  if (entry.seasontype === 3) {
    return { 1: [117.5, 121.25, 138, 141.5, 145.25, 169.25], 2: [117.5, 121.25, 140, 143.5], 3: [140, 143.5], 5: [143.5] }[entry.week] ?? [143.5]
  }
  const byes = entry.week >= 5 && entry.week <= 14
  const early = Array(byes ? 7 : 9).fill(EARLY)
  return [TNF, ...early, LATE1, LATE1, LATE2, LATE2, SNF, MNF]
}

function weeksPlayed(year, now) {
  const done = Math.max(0, Math.min(18, Math.floor((now - seasonStart(year)) / WEEK)))
  return done - (done >= 10 ? 1 : 0) // une semaine de bye
}

function makeTeam(abbr, score, record, leaders, winner) {
  const m = TEAMS[abbr]
  return {
    id: abbr,
    abbr,
    name: m.name,
    short: m.short,
    logo: logoUrl(abbr),
    color: `#${m.color}`,
    alt: `#${m.alt}`,
    score,
    record,
    winner,
    leaders,
  }
}

function demoEvent({ id, awayAbbr, homeAbbr, date, entry, r, now, year, records }) {
  const elapsed = now - date
  const state = elapsed < 0 ? 'pre' : elapsed < GAME_LENGTH ? 'in' : 'post'
  let awayFinal = pick(r, SCORES)
  let homeFinal = pick(r, SCORES)
  if (awayFinal === homeFinal) homeFinal += 3

  let awayScore = null
  let homeScore = null
  let detail = ''
  let clock = ''
  let period = 0
  if (state === 'post') {
    awayScore = awayFinal
    homeScore = homeFinal
    detail = 'Final'
  } else if (state === 'in') {
    const progress = elapsed / GAME_LENGTH
    const partial = (final, side) =>
      scoringPlays(final, hash(`${id}-${side}`))
        .filter((p) => p.t <= progress)
        .reduce((sum, p) => sum + p.v, 0)
    awayScore = partial(awayFinal, 'away')
    homeScore = partial(homeFinal, 'home')
    period = Math.min(4, 1 + Math.floor(progress * 4))
    const left = Math.max(0, Math.round((1 - ((progress * 4) % 1)) * 15 * 60))
    clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
    detail = `Q${period} ${clock}`
  }

  const gp = weeksPlayed(year, now)
  const leadersFor = (abbr, pts) =>
    state === 'pre' ? seasonLeaders(abbr, gp) : gameLeaders(abbr, pts, hash(`${id}-${abbr}`))

  return {
    id,
    date: new Date(date).toISOString(),
    week: entry.week,
    seasontype: entry.seasontype,
    state,
    completed: state === 'post',
    detail,
    clock,
    period,
    postponed: false,
    situation: state === 'in' ? demoSituation(id, awayAbbr, homeAbbr, now) : null,
    venue: normalizeVenue(null, homeAbbr),
    home: makeTeam(homeAbbr, homeScore, records[homeAbbr] ?? '', leadersFor(homeAbbr, homeScore ?? 0), state === 'post' && homeFinal > awayFinal),
    away: makeTeam(awayAbbr, awayScore, records[awayAbbr] ?? '', leadersFor(awayAbbr, awayScore ?? 0), state === 'post' && awayFinal > homeFinal),
  }
}

export function demoScoreboard({ seasontype, week, year } = {}, now = Date.now()) {
  const season = year ?? demoSeasonYear(new Date(now))
  const calendar = demoCalendar(season)
  const entry =
    (seasontype && week && calendar.find((e) => e.seasontype === Number(seasontype) && e.week === Number(week))) ||
    demoCurrentEntry(calendar, now)
  const r = rng(hash(`${season}-${entry.key}`))
  const teams = shuffle(r, ALL_ABBRS)
  const base = new Date(entry.start).getTime() - 8 * HOUR
  const records = demoRecords(season, now)
  // Programme réel saisi pour cette semaine : on reprend ses affiches et ses horaires.
  const real = weekBroadcasts(season, entry.seasontype, entry.week)
  if (real) {
    const events = real.games.map((g, i) =>
      demoEvent({ id: `demo-${season}-${entry.key}-${i}`, awayAbbr: g.away, homeAbbr: g.home, date: new Date(g.kickoff).getTime(), entry, r, now, year: season, records }),
    )
    return { season, seasontype: entry.seasontype, week: entry.week, calendar, events, byes: real.byes ?? [] }
  }
  const events = slotsFor(entry).map((h, i) =>
    demoEvent({
      id: `demo-${season}-${entry.key}-${i}`,
      awayAbbr: teams[2 * i],
      homeAbbr: teams[2 * i + 1],
      date: base + Math.round(h * 60) * 60e3,
      entry,
      r,
      now,
      year: season,
      records,
    }),
  )
  return { season, seasontype: entry.seasontype, week: entry.week, calendar, events }
}

/* -------------------------------------------------------- Résumé de match */

/** Stats individuelles cohérentes avec le nombre de points marqués. */
function gameStats(abbr, points, seed, scale = 1) {
  const r = rng(seed)
  const k = (n, min = 0) => Math.max(min, Math.round(n * scale))
  const tds = Math.floor(points / 7)
  const passTd = Math.min(tds, Math.round(tds * (0.45 + r() * 0.35)))
  const rushTd = tds - passTd
  const att = k(between(r, 26, 42), 1)
  const comp = Math.round(att * (0.58 + r() * 0.16))
  const passYds = Math.round(150 * scale + points * 5 + r() * 90 * scale)
  const ints = points > 24 ? (r() < 0.75 ? 0 : 1) : between(r, 0, 2)
  const car = k(between(r, 11, 24), 1)
  const rushYds = Math.round(car * (3.3 + r() * 2.4))
  const rec1 = k(between(r, 4, 10), 1)
  const rec1Yds = Math.round(passYds * (0.32 + r() * 0.15))
  const rec1Td = Math.ceil(passTd * 0.6)
  const rec2 = k(between(r, 2, 7), 1)
  const rec2Yds = Math.round(passYds * (0.15 + r() * 0.12))
  return {
    passing: { comp, att, passYds, passTd, ints, sacks: between(r, 0, 4) },
    rushing: { car, rushYds, rushTd, long: between(r, 8, 38) },
    rec1: { rec: rec1, yds: rec1Yds, td: rec1Td, tgt: rec1 + between(r, 1, 4) },
    rec2: { rec: rec2, yds: rec2Yds, td: passTd - rec1Td, tgt: rec2 + between(r, 0, 3) },
    lb: { tot: k(between(r, 6, 13)), solo: k(between(r, 3, 7)), sacks: r() < 0.3 ? 1 : 0, tfl: between(r, 0, 2) },
    de: { tot: k(between(r, 2, 6)), solo: k(between(r, 1, 4)), sacks: pick(r, [0, 0.5, 1, 1, 1.5, 2, 3]), tfl: between(r, 0, 2) },
    cbInt: r() < 0.3 ? 1 : 0,
  }
}

function gameLeaders(abbr, points, seed) {
  const s = gameStats(abbr, points, seed)
  const ros = roster(abbr)
  return [
    { kind: 'passing', label: KIND_LABEL.passing, players: [{ ...ros.qb, value: `${s.passing.comp}/${s.passing.att}, ${s.passing.passYds} YDS, ${s.passing.passTd} TD`, numeric: s.passing.passYds }] },
    { kind: 'rushing', label: KIND_LABEL.rushing, players: [{ ...ros.rb, value: `${s.rushing.car} CAR, ${s.rushing.rushYds} YDS`, numeric: s.rushing.rushYds }] },
    { kind: 'receiving', label: KIND_LABEL.receiving, players: [{ ...ros.wr1, value: `${s.rec1.rec} REC, ${s.rec1.yds} YDS`, numeric: s.rec1.yds }] },
  ]
}

function boxTeam(team, eventId, scale) {
  const s = gameStats(team.abbr, team.score ?? 0, hash(`${eventId}-${team.abbr}`), scale)
  const ros = roster(team.abbr)
  const one = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1))
  return {
    abbr: team.abbr,
    categories: [
      {
        name: 'passing',
        keys: ['completions/passingAttempts', 'passingYards', 'yardsPerPassAttempt', 'passingTouchdowns', 'interceptions', 'sacks-sackYardsLost'],
        labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT', 'SACKS'],
        athletes: [{ ...ros.qb, stats: [`${s.passing.comp}/${s.passing.att}`, String(s.passing.passYds), (s.passing.passYds / s.passing.att).toFixed(1), String(s.passing.passTd), String(s.passing.ints), `${s.passing.sacks}-${s.passing.sacks * 7}`] }],
      },
      {
        name: 'rushing',
        keys: ['rushingAttempts', 'rushingYards', 'yardsPerRushAttempt', 'rushingTouchdowns', 'longRushing'],
        labels: ['CAR', 'YDS', 'AVG', 'TD', 'LONG'],
        athletes: [{ ...ros.rb, stats: [String(s.rushing.car), String(s.rushing.rushYds), (s.rushing.rushYds / s.rushing.car).toFixed(1), String(s.rushing.rushTd), String(s.rushing.long)] }],
      },
      {
        name: 'receiving',
        keys: ['receptions', 'receivingYards', 'yardsPerReception', 'receivingTouchdowns', 'longReception', 'receivingTargets'],
        labels: ['REC', 'YDS', 'AVG', 'TD', 'LONG', 'TGTS'],
        athletes: [
          { ...ros.wr1, stats: [String(s.rec1.rec), String(s.rec1.yds), (s.rec1.yds / s.rec1.rec).toFixed(1), String(s.rec1.td), '0', String(s.rec1.tgt)] },
          { ...ros.wr2, stats: [String(s.rec2.rec), String(s.rec2.yds), (s.rec2.yds / s.rec2.rec).toFixed(1), String(s.rec2.td), '0', String(s.rec2.tgt)] },
        ],
      },
      {
        name: 'defensive',
        keys: ['totalTackles', 'soloTackles', 'sacks', 'tacklesForLoss', 'passesDefended', 'QBHits', 'defensiveTouchdowns'],
        labels: ['TOT', 'SOLO', 'SACKS', 'TFL', 'PD', 'QB HTS', 'TD'],
        athletes: [
          { ...ros.lb, stats: [String(s.lb.tot), String(s.lb.solo), one(s.lb.sacks), String(s.lb.tfl), '0', '1', '0'] },
          { ...ros.de, stats: [String(s.de.tot), String(s.de.solo), one(s.de.sacks), String(s.de.tfl), '0', '2', '0'] },
        ],
      },
      ...(s.cbInt
        ? [{ name: 'interceptions', keys: ['interceptions', 'interceptionYards', 'interceptionTouchdowns'], labels: ['INT', 'YDS', 'TD'], athletes: [{ ...ros.cb, stats: ['1', '12', '0'] }] }]
        : []),
    ],
  }
}

export function demoSummary(game) {
  if (!game) return { event: null, boxPlayers: [], leaders: [] }
  const played = game.state !== 'pre'
  // En cours de match, les volumes sont proportionnels au temps écoulé.
  const scale = game.state === 'in' ? Math.max(0.15, Math.min(1, (game.period - 0.5) / 4)) : 1
  const progress = game.state === 'post' ? 1 : game.state === 'in' ? Math.min(1, (Date.now() - new Date(game.date)) / GAME_LENGTH) : 0
  return {
    event: game,
    boxPlayers: played ? [boxTeam(game.away, game.id, scale), boxTeam(game.home, game.id, scale)] : [],
    leaders: [
      { abbr: game.away.abbr, categories: game.away.leaders },
      { abbr: game.home.abbr, categories: game.home.leaders },
    ],
    teamStats: played ? demoTeamStats(game, scale) : [],
    scoringPlays: played ? demoScoringPlays(game, progress) : [],
    winProb: played ? demoWinProb(game, progress) : [],
    injuries: [demoInjuries(game.away.abbr, game.week), demoInjuries(game.home.abbr, game.week)],
    videos: [],
  }
}

/* --------------------------------------------------------------- Classement */

function demoRows(year, now) {
  const gp = weeksPlayed(year, now)
  return ALL_ABBRS.map((abbr) => {
    const r = rng(hash(`${year}-standing-${abbr}`))
    const strength = r()
    const winRate = Math.min(0.93, Math.max(0.08, 0.12 + strength * 0.76 + (r() - 0.5) * 0.12))
    const w = Math.round(gp * winRate)
    const t = gp >= 8 && r() < 0.06 ? 1 : 0
    const l = Math.max(0, gp - w - t)
    const pf = Math.round(gp * (16 + strength * 13 + r() * 3))
    const pa = Math.round(gp * (29 - strength * 12 + r() * 3))
    return {
      abbr,
      logo: logoUrl(abbr),
      w,
      l,
      t,
      pct: gp ? (w + t / 2) / gp : 0,
      pf,
      pa,
      diff: pf - pa,
      seed: null,
    }
  })
}

function demoRecords(year, now) {
  const out = {}
  for (const r of demoRows(year, now)) out[r.abbr] = r.t ? `${r.w}-${r.l}-${r.t}` : `${r.w}-${r.l}`
  return out
}

export function demoStandings(now = Date.now()) {
  const year = demoSeasonYear(new Date(now))
  return { season: year, ...groupStandings(demoRows(year, now)) }
}

/* ------------------------------------------------ Démo : direct et stats */

const PLAYS_RUN = ['{rb} perce au centre pour {n} yards.', '{rb} contourne par la droite, gain de {n} yards.', '{qb} garde le ballon et avance de {n} yards.']
const PLAYS_PASS = ['{qb} trouve {wr} pour {n} yards.', 'Passe courte de {qb} vers {te}, {n} yards.', '{qb} lance profond pour {wr}, réception à {n} yards !']
const PLAYS_FAIL = ['Passe incomplète de {qb} vers {wr}.', '{qb} sacké par la défense, perte de {n} yards.']
const PLAYS_TURNOVER = ['Interception ! {def} intercepte la passe de {qb}.', 'Fumble ! {rb} perd le ballon, récupéré par la défense.']

const fill = (tpl, ros, n, def = '') =>
  tpl.replace('{def}', def).replace('{qb}', ros.qb.name).replace('{rb}', ros.rb.name).replace('{wr}', ros.wr1.name).replace('{te}', ros.wr2.name).replace('{n}', n)

/** Situation de jeu qui change chaque minute, cohérente avec le format ESPN normalisé. */
function demoSituation(id, awayAbbr, homeAbbr, now) {
  const r = rng(hash(`${id}-${Math.floor(now / 60e3)}`))
  const possession = r() < 0.5 ? awayAbbr : homeAbbr
  const down = between(r, 1, 4)
  const distance = down === 1 ? 10 : between(r, 1, 10)
  const spot = between(r, 8, 92) // yards depuis la ligne de but de l'équipe à l'extérieur
  const attackingRight = possession === awayAbbr
  const toGoal = attackingRight ? 100 - spot : spot
  const sideAbbr = spot === 50 ? '' : spot < 50 ? awayAbbr : homeAbbr
  const yd = spot < 50 ? spot : 100 - spot
  const ord = ['1st', '2nd', '3rd', '4th'][down - 1]
  const ros = roster(possession)
  const kind = r()
  const tpl = kind < 0.38 ? pick(r, PLAYS_RUN) : kind < 0.76 ? pick(r, PLAYS_PASS) : kind < 0.92 ? pick(r, PLAYS_FAIL) : pick(r, PLAYS_TURNOVER)
  return {
    possession,
    down,
    distance: Math.min(distance, toGoal),
    yardLine: spot,
    spot,
    text: `${ord} & ${toGoal <= distance ? 'Goal' : distance} at ${sideAbbr ? `${sideAbbr} ` : ''}${yd}`,
    isRedZone: toGoal <= 20,
    lastPlay: fill(tpl, ros, between(r, 2, 24), roster(possession === awayAbbr ? homeAbbr : awayAbbr).cb.name),
    timeouts: { home: between(r, 1, 3), away: between(r, 1, 3) },
  }
}

function demoTeamStats(game, scale) {
  const one = (team, oppPoints) => {
    const r = rng(hash(`${game.id}-ts-${team.abbr}`))
    const g = gameStats(team.abbr, team.score ?? 0, hash(`${game.id}-${team.abbr}`), scale)
    const sacks = g.passing.sacks
    const pass = g.passing.passYds - sacks * 7
    const rush = Math.round(g.rushing.rushYds * (1.15 + r() * 0.25))
    const plays = g.passing.att + sacks + Math.round(g.rushing.car * 1.25)
    const third = Math.max(1, Math.round(13 * scale))
    const thirdOk = Math.round(third * (0.25 + r() * 0.3))
    const rzA = Math.round((team.score ?? 0) / 8)
    const rzM = Math.min(rzA, Math.floor((team.score ?? 0) / 7))
    const fum = r() < 0.25 ? 1 : 0
    const pen = Math.max(0, Math.round(between(r, 3, 9) * scale))
    return {
      abbr: team.abbr,
      stats: {
        totalYards: { value: String(pass + rush) },
        netPassingYards: { value: String(pass) },
        rushingYards: { value: String(rush) },
        firstDowns: { value: String(Math.round((pass + rush) / 16)) },
        thirdDownEff: { value: `${thirdOk}-${third}` },
        fourthDownEff: { value: `${r() < 0.5 ? 1 : 0}-${r() < 0.6 ? 1 : 2}` },
        redZoneAttempts: { value: `${rzM}-${rzA}` },
        yardsPerPlay: { value: ((pass + rush) / Math.max(1, plays)).toFixed(1) },
        turnovers: { value: String(g.passing.ints + fum) },
        sacksYardsLost: { value: `${sacks}-${sacks * 7}` },
        totalPenaltiesYards: { value: `${pen}-${pen * 8}` },
        completionAttempts: { value: `${g.passing.comp}/${g.passing.att}` },
        _poss: Math.round((26 + r() * 8) * 60 * scale),
      },
    }
  }
  const a = one(game.away)
  const h = one(game.home)
  // Les deux temps de possession totalisent le temps joué.
  const played = Math.round(60 * 60 * scale)
  const ap = Math.round((a.stats._poss / (a.stats._poss + h.stats._poss)) * played)
  const fmt = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
  a.stats.possessionTime = { value: fmt(ap) }
  h.stats.possessionTime = { value: fmt(played - ap) }
  delete a.stats._poss
  delete h.stats._poss
  return [a, h]
}

function demoScoringPlays(game, progress) {
  const plays = []
  for (const side of ['away', 'home']) {
    const team = game[side]
    const final = game.state === 'post' ? team.score : null
    // Score final de démo : on le retrouve en rejouant toutes les actions jusqu'au score courant.
    const target = final ?? team.score ?? 0
    let total = 0
    const seq = scoringPlays(findFinal(game, side), hash(`${game.id}-${side}`))
    for (const p of seq) {
      if (p.t > progress || total + p.v > target) break
      total += p.v
      plays.push({ ...p, team: team.abbr, side })
    }
  }
  plays.sort((x, y) => x.t - y.t)
  let a = 0
  let h = 0
  return plays.map((p, i) => {
    if (p.side === 'away') a += p.v
    else h += p.v
    const ros = roster(p.team)
    const r = rng(hash(`${game.id}-sp-${i}`))
    const yds = between(r, 1, 48)
    const kind = p.v === 3 ? 'FG' : p.v === 2 ? 'SF' : 'TD'
    // Champs structurés (marqueur, passeur, yards) en plus du texte, comme après parseScoringText côté ESPN.
    const isPass = r() < 0.6
    const fgYds = between(r, 22, 54)
    const rushYds = Math.max(1, Math.round(yds / 4))
    const extra = p.v === 6 ? ' (transformation manquée)' : p.v === 8 ? ' (transformation à 2 pts)' : ''
    const play =
      kind === 'FG'
        ? { scorer: ros.k.name, passer: null, yards: fgYds, how: 'fg', text: `${ros.k.name}, field goal de ${fgYds} yards` }
        : kind === 'SF'
          ? { scorer: null, passer: null, yards: null, how: 'safety', text: 'Safety' }
          : isPass
            ? { scorer: ros.wr1.name, passer: ros.qb.name, yards: yds, how: 'pass', text: `${ros.wr1.name}, passe de ${yds} yards de ${ros.qb.name}${extra}` }
            : { scorer: ros.rb.name, passer: null, yards: rushYds, how: 'rush', text: `${ros.rb.name}, course de ${rushYds} yards${extra}` }
    const text = play.text
    const quarter = Math.min(4, 1 + Math.floor(p.t * 4))
    const left = Math.round((1 - ((p.t * 4) % 1)) * 900)
    return {
      id: `${game.id}-sp-${i}`,
      text,
      kind,
      kindLabel: { TD: 'Touchdown', FG: 'Field goal', SF: 'Safety' }[kind],
      period: quarter,
      clock: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`,
      team: p.team,
      awayScore: a,
      homeScore: h,
      scorer: play.scorer,
      passer: play.passer,
      yards: play.yards,
      how: play.how,
    }
  })
}

/** Le score final de démo d'une équipe (identique à celui utilisé pour générer le match). */
function findFinal(game, side) {
  if (game.state === 'post') return game[side].score
  // Match en cours : le score final est caché dans le générateur ; on le recalcule.
  const m = /^demo-(\d+)-(\d)-(\d+)-(\d+)$/.exec(game.id)
  if (!m) return game[side].score ?? 0
  const sb = demoScoreboard({ seasontype: Number(m[2]), week: Number(m[3]), year: Number(m[1]) }, new Date(game.date).getTime() + GAME_LENGTH + 60e3)
  return sb.events.find((e) => e.id === game.id)?.[side].score ?? game[side].score ?? 0
}

/** Courbe de probabilité de victoire (domicile) recalculée à partir des actions de points. */
function demoWinProb(game, progress) {
  const plays = demoScoringPlays(game, progress)
  const out = []
  const steps = Math.max(2, Math.round(progress * 60))
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * progress
    let a = 0
    let h = 0
    for (const p of plays) {
      const pt = (p.period - 1) / 4 + (1 - (Number(p.clock.split(':')[0]) * 60 + Number(p.clock.split(':')[1])) / 900) / 4
      if (pt <= t) {
        a = p.awayScore
        h = p.homeScore
      }
    }
    const left = 1 - t
    const z = (h - a + 1.5) / (2.5 + 11 * left)
    out.push(1 / (1 + Math.exp(-z * 1.6)))
  }
  if (game.state === 'post') out.push(game.home.score > game.away.score ? 1 : 0)
  return out
}

const INJURY_TYPES = ['Genou', 'Cheville', 'Ischio-jambiers', 'Commotion', 'Épaule', 'Mollet', 'Dos', 'Pied']

/** Infirmerie de démo : parfois un leader (QB, RB, WR) est absent, pour montrer le remplacement. */
function demoInjuries(abbr, week) {
  const r = rng(hash(`inj-${abbr}-${week}`))
  const ros = roster(abbr)
  const players = []
  const add = (p, status) => players.push({ ...p, status, code: '', injury: pick(r, INJURY_TYPES), returnDate: null })
  if (r() < 0.35) add(ros.qb, 'Out')
  if (r() < 0.3) add(ros.rb, r() < 0.5 ? 'Doubtful' : 'Injured Reserve')
  if (r() < 0.35) add(ros.wr1, 'Questionable')
  const extras = [
    ['lt', 'OT'],
    ['rg', 'G'],
    ['cb2', 'CB'],
    ['s', 'S'],
    ['olb', 'LB'],
    ['dt', 'DT'],
  ]
  for (const [slot, pos] of extras) if (r() < 0.3) add(player(abbr, slot, pos), pick(r, ['Out', 'Out', 'Questionable', 'Injured Reserve']))
  return { abbr, players }
}
