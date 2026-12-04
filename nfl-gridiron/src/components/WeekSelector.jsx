import { useEffect, useRef } from 'react'
import { formatRange } from '../lib/format.js'
import { Icon } from './ui.jsx'

export default function WeekSelector({ calendar, selectedKey, currentKey, onSelect }) {
  const scroller = useRef(null)
  const idx = calendar.findIndex((e) => e.key === selectedKey)
  const selected = calendar[idx]

  // Centre la pastille active dans la bande défilante (sans faire défiler la page).
  useEffect(() => {
    const box = scroller.current
    const el = box?.querySelector(`[data-key="${selectedKey}"]`)
    if (!el) return
    box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
  }, [selectedKey, calendar.length])

  const go = (d) => {
    const e = calendar[idx + d]
    if (e) onSelect(e)
  }
  const isCurrent = selectedKey === currentKey
  const firstPost = calendar.findIndex((e) => e.seasontype === 3)

  return (
    <div className="mb-7">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 key={selectedKey} className="animate-rise font-punch text-5xl leading-[0.9] sm:text-7xl">
            <span className="text-gradient pr-2">{selected?.label ?? 'Calendrier'}</span>
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
            {selected && formatRange(selected.start, selected.end)}
            {isCurrent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-win px-2.5 py-0.5 text-xs font-bold text-white">
                <span className="size-1.5 rounded-full bg-white" /> Semaine en cours
              </span>
            )}
          </p>
        </div>
        {!isCurrent && currentKey && (
          <button
            onClick={() => onSelect(calendar.find((e) => e.key === currentKey))}
            className="-skew-x-6 rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white shadow-lg shadow-ink/20 transition hover:bg-electric"
          >
            <span className="inline-block skew-x-6">↺ Semaine en cours</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-2xl bg-white/70 p-1.5 shadow-sm ring-1 ring-line backdrop-blur">
        <ArrowButton onClick={() => go(-1)} disabled={idx <= 0} label="Semaine précédente">
          <Icon.ChevronLeft />
        </ArrowButton>

        <div ref={scroller} className="no-scrollbar relative flex flex-1 snap-x gap-1.5 overflow-x-auto px-1 py-1.5" role="tablist" aria-label="Choisir une semaine">
          {calendar.map((e, i) => {
            const active = e.key === selectedKey
            const current = e.key === currentKey
            const post = e.seasontype === 3
            return (
              <div key={e.key} className="flex shrink-0 items-center gap-1.5">
                {i === firstPost && <span className="px-1.5 font-punch text-sm text-pink">Playoffs</span>}
                <button
                  data-key={e.key}
                  role="tab"
                  aria-selected={active}
                  title={e.label}
                  onClick={() => onSelect(e)}
                  className={`relative h-10 min-w-11 -skew-x-12 snap-center rounded-lg px-3 font-display text-lg font-black italic tabular-nums transition duration-200 ${
                    active
                      ? `scale-110 text-white shadow-lg ${post ? 'bg-gradient-to-br from-coral to-pink shadow-pink/40' : 'bg-gradient-to-br from-electric to-violet shadow-electric/40'}`
                      : post
                        ? 'bg-coral-soft text-coral hover:bg-coral hover:text-white'
                        : 'bg-paper text-muted hover:bg-electric-soft hover:text-electric'
                  }`}
                >
                  <span className="inline-block skew-x-12">{e.short}</span>
                  {current && !active && <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-white bg-win" />}
                </button>
              </div>
            )
          })}
        </div>

        <ArrowButton onClick={() => go(1)} disabled={idx < 0 || idx >= calendar.length - 1} label="Semaine suivante">
          <Icon.ChevronRight />
        </ArrowButton>
      </div>
    </div>
  )
}

function ArrowButton({ children, label, ...props }) {
  return (
    <button
      aria-label={label}
      className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-white transition hover:bg-electric disabled:pointer-events-none disabled:opacity-25"
      {...props}
    >
      {children}
    </button>
  )
}
