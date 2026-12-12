import { ArrowRight, CalendarClock, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BodyMapExplorer } from '../components/BodyMapExplorer'
import { FunctionalCheckinModal } from '../components/FunctionalCheckinModal'
import { FunctionalDashboard } from '../components/FunctionalDashboard'
import { useDueFollowUps } from '../components/Layout'
import { FollowUpResponse, ObservationDetail, ObservationRow } from '../components/Observation'
import { SummaryCard } from '../components/SummaryCard'
import { HomeDashboard } from '../components/HomeDashboard'
import { Button, Card, SectionTitle } from '../components/ui'
import { daysBetween, formatShort, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { useStore } from '../lib/store'
import type { FollowUp, HealthObservation } from '../lib/types'

export function Overview() {
  const { state, now } = useStore()
  const due = useDueFollowUps()
  const [checkin, setCheckin] = useState(false)
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const open = state.observations.filter((o) => o.status !== 'resolved').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const upcoming = state.preventive
    .filter((p) => p.status === 'planned' && daysBetween(now, p.scheduledDate) >= 0)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 3)
  const nextAppt = (state.appointments ?? []).filter((a) => a.status === 'booked' && new Date(a.start) >= now).sort((a, b) => a.start.localeCompare(b.start))[0]

  return (
    <div>
      <div className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <HomeDashboard />
        <div className="hidden lg:block">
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
        </div>
      </div>

      <div className="mt-8 hidden space-y-6 lg:block">
      <SummaryCard />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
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

      </div>

      <FunctionalCheckinModal open={checkin} onClose={() => setCheckin(false)} />
      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
