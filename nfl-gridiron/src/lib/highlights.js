/**
 * Liens « highlights » d'un match terminé.
 * 1. Vidéo ESPN du résumé (champ `videos`), si ESPN en publie une.
 * 2. Recherche YouTube ciblée sur les résumés officiels NFL (toujours disponible).
 * 3. Page du match sur ESPN.com (matchs réels uniquement).
 */
export const seasonOf = (date) => {
  const d = new Date(date)
  return d.getUTCMonth() < 2 ? d.getUTCFullYear() - 1 : d.getUTCFullYear()
}

export function highlightLinks(game, weekLabel, videos = []) {
  const real = /^\d+$/.test(game.id)
  const video = videos.find((v) => /highlight/i.test(v.headline)) ?? videos[0] ?? null
  // Format des titres de la chaîne NFL : « Steelers vs. Bengals Game Highlights | NFL 2025 Week 7 »
  const q = `${game.away.short} vs. ${game.home.short} Game Highlights NFL ${seasonOf(game.date)} ${weekLabel ?? ''}`.trim()
  return {
    video,
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    espn: real ? `https://www.espn.com/nfl/game/_/gameId/${game.id}` : null,
  }
}
