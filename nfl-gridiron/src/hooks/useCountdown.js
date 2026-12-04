import { useEffect, useState } from 'react'

export function breakdown(ms) {
  const total = Math.max(0, ms)
  return {
    days: Math.floor(total / 86400e3),
    hours: Math.floor(total / 3600e3) % 24,
    minutes: Math.floor(total / 60e3) % 60,
    seconds: Math.floor(total / 1e3) % 60,
    done: ms <= 0,
    ms,
  }
}

/** Compte à rebours temps réel, synchronisé sur le changement de seconde. */
export function useCountdown(target) {
  const t = target ? new Date(target).getTime() : null
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (t == null) return
    let interval
    const align = setTimeout(() => {
      setNow(Date.now())
      interval = setInterval(() => setNow(Date.now()), 1000)
    }, 1000 - (Date.now() % 1000))
    return () => {
      clearTimeout(align)
      clearInterval(interval)
    }
  }, [t])

  return t == null ? null : breakdown(t - now)
}
