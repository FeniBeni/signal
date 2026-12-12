// Dependency-free chart for one wearable measurement over weeks or months:
// daily values (dots), 7-day average (line), personal usual range (band)
// and days outside that range (highlighted).
import { useId } from 'react'
import { formatShort } from '../lib/dates'
import { fmt, isOutlier, rolling, type Baseline, type MetricDef, type Point } from '../lib/wearables'

interface Props {
  metric: MetricDef
  points: Point[]
  baseline: Baseline | null
  /** Optional second series drawn on the same axes (e.g. diastolic). */
  second?: { metric: MetricDef; points: Point[]; baseline: Baseline | null }
  threshold?: { value: number; label: string }[]
  height?: number
  compact?: boolean
}

export function WearableChart({ metric, points, baseline, second, threshold = [], height = 150, compact }: Props) {
  const gid = useId()
  if (points.length < 2) return <p className="py-6 text-center text-[13px] text-navy-400">Not enough data yet.</p>
  const W = 600
  const H = height
  const pad = { l: compact ? 6 : 40, r: 8, t: 10, b: compact ? 6 : 22 }
  const all = [...points, ...(second?.points ?? [])]
  const vals = [...all.map((p) => p.value), ...threshold.map((t) => t.value), ...(baseline ? [baseline.low, baseline.high] : []), ...(second?.baseline ? [second.baseline.low, second.baseline.high] : [])]
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  const padV = (max - min) * 0.12 || 1
  min -= padV
  max += padV
  const t0 = new Date(points[0].date).getTime()
  const t1 = new Date(points[points.length - 1].date).getTime()
  const span = t1 - t0 || 1
  const x = (d: string) => pad.l + ((new Date(d).getTime() - t0) / span) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const line = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join('')
  const sparse = points.length < 60 // weekly / every-few-days metrics: draw the raw line
  const avg = sparse ? points : rolling(points, 7)
  const avg2 = second ? (second.points.length < 60 ? second.points : rolling(second.points, 7)) : []

  const drawSeries = (pts: Point[], avgPts: Point[], m: MetricDef, b: Baseline | null, color: string, key: string) => (
    <g key={key}>
      {b && <rect x={pad.l} width={W - pad.l - pad.r} y={y(b.high)} height={Math.max(1, y(b.low) - y(b.high))} fill={color} opacity={0.09} />}
      {!sparse && pts.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={1.6} fill={color} opacity={0.28} />)}
      <path d={line(avgPts)} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {sparse && pts.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={2.2} fill={color} />)}
      {b &&
        pts
          .filter((p) => isOutlier(p.value, b, m))
          .map((p) => <circle key={`o${p.date}`} cx={x(p.date)} cy={y(p.value)} r={3.6} fill="#c8574d" stroke="#fbfcf8" strokeWidth={1.2} />)}
    </g>
  )

  const yTicks = [min + padV, (min + max) / 2, max - padV]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-labelledby={gid}>
      <title id={gid}>{`${metric.name} over ${Math.round(span / 86_400_000)} days`}</title>
      {!compact &&
        yTicks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#dce4da" strokeDasharray="2 4" />
            <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10.5} fill="#829088">
              {fmt(metric, t)}
            </text>
          </g>
        ))}
      {threshold.map((t) => (
        <g key={t.label}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t.value)} y2={y(t.value)} stroke="#a94b3e" strokeDasharray="5 4" strokeWidth={1} opacity={0.7} />
          {!compact && (
            <text x={W - pad.r} y={y(t.value) - 4} textAnchor="end" fontSize={10} fill="#a94b3e">
              {t.label}
            </text>
          )}
        </g>
      ))}
      {drawSeries(points, avg, metric, baseline, '#6d856a', 'a')}
      {second && drawSeries(second.points, avg2, second.metric, second.baseline, '#c99a52', 'b')}
      {!compact &&
        [t0, t0 + span / 2, t1].map((t, i) => (
          <text key={t} x={pad.l + (i / 2) * (W - pad.l - pad.r)} y={H - 6} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize={10.5} fill="#829088">
            {formatShort(new Date(t))}
          </text>
        ))}
    </svg>
  )
}
