// Core domain types for SIGNAL. These mirror the Supabase schema in
// supabase/migrations/0001_init.sql (snake_case there, camelCase here).

export type Side = 'left' | 'right' | 'both' | 'center'
export type BodyView = 'front' | 'back'

/** User-reported progression. Never a medical severity or risk level. */
export type ObservationStatus = 'active' | 'improving' | 'resolved'

export type Frequency = 'constant' | 'occasional'
export type FunctionalImpact = 'none' | 'mild' | 'moderate' | 'severe'
export type Trend = 'improving' | 'unchanged' | 'worsening'
export type YesNoUnsure = 'yes' | 'no' | 'unsure'
export type Progression = 'resolved' | 'improved' | 'unchanged' | 'worsened'

export interface ObservationNote {
  id: string
  createdAt: string
  text: string
}

export interface SelfTestResult {
  testId: string
  value: string | number
  at: string
}

export interface HealthObservation {
  id: string
  regionId: string
  side: Side
  sensation: string
  description: string
  onsetDate: string
  intensity: number // 0–10, self-reported
  frequency: Frequency
  previousEpisodes: YesNoUnsure
  routineChanges: string[]
  functionalImpact: FunctionalImpact
  trend: Trend
  discussedWithProfessional: boolean
  status: ObservationStatus
  createdAt: string
  updatedAt: string
  notes: ObservationNote[]
  /** Answers to the adaptive, region-specific questions. */
  details?: Record<string, string | string[]>
  /** Optional functional self-check results recorded with this entry. */
  selfTests?: SelfTestResult[]
}

export type FollowUpKind = 'peak' | 'improving' | 'settled' | 'review' | 'weekly' | 'manual'

export interface FollowUp {
  id: string
  observationId: string
  scheduledAt: string
  /** Which milestone of the expected course this check-in is for. */
  kind?: FollowUpKind
  prompt?: string
  completedAt?: string
  intensity?: number
  progression?: Progression
  functionalImpact?: FunctionalImpact
  notes?: string
  selfTests?: SelfTestResult[]
  status: 'scheduled' | 'completed' | 'skipped'
}

export interface FunctionalCheckin {
  id: string
  createdAt: string
  mobility: number // 1–5
  energy: number
  sleepQuality: number
  dailyFunctioning: number
  activity: number
}

export interface PreventiveAction {
  id: string
  title: string
  description: string
  source: string
  scheduledDate: string
  status: 'planned' | 'completed'
  completedAt?: string
}

export interface Consultation {
  id: string
  date: string
  professional: string
  observationIds: string[]
  notes: string
}

export interface Appointment {
  id: string
  providerId: string
  providerName: string
  providerTitle: string
  address: string
  start: string
  observationId?: string
  reason: string
  shareReport: boolean
  status: 'booked' | 'cancelled'
  demo: true
}

export interface UserCondition {
  id: string
  riskId: string // RISK_DB id
  label: string
  side?: 'left' | 'right' | 'both'
  since?: string // YYYY or YYYY-MM
  source: 'diagnosed' | 'self-reported'
  notes?: string
  addedAt: string
}

export interface AppState {
  version: 1
  profile: { displayName: string; city?: string; bodyModel?: 'male' | 'female'; sex?: 'female' | 'male' | 'other'; ageBand?: string }
  isDemo: boolean
  /** Simulated time progression, in days, for demos. */
  clockOffsetDays: number
  observations: HealthObservation[]
  followUps: FollowUp[]
  checkins: FunctionalCheckin[]
  preventive: PreventiveAction[]
  consultations: Consultation[]
  reportQuestions: string[]
  appointments?: Appointment[]
  conditions?: UserCondition[]
  /** Wearable alert ids the user has dismissed. */
  dismissedAlerts?: string[]
  /** Health check-in reminder days (0 = Sunday … 6 = Saturday). */
  reminders?: { enabled: boolean; days: number[]; browser?: boolean }
  /** Quick answers to event questions raised by wearable alerts. */
  alertResponses?: Record<string, { at: string; answers: string[] }>
}
