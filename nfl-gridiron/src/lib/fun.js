/**
 * Effets « fun » : confettis (canvas, sans dépendance), pluie de ballons, toasts.
 * Tout est coupé ou réduit si l'utilisateur préfère moins d'animations.
 */
import { useSyncExternalStore } from 'react'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/* -------------------------------------------------------------- Confettis */

let layer = null
let particles = []
let raf = 0

function ensureLayer() {
  // En plein écran natif, seul l'élément plein écran est affiché : le canvas doit y être.
  const host = document.fullscreenElement ?? document.body
  if (layer) {
    if (layer.parentNode !== host) host.appendChild(layer)
    return layer
  }
  const c = document.createElement('canvas')
  c.setAttribute('aria-hidden', 'true')
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '9999' })
  host.appendChild(c)
  layer = c
  return c
}

function resize(c) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  c.width = window.innerWidth * dpr
  c.height = window.innerHeight * dpr
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
}

function drawBall(ctx, p) {
  ctx.fillStyle = '#8a4a1f'
  ctx.beginPath()
  ctx.ellipse(0, 0, p.size * 1.25, p.size * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-p.size * 0.55, 0)
  ctx.lineTo(p.size * 0.55, 0)
  for (let i = -2; i <= 2; i++) {
    ctx.moveTo(i * p.size * 0.22, -p.size * 0.2)
    ctx.lineTo(i * p.size * 0.22, p.size * 0.2)
  }
  ctx.stroke()
}

function tick() {
  const c = layer
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, c.width, c.height)
  const H = window.innerHeight
  particles = particles.filter((p) => p.y < H + 60 && p.life-- > 0)
  for (const p of [...particles]) {
    if (p.shape === 'rocket') {
      const px = p.x
      const py = p.y
      p.vy += p.gravity
      p.x += p.vx
      p.y += p.vy
      ctx.strokeStyle = p.color
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(px - p.vx * 3, py - p.vy * 3)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      ctx.globalAlpha = 1
      if (p.y <= p.targetY || p.vy >= -1.5) {
        explode(p)
        p.life = 0
      }
      continue
    }
    if (p.shape === 'spark') {
      const px = p.x
      const py = p.y
      p.vx *= p.drag
      p.vy = p.vy * p.drag + p.gravity
      p.x += p.vx
      p.y += p.vy
      const a = Math.max(0, p.life / p.max)
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = a
      ctx.strokeStyle = p.color
      ctx.lineWidth = p.size
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(px - p.vx * 1.5, py - p.vy * 1.5)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      if (p.twinkle && Math.random() < 0.3) {
        ctx.fillStyle = '#fff'
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      continue
    }
    p.vx *= p.drag
    p.vy = p.vy * p.drag + p.gravity
    p.x += p.vx + Math.sin(p.wobble += 0.08) * p.sway
    p.y += p.vy
    p.rot += p.vr
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    if (p.shape === 'ball') drawBall(ctx, p)
    else {
      ctx.fillStyle = p.color
      ctx.scale(1, Math.cos(p.wobble * 1.7)) // effet de rotation 3D
      if (p.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
        ctx.fill()
      } else ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66)
    }
    ctx.restore()
  }
  if (particles.length) raf = requestAnimationFrame(tick)
  else {
    layer.remove()
    layer = null
    raf = 0
  }
}

function start() {
  const c = ensureLayer()
  resize(c)
  if (!raf) raf = requestAnimationFrame(tick)
}

const PALETTE = ['#2457ff', '#8b3dff', '#ff3d8b', '#ff4d2e', '#ffc21a', '#12c2ff', '#12b981']

/** Explosion de confettis depuis un point (coordonnées relatives 0–1). */
export function confetti({ colors = PALETTE, count = 160, x = 0.5, y = 0.6, spread = 1 } = {}) {
  if (typeof window === 'undefined' || reduced()) return
  const W = window.innerWidth
  const H = window.innerHeight
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9 * spread
    const speed = 9 + Math.random() * 11
    particles.push({
      x: x * W,
      y: y * H,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 0.32,
      drag: 0.985,
      size: 7 + Math.random() * 7,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      wobble: Math.random() * 10,
      sway: Math.random() * 0.8,
      color: colors[i % colors.length],
      shape: Math.random() < 0.25 ? 'circle' : 'rect',
      life: 400,
    })
  }
  start()
}

/* ------------------------------------------------------- Feu d'artifice */

function explode(p) {
  const scale = Math.min(1.6, Math.max(0.7, window.innerWidth / 1100))
  const count = 90 + Math.floor(Math.random() * 40)
  const ring = Math.random() < 0.35 // certaines bombes font un anneau net
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.08
    const speed = (ring ? 5.2 : 1.5 + Math.random() * 4.2) * scale
    const max = 60 + Math.random() * 45
    particles.push({
      shape: 'spark',
      x: p.x,
      y: p.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 0.055,
      drag: 0.975,
      size: 2.2 + Math.random() * 2,
      color: p.colors[i % p.colors.length],
      twinkle: Math.random() < 0.35,
      life: max,
      max,
    })
  }
}

/**
 * Feu d'artifice : des fusées montent depuis le bas et explosent
 * en gerbes aux couleurs données (couleurs de l'équipe).
 */
export function fireworks({ colors = PALETTE, bursts = 7, duration = 2800 } = {}) {
  if (typeof window === 'undefined' || reduced()) return
  for (let i = 0; i < bursts; i++) {
    setTimeout(() => {
      const W = window.innerWidth
      const H = window.innerHeight
      particles.push({
        shape: 'rocket',
        x: W * (0.12 + Math.random() * 0.76),
        y: H + 10,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(H * 0.017 + Math.random() * H * 0.006),
        gravity: 0.16,
        targetY: H * (0.12 + Math.random() * 0.33),
        color: colors[i % colors.length],
        colors,
        life: 400,
      })
      start()
    }, i === 0 ? 0 : (i / bursts) * duration + Math.random() * 220)
  }
}

/** Pluie de ballons de football (easter egg). */
export function footballRain({ count = 70, duration = 2600 } = {}) {
  if (typeof window === 'undefined' || reduced()) return
  const W = window.innerWidth
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      particles.push({
        x: Math.random() * W,
        y: -40,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 3,
        gravity: 0.12,
        drag: 0.995,
        size: 12 + Math.random() * 10,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.15,
        wobble: Math.random() * 10,
        sway: 0.6,
        shape: 'ball',
        life: 600,
      })
      start()
    }, Math.random() * duration)
  }
}

/* ------------------------------------------------------------------ Toasts */

let toasts = []
const toastListeners = new Set()
const emit = () => toastListeners.forEach((l) => l())
let nextId = 1

/**
 * @param {{ title: string, message?: string, colors?: string[], icon?: 'star'|'bolt'|'flame'|'check'|'miss', duration?: number }} t
 */
export function toast(t) {
  const id = nextId++
  toasts = [...toasts.slice(-3), { id, ...t }]
  emit()
  setTimeout(() => dismissToast(id), t.duration ?? 5000)
  return id
}

export function dismissToast(id) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

const subscribeToasts = (l) => {
  toastListeners.add(l)
  return () => toastListeners.delete(l)
}
export const useToasts = () => useSyncExternalStore(subscribeToasts, () => toasts, () => toasts)
