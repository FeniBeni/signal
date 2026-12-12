import { CalendarCheck2, ExternalLink, MapPin, Video, X } from 'lucide-react'
import { useState } from 'react'
import { formatShort } from '../lib/dates'
import { providersFor, realBookingUrl, slotsFor, type Provider } from '../lib/providers'
import { regionPhrase } from '../lib/regions'
import { useStore } from '../lib/store'
import type { HealthObservation } from '../lib/types'
import { Button, cx } from './ui'

const time = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const day = (d: Date, now: Date) => {
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Nearby practitioners for a professional type, with demo in-app booking. */
export function NearbyProviders({ type, label, observation, limit = 3 }: { type: string; label: string; observation: HealthObservation; limit?: number }) {
  const { state, dispatch, now, notify } = useStore()
  const city = state.profile.city || 'Paris'
  const [pending, setPending] = useState<{ p: Provider; slot: Date } | null>(null)
  const [reason, setReason] = useState('')
  const [share, setShare] = useState(true)
  const [editingCity, setEditingCity] = useState(false)
  const booked = (state.appointments ?? []).filter((a) => a.status === 'booked' && a.observationId === observation.id)
  const list = providersFor(type).slice(0, limit)

  const confirm = () => {
    if (!pending) return
    dispatch({
      type: 'BOOK_APPOINTMENT',
      appointment: {
        providerId: pending.p.id,
        providerName: pending.p.name,
        providerTitle: pending.p.title,
        address: pending.p.address,
        start: pending.slot.toISOString(),
        observationId: observation.id,
        reason: reason.trim() || `Recurring ${regionPhrase(observation.regionId)} discomfort`,
        shareReport: share,
      },
    })
    notify('Appointment booked (demo)', `${pending.p.name}, ${day(pending.slot, now)} at ${time(pending.slot)}`)
    setPending(null)
    setReason('')
  }

  return (
    <div className="mt-4 border-t border-teal-200 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-navy-900">{label} near you</p>
        {editingCity ? (
          <input
            autoFocus
            defaultValue={city}
            onBlur={(e) => {
              dispatch({ type: 'SET_CITY', city: e.target.value.trim() || 'Paris' })
              setEditingCity(false)
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-32 rounded-md border border-line bg-surface px-2 py-1 text-[12px] focus:border-teal-500 focus:outline-none"
            aria-label="Your city"
          />
        ) : (
          <button onClick={() => setEditingCity(true)} className="flex items-center gap-1 text-[12px] text-navy-500 hover:text-navy-900">
            <MapPin size={12} /> {city} · change
          </button>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-navy-400">Demo: fictional practitioners and simulated booking.</p>

      {booked.length > 0 && (
        <div className="mt-3 space-y-2">
          {booked.map((a) => (
            <div key={a.id} className="flex items-start gap-2.5 rounded-xl bg-surface p-3 ring-1 ring-teal-200">
              <CalendarCheck2 size={17} className="mt-0.5 shrink-0 text-teal-600" />
              <div className="min-w-0 flex-1 text-[13px]">
                <p className="font-medium text-navy-900">
                  Booked: {a.providerName} · {day(new Date(a.start), now)} {time(new Date(a.start))}
                </p>
                <p className="text-navy-500">
                  {a.address}
                  {a.shareReport ? ' · report shared' : ''}
                </p>
              </div>
              <button onClick={() => dispatch({ type: 'CANCEL_APPOINTMENT', id: a.id })} className="text-[12px] text-navy-400 hover:text-alert-600">
                Cancel
              </button>
            </div>
          ))}
        </div>
      )}

      <ul className="mt-3 space-y-2.5">
        {list.map((p) => {
          const slots = slotsFor(p, now)
          return (
            <li key={p.id} className="rounded-xl bg-surface p-3 ring-1 ring-line">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-navy-900">
                    {p.name}
                    <span className="ml-1.5 rounded bg-canvas px-1 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wide text-navy-400">Fictional</span>
                  </p>
                  <p className="text-[12px] text-navy-500">
                    {p.title} · {p.distanceKm.toFixed(1)} km · {p.area}
                  </p>
                  <p className="text-[11px] text-navy-400">
                    {p.sector} · {p.languages.join(', ')}
                    {p.video && (
                      <span className="ml-1 inline-flex items-center gap-0.5">
                        · <Video size={10} /> video
                      </span>
                    )}
                  </p>
                </div>
              </div>
              {slots.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {slots.map((s) => {
                    const sel = pending?.p.id === p.id && pending.slot.getTime() === s.getTime()
                    return (
                      <button
                        key={s.toISOString()}
                        onClick={() => setPending(sel ? null : { p, slot: s })}
                        aria-pressed={sel}
                        className={cx('rounded-lg border px-2.5 py-1 text-[12px] font-medium tabular-nums transition-colors', sel ? 'border-teal-600 bg-teal-600 text-white' : 'border-teal-200 bg-teal-50 text-teal-700 hover:border-teal-500')}
                      >
                        {day(s, now)} {time(s)}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-navy-500">No appointment needed. Walk in during opening hours.</p>
              )}

              {pending?.p.id === p.id && (
                <div className="animate-fade-up mt-3 rounded-lg bg-canvas p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-medium text-navy-900">
                      {day(pending.slot, now)}
                      {/^(Today|Tomorrow)$/.test(day(pending.slot, now)) ? ` ${formatShort(pending.slot)}` : ''} at {time(pending.slot)}
                    </p>
                    <button onClick={() => setPending(null)} className="text-navy-400 hover:text-navy-900" aria-label="Cancel booking">
                      <X size={14} />
                    </button>
                  </div>
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={`Reason: recurring ${regionPhrase(observation.regionId)} discomfort`}
                    className="mt-2 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-[13px] focus:border-teal-500 focus:outline-none"
                  />
                  <label className="mt-2 flex items-center gap-2 text-[12px] text-navy-700">
                    <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="accent-[#6d856a]" />
                    Share my SIGNAL consultation report with this practitioner
                  </label>
                  <Button variant="primary" size="sm" className="mt-3 w-full" onClick={confirm}>
                    Confirm booking
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <a href={realBookingUrl(type, city)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-teal-700 hover:underline">
        Find and book a real {label.toLowerCase()} in {city} on {type === 'pharmacist' || type === 'occupational' ? 'Google Maps' : 'Doctolib'} <ExternalLink size={11} />
      </a>
    </div>
  )
}
