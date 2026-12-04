/** Formatage FR, toujours dans le fuseau horaire de l'utilisateur. */

export const userTimeZone = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'
  } catch {
    return 'Europe/Paris'
  }
})()

const LOCALE = 'fr-FR'
const fmt = (opts) => new Intl.DateTimeFormat(LOCALE, { timeZone: userTimeZone, ...opts })

const fTime = fmt({ hour: '2-digit', minute: '2-digit' })
const fDayShort = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
const fDayLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const fDayKey = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' })
const fRangeDay = fmt({ day: 'numeric', month: 'short' })

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

export const formatTime = (d) => fTime.format(new Date(d))
export const formatDayShort = (d) => capitalize(fDayShort.format(new Date(d)))
export const formatDayLong = (d) => capitalize(fDayLong.format(new Date(d)))
export const dayKey = (d) => fDayKey.format(new Date(d))

/** « Dim. 7 déc. · 19:00 » */
export const formatKickoff = (d) => `${formatDayShort(d)} · ${formatTime(d)}`

/** Libellé court du fuseau, ex. « UTC+1 » ou « CET ». */
export function tzShortName(d = new Date()) {
  try {
    const part = fmt({ timeZoneName: 'short' })
      .formatToParts(new Date(d))
      .find((p) => p.type === 'timeZoneName')
    return part?.value ?? userTimeZone
  } catch {
    return userTimeZone
  }
}

/** « 2 – 8 déc. » à partir des bornes d'une semaine NFL. */
export function formatRange(start, end) {
  if (!start || !end) return ''
  const a = new Date(start)
  const b = new Date(new Date(end).getTime() - 12 * 3600 * 1000)
  return `${fRangeDay.format(a)} – ${fRangeDay.format(b)}`
}

/** 0.75 → « .750 », 1 → « 1.000 » (format NFL). */
export function formatPct(v) {
  if (v == null || Number.isNaN(v)) return '—'
  const s = Number(v).toFixed(3)
  return s.startsWith('0') ? s.slice(1) : s
}

/** 12 → « +12 », -5 → « −5 » (vrai signe moins, aligné). */
export function formatDiff(n) {
  if (n == null || Number.isNaN(n)) return '—'
  if (n > 0) return `+${n}`
  if (n < 0) return `−${Math.abs(n)}`
  return '0'
}

export const pad2 = (n) => String(n).padStart(2, '0')
