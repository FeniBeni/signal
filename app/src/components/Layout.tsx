import { Home, LineChart, HeartPulse, UserRound, Bell, CalendarClock, FileText, LayoutGrid, Settings as SettingsIcon, ShieldCheck, Clock, PersonStanding, FastForward, RotateCcw, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { formatWeekday, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { SAFETY_LINE } from '../lib/safety'
import { useStore } from '../lib/store'
import { cx } from './ui'

export const NAV = [
  { to: '/', label: 'Accueil', icon: LayoutGrid },
  { to: '/body', label: 'Carte du corps', icon: PersonStanding },
  { to: '/timeline', label: 'Données', icon: Clock },
  { to: '/follow-ups', label: 'Suivis', icon: CalendarClock },
  { to: '/preventive', label: 'Prévention', icon: ShieldCheck },
  { to: '/reports', label: 'Rapports', icon: FileText },
  { to: '/settings', label: 'Profil', icon: SettingsIcon },
]

/** Mobile tab bar: four tabs, each covering related pages. */
const TABS = [
  { to: '/', label: 'Accueil', icon: Home, match: ['/'] },
  { to: '/timeline', label: 'Données', icon: LineChart, match: ['/timeline', '/reports'] },
  { to: '/body', label: 'Suivi', icon: HeartPulse, match: ['/body', '/follow-ups'] },
  { to: '/settings', label: 'Profil', icon: UserRound, match: ['/settings', '/preventive'] },
]

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-[12px] font-bold tracking-[0.02em] text-white" aria-hidden>
        HS
      </span>
      <span className="text-[13px] font-extrabold tracking-[0.14em] text-navy-900">HEALTHCARE SIGNAL</span>
    </div>
  )
}

export function useDueFollowUps() {
  const { state, now } = useStore()
  return state.followUps
    .filter((f) => f.status === 'scheduled' && new Date(f.scheduledAt) <= now)
    .map((f) => ({ followUp: f, observation: state.observations.find((o) => o.id === f.observationId)! }))
    .filter((x) => x.observation)
    .sort((a, b) => a.followUp.scheduledAt.localeCompare(b.followUp.scheduledAt))
}

