/**
 * MVP du match & joueurs à suivre.
 *
 * MVP = joueur au plus fort « score d'impact » calculé à partir du boxscore :
 *   passes   : 0,04 / yard, +4 / TD, −2 / INT
 *   course   : 0,1 / yard, +6 / TD
 *   réception: 0,5 / réception, 0,1 / yard, +6 / TD
 *   défense  : 0,6 / plaquage, +3 / sack, +1 / TFL, +1 / passe déviée, +5 / INT, +6 / TD
 *   fumbles perdus −2, field goals +2,5, retours TD +6
 * Bonus ×1,1 pour un joueur de l'équipe gagnante.
 */
import { KIND_LABEL } from './normalize.js'

const WEIGHTS = {
  passing: { passingYards: 0.04, passingTouchdowns: 4, interceptions: -2 },
  rushing: { rushingYards: 0.1, rushingTouchdowns: 6 },
  receiving: { receptions: 0.5, receivingYards: 0.1, receivingTouchdowns: 6 },
  defensive: { totalTackles: 0.6, sacks: 3, tacklesForLoss: 1, passesDefended: 1, QBHits: 0.5, defensiveTouchdowns: 6 },
  interceptions: { interceptions: 5, interceptionTouchdowns: 6 },
  fumbles: { fumblesLost: -2 },
  kicking: { fieldGoalsMade: 2.5, extraPointsMade: 0.5 },
  kickReturns: { kickReturnTouchdowns: 6, kickReturnYards: 0.03 },
  puntReturns: { puntReturnTouchdowns: 6, puntReturnYards: 0.05 },
}

/** Si l'API ne renvoie que des libellés (C/ATT, YDS…), on les convertit en clés. */
const LABEL_KEYS = {
  passing: { 'C/ATT': 'completions/passingAttempts', YDS: 'passingYards', TD: 'passingTouchdowns', INT: 'interceptions' },
  rushing: { CAR: 'rushingAttempts', YDS: 'rushingYards', TD: 'rushingTouchdowns' },
  receiving: { REC: 'receptions', YDS: 'receivingYards', TD: 'receivingTouchdowns' },
  defensive: { TOT: 'totalTackles', SACKS: 'sacks', TFL: 'tacklesForLoss', PD: 'passesDefended', 'QB HTS': 'QBHits', TD: 'defensiveTouchdowns' },
  interceptions: { INT: 'interceptions', YDS: 'interceptionYards', TD: 'interceptionTouchdowns' },
  kicking: { 'FG': 'fieldGoalsMade/fieldGoalAttempts', XP: 'extraPointsMade/extraPointAttempts' },
}

