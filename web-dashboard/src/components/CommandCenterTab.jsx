import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { Activity, AlertTriangle, ShieldAlert, ShieldCheck, Wallet, Flame, Zap } from 'lucide-react'
import { formatINRCompact } from '../lib/format'
import IndiaRiskMap from './IndiaRiskMap'

const ROSE = '#F43F5E'
const CYAN = '#38BDF8'
const EMERALD = '#10B981'
const AMBER = '#F59E0B'

function SocKpi({ label, value, sub, icon: Icon, tone = 'slate' }) {
  const tones = {
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    cyan: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    slate: 'text-slate-300 bg-white/5 border-white/10',
  }
  return (
    <div className="soc-card rounded-2xl p-4 sm:p-5 transition-all hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2.5 text-2xl font-bold tracking-tight text-white tabular-nums leading-none">{value}</div>
      <div className="mt-2 text-xs text-slate-400 truncate">{sub}</div>
    </div>
  )
}

function CustomTooltip({ active, payload, label, mode = 'count' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0A0F18]/96 px-3.5 py-2.5 shadow-2xl backdrop-blur-md text-xs">
      <div className="mb-1 font-semibold text-white">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
            {p.name}
          </span>
          <span className="font-semibold text-white tabular-nums">
            {p.name.includes('%') ? `${Number(p.value).toFixed(2)}%` : mode === 'inr' ? formatINRCompact(p.value) : Number(p.value).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  )
}

function heatCellBg(rate) {
  if (rate >= 5) return 'bg-rose-500/80 text-white'
  if (rate >= 3) return 'bg-rose-500/50 text-white'
  if (rate >= 1.8) return 'bg-amber-500/45 text-amber-50'
  if (rate >= 1.0) return 'bg-amber-500/20 text-amber-200'
  return 'bg-emerald-500/12 text-emerald-300'
}

