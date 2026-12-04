/**
 * Référentiel statique des 32 franchises : conférence, division, couleurs, stade.
 * Sert à (1) rattacher chaque équipe à sa division dans le classement,
 * (2) harmoniser les couleurs, (3) alimenter le jeu de données de secours.
 */
export const TEAMS = {
  // AFC
  BUF: { name: 'Buffalo Bills', short: 'Bills', conf: 'AFC', div: 'Est', color: '00338D', alt: 'C60C30', stadium: 'Highmark Stadium', city: 'Orchard Park, NY' },
  MIA: { name: 'Miami Dolphins', short: 'Dolphins', conf: 'AFC', div: 'Est', color: '008E97', alt: 'FC4C02', stadium: 'Hard Rock Stadium', city: 'Miami Gardens, FL' },
  NE: { name: 'New England Patriots', short: 'Patriots', conf: 'AFC', div: 'Est', color: '002244', alt: 'C60C30', stadium: 'Gillette Stadium', city: 'Foxborough, MA' },
  NYJ: { name: 'New York Jets', short: 'Jets', conf: 'AFC', div: 'Est', color: '125740', alt: '000000', stadium: 'MetLife Stadium', city: 'East Rutherford, NJ' },
  BAL: { name: 'Baltimore Ravens', short: 'Ravens', conf: 'AFC', div: 'Nord', color: '241773', alt: '9E7C0C', stadium: 'M&T Bank Stadium', city: 'Baltimore, MD' },
  CIN: { name: 'Cincinnati Bengals', short: 'Bengals', conf: 'AFC', div: 'Nord', color: 'FB4F14', alt: '000000', stadium: 'Paycor Stadium', city: 'Cincinnati, OH' },
  CLE: { name: 'Cleveland Browns', short: 'Browns', conf: 'AFC', div: 'Nord', color: '311D00', alt: 'FF3C00', stadium: 'Huntington Bank Field', city: 'Cleveland, OH' },
  PIT: { name: 'Pittsburgh Steelers', short: 'Steelers', conf: 'AFC', div: 'Nord', color: 'FFB612', alt: '101820', stadium: 'Acrisure Stadium', city: 'Pittsburgh, PA' },
  HOU: { name: 'Houston Texans', short: 'Texans', conf: 'AFC', div: 'Sud', color: '03202F', alt: 'A71930', stadium: 'NRG Stadium', city: 'Houston, TX' },
  IND: { name: 'Indianapolis Colts', short: 'Colts', conf: 'AFC', div: 'Sud', color: '002C5F', alt: 'A2AAAD', stadium: 'Lucas Oil Stadium', city: 'Indianapolis, IN' },
  JAX: { name: 'Jacksonville Jaguars', short: 'Jaguars', conf: 'AFC', div: 'Sud', color: '006778', alt: 'D7A22A', stadium: 'EverBank Stadium', city: 'Jacksonville, FL' },
  TEN: { name: 'Tennessee Titans', short: 'Titans', conf: 'AFC', div: 'Sud', color: '0C2340', alt: '4B92DB', stadium: 'Nissan Stadium', city: 'Nashville, TN' },
  DEN: { name: 'Denver Broncos', short: 'Broncos', conf: 'AFC', div: 'Ouest', color: 'FB4F14', alt: '002244', stadium: 'Empower Field at Mile High', city: 'Denver, CO' },
  KC: { name: 'Kansas City Chiefs', short: 'Chiefs', conf: 'AFC', div: 'Ouest', color: 'E31837', alt: 'FFB81C', stadium: 'GEHA Field at Arrowhead Stadium', city: 'Kansas City, MO' },
  LV: { name: 'Las Vegas Raiders', short: 'Raiders', conf: 'AFC', div: 'Ouest', color: '000000', alt: 'A5ACAF', stadium: 'Allegiant Stadium', city: 'Las Vegas, NV' },
  LAC: { name: 'Los Angeles Chargers', short: 'Chargers', conf: 'AFC', div: 'Ouest', color: '0080C6', alt: 'FFC20E', stadium: 'SoFi Stadium', city: 'Inglewood, CA' },
  // NFC
  DAL: { name: 'Dallas Cowboys', short: 'Cowboys', conf: 'NFC', div: 'Est', color: '003594', alt: '869397', stadium: 'AT&T Stadium', city: 'Arlington, TX' },
  NYG: { name: 'New York Giants', short: 'Giants', conf: 'NFC', div: 'Est', color: '0B2265', alt: 'A71930', stadium: 'MetLife Stadium', city: 'East Rutherford, NJ' },
  PHI: { name: 'Philadelphia Eagles', short: 'Eagles', conf: 'NFC', div: 'Est', color: '004C54', alt: 'A5ACAF', stadium: 'Lincoln Financial Field', city: 'Philadelphia, PA' },
  WSH: { name: 'Washington Commanders', short: 'Commanders', conf: 'NFC', div: 'Est', color: '5A1414', alt: 'FFB612', stadium: 'Northwest Stadium', city: 'Landover, MD' },
  CHI: { name: 'Chicago Bears', short: 'Bears', conf: 'NFC', div: 'Nord', color: '0B162A', alt: 'C83803', stadium: 'Soldier Field', city: 'Chicago, IL' },
  DET: { name: 'Detroit Lions', short: 'Lions', conf: 'NFC', div: 'Nord', color: '0076B6', alt: 'B0B7BC', stadium: 'Ford Field', city: 'Detroit, MI' },
  GB: { name: 'Green Bay Packers', short: 'Packers', conf: 'NFC', div: 'Nord', color: '203731', alt: 'FFB612', stadium: 'Lambeau Field', city: 'Green Bay, WI' },
  MIN: { name: 'Minnesota Vikings', short: 'Vikings', conf: 'NFC', div: 'Nord', color: '4F2683', alt: 'FFC62F', stadium: 'U.S. Bank Stadium', city: 'Minneapolis, MN' },
  ATL: { name: 'Atlanta Falcons', short: 'Falcons', conf: 'NFC', div: 'Sud', color: 'A71930', alt: '000000', stadium: 'Mercedes-Benz Stadium', city: 'Atlanta, GA' },
  CAR: { name: 'Carolina Panthers', short: 'Panthers', conf: 'NFC', div: 'Sud', color: '0085CA', alt: '101820', stadium: 'Bank of America Stadium', city: 'Charlotte, NC' },
  NO: { name: 'New Orleans Saints', short: 'Saints', conf: 'NFC', div: 'Sud', color: 'B39B6B', alt: '101820', stadium: 'Caesars Superdome', city: 'New Orleans, LA' },
  TB: { name: 'Tampa Bay Buccaneers', short: 'Buccaneers', conf: 'NFC', div: 'Sud', color: 'D50A0A', alt: '34302B', stadium: 'Raymond James Stadium', city: 'Tampa, FL' },
  ARI: { name: 'Arizona Cardinals', short: 'Cardinals', conf: 'NFC', div: 'Ouest', color: '97233F', alt: '000000', stadium: 'State Farm Stadium', city: 'Glendale, AZ' },
  LAR: { name: 'Los Angeles Rams', short: 'Rams', conf: 'NFC', div: 'Ouest', color: '003594', alt: 'FFA300', stadium: 'SoFi Stadium', city: 'Inglewood, CA' },
  SF: { name: 'San Francisco 49ers', short: '49ers', conf: 'NFC', div: 'Ouest', color: 'AA0000', alt: 'B3995D', stadium: "Levi's Stadium", city: 'Santa Clara, CA' },
  SEA: { name: 'Seattle Seahawks', short: 'Seahawks', conf: 'NFC', div: 'Ouest', color: '002244', alt: '69BE28', stadium: 'Lumen Field', city: 'Seattle, WA' },
}

export const ALL_ABBRS = Object.keys(TEAMS)
export const CONFERENCES = ['AFC', 'NFC']
export const DIVISIONS = ['Est', 'Nord', 'Sud', 'Ouest']

/** Les APIs n'utilisent pas toujours les mêmes abréviations. */
const ALIASES = { WAS: 'WSH', JAC: 'JAX', LA: 'LAR', OAK: 'LV', SD: 'LAC', STL: 'LAR' }

export function canonicalAbbr(abbr) {
  if (!abbr) return ''
  const up = String(abbr).toUpperCase()
  return ALIASES[up] ?? up
}

export function logoUrl(abbr) {
  return `https://a.espncdn.com/i/teamlogos/nfl/500/${canonicalAbbr(abbr).toLowerCase()}.png`
}

export function teamMeta(abbr) {
  return TEAMS[canonicalAbbr(abbr)] ?? null
}
