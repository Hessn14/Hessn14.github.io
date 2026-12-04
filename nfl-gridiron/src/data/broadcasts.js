/**
 * Programme TV France, semaine par semaine.
 *
 * Mise à jour hebdomadaire : ajouter une entrée `semaine` sous la saison,
 * à partir du programme publié (beIN SPORTS / DAZN / L'Équipe…).
 * Clé de semaine : `${seasontype}-${week}` → '2-13' = saison régulière, Week 13 ;
 * playoffs : '3-1' Wild Card, '3-2' Division, '3-3' Finales de conférence, '3-5' Super Bowl.
 *
 * - games[].away / home : abréviations ESPN (voir lib/teams.js).
 * - games[].kickoff : heure UTC (l'appli l'affiche à l'heure locale de l'utilisateur).
 * - games[].channels : identifiants de CHANNELS (lib/broadcasts.js). Vide → NFL Game Pass.
 * - redzone : multiplex RedZone (facultatif) ; byes : équipes au repos (facultatif).
 */
export const BROADCASTS = {
  2026: {
    '2-13': {
      source: 'Programme NFL Week 13 (France) — 2 déc. 2026',
      redzone: { kickoff: '2026-12-06T18:00:00Z', channels: ['bein4'] },
      byes: ['BAL', 'IND', 'LV', 'NYJ'],
      games: [
        // Vendredi 4 déc. (Thursday Night Football)
        { away: 'KC', home: 'LAR', kickoff: '2026-12-04T01:15:00Z', channels: ['bein2'] },
        // Dimanche 6 déc. — 19:00
        { away: 'DET', home: 'ATL', kickoff: '2026-12-06T18:00:00Z', channels: ['dazn_free'] },
        { away: 'JAX', home: 'CHI', kickoff: '2026-12-06T18:00:00Z', channels: ['bein1'] },
        { away: 'CIN', home: 'CLE', kickoff: '2026-12-06T18:00:00Z', channels: [] },
        { away: 'GB', home: 'NO', kickoff: '2026-12-06T18:00:00Z', channels: [] },
        { away: 'SF', home: 'NYG', kickoff: '2026-12-06T18:00:00Z', channels: [] },
        { away: 'LAC', home: 'TB', kickoff: '2026-12-06T18:00:00Z', channels: [] },
        { away: 'WSH', home: 'TEN', kickoff: '2026-12-06T18:00:00Z', channels: [] },
        // Dimanche 6 déc. — 22:05 / 22:25
        { away: 'PHI', home: 'ARI', kickoff: '2026-12-06T21:05:00Z', channels: [] },
        { away: 'MIA', home: 'DEN', kickoff: '2026-12-06T21:05:00Z', channels: [] },
        { away: 'CAR', home: 'MIN', kickoff: '2026-12-06T21:25:00Z', channels: [] },
        { away: 'BUF', home: 'NE', kickoff: '2026-12-06T21:25:00Z', channels: ['bein1', 'lequipe'] },
        // Lundi 7 déc. (Sunday Night Football)
        { away: 'HOU', home: 'PIT', kickoff: '2026-12-07T01:20:00Z', channels: ['bein1'] },
        // Mardi 8 déc. (Monday Night Football)
        { away: 'DAL', home: 'SEA', kickoff: '2026-12-08T01:15:00Z', channels: ['bein2'] },
      ],
    },
  },
}
