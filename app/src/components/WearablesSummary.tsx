import { AlertTriangle, ArrowRight, Watch } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useWearables } from '../lib/useWearables'
import { baselineOf, fmt, metricById, rolling, type MetricId } from '../lib/wearables'
import { Card, cx } from './ui'
import { WearableChart } from './WearableChart'

const TILES: MetricId[] = ['rhr', 'hrv', 'sleep', 'steps']

/** Overview card: wearable alerts and four headline measurements over 30 days. */
export function WearablesSummary() {
  const { now } = useStore()
  const { series, active } = useWearables()
  const last30 = (id: MetricId) => series[id].filter((p) => (now.getTime() - new Date(p.date).getTime()) / 86_400_000 <= 30)
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <Watch size={17} className="text-teal-600" /> Wearable signals
        </h2>
        <Link to="/wearables" className="flex items-center gap-1 text-[13px] font-medium text-teal-700">
          All measurements <ArrowRight size={14} />
        </Link>
      </div>
      {active.length > 0 && (
        <ul className="mt-3 space-y-2">
          {active.slice(0, 3).map((a) => (
            <li key={a.id}>
              <Link to="/wearables" className={cx('flex items-start gap-2.5 rounded-xl border p-3 hover:border-line-strong', a.level === 'doctor' ? 'border-alert-600/30 bg-alert-100' : a.level === 'watch' ? 'border-amber-200 bg-amber-100/60' : 'border-line')}>
                <AlertTriangle size={15} className={cx('mt-0.5 shrink-0', a.level === 'doctor' ? 'text-alert-600' : a.level === 'watch' ? 'text-amber-600' : 'text-teal-600')} />
                <span className="text-[13px] font-medium leading-snug text-navy-900">{a.title}</span>
              </Link>
            </li>
          ))}
          {active.length > 3 && <li className="text-[12px] text-navy-400">+{active.length - 3} more on the Wearables page</li>}
        </ul>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TILES.map((id) => {
          const m = metricById(id)
          const pts = last30(id)
          const b = baselineOf(series[id], now, m)
          const v = rolling(pts, 7).at(-1)?.value
          const out = b && v !== undefined && (v > b.high || v < b.low)
          return (
            <Link key={id} to="/wearables" className="rounded-xl border border-line p-3 hover:border-line-strong">
              <p className="text-[12px] text-navy-500">{m.short}</p>
              <p className={cx('text-[18px] font-semibold tabular-nums', out ? 'text-alert-700' : 'text-navy-900')}>
                {v !== undefined ? fmt(m, v) : '—'} <span className="text-[11px] font-normal text-navy-400">{m.unit === 'steps' ? '/day' : m.unit}</span>
              </p>
              <WearableChart metric={m} points={pts} baseline={b} compact height={56} />
            </Link>
          )
        })}
      </div>
      <p className="mt-3 text-[11.5px] text-navy-400">Fictional demo data from simulated devices. Not a diagnosis.</p>
    </Card>
  )
}
