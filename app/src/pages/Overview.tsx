import { ArrowRight, CalendarClock, ClipboardCheck, Plus, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BodyMapExplorer } from '../components/BodyMapExplorer'
import { FunctionalCheckinModal } from '../components/FunctionalCheckinModal'
import { FunctionalDashboard } from '../components/FunctionalDashboard'
import { useDueFollowUps } from '../components/Layout'
import { FollowUpResponse, ObservationDetail, ObservationRow } from '../components/Observation'
import { SummaryCard } from '../components/SummaryCard'
import { WearablesSummary } from '../components/WearablesSummary'
import { Button, Card, Empty, SectionTitle } from '../components/ui'
import { daysBetween, formatShort, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { useStore } from '../lib/store'
import { reminderText } from '../lib/reminders'
import { useCheckinPlan } from '../lib/useWearables'
import { EventQuestionCard } from '../components/EventQuestion'
import type { FollowUp, HealthObservation } from '../lib/types'

export function Overview() {
  const { state, now } = useStore()
  const navigate = useNavigate()
  const due = useDueFollowUps()
  const [checkin, setCheckin] = useState(false)
  const [params, setParams] = useSearchParams()
  useEffect(() => {
    if (params.get('checkin')) {
      setCheckin(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const open = state.observations.filter((o) => o.status !== 'resolved').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const upcoming = state.preventive
    .filter((p) => p.status === 'planned' && daysBetween(now, p.scheduledDate) >= 0)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 3)
  const nextAppt = (state.appointments ?? []).filter((a) => a.status === 'booked' && new Date(a.start) >= now).sort((a, b) => a.start.localeCompare(b.start))[0]

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-navy-500">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
            {greeting}
            {state.profile.displayName ? `, ${state.profile.displayName}` : ''}.
          </h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setCheckin(true)}>Health check-in</Button>
          <Button variant="primary" onClick={() => navigate('/body')}>
            <Plus size={16} /> New observation
          </Button>
        </div>
      </header>

      <CheckinReminderBanner onStart={() => setCheckin(true)} />

      {state.observations.length === 0 && (
        <Card className="p-6">
          <Empty
            title="Your health memory starts here"
            body="Add your first entry from the body map, or load the demo profile in Settings."
            action={
              <Button variant="primary" onClick={() => navigate('/body')}>
                Open body map
              </Button>
            }
          />
        </Card>
      )}

      <BodyMapExplorer
        variant="hero"
        idleExtra={
          due.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-100/60 p-3.5">
              <div className="flex items-start gap-2.5">
                <CalendarClock size={17} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-[13px] leading-snug text-navy-900">
                  {due[0].followUp.prompt ?? `You recorded ${regionPhrase(due[0].observation.regionId)} discomfort ${relativeDays(due[0].observation.createdAt, now)}. How are you feeling today?`}
                </p>
              </div>
              <Button variant="primary" size="sm" className="mt-3 w-full" onClick={() => setRespond(due[0].followUp)}>
                Check in
              </Button>
              {due.length > 1 && <p className="mt-2 text-center text-[12px] text-navy-500">+{due.length - 1} more due</p>}
            </div>
          )
        }
      />

      <WearablesSummary />

      <SummaryCard />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <FunctionalDashboard onCheckin={() => setCheckin(true)} />
        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="Open observations" subtitle={`${open.length} not yet resolved`} />
            <div className="-mx-3 mt-2">
              {open.slice(0, 4).map((o) => (
                <ObservationRow key={o.id} o={o} onOpen={() => setDetail(o)} />
              ))}
              {open.length === 0 && <p className="px-3 py-3 text-[13px] text-navy-500">Nothing open right now.</p>}
            </div>
          </Card>
          <Card className="p-5">
            <SectionTitle
              title="Preventive care"
              action={
                <Link to="/preventive" className="text-[13px] font-medium text-teal-600 hover:text-teal-700">
                  View →
                </Link>
              }
            />
            {nextAppt && (
              <div className="mt-3 rounded-xl bg-teal-50 p-3 ring-1 ring-teal-200">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-700">Next appointment</p>
                <p className="mt-0.5 text-[14px] font-medium">{nextAppt.providerName}</p>
                <p className="text-[12px] text-navy-500">
                  {new Date(nextAppt.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {nextAppt.providerTitle}
                </p>
              </div>
            )}
            <ul className="mt-3 space-y-3">
              {upcoming.map((p) => (
                <li key={p.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sage-100 text-sage-600">
                    <ShieldCheck size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium leading-snug">{p.title}</p>
                    <p className="text-[12px] text-navy-500">
                      {formatShort(p.scheduledDate)} · {relativeDays(p.scheduledDate, now)}
                    </p>
                  </div>
                </li>
              ))}
              {upcoming.length === 0 && <p className="text-[13px] text-navy-500">No upcoming actions.</p>}
            </ul>
            <Link to="/preventive" className="mt-4 flex items-center gap-1 text-[13px] font-medium text-navy-500 hover:text-navy-900">
              Manage schedule <ArrowRight size={13} />
            </Link>
          </Card>
        </div>
      </div>

      <FunctionalCheckinModal open={checkin} onClose={() => setCheckin(false)} />
      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function CheckinReminderBanner({ onStart }: { onStart: () => void }) {
  const r = useCheckinPlan()
  const event = r.events[0]
  if (!r.due && !event) return null
  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
      {r.due && (
        <div className="animate-fade-up flex items-center justify-between gap-3 rounded-[18px] border border-teal-200 bg-teal-50 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
              <ClipboardCheck size={17} />
            </span>
            <div>
              <p className="text-[14px] font-semibold text-navy-900">Health check-in due</p>
              <p className="text-[12.5px] leading-snug text-navy-500">{reminderText(r)}</p>
            </div>
          </div>
          <Button variant="primary" onClick={onStart} className="shrink-0">
            Start · 1 min
          </Button>
        </div>
      )}
      {event && <EventQuestionCard q={event} onFullCheckin={onStart} />}
    </div>
  )
}
