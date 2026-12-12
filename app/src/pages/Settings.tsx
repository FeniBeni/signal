import { Database, Download, FlaskConical, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Card, Chip, cx, Field, inputCls, Modal, PageHeader, SectionTitle } from '../components/ui'
import { SAFETY_LINE } from '../lib/safety'
import { useStore } from '../lib/store'
import { checkinReminder, DEFAULT_REMINDERS, WEEKDAYS, WEEKLY_TARGET } from '../lib/reminders'
import type { AppState } from '../lib/types'

export function Settings() {
  const { state, dispatch, notify } = useStore()
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `signal-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    notify('Export ready', 'Your records were downloaded as a JSON file.')
  }

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppState
      if (parsed.version !== 1 || !Array.isArray(parsed.observations)) throw new Error('bad file')
      dispatch({ type: 'IMPORT', state: parsed })
      notify('Records imported')
    } catch {
      notify('Import failed', 'That file is not a SIGNAL export.')
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" subtitle="Your data stays on this device in the prototype." />
      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Profile" />
          <div className="mt-4 max-w-sm">
            <Field label="Display name">
              <input className={inputCls} value={state.profile.displayName} onChange={(e) => dispatch({ type: 'SET_NAME', name: e.target.value })} placeholder="Your first name" />
            </Field>
            <div className="mt-4">
              <Field label="Your city" hint="used to suggest nearby practitioners">
                <input className={inputCls} value={state.profile.city ?? 'Paris'} onChange={(e) => dispatch({ type: 'SET_CITY', city: e.target.value })} placeholder="Paris" />
              </Field>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Field label="Age group" hint="tailors some questions">
                <select className={inputCls} value={state.profile.ageBand ?? ''} onChange={(e) => dispatch({ type: 'SET_PROFILE_FACTS', ageBand: e.target.value })}>
                  <option value="" disabled>Choose</option>
                  {['Under 30', '30–49', '50–64', '65 or over'].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </Field>
              <Field label="Sex" hint="for period or pregnancy questions">
                <select className={inputCls} value={state.profile.sex ?? ''} onChange={(e) => dispatch({ type: 'SET_PROFILE_FACTS', sex: e.target.value as 'female' | 'male' | 'other' })}>
                  <option value="" disabled>Choose</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Prefer not to say</option>
                </select>
              </Field>
            </div>
          </div>
        </Card>

        <ReminderSettings />


        <Card className="p-5 sm:p-6">
          <SectionTitle title="Your data" subtitle="Export, import or delete everything you've recorded." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={exportData}>
              <Download size={16} /> Export my records
            </Button>
            <Button onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Import
            </Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
            <Button variant="ghost" className="text-alert-600" onClick={() => setConfirm(true)}>
              <Trash2 size={16} /> Delete all records
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Demo" subtitle="For presentations. All demo records are fictional." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                dispatch({ type: 'LOAD_DEMO' })
                notify('Demo profile loaded', 'Fictional data for “Alex”, 45.')
              }}
            >
              <FlaskConical size={16} /> Reset to demo data
            </Button>
            <Button onClick={() => dispatch({ type: 'RESET_CLOCK' })} disabled={state.clockOffsetDays === 0}>
              Reset simulated time
            </Button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Safety, privacy & limitations" />
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-navy-700">
            <li>{SAFETY_LINE}</li>
            <li>Summaries describe what you recorded. They never give diagnoses, probabilities of conditions, treatment advice or risk scores.</li>
            <li>The urgent-symptom screening is a prototype and has not yet been reviewed by clinicians. In an emergency call 15 or 112.</li>
            <li>This prototype stores data only in your browser. It is not certified for health data hosting (HDS) and is not a medical device.</li>
            <li>We will never sell personal health information. Employers in an organisation plan would never see individual records.</li>
          </ul>
          <p className="mt-4 flex items-center gap-2 text-[12px] text-navy-400">
            <Database size={13} /> Storage: browser localStorage · Supabase schema with row-level security ready in <code>supabase/migrations</code>
          </p>
        </Card>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete all records?">
        <p className="text-[14px] text-navy-700">This permanently removes every observation, follow-up, check-in and preventive action stored on this device. It can't be undone. Consider exporting first.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              dispatch({ type: 'CLEAR_ALL' })
              setConfirm(false)
              notify('All records deleted')
            }}
          >
            Delete everything
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function ReminderSettings() {
  const { state, dispatch, now, notify } = useStore()
  const cfg = state.reminders ?? DEFAULT_REMINDERS
  const r = checkinReminder(state, now)
  const set = (next: Partial<typeof cfg>) => dispatch({ type: 'SET_REMINDERS', reminders: { ...cfg, ...next } })
  const toggleDay = (d: number) => {
    const days = cfg.days.includes(d) ? cfg.days.filter((x) => x !== d) : [...cfg.days, d].sort()
    if (days.length < WEEKLY_TARGET) {
      notify('Keep at least 2 days', 'Two check-ins a week keep your graphs meaningful.')
      return
    }
    set({ days })
  }
  const askBrowser = async () => {
    if (typeof Notification === 'undefined') return notify('Not available', 'This browser does not support notifications.')
    const p = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission)
    set({ browser: p === 'granted' })
    notify(p === 'granted' ? 'Browser notifications on' : 'Notifications not allowed', p === 'granted' ? 'You will get a notification when a check-in is due and SIGNAL is open.' : 'You can still see reminders in the app.')
  }
  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle title="Health check-in reminders" subtitle={`At least ${WEEKLY_TARGET} short check-ins a week keep your functional graphs up to date.`} />
      <label className="mt-4 flex items-center gap-3 text-[14px] text-navy-900">
        <input type="checkbox" className="h-4 w-4 accent-[#6d856a]" checked={cfg.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        Remind me to do a health check-in
      </label>
      <div className={cx('mt-4', !cfg.enabled && 'pointer-events-none opacity-50')}>
        <p className="mb-2 text-[13px] font-medium text-navy-700">On these days (pick at least {WEEKLY_TARGET})</p>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Chip key={d} selected={cfg.days.includes(d)} onClick={() => toggleDay(d)}>
              {WEEKDAYS[d]}
            </Chip>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-navy-500">
          This week: {r.thisWeek} of {r.target} done{r.next ? ` · next reminder ${r.next.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}` : ''}
          {r.due ? ' · one is due now' : ''}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={askBrowser}>
            {cfg.browser ? 'Browser notifications on' : 'Also notify me in the browser'}
          </Button>
          <span className="text-[12px] text-navy-400">Works while SIGNAL is open. Reminders when the app is closed need the mobile app or a server (not in this prototype).</span>
        </div>
      </div>
    </Card>
  )
}