export default function CommandCenterTab({ cubeData, agg, filters, onSelectChannel, onSelectMerchant, onSelectCity }) {
  const { kpis, byMonth, byChannel, byCity, matrixMap } = agg
  const topMerchant = agg.byMerchant[0]
  const topChannel = byChannel[0]

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <SocKpi label="Transactions" value={kpis.tx.toLocaleString()} sub={`Vol: ${formatINRCompact(kpis.vol)}`} icon={Activity} tone="cyan" />
        <SocKpi label="Confirmed Fraud" value={kpis.fraud.toLocaleString()} sub="Flagged ground-truth events" icon={ShieldAlert} tone="rose" />
        <SocKpi label="Fraud Rate" value={`${kpis.rate.toFixed(2)}%`} sub={`Intl: ${kpis.intlRate.toFixed(2)}% · Night: ${kpis.nightRate.toFixed(2)}%`} icon={Flame} tone="amber" />
        <SocKpi label="Fraud Exposure" value={formatINRCompact(kpis.fAmt)} sub={`Net missed: ${formatINRCompact(kpis.missedAmt)}`} icon={AlertTriangle} tone="rose" />
        <SocKpi label="Prevented / Blocked" value={formatINRCompact(kpis.pAmt)} sub={`${kpis.blockedPct.toFixed(1)}% of exposure value`} icon={ShieldCheck} tone="emerald" />
        <SocKpi label="New-Device Risk" value={`${kpis.ndRate.toFixed(2)}%`} sub="vs baseline legitimate rate" icon={Wallet} tone="amber" />
      </div>

      {/* Live Risk Insight Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-gradient-to-r from-rose-500/10 via-[#0F1624] to-sky-500/10 px-4 py-3.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400">
          <Zap className="h-4 w-4" />
        </div>
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          <span className="font-semibold text-white">Live Risk Intelligence: </span>
          {kpis.tx === 0
            ? 'No transactions match this filter slice. Reset filters to restore all 285,000 synthetic transactions.'
            : `Highest exposure channel is ${topChannel?.name ?? '—'} (${formatINRCompact(topChannel?.fAmt ?? 0)}, ${topChannel?.rate.toFixed(2)}% rate). Riskiest merchant category is ${topMerchant?.name ?? '—'} at ${topMerchant?.rate.toFixed(2)}% fraud rate. Auto-block (score ≥ 78) saved ${formatINRCompact(kpis.pAmt)} in this view.`}
        </p>
      </div>

      {/* Row 1: Monthly Trend + India Risk Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="soc-card rounded-2xl p-5 xl:col-span-7">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Monthly Fraud Cases vs. Fraud Rate %</h3>
              <p className="text-xs text-slate-400">24-month telemetry (2025–2026) · Festive Q4 peaks highlighted</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Fraud Cases</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-400" /> Rate %</span>
            </div>
          </div>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={byMonth} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval={1} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fontSize: 11, fill: '#38BDF8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar isAnimationActive={false} yAxisId="left" dataKey="fraud" name="Fraud Cases" fill={ROSE} radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Line isAnimationActive={false} yAxisId="right" type="monotone" dataKey="rate" name="Fraud Rate %" stroke={CYAN} strokeWidth={2.5} dot={{ r: 3, fill: CYAN }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soc-card rounded-2xl p-5 xl:col-span-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm sm:text-base font-semibold text-white">India City Fraud Hotspots</h3>
            <p className="text-xs text-slate-400">14 major metros · Click any city bubble to cross-filter</p>
          </div>
          <IndiaRiskMap byCity={byCity} selectedCityIdx={filters.cityIdx} onSelectCity={onSelectCity} />
        </div>
      </div>

      {/* Row 2: Channel Exposure + Merchant × Channel Risk Heatmap Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="soc-card rounded-2xl p-5 xl:col-span-4">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Fraud Exposure by Channel</h3>
              <p className="text-xs text-slate-400">Click any bar to cross-filter</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber-400" /> Exposure</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-400" /> Prevented</span>
            </div>
          </div>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byChannel}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 6, bottom: 0 }}
                onClick={(s) => {
                  const rec = s?.activePayload?.[0]?.payload
                  if (rec) onSelectChannel(rec.idx)
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `₹${(v / 1e7).toFixed(1)}Cr`} tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 11, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip mode="inr" />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar isAnimationActive={false} dataKey="fAmt" name="Exposure" fill={AMBER} radius={[0, 5, 5, 0]} className="cursor-pointer" />
                <Bar isAnimationActive={false} dataKey="pAmt" name="Prevented" fill={EMERALD} radius={[0, 5, 5, 0]} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soc-card rounded-2xl p-5 xl:col-span-8 overflow-x-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Risk Matrix: Merchant Category × Payment Channel</h3>
              <p className="text-xs text-slate-400">Cell value = confirmed fraud rate % · Click a row label to filter by merchant</p>
            </div>
          </div>
          <table className="w-full min-w-[540px] border-separate border-spacing-1 text-[11px]">
            <thead>
              <tr>
                <th className="text-left text-slate-400 font-semibold py-1.5 pr-2">Merchant Category</th>
                {cubeData.channels.map((ch) => (
                  <th key={ch} className="text-center text-slate-300 font-semibold py-1.5 px-1">{ch}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cubeData.merchants.map((mr, mIdx) => (
                <tr key={mr}>
                  <td
                    onClick={() => onSelectMerchant(mIdx)}
                    className={`pr-2 py-1 text-left font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      filters.merchantIdx === mIdx ? 'text-sky-400 font-semibold' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {mr}
                  </td>
                  {cubeData.channels.map((ch, cIdx) => {
                    const cell = matrixMap.get(`${mIdx}|${cIdx}`)
                    const rate = cell && cell.tx ? (cell.fraud / cell.tx) * 100 : 0
                    return (
                      <td
                        key={ch}
                        title={`${mr} × ${ch}: ${cell?.fraud ?? 0} fraud / ${cell?.tx ?? 0} tx (${rate.toFixed(2)}%)`}
                        className={`rounded-md py-1.5 text-center font-semibold tabular-nums transition-transform hover:scale-105 ${cell?.tx ? heatCellBg(rate) : 'bg-white/[0.02] text-slate-600'}`}
                      >
                        {cell?.tx ? `${rate.toFixed(1)}%` : '—'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
