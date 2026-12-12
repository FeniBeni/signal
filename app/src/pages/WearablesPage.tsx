import { AlertTriangle, BellRing, ChevronDown, ExternalLink, Info, RotateCcw, Watch, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Chip, PageHeader, SectionTitle, cx } from '../components/ui'
import { WearableChart } from '../components/WearableChart'
import { formatShort, relativeDays } from '../lib/dates'
import { useStore } from '../lib/store'
import { useWearables } from '../lib/useWearables'
import { baselineOf, fmt, METRICS, metricById, rolling, type MetricDef, type MetricId, type Point, type WearableAlert } from '../lib/wearables'

const DEVICES = [
  { id: 'apple', name: 'Apple Health', connected: true, note: 'Apple Watch · demo data' },
  { id: 'oura', name: 'Oura Ring', connected: true, note: 'Sleep, temperature · demo data' },
  { id: 'withings', name: 'Withings', connected: true, note: 'Blood pressure cuff · demo data' },
  { id: 'health-connect', name: 'Google Health Connect', connected: false },
  { id: 'garmin', name: 'Garmin', connected: false },
  { id: 'fitbit', name: 'Fitbit', connected: false },
  { id: 'samsung', name: 'Samsung Health', connected: false },
]

const RANGES = [
  { days: 30, label: '30 days' },
  { days: 90, label: '3 months' },
  { days: 180, label: '6 months' },
]

const LEVEL = {
  doctor: { label: 'Talk to a doctor', cls: 'border-alert-600/40 bg-alert-100', chip: 'bg-alert-600 text-white', icon: 'text-alert-600' },
  watch: { label: 'Keep an eye on it', cls: 'border-amber-200 bg-amber-100/60', chip: 'bg-amber-500 text-white', icon: 'text-amber-600' },
  info: { label: 'Worth knowing', cls: 'border-line bg-surface', chip: 'bg-teal-100 text-teal-700', icon: 'text-teal-600' },
} as const

