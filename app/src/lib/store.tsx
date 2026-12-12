// Local-first data store. For the hackathon, all records live in the browser
// (localStorage) and are synthetic. The action shapes map 1:1 to the Supabase
// tables so the persistence layer can be swapped without touching the UI.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { addDays, DAY } from './dates'
import { buildDemoState, buildEmptyState } from './seed'
import type {
  UserCondition,
  Appointment,
  AppState,
  Consultation,
  FollowUp,
  FollowUpKind,
  FunctionalCheckin,
  FunctionalImpact,
  HealthObservation,
  PreventiveAction,
  Progression,
  SelfTestResult,
} from './types'

const STORAGE_KEY = 'signal.state.v6'

export const uid = (p = 'id') =>
  `${p}_${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)}`

export const simulatedNow = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY)

type Action =
  | { type: 'ADD_OBSERVATION'; observation: HealthObservation; checkpoints?: Array<{ kind: FollowUpKind; date: string; prompt: string }> }
  | { type: 'UPDATE_OBSERVATION'; id: string; patch: Partial<HealthObservation> }
  | { type: 'DELETE_OBSERVATION'; id: string }
  | { type: 'ADD_NOTE'; observationId: string; text: string }
  | { type: 'SCHEDULE_FOLLOWUP'; observationId: string; inDays: number }
  | {
      type: 'COMPLETE_FOLLOWUP'
      id: string
      progression: Progression
      intensity: number
      functionalImpact: FunctionalImpact
      notes?: string
      selfTests?: SelfTestResult[]
    }
  | { type: 'SKIP_FOLLOWUP'; id: string }
  | { type: 'ADD_CHECKIN'; checkin: Omit<FunctionalCheckin, 'id' | 'createdAt'> }
  | { type: 'ADD_PREVENTIVE'; action: Omit<PreventiveAction, 'id' | 'status'> }
  | { type: 'TOGGLE_PREVENTIVE'; id: string }
  | { type: 'DELETE_PREVENTIVE'; id: string }
  | { type: 'ADD_CONSULTATION'; consultation: Omit<Consultation, 'id'> }
  | { type: 'SET_QUESTIONS'; questions: string[] }
  | { type: 'SET_NAME'; name: string }
  | { type: 'SET_CITY'; city: string }
  | { type: 'SET_BODY_MODEL'; model: 'male' | 'female' }
  | { type: 'DISMISS_ALERT'; id: string }
  | { type: 'RESPOND_ALERT'; id: string; answers: string[] }
  | { type: 'SET_REMINDERS'; reminders: { enabled: boolean; days: number[]; browser?: boolean } }
  | { type: 'SET_PROFILE_FACTS'; sex?: 'female' | 'male' | 'other'; ageBand?: string }
  | { type: 'RESTORE_ALERTS' }
  | { type: 'ADD_CONDITION'; condition: Omit<UserCondition, 'id' | 'addedAt'> }
  | { type: 'REMOVE_CONDITION'; id: string }
  | { type: 'BOOK_APPOINTMENT'; appointment: Omit<Appointment, 'id' | 'status' | 'demo'> }
  | { type: 'CANCEL_APPOINTMENT'; id: string }
  | { type: 'ADVANCE_CLOCK'; days: number }
  | { type: 'RESET_CLOCK' }
  | { type: 'LOAD_DEMO' }
  | { type: 'CLEAR_ALL' }
  | { type: 'IMPORT'; state: AppState }

const statusFromProgression = (p: Progression): HealthObservation['status'] =>
  p === 'resolved' ? 'resolved' : p === 'improved' ? 'improving' : 'active'

const trendFromProgression = (p: Progression): HealthObservation['trend'] =>
  p === 'worsened' ? 'worsening' : p === 'unchanged' ? 'unchanged' : 'improving'

