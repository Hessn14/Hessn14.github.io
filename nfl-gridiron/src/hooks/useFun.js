import { useEffect, useRef } from 'react'
import { resolvePicks, getFavorite, getState, POINTS_PER_WIN } from '../lib/store.js'
import { confetti, footballRain, toast } from '../lib/fun.js'

/** Note les pronos terminés et fête les bons (une seule fois par match). */
export function celebratePicks(events) {
  const resolved = resolvePicks(events)
  const wins = resolved.filter((r) => r.result === 'win')
  const losses = resolved.filter((r) => r.result === 'loss')
  if (wins.length) {
    const g = wins[0].game
    const team = g.home.abbr === getState().picks[g.id]?.pick ? g.home : g.away
    toast({
      icon: 'check',
      title: wins.length > 1 ? `${wins.length} pronos gagnants\u00a0!` : 'Bien vu\u00a0!',
      message:
        wins.length > 1
          ? `+${wins.length * POINTS_PER_WIN} points au compteur${losses.length ? ` (${losses.length} raté${losses.length > 1 ? 's' : ''})` : ''}.`
          : `${team.short} l'emporte ${Math.max(g.home.score, g.away.score)}-${Math.min(g.home.score, g.away.score)}. +${POINTS_PER_WIN} points.`,
      colors: [team.color, team.alt],
    })
    confetti({ colors: [team.color, team.alt, '#ffc21a', '#ffffff'] })
  } else if (losses.length) {
    toast({
      icon: 'miss',
      title: losses.length > 1 ? `${losses.length} pronos ratés` : 'Raté…',
      message: 'La prochaine sera la bonne.',
      duration: 3500,
    })
  }
}

/** Pour une semaine affichée (ex. semaine passée) : résolution des pronos seulement. */
export function usePickResults(events) {
  useEffect(() => {
    if (events?.length) celebratePicks(events)
  }, [events])
}

/**
 * Célébrations déclenchées par les données :
 * - pronos nouvellement gagnés → toast + confettis aux couleurs de l'équipe choisie ;
 * - score live qui grimpe de 6 points ou plus → alerte TOUCHDOWN
 *   (confettis si c'est l'équipe favorite ou l'équipe pronostiquée).
 */
export function useCelebrations(events) {
  const prev = useRef(null)

  useEffect(() => {
    if (!events?.length) return

    celebratePicks(events)

    // 2. Touchdowns en direct
    const now = Object.fromEntries(events.map((e) => [e.id, { a: e.away.score ?? 0, h: e.home.score ?? 0, state: e.state }]))
    if (prev.current) {
      const fav = getFavorite()
      const picks = getState().picks
      for (const e of events) {
        const p = prev.current[e.id]
        if (!p || e.state !== 'in') continue
        for (const [side, before, after] of [
          ['away', p.a, now[e.id].a],
          ['home', p.h, now[e.id].h],
        ]) {
          if (after - before < 6) continue
          const team = e[side]
          const mine = team.abbr === fav || picks[e.id]?.pick === team.abbr
          toast({
            icon: 'bolt',
            title: `Touchdown ${team.short}\u00a0!`,
            message: `${e.away.abbr} ${now[e.id].a} - ${now[e.id].h} ${e.home.abbr}${mine ? ' · ton équipe marque\u00a0!' : ''}`,
            colors: [team.color, team.alt],
          })
          if (mine) confetti({ colors: [team.color, team.alt, '#ffffff'], y: 0.4 })
        }
      }
    }
    prev.current = now
  }, [events])
}

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

export function hailMary() {
  footballRain()
  toast({ icon: 'flame', title: 'Hail Mary\u00a0!', message: 'Code secret débloqué. Ça pleut des ballons.', colors: ['#8a4a1f', '#ffc21a'] })
}

/** Code Konami au clavier → pluie de ballons. */
export function useKonami() {
  useEffect(() => {
    let i = 0
    const onKey = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      i = k === KONAMI[i] ? i + 1 : k === KONAMI[0] ? 1 : 0
      if (i === KONAMI.length) {
        i = 0
        hailMary()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** 5 taps rapides sur un élément (le logo) → même effet, pour le mobile. */
export function useTapCombo(count = 5, windowMs = 1500) {
  const taps = useRef([])
  return () => {
    const t = Date.now()
    taps.current = [...taps.current.filter((x) => t - x < windowMs), t]
    if (taps.current.length >= count) {
      taps.current = []
      hailMary()
    }
  }
}
