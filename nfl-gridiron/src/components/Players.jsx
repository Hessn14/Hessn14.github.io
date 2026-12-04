import { Avatar, Icon, TeamLogo } from './ui.jsx'
import { deep } from '../lib/color.js'
import { STATUS_FR } from '../lib/mvp.js'

function SectionTitle({ icon: I, children, tone, aside }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 font-punch text-2xl">
        <span className={`grid size-8 -rotate-6 place-items-center rounded-lg bg-gradient-to-br text-white shadow-md ${tone}`}>
          <I className="size-4" />
        </span>
        {children}
      </h3>
      {aside}
    </div>
  )
}

const TILE_COLS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }
const TILE_TONES = ['from-electric to-violet', 'from-coral to-pink', 'from-win to-cyan', 'from-sun to-coral']

/** Match terminé (ou en cours) : meilleur joueur selon l'impact statistique. */
export function MvpCard({ mvp, live }) {
  if (!mvp) {
    return (
      <section>
        <SectionTitle icon={Icon.Star} tone="from-sun to-coral">
          MVP du match
        </SectionTitle>
        <p className="rounded-2xl bg-white p-5 text-sm text-muted ring-1 ring-line">Statistiques individuelles indisponibles pour ce match.</p>
      </section>
    )
  }
  const team = mvp.teamObj
  return (
    <section>
      <SectionTitle
        icon={Icon.Star}
        tone="from-sun to-coral"
        aside={
          (live || mvp.estimated) && (
            <span className="rounded-full bg-amber px-2.5 py-1 text-xs font-bold text-ink">{live ? 'Provisoire' : 'Estimation'}</span>
          )
        }
      >
        {live ? 'Meilleur joueur' : 'MVP du match'}
      </SectionTitle>

      <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-ink/10 ring-1 ring-line">
        <div
          className="relative isolate flex items-center gap-4 overflow-hidden p-5 text-white sm:gap-6 sm:p-6"
          style={{ background: `linear-gradient(120deg, ${deep(team.color)} 0%, ${deep(team.color)} 55%, ${team.alt} 140%)` }}
        >
          <div aria-hidden className="diag-stripes absolute inset-0 -z-10" />
          <span aria-hidden className="absolute -right-4 -bottom-10 -z-10 font-punch text-[150px] leading-none text-white/10">
            MVP
          </span>
          <div className="relative shrink-0">
            <span className="block rounded-full bg-white p-1 shadow-xl">
              <Avatar src={mvp.headshot} name={mvp.name} color={team.color} size={92} className="size-[72px]! sm:size-[92px]!" />
            </span>
            <span className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-gradient-to-br from-sun to-coral text-white shadow-lg ring-3 ring-white">
              <Icon.Star className="size-4" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-punch text-3xl leading-[0.95] break-words text-shadow sm:text-5xl">{mvp.name}</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
              {mvp.position && <span className="rounded-md bg-white px-1.5 py-0.5 text-xs font-black text-ink">{mvp.position}</span>}
              <span className="grid size-6 place-items-center rounded-full bg-white">
                <TeamLogo team={team} size={18} />
              </span>
              <span className="truncate text-white/90">{team.name}</span>
            </p>
          </div>
        </div>

        {mvp.tiles.length > 0 && (
          <div className={`grid gap-2 p-3 ${TILE_COLS[mvp.tiles.length]}`}>
            {mvp.tiles.map((t, i) => (
              <div key={t.label} className={`rounded-2xl bg-gradient-to-br p-4 text-center text-white shadow-md ${TILE_TONES[i % TILE_TONES.length]}`}>
                <p className="font-display text-4xl leading-none font-black italic tabular-nums sm:text-5xl">{t.value}</p>
                <p className="mt-1.5 text-[11px] font-bold tracking-[0.12em] text-white/85 uppercase">{t.label}</p>
              </div>
            ))}
          </div>
        )}

        {mvp.line.length > 0 && (
          <ul className="space-y-1.5 border-t border-line px-5 py-4 text-sm sm:px-6">
            {mvp.line.map((l) => (
              <li key={l.label} className="flex gap-3">
                <span className="w-24 shrink-0 font-bold text-muted">{l.label}</span>
                <span className="font-semibold tabular-nums">{l.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** Match à venir : 2 à 4 joueurs clés (poste + repère statistique de la saison). */
export function PlayersToWatch({ players, skipped = [] }) {
  return (
    <section>
      <SectionTitle icon={Icon.Eye} tone="from-coral to-pink">
        Joueurs à suivre
      </SectionTitle>
      {skipped.length > 0 && (
        <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-coral-soft px-3 py-2 text-xs font-semibold text-coral">
          <Icon.Cross className="size-3.5" />
          Écartés car absents :
          {skipped.map((p) => (
            <span key={p.name} className="font-bold">
              {p.name} ({p.team.abbr}, {STATUS_FR(p.status).toLowerCase()})
            </span>
          ))}
        </p>
      )}
      {players.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-sm text-muted ring-1 ring-line">Leaders statistiques pas encore publiés pour ce match.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {players.map((p, i) => (
            <article
              key={`${p.team.abbr}-${p.name}`}
              style={{ animationDelay: `${i * 60}ms` }}
              className="group relative isolate flex animate-rise items-center gap-4 overflow-hidden rounded-2xl p-4 text-white shadow-lg shadow-ink/10 transition hover:-translate-y-0.5"
            >
              <span aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(120deg, ${deep(p.team.color)}, ${deep(p.team.color)} 60%, ${deep(p.team.alt)})` }} />
              <span aria-hidden className="diag-stripes absolute inset-0 -z-10" />
              <span className="shrink-0 rounded-full bg-white p-0.5 shadow-lg">
                <Avatar src={p.headshot} name={p.name} color={p.team.color} size={56} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-punch text-xl leading-tight text-shadow">{p.name}</p>
                {p.injury && (
                  <span className="mt-0.5 inline-block rounded bg-amber px-1.5 py-px text-[10px] font-black text-ink uppercase">{STATUS_FR(p.injury)}</span>
                )}
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-white/85">
                  {p.position && <span className="rounded bg-white px-1 py-px font-black text-ink">{p.position}</span>}
                  {p.team.short}
                </p>
                <p className="mt-2 text-sm">
                  <span className="mr-1.5 rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase">{p.label}</span>
                  <span className="font-bold tabular-nums">{p.value}</span>
                </p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-md transition group-hover:rotate-6">
                <TeamLogo team={p.team} size={28} />
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
