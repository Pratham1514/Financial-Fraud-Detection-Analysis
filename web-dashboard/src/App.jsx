import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ExternalLink, Github, RotateCcw, Shield, ShieldAlert, TrendingUp } from 'lucide-react'
import { aggregateCube } from './lib/format'
import CommandCenterTab from './components/CommandCenterTab'
import PatternsTab from './components/PatternsTab'
import AlertQueueTab from './components/AlertQueueTab'
import CaseModal from './components/CaseModal'

const DEFAULT_FILTERS = { monthIdx: -1, channelIdx: -1, merchantIdx: -1, cityIdx: -1 }
const TABS = [
  { id: 'overview', label: 'Risk Command Center', icon: Shield },
  { id: 'patterns', label: 'Patterns & Simulator', icon: TrendingUp },
  { id: 'queue', label: 'Alert Triage Queue', icon: ShieldAlert },
]

export default function App() {
  const [cubeData, setCubeData] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [tab, setTab] = useState('overview')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [selectedTx, setSelectedTx] = useState(null)
  const [err, setErr] = useState(null)

  useEffect(() => {
    Promise.all([
      fetch('/data/fraud_cube.json').then((r) => r.json()),
      fetch('/data/fraud_alerts.json').then((r) => r.json()),
    ])
      .then(([cube, al]) => { setCubeData(cube); setAlerts(al) })
      .catch((e) => setErr(e.message))
  }, [])

  const agg = useMemo(() => (cubeData ? aggregateCube(cubeData, filters) : null), [cubeData, filters])
  const activeCount = Object.values(filters).filter((v) => v !== -1).length

  if (err) return <div className="p-10 text-center text-rose-400">Failed to load data: {err}</div>
  if (!cubeData || !agg) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#06090E]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-800 border-t-rose-500" />
        <span className="text-xs uppercase tracking-widest text-slate-400">Loading 285,000-transaction risk cube…</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#06090E] relative overflow-x-clip">
      <div className="soc-glow pointer-events-none absolute inset-x-0 top-0 h-[400px]" />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-12">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-6 pb-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 shadow-lg shadow-rose-500/25">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
                  Financial Fraud <span className="text-rose-400">Risk Command Center</span>
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-3 w-3" /> Synthetic Dataset
                </span>
              </div>
              <p className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2">
                <span className="inline-flex items-center gap-1"><Activity className="h-3 w-3 text-sky-400" /> {cubeData.meta.totalTx.toLocaleString()} Transactions</span>
                <span>•</span>
                <span>Jan 2025 – Dec 2026</span>
                <span>•</span>
                <span>By Prathamesh Gite</span>
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0E1420]/90 p-1">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                    active ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              )
            })}
          </nav>
        </header>

        {/* Cross-Filter Control Bar (shown on Overview) */}
        {tab === 'overview' && (
          <section className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#06090E]/90 backdrop-blur-xl border-b border-white/[0.06] mb-5">
            <div className="mx-auto max-w-[1440px] flex flex-wrap items-center gap-2.5">
              <select
                value={filters.monthIdx}
                onChange={(e) => setFilters((f) => ({ ...f, monthIdx: Number(e.target.value) }))}
                className="rounded-xl border border-slate-700/80 bg-[#0E1420] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value={-1}>All Months (24)</option>
                {cubeData.months.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <select
                value={filters.channelIdx}
                onChange={(e) => setFilters((f) => ({ ...f, channelIdx: Number(e.target.value) }))}
                className="rounded-xl border border-slate-700/80 bg-[#0E1420] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value={-1}>All Channels (5)</option>
                {cubeData.channels.map((c, i) => <option key={c} value={i}>{c}</option>)}
              </select>
              <select
                value={filters.merchantIdx}
                onChange={(e) => setFilters((f) => ({ ...f, merchantIdx: Number(e.target.value) }))}
                className="rounded-xl border border-slate-700/80 bg-[#0E1420] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value={-1}>All Merchants (12)</option>
                {cubeData.merchants.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <select
                value={filters.cityIdx}
                onChange={(e) => setFilters((f) => ({ ...f, cityIdx: Number(e.target.value) }))}
                className="rounded-xl border border-slate-700/80 bg-[#0E1420] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value={-1}>All Cities (14)</option>
                {cubeData.cities.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}
              </select>
              {activeCount > 0 && (
                <button
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Reset ({activeCount})
                </button>
              )}
              <span className="ml-auto text-[11px] text-slate-500 hidden sm:inline">
                Note: 300 rows with missing city/merchant are retained in total SQL/Python audits &amp; excluded from multi-dim cube.
              </span>
            </div>
          </section>
        )}

        <main className={tab !== 'overview' ? 'mt-5' : ''}>
          {tab === 'overview' && (
            <CommandCenterTab
              cubeData={cubeData}
              agg={agg}
              filters={filters}
              onSelectChannel={(idx) => setFilters((f) => ({ ...f, channelIdx: f.channelIdx === idx ? -1 : idx }))}
              onSelectMerchant={(idx) => setFilters((f) => ({ ...f, merchantIdx: f.merchantIdx === idx ? -1 : idx }))}
              onSelectCity={(idx) => setFilters((f) => ({ ...f, cityIdx: f.cityIdx === idx ? -1 : idx }))}
            />
          )}
          {tab === 'patterns' && <PatternsTab cubeData={cubeData} />}
          {tab === 'queue' && <AlertQueueTab alerts={alerts} onInspect={setSelectedTx} />}
        </main>

        <footer className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500">
          <div>
            Synthetic Dataset Disclosure: All 285,000 transactions, merchants, customers, and fraud labels are simulated solely for analytics demonstration.
          </div>
          <div className="flex items-center gap-4">
            <a href="https://github.com/Pratham1514" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white"><Github className="h-3.5 w-3.5" /> GitHub</a>
            <a href="https://prathameshgite-da.vercel.app" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white"><ExternalLink className="h-3.5 w-3.5" /> Portfolio</a>
          </div>
        </footer>
      </div>

      {selectedTx && <CaseModal tx={selectedTx} onClose={() => setSelectedTx(null)} />}
    </div>
  )
}