const toNum = (v) => {
  const n = Number(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function parseStats(category, keys = [], labels = [], values = []) {
  const out = {}
  values.forEach((raw, i) => {
    if (raw == null) return
    const key = keys[i] || LABEL_KEYS[category]?.[labels[i]] || labels[i]
    if (!key) return
    const str = String(raw)
    for (const sep of ['/', '-']) {
      if (key.includes(sep) && str.includes(sep) && /^\d+$/.test(str.split(sep)[0])) {
        const ks = key.split(sep)
        const vs = str.split(sep)
        ks.forEach((k, j) => (out[k] = toNum(vs[j])))
        return
      }
    }
    out[key] = toNum(str)
  })
  return out
}

function inferPosition(cats) {
  if ((cats.passing?.passingAttempts ?? 0) >= 5) return 'QB'
  if (cats.kicking) return 'K'
  const def = (cats.defensive?.totalTackles ?? 0) + (cats.interceptions?.interceptions ?? 0)
  const rush = cats.rushing?.rushingAttempts ?? 0
  const rec = cats.receiving?.receptions ?? 0
  if (def > 0 && rush + rec === 0) return 'DEF'
  if (rush >= rec && rush > 0) return 'RB'
  if (rec > 0) return 'WR'
  return ''
}

const TILE_DEFS = [
  ['passing', 'passingYards', 'Yds passe'],
  ['passing', 'passingTouchdowns', 'TD passe'],
  ['rushing', 'rushingYards', 'Yds course'],
  ['rushing', 'rushingTouchdowns', 'TD course'],
  ['receiving', 'receptions', 'Réceptions'],
  ['receiving', 'receivingYards', 'Yds réception'],
  ['receiving', 'receivingTouchdowns', 'TD réception'],
  ['defensive', 'totalTackles', 'Plaquages'],
  ['defensive', 'sacks', 'Sacks'],
  ['interceptions', 'interceptions', 'Interceptions'],
  ['defensive', 'defensiveTouchdowns', 'TD défensif'],
  ['kicking', 'fieldGoalsMade', 'Field goals'],
]

function buildTiles(cats) {
  const tiles = []
  const p = cats.passing
  if (p?.passingAttempts >= 5) tiles.push({ label: 'Passes réussies', value: `${p.completions ?? 0}/${p.passingAttempts}` })
  for (const [cat, key, label] of TILE_DEFS) {
    const v = cats[cat]?.[key]
    if (v > 0) tiles.push({ label, value: Number.isInteger(v) ? v : v.toFixed(1) })
  }
  return tiles.slice(0, 4)
}

function buildLine(cats) {
  const parts = []
  const { passing: p, rushing: r, receiving: rc, defensive: d, interceptions: it } = cats
  if (p?.passingAttempts)
    parts.push({ label: 'Passe', text: `${p.completions ?? 0}/${p.passingAttempts} · ${p.passingYards ?? 0} yds · ${p.passingTouchdowns ?? 0} TD · ${p.interceptions ?? 0} INT` })
  if (r?.rushingAttempts)
    parts.push({ label: 'Course', text: `${r.rushingAttempts} courses · ${r.rushingYards ?? 0} yds${r.rushingTouchdowns ? ` · ${r.rushingTouchdowns} TD` : ''}` })
  if (rc?.receptions)
    parts.push({ label: 'Réception', text: `${rc.receptions} réc. · ${rc.receivingYards ?? 0} yds${rc.receivingTouchdowns ? ` · ${rc.receivingTouchdowns} TD` : ''}` })
  if (d?.totalTackles || d?.sacks)
    parts.push({ label: 'Défense', text: `${d.totalTackles ?? 0} plaquages${d.sacks ? ` · ${d.sacks} sack${d.sacks > 1 ? 's' : ''}` : ''}${d.tacklesForLoss ? ` · ${d.tacklesForLoss} TFL` : ''}` })
  if (it?.interceptions) parts.push({ label: 'Interceptions', text: `${it.interceptions} INT${it.interceptionTouchdowns ? ' · TD' : ''}` })
  return parts
}

const winnerAbbr = (game) => {
  const { home, away } = game
  if (home.score == null || away.score == null || home.score === away.score) return null
  return home.score > away.score ? home.abbr : away.abbr
}

export function computeMvp(summary, game) {
  const players = new Map()
  for (const team of summary?.boxPlayers ?? []) {
    for (const cat of team.categories) {
      for (const a of cat.athletes) {
        const key = a.id ?? `${team.abbr}-${a.name}`
        const p = players.get(key) ?? { id: a.id, name: a.name, headshot: a.headshot, position: a.position, jersey: a.jersey, team: team.abbr, score: 0, cats: {} }
        const s = parseStats(cat.name, cat.keys, cat.labels, a.stats)
        p.cats[cat.name] = s
        const w = WEIGHTS[cat.name]
        if (w) for (const [k, wt] of Object.entries(w)) p.score += (s[k] ?? 0) * wt
        players.set(key, p)
      }
    }
  }

  if (players.size) {
    const win = winnerAbbr(game)
    let best = null
    for (const p of players.values()) {
      const total = p.team === win ? p.score * 1.1 : p.score
      if (!best || total > best.total) best = { ...p, total }
    }
    if (best && best.total > 0) {
      return {
        ...best,
        teamObj: best.team === game.home.abbr ? game.home : game.away,
        position: best.position || inferPosition(best.cats),
        tiles: buildTiles(best.cats),
        line: buildLine(best.cats),
        estimated: false,
      }
    }
  }
  return estimateFromLeaders(summary, game)
}

/** Repli si pas de boxscore : meilleur leader statistique du match. */
function estimateFromLeaders(summary, game) {
  const factor = { passing: 0.04, rushing: 0.1, receiving: 0.1, sacks: 3, tackles: 0.6, interceptions: 5 }
  const win = winnerAbbr(game)
  let best = null
  for (const side of [game.away, game.home]) {
    const cats = summary?.leaders?.find((t) => t.abbr === side.abbr)?.categories ?? side.leaders
    for (const c of cats ?? []) {
      const p = c.players[0]
      if (!p) continue
      const score = p.numeric * (factor[c.kind] ?? 0) * (side.abbr === win ? 1.1 : 1)
      if (!best || score > best.score) best = { ...p, score, kind: c.kind, teamObj: side, team: side.abbr }
    }
  }
  if (!best) return null
  return {
    ...best,
    position: best.position || { passing: 'QB', rushing: 'RB', receiving: 'WR' }[best.kind] || '',
    tiles: [],
    line: [{ label: KIND_LABEL[best.kind], text: best.value }],
    estimated: true,
  }
}

const KIND_POS = { passing: 'QB', rushing: 'RB', receiving: 'WR', sacks: 'DL', tackles: 'LB', interceptions: 'DB' }

/** Statuts qui signifient que le joueur ne jouera pas (ou très probablement pas). */
const UNAVAILABLE = /^(out|doubtful|injured reserve|ir\b|suspen|pup|physically unable|non-football|reserve|inactive)/i
const QUESTIONABLE = /^questionable/i

export const STATUS_FR = (status = '') => {
  if (/^out/i.test(status)) return 'Forfait'
  if (/^doubtful/i.test(status)) return 'Douteux'
  if (/^questionable/i.test(status)) return 'Incertain'
  if (/injured reserve|^ir\b/i.test(status)) return 'Réserve blessés'
  if (/suspen/i.test(status)) return 'Suspendu'
  if (/pup|physically unable/i.test(status)) return 'PUP'
  return status || 'Blessé'
}

/** Index des joueurs blessés par équipe (id ESPN, avec repli sur le nom). */
export function injuryIndex(summary) {
  const idx = new Map()
  for (const t of summary?.injuries ?? []) {
    for (const p of t.players) {
      const entry = { ...p, team: t.abbr, out: UNAVAILABLE.test(p.status), questionable: QUESTIONABLE.test(p.status) }
      if (p.id) idx.set(`id:${p.id}`, entry)
      idx.set(`name:${t.abbr}:${p.name.toLowerCase()}`, entry)
    }
  }
  return idx
}

const lookup = (idx, abbr, p) => idx.get(`id:${p.id}`) ?? idx.get(`name:${abbr}:${(p.name ?? '').toLowerCase()}`) ?? null

/**
 * 2 joueurs par équipe : le leader à la passe + le meilleur coureur/receveur,
 * en écartant les joueurs forfait, douteux, sur la liste des blessés ou suspendus.
 * Un absent est remplacé par le leader suivant (course, réception, puis défense).
 * Renvoie { players, skipped } — skipped = leaders écartés pour blessure.
 */
export function playersToWatch(summary, game, max = 4) {
  const idx = injuryIndex(summary)
  const out = []
  const skipped = []
  for (const side of [game.away, game.home]) {
    const fromSummary = summary?.leaders?.find((t) => t.abbr === side.abbr)?.categories
    const cats = fromSummary?.length ? fromSummary : side.leaders ?? []
    const byKind = (k) => cats.filter((c) => c.kind === k).flatMap((c) => c.players.map((p) => ({ ...p, kind: c.kind, label: c.label })))
    const offense = [...byKind('rushing'), ...byKind('receiving')].sort((a, b) => b.numeric - a.numeric)
    const pool = [...byKind('passing'), ...offense, ...byKind('sacks'), ...byKind('interceptions'), ...byKind('tackles')]

    const picks = []
    for (const p of pool) {
      if (picks.length >= 2) break
      if (picks.some((x) => x.name === p.name)) continue
      const inj = lookup(idx, side.abbr, p)
      if (inj?.out) {
        if (!skipped.some((x) => x.name === p.name)) skipped.push({ ...p, team: side, status: inj.status })
        continue
      }
      picks.push({ ...p, injury: inj?.questionable ? inj.status : null })
    }
    out.push(...picks.map((p) => ({ ...p, position: p.position || KIND_POS[p.kind] || '', team: side })))
  }
  return { players: out.slice(0, max), skipped }
}