export function WearablesPage() {
  const { now, dispatch, notify } = useStore()
  const { series, active, dismissedCount } = useWearables()
  const [range, setRange] = useState(90)
  const [focus, setFocus] = useState<MetricId[] | null>(null)

  const cut = (pts: Point[]) => pts.filter((p) => (now.getTime() - new Date(p.date).getTime()) / 86_400_000 <= range)
  const groups = [...new Set(METRICS.map((m) => m.group))]

  return (
    <div>
      <PageHeader
        title="Wearable data"
        subtitle="Measurements from your watch, ring and connected devices, compared with your own usual range over weeks and months to spot changes early."
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {DEVICES.map((d) => (
          <button
            key={d.id}
            onClick={() => notify(d.connected ? `${d.name} is connected` : `Connect ${d.name}`, d.connected ? 'This prototype shows fictional demo data for this device.' : 'Device connections are simulated in this prototype; no data leaves your browser.')}
            className={cx('flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium', d.connected ? 'border-teal-200 bg-teal-50 text-teal-700' : 'border-line bg-surface text-navy-500 hover:border-line-strong')}
          >
            <Watch size={13} />
            {d.name}
            <span className={cx('h-1.5 w-1.5 rounded-full', d.connected ? 'bg-teal-600' : 'bg-navy-300')} />
          </button>
        ))}
      </div>

      <section aria-labelledby="alerts-h" className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="alerts-h" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight text-navy-900">
            <BellRing size={17} className="text-teal-600" /> Alerts
            {active.length > 0 && <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-white">{active.length}</span>}
          </h2>
          {dismissedCount > 0 && (
            <button onClick={() => dispatch({ type: 'RESTORE_ALERTS' })} className="flex items-center gap-1 text-[12.5px] font-medium text-navy-500 hover:text-navy-900">
              <RotateCcw size={12} /> Show {dismissedCount} dismissed
            </button>
          )}
        </div>
        {active.length === 0 ? (
          <Card className="p-5 text-[14px] text-navy-500">Nothing unusual in your recent measurements.</Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
            {active.map((a) => (
              <AlertCard key={a.id} alert={a} onShow={() => setFocus(a.metrics)} onDismiss={() => dispatch({ type: 'DISMISS_ALERT', id: a.id })} />
            ))}
          </div>
        )}
        <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-navy-400">
          <Info size={13} className="mt-0.5 shrink-0" />
          Alerts compare your recent readings with your own usual range and a few published thresholds. They are not a diagnosis: consumer devices can be inaccurate (fit, skin, movement), and "possible causes to discuss" are unranked suggestions to talk through with a professional. Prototype rules, not clinically validated.
        </p>
      </section>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionTitle title="Your measurements" subtitle="Line: 7-day average · dots: daily values · shaded: your usual range · red: outside it" />
        <div className="flex gap-1.5" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <Chip key={r.days} selected={range === r.days} onClick={() => setRange(r.days)}>
              {r.label}
            </Chip>
          ))}
        </div>
      </div>

      {focus && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-[13px] text-teal-700">
          Showing the measurements behind this alert.
          <button onClick={() => setFocus(null)} className="flex items-center gap-1 font-medium">
            <X size={13} /> Show all
          </button>
        </div>
      )}

      {groups.map((g) => {
        const ms = METRICS.filter((m) => m.group === g && m.id !== 'bpDia' && (!focus || focus.includes(m.id) || (m.id === 'bpSys' && focus.includes('bpDia'))))
        if (!ms.length) return null
        return (
          <section key={g} className="mb-6">
            <h3 className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-navy-400">{g}</h3>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {ms.map((m) => (
                <MetricCard key={m.id} metric={m} points={cut(series[m.id])} all={series[m.id]} second={m.id === 'bpSys' ? { metric: metricById('bpDia'), points: cut(series.bpDia), all: series.bpDia } : undefined} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function MetricCard({ metric, points, all, second }: { metric: MetricDef; points: Point[]; all: Point[]; second?: { metric: MetricDef; points: Point[]; all: Point[] } }) {
  const { now } = useStore()
  const [info, setInfo] = useState(false)
  const b = baselineOf(all, now, metric)
  const last = points[points.length - 1]
  const avg7 = rolling(points, 7).at(-1)?.value
  const avg7b = second ? rolling(second.points, 7).at(-1)?.value : undefined
  const outside = b && avg7 !== undefined && (avg7 > b.high || avg7 < b.low)
  const isBp = metric.id === 'bpSys'
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-navy-700">
            {isBp ? 'Blood pressure' : metric.name}
            <button onClick={() => setInfo((x) => !x)} className="text-navy-300 hover:text-navy-500" aria-label={`About ${metric.name}`} aria-expanded={info}>
              <Info size={13} />
            </button>
          </p>
          <p className="mt-1 text-[24px] font-semibold tracking-tight text-navy-900 tabular-nums">
            {isBp && avg7 !== undefined && avg7b !== undefined ? `${Math.round(avg7)}/${Math.round(avg7b)}` : avg7 !== undefined ? fmt(metric, avg7) : '—'}
            <span className="ml-1 text-[13px] font-normal text-navy-400">{metric.unit === 'steps' ? 'steps/day' : metric.unit}</span>
          </p>
          <p className="text-[12px] text-navy-400">
            {isBp || metric.id === 'vo2' ? 'latest readings' : '7-day average'}
            {b && !isBp && (
              <>
                {' · '}usual {fmt(metric, b.low)}–{fmt(metric, b.high)}
              </>
            )}
            {last && <> · updated {relativeDays(last.date, now)}</>}
          </p>
        </div>
        {outside && <span className="shrink-0 rounded-full bg-alert-100 px-2 py-0.5 text-[11px] font-semibold text-alert-700">Outside usual range</span>}
      </div>
      {info && <p className="mt-2 rounded-lg bg-canvas p-2.5 text-[12.5px] leading-relaxed text-navy-700">{metric.explain} Source: {metric.source}.</p>}
      <div className="mt-2">
        <WearableChart
          metric={metric}
          points={points}
          baseline={isBp ? null : b}
          second={second ? { metric: second.metric, points: second.points, baseline: null } : undefined}
          threshold={isBp ? [{ value: 135, label: '135 home threshold' }, { value: 85, label: '85' }] : metric.id === 'spo2' ? [{ value: 93, label: '93%' }] : []}
        />
      </div>
      {isBp && (
        <p className="mt-1 flex gap-3 text-[11.5px] text-navy-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-600" /> systolic</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> diastolic</span>
        </p>
      )}
    </Card>
  )
}

function AlertCard({ alert: a, onShow, onDismiss }: { alert: WearableAlert; onShow: () => void; onDismiss: () => void }) {
  const { now } = useStore()
  const [open, setOpen] = useState(a.level === 'doctor')
  const L = LEVEL[a.level]
  return (
    <article className={cx('rounded-[18px] border p-4', L.cls)}>
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className={cx('mt-0.5 shrink-0', L.icon)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cx('rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em]', L.chip)}>{L.label}</span>
            <span className="text-[11.5px] text-navy-400">since {formatShort(a.since)} · {relativeDays(a.since, now)}</span>
          </div>
          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-navy-900">{a.title}</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-navy-700">{a.body}</p>
          <button onClick={() => setOpen((o) => !o)} className="mt-2 flex items-center gap-1 text-[12.5px] font-medium text-teal-700" aria-expanded={open}>
            {open ? 'Less' : 'What could it be, and what to do'} <ChevronDown size={13} className={cx('transition-transform', open && 'rotate-180')} />
          </button>
          {open && (
            <div className="animate-fade-up mt-2 space-y-3">
              {a.possible.length > 0 && (
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-navy-400">Possible causes to discuss · not a diagnosis</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {a.possible.map((p) => (
                      <li key={p.name} className="rounded-lg bg-surface/80 p-2.5">
                        <a href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[13px] font-semibold text-navy-900 hover:underline">
                          {p.name} <ExternalLink size={11} />
                        </a>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-navy-500">{p.plain}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-navy-400">Who to talk to</p>
                <p className="mt-1 text-[13px] text-navy-700">{a.who}</p>
              </div>
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-navy-400">What you can do</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-navy-700">
                  {a.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onShow}>
              See the graphs
            </Button>
            <Button variant="ghost" onClick={onDismiss}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
