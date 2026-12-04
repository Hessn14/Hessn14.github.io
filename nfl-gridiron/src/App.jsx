import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import CalendarView from './components/CalendarView.jsx'
import StandingsView from './components/StandingsView.jsx'
import PlayoffsView from './components/PlayoffsView.jsx'
import { useScoreboard } from './hooks/useNfl.js'
import { useCelebrations, useKonami } from './hooks/useFun.js'
import Toaster from './components/Toaster.jsx'

const TABS = ['calendrier', 'classement', 'playoffs']
const readHash = () => {
  const h = window.location.hash.replace('#', '')
  return TABS.includes(h) ? h : 'calendrier'
}

/** Onglet actif synchronisé avec l'URL (#calendrier / #classement). */
function useHashTab() {
  const [tab, setTab] = useState(readHash)
  useEffect(() => {
    const onHash = () => setTab(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const change = (t) => {
    if (t === tab) return
    history.replaceState(null, '', `#${t}`)
    setTab(t)
    window.scrollTo({ top: 0 })
  }
  return [tab, change]
}

export default function App() {
  const [tab, setTab] = useHashTab()
  // Même requête (mise en cache) que le calendrier : alimente le bandeau des scores.
  const current = useScoreboard(null)
  useCelebrations(current.data?.events)
  useKonami()
  return (
    <div className="min-h-dvh">
      <Header tab={tab} onTab={setTab} events={current.data?.events} />
      <main key={tab} className="mx-auto max-w-6xl animate-rise px-4 pt-5 pb-20 sm:px-6 sm:pt-8">
        {tab === 'calendrier' && <CalendarView current={current} />}
        {tab === 'classement' && <StandingsView />}
        {tab === 'playoffs' && <PlayoffsView current={current} />}
      </main>
      <Toaster />
    </div>
  )
}