function ClockControl() {
  const { state, dispatch, now, notify } = useStore()
  const advance = (days: number) => {
    dispatch({ type: 'ADVANCE_CLOCK', days })
    notify(`Simulated time: +${days} day${days > 1 ? 's' : ''}`, 'Follow-ups that fall due will appear in notifications.')
  }
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-1 text-[12px]">
      <span className="px-2 text-navy-500">
        <span className="hidden sm:inline">{formatWeekday(now)}</span>
        <span className="hidden min-[400px]:inline sm:hidden">{now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
        {state.clockOffsetDays > 0 && <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-600">simulated +{state.clockOffsetDays}d</span>}
      </span>
      <button onClick={() => advance(1)} className="flex items-center gap-1 rounded-md px-2 py-1 font-medium text-navy-700 hover:bg-navy-100" title="Simulate one day passing">
        <FastForward size={13} /> 1d
      </button>
      <button onClick={() => advance(3)} className="rounded-md px-2 py-1 font-medium text-navy-700 hover:bg-navy-100" title="Simulate three days passing">
        3d
      </button>
      {state.clockOffsetDays > 0 && (
        <button onClick={() => dispatch({ type: 'RESET_CLOCK' })} className="rounded-md p-1 text-navy-500 hover:bg-navy-100" title="Back to real date" aria-label="Reset simulated time">
          <RotateCcw size={13} />
        </button>
      )}
    </div>
  )
}

function Notifications() {
  const due = useDueFollowUps()
  const { now } = useStore()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-navy-700 hover:bg-canvas"
        aria-label={`Notifications${due.length ? `, ${due.length} follow-up${due.length > 1 ? 's' : ''} due` : ''}`}
      >
        <Bell size={16} />
        {due.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold text-white">{due.length}</span>}
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-40 mt-2 w-80 rounded-xl border border-line bg-surface p-2 shadow-lift">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Simulated notifications</p>
          {due.length === 0 && <p className="px-2 py-4 text-[13px] text-navy-500">You're all caught up.</p>}
          {due.map(({ followUp, observation }) => (
            <button
              key={followUp.id}
              onClick={() => {
                setOpen(false)
                navigate(`/follow-ups?respond=${followUp.id}`)
              }}
              className="block w-full rounded-lg px-2 py-2.5 text-left hover:bg-canvas"
            >
              <p className="text-[13px] text-navy-900">
                {followUp.prompt ?? `You recorded ${regionPhrase(observation.regionId)} discomfort ${relativeDays(observation.createdAt, now)}. How are you feeling today?`}
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-teal-600">Check in →</p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="no-print pointer-events-none fixed left-1/2 top-16 z-[70] flex w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-2 lg:left-auto lg:right-6 lg:top-20 lg:translate-x-0" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl bg-navy-900 p-3.5 text-white shadow-lift">
          <div className="flex-1">
            <p className="text-[13px] font-medium">{t.title}</p>
            {t.body && <p className="mt-0.5 text-[12px] text-navy-300">{t.body}</p>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="text-navy-300 hover:text-white" aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { state } = useStore()
  const { pathname } = useLocation()
  const due = useDueFollowUps()
  return (
    <div className="min-h-screen lg:pl-64">
      {/* Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-page px-4 py-6 lg:flex">
        <Logo className="px-2" />
        <nav className="mt-8 flex flex-col gap-0.5" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex min-h-[44px] items-center gap-3 rounded-[14px] px-3 py-2 text-[14px] font-medium transition-colors',
                  isActive ? 'bg-canvas text-teal-700' : 'text-navy-500 hover:bg-surface hover:text-navy-900',
                )
              }
            >
              <Icon size={17} strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
              {to === '/follow-ups' && due.length > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-600">{due.length}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          {state.isDemo && (
            <div className="rounded-[16px] bg-canvas p-3 text-[12px] text-navy-500">
              <p className="font-semibold text-navy-700">Données fictives</p>
              <p className="mt-0.5">« Alex », 45 ans, est un profil de démonstration. Aucune donnée de santé réelle.</p>
            </div>
          )}
          <p className="px-1 text-[11px] leading-relaxed text-navy-400">{SAFETY_LINE}</p>
        </div>
      </aside>

      {/* Top bar */}
      <div className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 bg-page/95 px-5 py-3 backdrop-blur-md sm:px-8 lg:border-b lg:border-line">
        <Logo className="lg:hidden" />
        <div className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ClockControl />
          </div>
          <Notifications />
          <NavLink to="/settings" className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-[15px] font-semibold text-teal-700 lg:hidden" aria-label="Profil">
            {(state.profile.displayName || 'A').charAt(0).toUpperCase()}
          </NavLink>
        </div>
      </div>

      <main className="mx-auto max-w-[1360px] px-5 pb-32 pt-4 sm:px-8 lg:pb-12 lg:pt-8">{children}</main>

      {/* Mobile tab bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigation principale">
        {TABS.map(({ to, label, icon: Icon, match }) => {
          const active = match.includes(pathname)
          return (
            <NavLink key={to} to={to} aria-current={active ? 'page' : undefined} className={cx('relative flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-medium', active ? 'text-teal-600' : 'text-navy-400')}>
              <Icon size={22} strokeWidth={active ? 2 : 1.7} />
              {label}
              {to === '/body' && due.length > 0 && <span className="absolute right-[30%] top-3 h-2 w-2 rounded-full bg-amber-500" aria-label={`${due.length} suivi à faire`} />}
            </NavLink>
          )
        })}
      </nav>
      <Toasts />
    </div>
  )
}
