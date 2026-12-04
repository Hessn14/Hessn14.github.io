/**
 * Diffuseurs TV (France) : logos + recherche du diffuseur d'un match.
 * Sans chaîne connue pour un match, on affiche NFL Game Pass (tous les matchs y sont diffusés).
 */
import { BROADCASTS } from '../data/broadcasts.js'
import { canonicalAbbr } from './teams.js'
import bein1 from '../assets/channels/bein1.png'
import bein2 from '../assets/channels/bein2.png'
import bein4 from '../assets/channels/bein4.png'
import daznFree from '../assets/channels/dazn_free.png'
import dazn from '../assets/channels/dazn.png'
import lequipe from '../assets/channels/lequipe.png'
import gamepass from '../assets/channels/gamepass.png'
import redzone from '../assets/channels/redzone.png'

export const CHANNELS = {
  bein1: { name: 'beIN SPORTS 1', logo: bein1 },
  bein2: { name: 'beIN SPORTS 2', logo: bein2 },
  bein4: { name: 'beIN SPORTS 4', logo: bein4 },
  dazn_free: { name: 'Gratuit sur DAZN', logo: daznFree },
  dazn: { name: 'DAZN', logo: dazn },
  lequipe: { name: "L'Équipe", logo: lequipe },
  gamepass: { name: 'NFL Game Pass', logo: gamepass },
  redzone: { name: 'NFL RedZone', logo: redzone },
}

export const GAME_PASS = CHANNELS.gamepass

/** Programme d'une semaine, ou null s'il n'a pas encore été saisi. */
export function weekBroadcasts(season, seasontype, week) {
  return BROADCASTS[season]?.[`${seasontype}-${week}`] ?? null
}

const seasonOf = (date) => {
  const d = new Date(date)
  return d.getUTCMonth() < 2 ? d.getUTCFullYear() - 1 : d.getUTCFullYear()
}

/**
 * Chaînes d'un match : liste de { name, logo }. Jamais vide (NFL Game Pass par défaut).
 * `known` indique si le programme de la semaine a été saisi.
 */
export function channelsFor(game) {
  const wk = weekBroadcasts(seasonOf(game.date), game.seasontype ?? 2, game.week)
  const a = canonicalAbbr(game.away.abbr)
  const h = canonicalAbbr(game.home.abbr)
  const entry = wk?.games.find((g) => (g.away === a && g.home === h) || (g.away === h && g.home === a))
  const list = (entry?.channels ?? []).map((id) => CHANNELS[id]).filter(Boolean)
  return { channels: list.length ? list : [GAME_PASS], known: Boolean(entry), gamePassOnly: !list.length }
}
