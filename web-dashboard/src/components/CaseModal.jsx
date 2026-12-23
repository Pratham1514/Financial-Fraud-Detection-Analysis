import { useEffect } from 'react'
import { X, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'
import { formatINR } from '../lib/format'

export default function CaseModal({ tx, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // Transparent rule-based factor attribution matching dataset scoring formula
  const factors = [
    { label: 'High Velocity (4+/hr)', pts: tx.vel >= 4 ? 24 : tx.vel === 3 ? 10 : 0, max: 24, note: `${tx.vel} tx in last 1h` },
    { label: 'New / Unrecognized Device', pts: tx.nd ? 22 : 0, max: 22, note: tx.nd ? `First seen on ${tx.dev}` : 'Trusted device' },
    { label: 'International Transaction', pts: tx.intl ? 20 : 0, max: 20, note: tx.intl ? 'Cross-border merchant' : 'Domestic India' },
    { label: 'Transaction Amount Signal', pts: Math.round(Math.min((tx.amt / 100000) * 18, 22)), max: 22, note: formatINR(tx.amt) },
    { label: 'Off-Hours Night Window', pts: tx.night ? 16 : 0, max: 16, note: tx.night ? '00:00–04:00 IST' : 'Daytime window' },
    { label: 'Distance From Home (>150km)', pts: tx.dist > 150 ? 15 : 0, max: 15, note: `${tx.dist} km` },
    { label: 'High-Risk Merchant Category', pts: ['Crypto / Digital Assets', 'Jewelry & Luxury'].includes(tx.mr) ? 14 : ['Electronics & Gadgets', 'Online Gaming'].includes(tx.mr) ? 8 : 0, max: 14, note: tx.mr },
    { label: 'New Account Tenure (≤6 mo)', pts: tx.age <= 6 ? 11 : 0, max: 11, note: `${tx.age} months old` },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#0D131F] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-bold text-sky-400">{tx.id}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                tx.fraud === 1 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'
              }`}>
                {tx.fraud === 1 ? <ShieldAlert className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                {tx.fraud === 1 ? 'Confirmed Fraud' : 'Legitimate'}
              </span>
              <span className="text-[11px] text-slate-400">{tx.status}</span>
            </div>
            <h2 className="text-xl font-bold text-white">{formatINR(tx.amt)} · {tx.mr}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{tx.cust} · {tx.ch} · {tx.dev} · {tx.city} · {tx.ts}</p>
          </div>
          <button onClick={onClose} aria-label="Close case investigation modal" className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Composite Risk Score (0–99)
          </div>
          <div className={`text-2xl font-extrabold tabular-nums ${tx.score >= 78 ? 'text-rose-400' : tx.score >= 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {tx.score} <span className="text-xs font-medium text-slate-500">/ 99</span>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Rule-Engine Risk Factor Breakdown</div>
          {factors.map((f) => (
            <div key={f.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{f.label} <span className="text-slate-500">({f.note})</span></span>
                <span className={`font-semibold tabular-nums ${f.pts > 0 ? 'text-rose-300' : 'text-slate-500'}`}>+{f.pts}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${f.pts > 15 ? 'bg-rose-500' : f.pts > 0 ? 'bg-amber-400' : 'bg-slate-700'}`}
                  style={{ width: `${Math.min(100, (f.pts / f.max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
