import { ChevronDown, ShieldAlert, Timer } from 'lucide-react'
import { useState } from 'react'
import type { SelfTest } from '../lib/selftests'
import { Chip, cx } from './ui'

/** One self-check: what it measures, step-by-step instructions, and a place to record the result. */
export function SelfTestCard({
  test,
  value,
  onChange,
  previous,
  defaultOpen = true,
}: {
  test: SelfTest
  value: string | number | undefined
  onChange: (v: string | number | undefined) => void
  previous?: string
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-2xl border border-line">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 p-4 text-left" aria-expanded={open}>
        <div>
          <p className="text-[15px] font-semibold text-navy-900">{test.name}</p>
          <p className="mt-0.5 text-[12px] text-navy-500">
            {test.measures} · <Timer size={11} className="-mt-0.5 inline" /> {test.duration}
          </p>
        </div>
        <span className="flex items-center gap-2">
          {value !== undefined && <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-700">Recorded</span>}
          <ChevronDown size={16} className={cx('mt-0.5 text-navy-400 transition-transform', open && 'rotate-180')} />
        </span>
      </button>
      {open && (
        <div className="border-t border-line px-4 pb-4 pt-3">
          <p className="text-[12px] text-navy-500">
            <span className="font-medium text-navy-700">You need:</span> {test.youNeed}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-navy-900">
            {test.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 flex gap-2 rounded-lg bg-amber-100/70 px-3 py-2 text-[12px] text-navy-900">
            <ShieldAlert size={14} className="mt-0.5 shrink-0 text-amber-600" />
            {test.safety}
          </p>

          <div className="mt-4">
            <p className="mb-2 text-[13px] font-medium text-navy-700">Your result</p>
            {test.record.kind === 'count' ? (
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={test.record.max}
                  value={value ?? ''}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v === '') return onChange(undefined)
                    const n = Math.max(0, Math.min(test.record.kind === 'count' ? test.record.max : 0, Math.round(Number(v))))
                    onChange(n)
                  }}
                  className="w-24 rounded-lg border border-line px-3 py-2 text-[16px] tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                  aria-label={`${test.name} result in ${test.record.unit}`}
                />
                <span className="text-[14px] text-navy-500">{test.record.unit}</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {test.record.options.map((o) => (
                  <Chip key={o} selected={value === o} onClick={() => onChange(value === o ? undefined : o)}>
                    {o}
                  </Chip>
                ))}
              </div>
            )}
            {previous && <p className="mt-2 text-[12px] text-navy-500">Last time: {previous}</p>}
          </div>
          {test.source && <p className="mt-3 text-[11px] text-navy-400">Protocol: {test.source}</p>}
        </div>
      )}
    </div>
  )
}
