import { useState } from 'react'
import { Icon, TeamLogo } from './ui.jsx'
import Ticker from './Ticker.jsx'
import TeamPicker from './TeamPicker.jsx'
import { useFavorite } from '../lib/store.js'
import { TEAMS, logoUrl } from '../lib/teams.js'
import { deep } from '../lib/color.js'
import { useTapCombo } from '../hooks/useFun.js'

const TABS = [
  { id: 'calendrier', label: 'Calendrier', icon: Icon.Calendar },
  { id: 'classement', label: 'Classement', icon: Icon.Trophy },
  { id: 'playoffs', label: 'Playoffs', icon: Icon.Bracket },
]

export default function Header({ tab, onTab, events }) {
  const fav = useFavorite()
  const [picking, setPicking] = useState(false)
  const tap = useTapCombo()
  const meta = fav ? TEAMS[fav] : null
  const favTeam = meta && { abbr: fav, logo: logoUrl(fav), color: `#${meta.color}` }

  // L'équipe favorite prend la place du dégradé par défaut.
  const style = meta ? { background: `linear-gradient(100deg, ${deep(`#${meta.color}`)} 0%, ${deep(`#${meta.color}`)} 45%, ${deep(`#${meta.alt}`)} 100%)` } : undefined

  return (
    <header className="sticky top-0 z-40 shadow-lg shadow-violet/15">
      <div className={`relative overflow-hidden text-white transition-[background] duration-700 ${meta ? '' : 'bg-gradient-to-r from-electric via-violet to-pink'}`} style={style}>
        <div aria-hidden className="diag-stripes absolute inset-0" />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
          <a
            href="#calendrier"
            onClick={(e) => {
              e.preventDefault()
              tap()
              onTab('calendrier')
            }}
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="grid size-9 shrink-0 -rotate-6 place-items-center rounded-xl bg-white shadow-lg transition hover:rotate-0 active:scale-90 sm:size-10">
              <img src="/favicon.svg" alt="" className="size-8" />
            </span>
            <span className="hidden leading-none min-[420px]:block">
              <span className="block font-punch text-[24px] leading-none sm:text-[28px]">Gridiron</span>
              <span className="block text-[11px] font-semibold tracking-[0.18em] whitespace-nowrap text-white/75 uppercase">
                {meta ? `Go ${meta.short} !` : 'NFL · en direct'}
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPicking(true)}
              aria-label={meta ? `Équipe favorite : ${meta.name}` : 'Choisir mon équipe favorite'}
              title="Mon équipe"
              className="grid size-10 -rotate-3 place-items-center rounded-xl bg-white shadow-lg transition hover:rotate-3 active:scale-90"
            >
              {favTeam ? <TeamLogo team={favTeam} size={28} /> : <Icon.Star className="size-5 text-sun" />}
            </button>

            <nav aria-label="Sections" className="flex gap-1 rounded-2xl bg-black/20 p-1 backdrop-blur">
              {TABS.map(({ id, label, icon: I }) => {
                const active = tab === id
                return (
                  <button
                    key={id}
                    onClick={() => onTab(id)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={label}
                    className={`flex -skew-x-6 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition sm:px-5 ${
                      active ? 'bg-white text-ink shadow-md' : 'text-white/85 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <span className="flex skew-x-6 items-center gap-2">
                      <I className={`size-4 ${active ? 'text-violet' : ''}`} />
                      <span className={active ? '' : 'hidden sm:inline'}>{label}</span>
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </div>
      <Ticker events={events} favorite={fav} />
      {picking && <TeamPicker onClose={() => setPicking(false)} />}
    </header>
  )
}
