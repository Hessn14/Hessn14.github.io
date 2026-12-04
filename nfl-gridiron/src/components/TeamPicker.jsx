import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { TEAMS, CONFERENCES, DIVISIONS, logoUrl } from '../lib/teams.js'
import { useFavorite, setFavorite } from '../lib/store.js'
import { confetti, toast } from '../lib/fun.js'
import { Icon, TeamLogo } from './ui.jsx'

const teamObj = (abbr) => ({ abbr, logo: logoUrl(abbr), color: `#${TEAMS[abbr].color}`, alt: `#${TEAMS[abbr].alt}`, short: TEAMS[abbr].short, name: TEAMS[abbr].name })

/** Choix de l'équipe favorite : recolore l'en-tête, met ses matchs et sa ligne de classement en avant. */
export default function TeamPicker({ onClose }) {
  const fav = useFavorite()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const choose = (abbr) => {
    const t = teamObj(abbr)
    const removing = fav === abbr
    setFavorite(abbr)
    if (!removing) {
      confetti({ colors: [t.color, t.alt, '#ffffff'] })
      toast({ icon: 'star', title: `Go ${t.short}\u00a0!`, message: 'Ton équipe est maintenant mise en avant partout.', colors: [t.color, t.alt] })
    }
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/65 backdrop-blur-md sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="fav-title" className="max-h-[90dvh] w-full animate-rise overflow-y-auto rounded-t-[32px] bg-paper p-5 shadow-2xl sm:max-w-3xl sm:animate-pop sm:rounded-[32px] sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="fav-title" className="font-punch text-4xl leading-none">
              <span className="text-gradient pr-1">Ton équipe</span>
            </h2>
            <p className="mt-1 text-sm font-medium text-muted">Ses couleurs habillent l'en-tête, ses matchs et son classement ressortent.</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:rotate-90">
            <Icon.Close className="size-5" />
          </button>
        </div>

        <div className="space-y-5">
          {CONFERENCES.map((conf) => (
            <div key={conf}>
              <p className={`mb-2 inline-block -skew-x-12 rounded-lg px-2.5 py-0.5 font-punch text-lg text-white ${conf === 'AFC' ? 'bg-gradient-to-r from-coral to-pink' : 'bg-gradient-to-r from-electric to-cyan'}`}>
                <span className="inline-block skew-x-12">{conf}</span>
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DIVISIONS.map((div) => (
                  <div key={div} className="rounded-2xl bg-white p-2 ring-1 ring-line">
                    <p className="px-1.5 pb-1 text-[11px] font-bold tracking-wider text-muted uppercase">{div}</p>
                    {Object.keys(TEAMS)
                      .filter((a) => TEAMS[a].conf === conf && TEAMS[a].div === div)
                      .map((abbr) => {
                        const t = teamObj(abbr)
                        const on = fav === abbr
                        return (
                          <button
                            key={abbr}
                            onClick={() => choose(abbr)}
                            aria-pressed={on}
                            className={`group flex w-full items-center gap-2 rounded-xl px-1.5 py-1.5 text-left text-sm font-bold transition ${on ? 'text-white shadow-md' : 'hover:bg-paper'}`}
                            style={on ? { background: `linear-gradient(110deg, ${t.color}, ${t.alt})` } : undefined}
                          >
                            <span className="grid size-8 place-items-center rounded-lg bg-white transition group-hover:scale-110 group-hover:-rotate-6">
                              <TeamLogo team={t} size={26} />
                            </span>
                            <span className="truncate">{t.short}</span>
                            {on && <Icon.Star className="ml-auto size-4 shrink-0 text-sun" />}
                          </button>
                        )
                      })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {fav && <p className="mt-4 text-center text-xs font-semibold text-muted">Re-clique sur ton équipe pour la retirer.</p>}
      </div>
    </div>,
    document.body,
  )
}
