import { useMemo, useState } from 'react'
import { formatMeasure, formatSleep, MEASURE_META } from '../lib/measurements'
import { useStore } from '../lib/store'
import type { MeasurementType } from '../lib/types'
import { TrendChart } from './TrendChart'
import { Card, cx, Empty } from './ui'

/** 30-day history of the daily measures (Données tab). Values shown as recorded. */
export function MeasuresPanel() {
  const { state } = useStore()
  const [type, setType] = useState<MeasurementType>('heart_rate')
  const ms = useMemo(() => [...(state.measurements ?? [])].filter((m) => m.type === type).sort((a, b) => a.at.localeCompare(b.at)), [state.measurements, type])
  const series =
    type === 'blood_pressure'
      ? [
          { label: 'Systolique', color: '#6d856a', points: ms.map((m) => ({ date: m.at, value: m.value })) },
          { label: 'Diastolique', color: '#c99a52', points: ms.map((m) => ({ date: m.at, value: m.value2 ?? 0 })) },
        ]
      : [{ label: MEASURE_META[type].label, color: '#6d856a', points: ms.map((m) => ({ date: m.at, value: type === 'sleep' ? Math.round((m.value / 60) * 10) / 10 : m.value })) }]
  const vals = series.flatMap((s) => s.points.map((p) => p.value))
  const min = vals.length ? Math.floor(Math.min(...vals) * 0.9) : 0
  const max = vals.length ? Math.ceil(Math.max(...vals) * 1.08) : 10
  const last = ms[ms.length - 1]

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold">Mesures</h2>
        <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-canvas p-1" role="tablist">
          {(['heart_rate', 'blood_pressure', 'sleep'] as MeasurementType[]).map((k) => (
            <button key={k} role="tab" aria-selected={type === k} onClick={() => setType(k)} className={cx('min-h-[36px] rounded-[10px] px-3 text-[13px] font-medium', type === k ? 'bg-surface text-navy-900' : 'text-navy-500')}>
              {MEASURE_META[k].short}
            </button>
          ))}
        </div>
      </div>
      {ms.length === 0 ? (
        <div className="mt-4">
          <Empty title="Pas encore de données" body="Ajoutez une mesure depuis l’accueil pour voir son évolution ici." />
        </div>
      ) : (
        <>
          {last && (
            <p className="mt-4 text-[13px] text-navy-400">
              Dernière valeur :{' '}
              <span className="font-semibold text-navy-900">
                {type === 'sleep' ? formatSleep(last.value) : `${formatMeasure(last).value} ${formatMeasure(last).unit}`}
              </span>{' '}
              · {new Date(last.at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
          )}
          <div className="mt-3">
            <TrendChart series={series} min={min} max={max} height={170} yLabel={(v) => (type === 'sleep' ? `${Math.round(v)}h` : String(Math.round(v)))} ariaLabel={`Évolution : ${MEASURE_META[type].label}`} />
          </div>
          <p className="mt-2 text-[11px] text-navy-400">Valeurs affichées telles qu’enregistrées{state.isDemo ? ' (données fictives)' : ''}. Elles ne constituent pas un avis médical.</p>
        </>
      )}
    </Card>
  )
}
