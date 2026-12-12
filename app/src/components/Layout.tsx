import { Activity, Watch, Menu, Bell, CalendarClock, FileText, LayoutGrid, Settings as SettingsIcon, ShieldCheck, Clock, PersonStanding, FastForward, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { formatWeekday, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { SAFETY_LINE } from '../lib/safety'
import { useStore } from '../lib/store'
import { useCheckinPlan, useWearables } from '../lib/useWearables'
import { reminderText } from '../lib/reminders'
import { isoDate } from '../lib/dates'
import { cx } from './ui'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutGrid },
  { to: '/body', label: 'Body Map', icon: PersonStanding },
  { to: '/timeline', label: 'Health Timeline', icon: Clock },
  { to: '/follow-ups', label: 'Follow-Ups', icon: CalendarClock },
  { to: '/preventive', label: 'Preventive Care', icon: ShieldCheck },
  { to: '/wearables', label: 'Wearables', icon: Watch },
  { to: '/risk', label: 'Risk & Prevention', icon: Activity },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="16" fill="#6d856a" />
        <path d="M7 17h4l2.5-6 4 11 2.5-5H25" fill="none" stroke="#fbfcf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[15px] font-extrabold tracking-[0.16em] text-navy-900">SIGNAL</span>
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
  const { active: alerts } = useWearables()
  const reminder = useCheckinPlan()
  const total = due.length + alerts.length + (reminder.due ? 1 : 0)
  const { now } = useStore()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-navy-700 hover:bg-canvas"
        aria-label={`Notifications${due.length ? `, ${due.length} follow-up${due.length > 1 ? 's' : ''} due` : ''}${alerts.length ? `, ${alerts.length} wearable alert${alerts.length > 1 ? 's' : ''}` : ''}`}
      >
        <Bell size={16} />
        {total > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold text-white">{total}</span>}
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-40 mt-2 w-80 rounded-xl border border-line bg-surface p-2 shadow-lift">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Simulated notifications</p>
          {total === 0 && <p className="px-2 py-4 text-[13px] text-navy-500">You're all caught up.</p>}
          {reminder.due && (
            <button
              onClick={() => {
                setOpen(false)
                navigate('/?checkin=1')
              }}
              className="block w-full rounded-lg px-2 py-2.5 text-left hover:bg-canvas"
            >
              <p className="text-[13px] text-navy-900">Health check-in due</p>
              <p className="text-[12px] text-navy-500">{reminderText(reminder)}</p>
              <p className="mt-0.5 text-[12px] font-medium text-teal-600">Start →</p>
            </button>
          )}
          {alerts.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setOpen(false)
                navigate('/wearables')
              }}
              className="block w-full rounded-lg px-2 py-2.5 text-left hover:bg-canvas"
            >
              <p className="text-[13px] text-navy-900">
                <span className={a.level === 'doctor' ? 'text-alert-600' : a.level === 'watch' ? 'text-amber-600' : 'text-teal-600'}>●</span> {a.title}
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-teal-600">{reminder.events.some((e) => e.alertId === a.id) ? 'Quick question · answer →' : 'Wearable alert · view →'}</p>
            </button>
          ))}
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

function MobileMenu() {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative lg:hidden">
      <button onClick={() => setOpen((o) => !o)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-navy-700" aria-label="Open menu" aria-expanded={open}>
        <Menu size={16} />
      </button>
      {open && (
        <nav className="animate-fade-up absolute right-0 z-40 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-lift" aria-label="All sections">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium', isActive ? 'bg-canvas text-navy-900' : 'text-navy-500')}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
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
              <p className="font-semibold text-navy-700">Fictional demo data</p>
              <p className="mt-0.5">"Alex", 45, is a synthetic profile. No real health records are used.</p>
            </div>
          )}
          <p className="px-1 text-[11px] leading-relaxed text-navy-400">{SAFETY_LINE}</p>
        </div>
      </aside>

      {/* Top bar */}
      <div className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-page/95 px-4 py-3 backdrop-blur-md sm:px-8">
        <Logo className="lg:hidden" />
        <div className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <ClockControl />
          <Notifications />
          <MobileMenu />
        </div>
      </div>

      {state.isDemo && (
        <div className="no-print border-b border-line bg-canvas px-4 py-1.5 text-center text-[12px] text-navy-500 lg:hidden">
          Fictional demo data — no real health records
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-8 lg:pb-12 lg:pt-8">{children}</main>

      {/* Mobile nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Main">
        {NAV.filter((n) => ['/', '/body', '/timeline', '/follow-ups', '/reports'].includes(n.to)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium', isActive ? 'text-teal-700' : 'text-navy-400')}
          >
            <Icon size={20} strokeWidth={1.8} />
            {label.replace('Health ', '')}
            {to === '/follow-ups' && due.length > 0 && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-amber-500" />}
          </NavLink>
        ))}
      </nav>
      <Toasts />
      <ReminderNudge />
    </div>
  )
}

/** Once a day, when a health check-in is due: an in-app toast and, if allowed, a browser notification. */
function ReminderNudge() {
  const { state, now, notify } = useStore()
  const r = useCheckinPlan()
  const today = isoDate(now)
  const done = useRef('')
  useEffect(() => {
    if (!r.due || done.current === today) return
    done.current = today
    let shown = ''
    try {
      shown = localStorage.getItem('signal.reminder.shown') ?? ''
    } catch {
      /* storage unavailable */
    }
    if (shown === today) return
    try {
      localStorage.setItem('signal.reminder.shown', today)
    } catch {
      /* storage unavailable */
    }
    notify('Health check-in due', reminderText(r))
    if (state.reminders?.browser && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('SIGNAL · health check-in', { body: reminderText(r), icon: 'favicon.svg' })
      } catch {
        /* not allowed in this context */
      }
    }
  }, [r.due, today, notify, state.reminders?.browser, r])
  return null
}