function reducer(state: AppState, action: Action): AppState {
  const now = simulatedNow(state.clockOffsetDays)
  const nowIso = now.toISOString()
  const scheduleAt = (days: number) => {
    const d = addDays(now, days)
    d.setHours(9, 0, 0, 0)
    return d.toISOString()
  }

  switch (action.type) {
    case 'ADD_OBSERVATION': {
      const followUps = [...state.followUps]
      for (const c of action.checkpoints ?? []) {
        followUps.push({ id: uid('fu'), observationId: action.observation.id, scheduledAt: c.date, kind: c.kind, prompt: c.prompt, status: 'scheduled' })
      }
      return { ...state, observations: [...state.observations, action.observation], followUps }
    }
    case 'UPDATE_OBSERVATION': {
      const observations = state.observations.map((o) => (o.id === action.id ? { ...o, ...action.patch, updatedAt: nowIso } : o))
      // Resolving an observation cancels its pending follow-ups.
      const followUps =
        action.patch.status === 'resolved'
          ? state.followUps.map((f) => (f.observationId === action.id && f.status === 'scheduled' ? { ...f, status: 'skipped' as const } : f))
          : state.followUps
      return { ...state, observations, followUps }
    }
    case 'DELETE_OBSERVATION':
      return {
        ...state,
        observations: state.observations.filter((o) => o.id !== action.id),
        followUps: state.followUps.filter((f) => f.observationId !== action.id),
      }
    case 'ADD_NOTE':
      return {
        ...state,
        observations: state.observations.map((o) =>
          o.id === action.observationId ? { ...o, updatedAt: nowIso, notes: [...o.notes, { id: uid('note'), createdAt: nowIso, text: action.text }] } : o,
        ),
      }
    case 'SCHEDULE_FOLLOWUP':
      return {
        ...state,
        followUps: [...state.followUps, { id: uid('fu'), observationId: action.observationId, scheduledAt: scheduleAt(action.inDays), status: 'scheduled' }],
      }
    case 'COMPLETE_FOLLOWUP': {
      const target = state.followUps.find((f) => f.id === action.id)
      if (!target) return state
      const followUps: FollowUp[] = state.followUps.map((f) =>
        f.id === action.id
          ? { ...f, status: 'completed' as const, completedAt: nowIso, progression: action.progression, intensity: action.intensity, functionalImpact: action.functionalImpact, notes: action.notes, selfTests: action.selfTests }
          : f,
      )
      if (action.progression === 'resolved') {
        for (let i = 0; i < followUps.length; i++) {
          const f = followUps[i]
          if (f.observationId === target.observationId && f.status === 'scheduled') followUps[i] = { ...f, status: 'skipped' }
        }
      } else {
        const pending = followUps.filter((f) => f.observationId === target.observationId && f.status === 'scheduled')
        const soonest = pending.map((f) => new Date(f.scheduledAt).getTime()).sort((a, b) => a - b)[0]
        const limit = now.getTime() + (action.progression === 'worsened' ? 2 : 7) * 86_400_000
        if (!soonest || soonest > limit) {
          followUps.push({ id: uid('fu'), observationId: target.observationId, scheduledAt: scheduleAt(action.progression === 'worsened' ? 2 : 7), kind: action.progression === 'worsened' ? 'review' : 'manual', status: 'scheduled' })
        }
      }
      const observations = state.observations.map((o) =>
        o.id === target.observationId
          ? { ...o, status: statusFromProgression(action.progression), trend: trendFromProgression(action.progression), updatedAt: nowIso }
          : o,
      )
      return { ...state, followUps, observations }
    }
    case 'SKIP_FOLLOWUP':
      return { ...state, followUps: state.followUps.map((f) => (f.id === action.id ? { ...f, status: 'skipped' } : f)) }
    case 'ADD_CHECKIN':
      return { ...state, checkins: [...state.checkins, { ...action.checkin, id: uid('chk'), createdAt: nowIso }] }
    case 'ADD_PREVENTIVE':
      return { ...state, preventive: [...state.preventive, { ...action.action, id: uid('prev'), status: 'planned' }] }
    case 'TOGGLE_PREVENTIVE':
      return {
        ...state,
        preventive: state.preventive.map((p) =>
          p.id === action.id
            ? p.status === 'completed'
              ? { ...p, status: 'planned', completedAt: undefined }
              : { ...p, status: 'completed', completedAt: nowIso }
            : p,
        ),
      }
    case 'DELETE_PREVENTIVE':
      return { ...state, preventive: state.preventive.filter((p) => p.id !== action.id) }
    case 'ADD_CONSULTATION':
      return {
        ...state,
        consultations: [...state.consultations, { ...action.consultation, id: uid('con') }],
        observations: state.observations.map((o) =>
          action.consultation.observationIds.includes(o.id) ? { ...o, discussedWithProfessional: true, updatedAt: nowIso } : o,
        ),
      }
    case 'SET_QUESTIONS':
      return { ...state, reportQuestions: action.questions }
    case 'SET_NAME':
      return { ...state, profile: { ...state.profile, displayName: action.name } }
    case 'ADD_CONDITION':
      return { ...state, conditions: [...(state.conditions ?? []), { ...action.condition, id: uid('cond'), addedAt: nowIso }] }
    case 'REMOVE_CONDITION':
      return { ...state, conditions: (state.conditions ?? []).filter((c) => c.id !== action.id) }
    case 'SET_PROFILE_FACTS':
      return { ...state, profile: { ...state.profile, ...(action.sex ? { sex: action.sex } : {}), ...(action.ageBand ? { ageBand: action.ageBand } : {}) } }
    case 'SET_REMINDERS':
      return { ...state, reminders: action.reminders }
    case 'RESPOND_ALERT':
      return { ...state, alertResponses: { ...(state.alertResponses ?? {}), [action.id]: { at: nowIso, answers: action.answers } } }
    case 'DISMISS_ALERT':
      return { ...state, dismissedAlerts: [...(state.dismissedAlerts ?? []), action.id] }
    case 'RESTORE_ALERTS':
      return { ...state, dismissedAlerts: [] }
    case 'SET_BODY_MODEL':
      return { ...state, profile: { ...state.profile, bodyModel: action.model } }
    case 'SET_CITY':
      return { ...state, profile: { ...state.profile, city: action.city } }
    case 'BOOK_APPOINTMENT': {
      const appt: Appointment = { ...action.appointment, id: uid('appt'), status: 'booked', demo: true }
      const observations = action.appointment.observationId
        ? state.observations.map((o) =>
            o.id === action.appointment.observationId
              ? { ...o, updatedAt: nowIso, notes: [...o.notes, { id: uid('note'), createdAt: nowIso, text: `Booked ${appt.providerTitle.toLowerCase()} (${appt.providerName}) for ${new Date(appt.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} (demo booking).` }] }
              : o,
          )
        : state.observations
      return { ...state, appointments: [...(state.appointments ?? []), appt], observations }
    }
    case 'CANCEL_APPOINTMENT':
      return { ...state, appointments: (state.appointments ?? []).map((a) => (a.id === action.id ? { ...a, status: 'cancelled' } : a)) }
    case 'ADVANCE_CLOCK':
      return { ...state, clockOffsetDays: state.clockOffsetDays + action.days }
    case 'RESET_CLOCK':
      return { ...state, clockOffsetDays: 0 }
    case 'LOAD_DEMO':
      return buildDemoState()
    case 'CLEAR_ALL':
      return buildEmptyState()
    case 'IMPORT':
      return action.state
  }
}

function loadInitial(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.version === 1 && Array.isArray(parsed.observations)) return parsed
    }
  } catch {
    /* storage unavailable — fall back to demo data in memory */
  }
  return buildDemoState()
}

interface Toast {
  id: string
  title: string
  body?: string
}

interface StoreValue {
  state: AppState
  dispatch: (a: Action) => void
  now: Date
  toasts: Toast[]
  notify: (title: string, body?: string) => void
  dismissToast: (id: string) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* ignore quota / privacy-mode errors */
    }
  }, [state])

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback(
    (title: string, body?: string) => {
      const id = uid('toast')
      setToasts((t) => [...t.slice(-1), { id, title, body }])
      setTimeout(() => dismissToast(id), 3500)
    },
    [dismissToast],
  )

  const now = useMemo(() => simulatedNow(state.clockOffsetDays), [state.clockOffsetDays])
  const value = useMemo(() => ({ state, dispatch, now, toasts, notify, dismissToast }), [state, now, toasts, notify, dismissToast])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
