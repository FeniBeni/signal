import { AlertCircle, Check, ChevronRight, Plus, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { daysBetween } from '../lib/dates'
import { formatMeasure, formatSleep, latest, MEASURE_META, trackingHeadline, weeklyTracking } from '../lib/measurements'
import { useStore } from '../lib/store'
import type { Measurement, MeasurementType } from '../lib/types'
import { Button, cx, Modal } from './ui'

type Sync = 'loading' | 'ready' | 'syncing' | 'updated' | 'error'
// Survives page changes so the first-load skeleton only shows once per session.
let lastSyncAt: Date | null = null
let firstLoadDone = false

const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

/** Mobile-first home: greeting, weekly tracking ring, today's measures, main action. */
export function HomeDashboard() {
  const { state, dispatch, now } = useStore()
  const navigate = useNavigate()
  const [sync, setSync] = useState<Sync>(firstLoadDone ? (lastSyncAt ? 'updated' : 'ready') : 'loading')
  const [adding, setAdding] = useState<MeasurementType | null>(null)

  useEffect(() => {
    if (firstLoadDone) return
    const t = setTimeout(() => {
      firstLoadDone = true
      setSync('ready')
    }, 650)
    return () => clearTimeout(t)
  }, [])

  const refresh = () => {
    setSync('syncing')
    setTimeout(() => {
      if (state.demoSyncError) return setSync('error')
      // Simulated device sync: a fresh pulse reading arrives.
      dispatch({ type: 'ADD_MEASUREMENTS', measurements: [{ type: 'heart_rate', value: 68 + Math.round(Math.random() * 8), at: new Date().toISOString(), source: 'device' }] })
      lastSyncAt = new Date()
      setSync('updated')
    }, 1300)
  }

  const tracking = useMemo(() => weeklyTracking(state, now), [state, now])
  const name = state.profile.displayName
  const hasAny = (state.measurements ?? []).length > 0
  const rows: Array<{ type: MeasurementType; m?: Measurement; sub: string }> = (['heart_rate', 'blood_pressure', 'sleep'] as MeasurementType[]).map((type) => {
    const m = latest(state, type, now)
    const sub = !m ? 'Pas encore de mesure aujourd’hui' : type === 'heart_rate' ? 'Dernière mesure' : type === 'sleep' ? 'Cette nuit' : hhmm(new Date(m.at))
    return { type, m, sub }
  })
  const loading = sync === 'loading'

  return (
    <div className="mx-auto w-full max-w-[440px] lg:mx-0">
      {/* Greeting */}
      <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-navy-400">{now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-2 text-[34px] font-bold leading-[1.05] tracking-[-0.02em] text-navy-900">Bonjour{name ? `, ${name}` : ''}</h1>

      {/* Weekly tracking */}
      <section className="mt-6 rounded-[22px] border border-line bg-surface p-5" aria-busy={loading}>
        <h2 className="text-[15px] font-semibold text-navy-900">Votre semaine de suivi</h2>
        {loading ? (
          <div className="mt-4 flex items-center gap-5">
            <div className="h-[120px] w-[120px] shrink-0 animate-pulse rounded-full bg-canvas" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-4/5 animate-pulse rounded bg-canvas" />
              <div className="h-4 w-3/5 animate-pulse rounded bg-canvas" />
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-5">
            <Ring percent={tracking.percent} />
            <div className="min-w-0">
              <p className="text-[22px] font-bold leading-[1.15] tracking-[-0.01em] text-navy-900">{trackingHeadline(tracking.percent)}</p>
              <p className="mt-2 text-[15px] leading-snug text-navy-400">
                {tracking.daysLogged === 0 ? 'Aucun jour renseigné cette semaine' : `${tracking.daysLogged} jour${tracking.daysLogged > 1 ? 's' : ''} renseigné${tracking.daysLogged > 1 ? 's' : ''} cette semaine`}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Today's measures */}
      <div className="mt-7 flex items-end justify-between">
        <h2 className="text-[17px] font-semibold text-navy-900">Aujourd’hui</h2>
        <button onClick={refresh} disabled={sync === 'syncing' || loading} className="flex min-h-[44px] items-center gap-1.5 px-1 text-[13px] font-medium text-teal-700 disabled:opacity-50" aria-label="Actualiser les mesures">
          <RefreshCw size={14} className={cx(sync === 'syncing' && 'animate-spin')} />
          {sync === 'syncing' ? 'Synchronisation…' : 'Actualiser'}
        </button>
      </div>

      {sync === 'error' && (
        <div className="mt-2 flex items-start gap-2.5 rounded-[16px] border border-alert-600/25 bg-alert-100 p-3.5 text-[13px] text-navy-900" role="alert">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-alert-600" />
          <div className="flex-1">
            <p className="font-medium">Synchronisation impossible</p>
            <p className="text-navy-500">Vos dernières données restent affichées.</p>
          </div>
          <button onClick={refresh} className="min-h-[36px] rounded-full px-3 text-[13px] font-semibold text-alert-700 hover:bg-white/60">
            Réessayer
          </button>
        </div>
      )}

      <section className="mt-3 rounded-[22px] border border-line bg-surface" aria-busy={loading}>
        {loading ? (
          <ul className="divide-y divide-line px-5">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center justify-between py-5">
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded bg-canvas" />
                  <div className="h-3 w-20 animate-pulse rounded bg-canvas" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded bg-canvas" />
              </li>
            ))}
          </ul>
        ) : !hasAny ? (
          <div className="px-5 py-8 text-center">
            <p className="text-[15px] font-semibold text-navy-900">Aucune mesure pour l’instant</p>
            <p className="mx-auto mt-1 max-w-[260px] text-[14px] text-navy-400">Ajoutez votre rythme cardiaque, votre tension ou votre sommeil pour suivre leur évolution.</p>
            <Button variant="soft" className="mt-4 min-h-[44px]" onClick={() => setAdding('heart_rate')}>
              <Plus size={16} /> Ajouter une mesure
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-line px-5">
            {rows.map(({ type, m, sub }) => {
              const f = m ? formatMeasure(m) : null
              return (
                <li key={type}>
                  <button onClick={() => setAdding(type)} className="group flex min-h-[72px] w-full items-center justify-between gap-3 py-4 text-left" aria-label={`${MEASURE_META[type].label}${f ? ` : ${f.value} ${f.unit}` : ', ajouter une mesure'}`}>
                    <span>
                      <span className="block text-[16px] font-semibold text-navy-900">{MEASURE_META[type].label}</span>
                      <span className="mt-0.5 block text-[13px] text-navy-400">{sub}</span>
                    </span>
                    {f ? (
                      <span className="flex items-baseline gap-1 whitespace-nowrap text-navy-900">
                        <span className="text-[19px] font-bold tabular-nums tracking-[-0.01em]">{f.value}</span>
                        {f.unit && <span className="text-[13px] font-medium text-navy-400">{f.unit}</span>}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-teal-700">
                        <Plus size={14} /> Ajouter
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      {!loading && hasAny && (
        <p className="mt-2 flex items-center gap-1.5 px-1 text-[12px] text-navy-400" aria-live="polite">
          {sync === 'updated' && lastSyncAt ? (
            <>
              <Check size={13} className="text-teal-600" /> Données mises à jour à {hhmm(lastSyncAt)}
            </>
          ) : sync === 'syncing' ? (
            'Récupération des dernières mesures…'
          ) : (
            'Touchez une mesure pour la mettre à jour'
          )}
        </p>
      )}

      {/* Main action */}
      <button
        onClick={() => navigate('/body')}
        className="mt-6 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[18px] bg-teal-600 text-[16px] font-semibold text-white transition-colors hover:bg-teal-700"
      >
        Voir mon suivi
        <ChevronRight size={18} className="opacity-80" />
      </button>

      <p className="mt-5 px-1 text-center text-[11px] leading-relaxed text-navy-400">
        {state.isDemo ? 'Données fictives de démonstration. ' : ''}Ces mesures sont affichées telles que saisies et ne constituent pas un avis médical.
      </p>

      <AddMeasureModal type={adding} onClose={() => setAdding(null)} />
    </div>
  )
}

function Ring({ percent }: { percent: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-[124px] w-[124px] shrink-0" role="img" aria-label={`${percent} % de suivi cette semaine`}>
      <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
        <circle cx="62" cy="62" r={r} fill="none" stroke="#dce4da" strokeWidth="12" />
        <circle cx="62" cy="62" r={r} fill="none" stroke="#6d856a" strokeWidth="12" strokeDasharray={`${(percent / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray 600ms ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-navy-900 tabular-nums">{percent}</span>
        <span className="mt-1 text-[12px] text-navy-400">% suivi</span>
      </div>
    </div>
  )
}

function AddMeasureModal({ type, onClose }: { type: MeasurementType | null; onClose: () => void }) {
  const { state, dispatch, now, notify } = useStore()
  const [t, setT] = useState<MeasurementType>('heart_rate')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  useEffect(() => {
    if (type) {
      setT(type)
      setA('')
      setB('')
    }
  }, [type])
  if (!type) return null
  const n1 = Number(a.replace(',', '.'))
  const n2 = Number(b.replace(',', '.'))
  const valid =
    t === 'heart_rate' ? n1 >= 30 && n1 <= 220 : t === 'blood_pressure' ? n1 >= 70 && n1 <= 250 && n2 >= 40 && n2 <= 150 && n1 > n2 : n1 >= 0 && n1 <= 16 && (b === '' || (n2 >= 0 && n2 < 60)) && n1 + n2 > 0
  const prev = latest(state, t)
  const save = () => {
    const at = new Date().toISOString()
    const m =
      t === 'heart_rate'
        ? { type: t, value: Math.round(n1), at, source: 'manual' as const }
        : t === 'blood_pressure'
          ? { type: t, value: Math.round(n1), value2: Math.round(n2), at, source: 'manual' as const }
          : { type: t, value: Math.round(n1 * 60 + (n2 || 0)), at, source: 'manual' as const }
    dispatch({ type: 'ADD_MEASUREMENTS', measurements: [m] })
    notify('Mesure enregistrée', `${MEASURE_META[t].label} ajouté à vos données.`)
    onClose()
  }
  const inputCls = 'w-full rounded-[14px] border border-line bg-surface px-4 py-3 text-[18px] font-semibold tabular-nums text-navy-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100'
  return (
    <Modal open onClose={onClose} title="Ajouter une mesure">
      <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-canvas p-1" role="tablist">
        {(['heart_rate', 'blood_pressure', 'sleep'] as MeasurementType[]).map((k) => (
          <button key={k} role="tab" aria-selected={t === k} onClick={() => (setT(k), setA(''), setB(''))} className={cx('min-h-[40px] rounded-[10px] text-[13px] font-medium', t === k ? 'bg-surface text-navy-900' : 'text-navy-500')}>
            {MEASURE_META[k].short}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {t === 'heart_rate' && (
          <label className="block">
            <span className="text-[13px] font-medium text-navy-700">Rythme cardiaque</span>
            <div className="mt-1.5 flex items-center gap-3">
              <input inputMode="numeric" className={inputCls} value={a} onChange={(e) => setA(e.target.value)} placeholder="72" autoFocus />
              <span className="text-[15px] text-navy-400">bpm</span>
            </div>
          </label>
        )}
        {t === 'blood_pressure' && (
          <div>
            <span className="text-[13px] font-medium text-navy-700">Tension (systolique / diastolique)</span>
            <div className="mt-1.5 flex items-center gap-2">
              <input inputMode="numeric" className={inputCls} value={a} onChange={(e) => setA(e.target.value)} placeholder="118" aria-label="Systolique" autoFocus />
              <span className="text-[20px] text-navy-300">/</span>
              <input inputMode="numeric" className={inputCls} value={b} onChange={(e) => setB(e.target.value)} placeholder="76" aria-label="Diastolique" />
              <span className="text-[15px] text-navy-400">mmHg</span>
            </div>
          </div>
        )}
        {t === 'sleep' && (
          <div>
            <span className="text-[13px] font-medium text-navy-700">Durée de sommeil cette nuit</span>
            <div className="mt-1.5 flex items-center gap-2">
              <input inputMode="numeric" className={inputCls} value={a} onChange={(e) => setA(e.target.value)} placeholder="7" aria-label="Heures" autoFocus />
              <span className="text-[15px] text-navy-400">h</span>
              <input inputMode="numeric" className={inputCls} value={b} onChange={(e) => setB(e.target.value)} placeholder="42" aria-label="Minutes" />
              <span className="text-[15px] text-navy-400">min</span>
            </div>
          </div>
        )}
        {a !== '' && !valid && <p className="mt-2 text-[13px] text-alert-600">Vérifiez la valeur saisie.</p>}
        {prev && (
          <p className="mt-3 text-[13px] text-navy-400">
            Dernière valeur : {prev.type === 'sleep' ? formatSleep(prev.value) : `${formatMeasure(prev).value} ${formatMeasure(prev).unit}`} · {daysBetween(prev.at, now) === 0 ? `aujourd’hui ${hhmm(new Date(prev.at))}` : new Date(prev.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </p>
        )}
        <p className="mt-3 text-[12px] text-navy-400">Saisie manuelle, affichée telle quelle. SIGNAL n’interprète pas ces valeurs.</p>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button variant="primary" disabled={!valid} onClick={save}>
          Enregistrer
        </Button>
      </div>
    </Modal>
  )
}
