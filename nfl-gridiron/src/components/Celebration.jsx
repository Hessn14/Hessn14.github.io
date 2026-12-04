import { useEffect } from 'react'
import { deep } from '../lib/color.js'
import { Avatar, Icon, TeamLogo } from './ui.jsx'

/**
 * Écran de célébration affiché par-dessus le mode live.
 * kind : 'TD' (touchdown), 'FG' (field goal), 'SF' (safety), 'TO' (ballon perdu).
 * Se ferme seul (durée selon le type) ou au clic.
 */
const DURATION = { TD: 7000, FG: 5000, SF: 4500, TO: 4000 }
const TITLE = { TD: 'Touchdown', FG: 'Field goal', SF: 'Safety', TO: 'Turnover' }

export default function Celebration({ c, game, onDone }) {
  const ms = DURATION[c.kind] ?? 5000

  useEffect(() => {
    const id = setTimeout(onDone, ms)
    return () => clearTimeout(id)
  }, [c.id, ms, onDone])

  const { team } = c
  const title = c.kind === 'TO' ? c.label : TITLE[c.kind]
  const color = deep(team.color)
  const alt = deep(team.alt)

  return (
    <div
      role="alert"
      aria-live="assertive"
      onClick={onDone}
      className="fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-4 text-center text-white"
    >
      {/* Fond : voile sombre + halo et bandes aux couleurs de l'équipe */}
      <div className="absolute inset-0 animate-[pop_300ms_ease-out_both] bg-[#040716]/80 backdrop-blur-sm" />
      <div className="absolute inset-0 animate-glow" style={{ background: `radial-gradient(60% 55% at 50% 45%, ${color}cc, transparent 70%)` }} />
      <div className="absolute inset-0" style={{ boxShadow: `inset 0 0 160px 30px ${color}` }} />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          aria-hidden
          className="absolute h-[22%] w-[160%] animate-sweep"
          style={{
            top: `${18 + i * 26}%`,
            left: '-30%',
            background: `linear-gradient(90deg, transparent, ${i === 1 ? alt : color} 30%, ${i === 1 ? alt : color} 70%, transparent)`,
            opacity: 0.35,
            animationDelay: `${i * 90}ms`,
          }}
        />
      ))}

      <div className="relative flex w-full max-w-5xl flex-col items-center">
        {/* Logo de l'équipe */}
        <span className="grid size-20 animate-zoom place-items-center rounded-3xl bg-white shadow-2xl sm:size-28" style={{ boxShadow: `0 0 0 6px ${alt}, 0 30px 80px -10px ${color}` }}>
          <TeamLogo team={team} size={80} className="size-14! text-[18px]! sm:size-20! sm:text-[24px]!" />
        </span>

        {/* Titre lettre par lettre */}
        <h2 className="mt-5 flex justify-center font-punch text-[12vw] leading-[0.9] whitespace-nowrap sm:text-[min(11vw,150px)]" aria-label={title}>
          {[...title.toUpperCase()].map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className="inline-block animate-slam bg-gradient-to-b from-white via-white to-sun bg-clip-text pr-[0.02em] text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.25)]"
              style={{ animationDelay: `${180 + i * 55}ms`, filter: `drop-shadow(0 6px 0 ${color}) drop-shadow(0 14px 30px rgba(0,0,0,0.5))` }}
            >
              {ch === ' ' ? ' ' : ch}
            </span>
          ))}
          {c.kind !== 'TO' && (
            <span aria-hidden className="inline-block animate-slam text-sun" style={{ animationDelay: `${180 + title.length * 55}ms` }}>
              !
            </span>
          )}
        </h2>
        <p className="mt-2 animate-zoom font-punch text-2xl text-white/90 sm:text-4xl" style={{ animationDelay: '650ms' }}>
          {team.name}
        </p>

        {/* Marqueur */}
        {c.kind !== 'SF' && (c.scorer || c.detail) && (
          <div
            className="mt-6 flex w-full max-w-xl animate-zoom items-center gap-4 rounded-3xl bg-white/10 p-4 text-left ring-1 ring-white/25 backdrop-blur-md sm:p-5"
            style={{ animationDelay: '850ms' }}
          >
            {c.scorer && (
              <span className="relative shrink-0 animate-bob">
                <span className="block rounded-full p-1" style={{ background: `linear-gradient(135deg, ${team.color}, ${team.alt})` }}>
                  <Avatar src={c.scorer.headshot} name={c.scorer.name} color={team.color} size={84} className="size-16! bg-white sm:size-[84px]!" />
                </span>
                <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-sun text-ink shadow-lg ring-2 ring-white">
                  {c.kind === 'FG' ? <Icon.Flag className="size-4" /> : c.kind === 'TO' ? <Icon.Refresh className="size-4" /> : <Icon.Ball className="size-5" />}
                </span>
              </span>
            )}
            <span className="min-w-0">
              {c.scorer && (
                <>
                  <span className="block text-[11px] font-black tracking-[0.18em] text-sun uppercase">
                    {c.kind === 'FG' ? 'Botteur' : c.kind === 'TO' ? 'Défense' : 'Marqueur'}
                  </span>
                  <span className="block font-punch text-3xl leading-none sm:text-5xl">{c.scorer.name}</span>
                  {c.scorer.position && (
                    <span className="mt-1 inline-block rounded bg-white px-1.5 py-0.5 text-[11px] font-black text-ink">{c.scorer.position}</span>
                  )}
                </>
              )}
              {c.detail && <span className="mt-2 block text-sm font-semibold text-white/90 sm:text-base">{c.detail}</span>}
            </span>
          </div>
        )}

        {/* Field goal : le ballon passe entre les poteaux */}
        {c.kind === 'FG' && <GoalPost color={color} />}

        {/* Nouveau score */}
        {c.score && (
          <div className="mt-6 flex animate-zoom items-center gap-3 font-display text-4xl font-black italic tabular-nums sm:text-6xl" style={{ animationDelay: '1050ms' }}>
            <TeamLogo team={game.away} size={36} />
            <span className={c.team.abbr === game.away.abbr ? 'text-sun' : 'text-white/70'}>{c.score.away}</span>
            <span className="text-white/30">-</span>
            <span className={c.team.abbr === game.home.abbr ? 'text-sun' : 'text-white/70'}>{c.score.home}</span>
            <TeamLogo team={game.home} size={36} />
          </div>
        )}
      </div>

      {/* Compte à rebours de fermeture */}
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/10">
        <div className="h-full origin-left animate-drain" style={{ animationDuration: `${ms}ms`, background: `linear-gradient(90deg, ${team.color}, ${team.alt})` }} />
      </div>
      <p className="absolute bottom-4 text-xs font-semibold text-white/50">Touchez pour fermer</p>
    </div>
  )
}

/** Poteaux de but + trajectoire du ballon (SVG animé). */
function GoalPost({ color }) {
  return (
    <svg viewBox="0 0 300 160" className="mt-4 h-32 w-64 sm:h-40 sm:w-80" aria-hidden="true">
      <path d="M150 158V96M95 96h110M95 96V8M205 96V8" stroke="#ffc21a" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M150 170 Q150 30 150 45" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 6" fill="none" />
      <g>
        <ellipse rx="13" ry="8" fill="#8a4a1f" stroke={color} strokeWidth="1.5">
          <animate attributeName="ry" values="8;3;8;3;8" dur="0.5s" repeatCount="indefinite" />
        </ellipse>
        <animateMotion dur="1.3s" begin="0.9s" fill="freeze" path="M150 175 Q150 10 150 40" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.2 0.7 0.4 1" />
      </g>
      <text x="150" y="30" textAnchor="middle" fill="#ffc21a" fontSize="22" fontWeight="900" fontStyle="italic" opacity="0">
        RÉUSSI !
        <animate attributeName="opacity" begin="2.1s" dur="0.3s" from="0" to="1" fill="freeze" />
      </text>
    </svg>
  )
}
