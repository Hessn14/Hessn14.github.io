import { useToasts, dismissToast } from '../lib/fun.js'
import { deep } from '../lib/color.js'
import { Icon } from './ui.jsx'

const ICONS = { star: Icon.Star, bolt: Icon.Bolt, flame: Icon.Flame, check: Icon.Check, miss: Icon.Close }

/** Pile de notifications en bas d'écran (centrée sur mobile, à droite sur desktop). */
export default function Toaster() {
  const toasts = useToasts()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:right-6 sm:left-auto sm:items-end">
      {toasts.map((t) => {
        const I = ICONS[t.icon] ?? Icon.Star
        const [a, b] = t.colors ?? ['#2457ff', '#ff3d8b']
        return (
          <button
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className="pointer-events-auto relative isolate flex w-full max-w-sm animate-pop items-center gap-3 overflow-hidden rounded-2xl p-3.5 pr-5 text-left text-white shadow-2xl shadow-ink/30"
            style={{ background: t.icon === 'miss' ? '#0a1030' : `linear-gradient(115deg, ${deep(a)}, ${deep(b ?? a)})` }}
          >
            <span aria-hidden className="diag-stripes absolute inset-0 -z-10" />
            <span className="grid size-11 shrink-0 -rotate-6 place-items-center rounded-xl bg-white text-ink shadow-lg">
              <I className={`size-6 ${t.icon === 'check' ? 'text-win' : t.icon === 'miss' ? 'text-coral' : t.icon === 'bolt' ? 'text-coral' : 'text-violet'}`} />
            </span>
            <span className="min-w-0">
              <span className="block font-punch text-2xl leading-none text-shadow">{t.title}</span>
              {t.message && <span className="mt-1 block text-sm font-semibold text-white/90">{t.message}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
