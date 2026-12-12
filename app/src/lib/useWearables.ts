import { useMemo } from 'react'
import { isoDate } from './dates'
import { useStore } from './store'
import { demoSeries, detectAlerts } from './wearables'
import { checkinPlan } from './reminders'

/** Demo wearable data for the simulated "today", with detected alerts (dismissed ones filtered out). */
export function useWearables() {
  const { state, now } = useStore()
  const day = isoDate(now)
  const data = useMemo(() => {
    const { series, events } = demoSeries(new Date(day + 'T12:00:00'))
    return { series, events, alerts: detectAlerts(series, events, new Date(day + 'T12:00:00')) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day])
  const dismissed = new Set(state.dismissedAlerts ?? [])
  return { ...data, active: data.alerts.filter((a) => !dismissed.has(a.id)), dismissedCount: data.alerts.filter((a) => dismissed.has(a.id)).length }
}

/** Check-in plan: weekly baseline, every 2 days while something is watched, plus event questions. */
export function useCheckinPlan() {
  const { state, now } = useStore()
  const { active } = useWearables()
  return checkinPlan(state, now, active)
}
