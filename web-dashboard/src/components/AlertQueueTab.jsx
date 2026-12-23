import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, ShieldAlert } from 'lucide-react'
import { formatINR } from '../lib/format'

const STATUS_STYLE = {
  'Flagged & Blocked': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'Declined (False Positive)': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Under Review': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
}

export default function AlertQueueTab({ alerts, onInspect }) {
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 15

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return alerts.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false
      if (q && !a.id.toLowerCase().includes(q) && !a.city.toLowerCase().includes(q) && !a.mr.toLowerCase().includes(q) && !a.cust.toLowerCase().includes(q)) return false
      return true
    })
  }, [alerts, statusFilter, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages - 1)
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

  return (
    <div className="soc-card rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400" /> Alert Triage &amp; Investigation Queue
          </h3>
          <p className="text-xs text-slate-400">
            Curated sample of {alerts.length} transactions · Click any row to inspect risk-score factor breakdown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              placeholder="Search TXN, city, merchant..."
              className="w-56 rounded-xl border border-slate-700/80 bg-[#0A0F18] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
            className="rounded-xl border border-slate-700/80 bg-[#0A0F18] px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Flagged & Blocked">Flagged &amp; Blocked</option>
            <option value="Under Review">Under Review</option>
            <option value="Declined (False Positive)">Declined (False Positive)</option>
            <option value="Approved">Approved</option>
          </select>
          <div className="flex items-center gap-1.5 text-xs text-slate-300 tabular-nums">
            <button disabled={safePage === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-30 cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <span>{safePage + 1}/{totalPages}</span>
            <button disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-30 cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3">TXN ID</th>
              <th className="px-3 py-3">Timestamp</th>
              <th className="px-3 py-3">Channel</th>
              <th className="px-3 py-3">Merchant</th>
              <th className="px-3 py-3">City</th>
              <th className="px-3 py-3 text-right">Amount</th>
              <th className="px-3 py-3 text-center">Risk Score</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-5 py-3 text-center">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((a) => (
              <tr key={a.id} onClick={() => onInspect(a)} className="hover:bg-white/[0.04] cursor-pointer transition-colors">
                <td className="px-5 py-3 font-mono font-semibold text-sky-300">{a.id}</td>
                <td className="px-3 py-3 text-slate-400 tabular-nums whitespace-nowrap">{a.ts}</td>
                <td className="px-3 py-3 text-slate-200">{a.ch}</td>
                <td className="px-3 py-3 text-slate-200 max-w-[160px] truncate">{a.mr}</td>
                <td className="px-3 py-3 text-slate-300">{a.city}</td>
                <td className="px-3 py-3 text-right font-semibold text-white tabular-nums whitespace-nowrap">{formatINR(a.amt)}</td>
                <td className="px-3 py-3 text-center">
                  <span className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 font-bold tabular-nums ${
                    a.score >= 78 ? 'bg-rose-500/20 text-rose-300' : a.score >= 60 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
                  }`}>
                    {a.score}
                  </span>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${STATUS_STYLE[a.status] || 'bg-white/10 text-white'}`}>
                    {a.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-center font-semibold">
                  {a.fraud === 1 ? <span className="text-rose-400">Fraud</span> : <span className="text-emerald-400">Legit</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
