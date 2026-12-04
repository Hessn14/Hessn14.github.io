/**
 * Mise en forme des stats de match ESPN (summary.boxscore.teams / players).
 */

const n = (v) => {
  const x = Number(String(v ?? '').replace(',', '.'))
  return Number.isFinite(x) ? x : 0
}
const ratio = (v) => {
  const [a, b] = String(v ?? '').split(/[-/]/).map(Number)
  return Number.isFinite(a) && Number.isFinite(b) ? { a, b, pct: b ? a / b : 0 } : null
}
const clock = (v) => {
  const [m, s] = String(v ?? '').split(':').map(Number)
  return Number.isFinite(m) ? m * 60 + (s || 0) : 0
}

/** Lignes du comparatif, dans l'ordre d'affichage. */
const ROWS = [
  { key: 'totalYards', label: 'Yards totaux', strong: true },
  { key: 'netPassingYards', label: 'Yards à la passe' },
  { key: 'rushingYards', label: 'Yards à la course' },
  { key: 'firstDowns', label: 'Premiers downs' },
  { key: 'thirdDownEff', label: '3e tentative', type: 'ratio' },
  { key: 'fourthDownEff', label: '4e tentative', type: 'ratio' },
  { key: 'redZoneAttempts', label: 'Zone rouge (TD)', type: 'ratio' },
  { key: 'yardsPerPlay', label: 'Yards par jeu' },
  { key: 'turnovers', label: 'Pertes de balle', lower: true },
  { key: 'sacksYardsLost', label: 'Sacks subis', type: 'first', lower: true },
  { key: 'totalPenaltiesYards', label: 'Pénalités', type: 'penalties', lower: true },
  { key: 'possessionTime', label: 'Possession', type: 'clock', strong: true },
]

function cell(row, raw) {
  if (raw == null) return null
  switch (row.type) {
    case 'ratio': {
      const r = ratio(raw)
      return r ? { display: `${r.a}/${r.b}`, sub: r.b ? `${Math.round(r.pct * 100)} %` : '', num: r.pct } : null
    }
    case 'first': {
      const r = ratio(raw)
      return r ? { display: String(r.a), sub: r.b ? `${r.b} yds` : '', num: r.a } : null
    }
    case 'penalties': {
      const r = ratio(raw)
      return r ? { display: String(r.a), sub: `${r.b} yds`, num: r.b } : null
    }
    case 'clock':
      return { display: raw, sub: '', num: clock(raw) }
    default:
      return { display: raw, sub: '', num: n(raw) }
  }
}

/** [{ label, away: {display, sub, num}, home: {...}, lead: 'away'|'home'|null, share }] */
export function comparisonRows(teamStats, game) {
  const find = (abbr) => teamStats?.find((t) => t.abbr === abbr)?.stats ?? null
  const A = find(game.away.abbr)
  const H = find(game.home.abbr)
  if (!A || !H) return []
  return ROWS.map((row) => {
    const away = cell(row, A[row.key]?.value)
    const home = cell(row, H[row.key]?.value)
    if (!away || !home) return null
    const better = row.lower ? away.num < home.num : away.num > home.num
    const worse = row.lower ? away.num > home.num : away.num < home.num
    const total = away.num + home.num
    return {
      key: row.key,
      label: row.label,
      strong: row.strong,
      away,
      home,
      lead: better ? 'away' : worse ? 'home' : null,
      // Part de la barre pour l'équipe à l'extérieur (pour une barre partagée).
      share: total > 0 ? (row.lower ? home.num / total : away.num / total) : 0.5,
    }
  }).filter(Boolean)
}

/** Colonnes retenues par catégorie de stats joueurs (libellés ESPN). */
const TABLES = [
  { name: 'passing', title: 'Passe', cols: ['C/ATT', 'YDS', 'TD', 'INT', 'RTG'], sortKey: 'YDS' },
  { name: 'rushing', title: 'Course', cols: ['CAR', 'YDS', 'AVG', 'TD', 'LONG'], sortKey: 'YDS' },
  { name: 'receiving', title: 'Réception', cols: ['REC', 'YDS', 'AVG', 'TD', 'TGTS'], sortKey: 'YDS' },
  { name: 'defensive', title: 'Défense', cols: ['TOT', 'SACKS', 'TFL', 'PD', 'QB HTS'], sortKey: 'TOT' },
]

/** Tableaux joueurs par catégorie : [{ name, title, cols, teams: [{ abbr, rows: [{ player, values }] }] }] */
export function playerTables(boxPlayers, game, limit = 4) {
  return TABLES.map((t) => {
    const teams = [game.away.abbr, game.home.abbr].map((abbr) => {
      const cat = boxPlayers?.find((b) => b.abbr === abbr)?.categories.find((c) => c.name === t.name)
      if (!cat) return { abbr, rows: [] }
      const idx = t.cols.map((c) => cat.labels.indexOf(c))
      const sortIdx = cat.labels.indexOf(t.sortKey)
      const rows = cat.athletes
        .map((a) => ({ player: a, values: idx.map((i) => (i >= 0 ? a.stats[i] ?? '—' : '—')), sort: n(a.stats[sortIdx]) }))
        .sort((x, y) => y.sort - x.sort)
        .slice(0, limit)
      return { abbr, rows }
    })
    // Colonnes absentes des deux côtés : on les retire.
    const keep = t.cols.map((_, i) => teams.some((tm) => tm.rows.some((r) => r.values[i] !== '—')))
    return {
      name: t.name,
      title: t.title,
      cols: t.cols.filter((_, i) => keep[i]),
      teams: teams.map((tm) => ({ ...tm, rows: tm.rows.map((r) => ({ ...r, values: r.values.filter((_, i) => keep[i]) })) })),
    }
  }).filter((t) => t.teams.some((tm) => tm.rows.length))
}

/** Ordre d'importance des postes pour l'infirmerie. */
const POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DE', 'DT', 'LB', 'CB', 'S', 'OT', 'G', 'C']
export const byPosition = (a, b) => {
  const ia = POS_ORDER.indexOf(a.position)
  const ib = POS_ORDER.indexOf(b.position)
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
}
