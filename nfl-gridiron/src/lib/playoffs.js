/**
 * Playoffs prévisionnels (format NFL à 14 équipes).
 * - 7 seeds par conférence : 4 leaders de division (1–4) + 3 wild cards (5–7).
 * - Wild Card : 2-7, 3-6, 4-5 ; le seed 1 est exempté.
 * - Tour de division : le seed 1 reçoit le plus « petit » seed restant, les deux autres s'affrontent.
 * - Finale de conférence, puis Super Bowl.
 * Aucune prédiction automatique : le vainqueur d'un duel est le résultat réel (si joué),
 * sinon le choix de l'utilisateur, sinon personne (« à déterminer »).
 */
import { byRecord } from './normalize.js'

export const ROUNDS = {
  WC: 'Wild Card',
  DIV: 'Tour de division',
  CONF: 'Finale de conférence',
  SB: 'Super Bowl',
}

/** Photo de la course aux playoffs : seeds 1–7 et les 3 premières équipes dehors. */
export function playoffPicture(standings) {
  const out = {}
  for (const conf of ['AFC', 'NFC']) {
    const teams = (standings?.conferences?.[conf]?.divisions ?? []).flatMap((d) => d.teams.map((t) => ({ ...t, conf, division: d.name })))
    const seeds = teams.filter((t) => t.seed && t.seed <= 7).sort((a, b) => a.seed - b.seed)
    const seventh = seeds[6]
    const bubble = teams
      .filter((t) => !(t.seed && t.seed <= 7))
      .sort(byRecord)
      .slice(0, 3)
      .map((t) => ({ ...t, gb: seventh ? (seventh.w - t.w + (t.l - seventh.l)) / 2 : null }))
    out[conf] = { seeds, bubble }
  }
  return out
}


/** Clé stable d'un duel : change si les affiches changent (les anciens choix sont alors ignorés). */
export const matchKey = (round, a, b) => `${round}:${[a.abbr, b.abbr].sort().join('-')}`
const pairKey = (a, b) => [a, b].sort().join('-')

function match(round, a, b, picks, real) {
  if (!a || !b) return { round, a: a ?? null, b: b ?? null, winner: null, source: null, key: null }
  // Le mieux classé en premier (il reçoit) ; au Super Bowl, l'AFC est listée en premier.
  const [hi, lo] = round === 'SB' || (a.seed ?? 99) <= (b.seed ?? 99) ? [a, b] : [b, a]
  const key = matchKey(round, hi, lo)
  const r = real?.[pairKey(hi.abbr, lo.abbr)]
  const pick = picks?.[key]
  let winner
  let source
  if (r) {
    winner = r.winner === hi.abbr ? hi : lo
    source = 'real'
  } else if (pick === hi.abbr || pick === lo.abbr) {
    winner = pick === hi.abbr ? hi : lo
    source = 'pick'
  } else {
    winner = null
    source = null
  }
  return { round, a: hi, b: lo, winner, source, key, score: r?.score ?? null }
}

function conferenceBracket(conf, seeds, picks, real) {
  const s = (n) => seeds[n - 1]
  const wc = [
    [2, 7],
    [3, 6],
    [4, 5],
  ].map(([x, y]) => match('WC', s(x), s(y), picks, real))
  // Le seed 1 reçoit le plus « petit » seed restant : il faut connaître les 3 vainqueurs du Wild Card.
  const left = wc.map((m) => m.winner).filter(Boolean).sort((x, y) => x.seed - y.seed)
  const ready = left.length === 3
  const div = [match('DIV', s(1), ready ? left[2] : null, picks, real), match('DIV', ready ? left[0] : null, ready ? left[1] : null, picks, real)]
  const final = match('CONF', div[0].winner, div[1].winner, picks, real)
  return { conf, bye: s(1), wc, div, final, champion: final.winner }
}

export function buildBracket(picture, picks = {}, real = {}) {
  const AFC = conferenceBracket('AFC', picture.AFC.seeds, picks, real)
  const NFC = conferenceBracket('NFC', picture.NFC.seeds, picks, real)
  const sb = match('SB', AFC.champion, NFC.champion, picks, real)
  return { AFC, NFC, sb, champion: sb.winner }
}

/**
 * Simulation aléatoire, tour par tour : la probabilité de victoire suit le
 * pourcentage de victoires de chaque équipe. Les résultats réels sont conservés.
 */
export function simulateBracket(picture, real = {}) {
  const picks = {}
  const roundsOf = (b) => ({
    WC: [...b.AFC.wc, ...b.NFC.wc],
    DIV: [...b.AFC.div, ...b.NFC.div],
    CONF: [b.AFC.final, b.NFC.final],
    SB: [b.sb],
  })
  for (const round of ['WC', 'DIV', 'CONF', 'SB']) {
    const current = roundsOf(buildBracket(picture, picks, real))[round]
    for (const m of current) {
      if (!m.key || m.source === 'real') continue
      const pa = m.a.pct + 0.08
      const pb = m.b.pct + 0.08
      picks[m.key] = Math.random() < pa / (pa + pb) ? m.a.abbr : m.b.abbr
    }
  }
  return picks
}

/** Résultats réels des playoffs à partir des scoreboards de la phase finale. */
export function realResults(scoreboards = []) {
  const out = {}
  for (const sb of scoreboards) {
    for (const g of sb?.events ?? []) {
      if (g.state !== 'post' || g.seasontype !== 3 || g.home.score == null || g.home.score === g.away.score) continue
      const w = g.home.score > g.away.score ? g.home : g.away
      out[pairKey(g.home.abbr, g.away.abbr)] = { winner: w.abbr, score: `${g.away.abbr} ${g.away.score} - ${g.home.score} ${g.home.abbr}` }
    }
  }
  return out
}

/** Nombre de duels décidés (choix ou résultat réel) sur les 13 du tableau. */
export function bracketProgress(b) {
  const all = [...b.AFC.wc, ...b.NFC.wc, ...b.AFC.div, ...b.NFC.div, b.AFC.final, b.NFC.final, b.sb]
  return { done: all.filter((m) => m.winner).length, total: all.length }
}
