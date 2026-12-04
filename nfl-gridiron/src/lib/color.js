/** Luminance relative WCAG d'une couleur #rrggbb. */
export function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return 0
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Version d'une couleur d'équipe sur laquelle du texte blanc reste lisible :
 * les couleurs claires (or des Steelers, des Saints…) sont assombries.
 */
export function deep(hex) {
  return luminance(hex) > 0.3 ? `color-mix(in srgb, ${hex} 68%, #0a1030)` : hex
}

/** Couleur éclaircie (mélange avec du blanc) en rgb() : pour le feu d'artifice sur fond sombre. */
export function lighten(hex, amount = 0.3) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return '#ffffff'
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
  const mix = (c) => Math.round(c + (255 - c) * amount)
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

/** Couleurs vives d'une équipe pour un fond sombre (les couleurs très foncées sont relevées). */
export function vivid(team) {
  const base = (c) => lighten(c, luminance(c) < 0.05 ? 0.45 : luminance(c) < 0.15 ? 0.25 : 0.05)
  return [base(team.color), base(team.alt), '#ffffff', lighten(team.color, 0.6)]
}
