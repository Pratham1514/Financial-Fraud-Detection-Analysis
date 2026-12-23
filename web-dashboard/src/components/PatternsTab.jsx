import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import { SlidersHorizontal } from 'lucide-react'
import { formatINRCompact } from '../lib/format'

const ROSE = '#F43F5E'
const AMBER = '#F59E0B'
const EMERALD = '#10B981'
const CYAN = '#38BDF8'

function DarkTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0A0F18]/96 px-3.5 py-2.5 shadow-2xl text-xs">
      <div className="mb-1 font-semibold text-white">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="text-slate-300">{p.name}</span>
          <span className="font-semibold text-white tabular-nums">
            {Number(p.value).toLocaleString()}{suffix}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function PatternsTab({ cubeData }) {
  const [threshold, setThreshold] = useState(65)

  const selectedPoint = useMemo(() => {
    const curve = cubeData.thresholdCurve
    return curve.reduce((best, cur) => (Math.abs(cur.threshold - threshold) < Math.abs(best.threshold - threshold) ? cur : best), curve[0])
  }, [cubeData.thresholdCurve, threshold])

  const hourlyData = useMemo(
    () => cubeData.hourly.map((h) => ({ ...h, label: `${String(h.hour).padStart(2, '0')}h` })),
    [cubeData.hourly]
  )

  const bandData = useMemo(
    () =>
      cubeData.amountBands.map((b) => ({
        ...b,
        rate: b.tx ? Number(((b.fraud / b.tx) * 100).toFixed(2)) : 0,
      })),
    [cubeData.amountBands]
  )

  const deviceData = useMemo(
    () =>
      cubeData.devices
        .map((d) => ({ ...d, rate: d.tx ? Number(((d.fraud / d.tx) * 100).toFixed(2)) : 0 }))
        .sort((a, b) => b.rate - a.rate),
    [cubeData.devices]
  )

  const segData = useMemo(
    () =>
      cubeData.segments
        .map((s) => ({ ...s, rate: s.tx ? Number(((s.fraud / s.tx) * 100).toFixed(2)) : 0 }))
        .sort((a, b) => b.rate - a.rate),
    [cubeData.segments]
  )

  return (
    <div className="space-y-5">
      {/* Interactive SOC Alert Threshold Simulator */}
      <div className="soc-card rounded-2xl p-5 border border-sky-500/20">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Interactive Alert Threshold Simulator</h3>
              <p className="text-xs text-slate-400">Tune risk-score cutoff (20–95) to balance fraud caught vs. customer false positives</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">Cutoff Score</span>
            <input
              type="range"
              min={20}
              max={95}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-40 accent-rose-500 cursor-pointer"
            />
            <span className="rounded-lg bg-rose-500/20 border border-rose-500/35 px-2.5 py-1 text-sm font-bold text-rose-300 tabular-nums">
              ≥ {selectedPoint.threshold}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-4">
          {[
            ['Total Alerts', selectedPoint.alerts.toLocaleString(), 'text-white'],
            ['Fraud Caught (Recall)', `${selectedPoint.recall.toFixed(1)}%`, 'text-emerald-400'],
            ['Alert Precision', `${selectedPoint.precision.toFixed(1)}%`, 'text-sky-400'],
            ['False Positive Rate', `${selectedPoint.fpr.toFixed(2)}%`, 'text-rose-400'],
            ['Saved Exposure', formatINRCompact(selectedPoint.savedInr), 'text-emerald-300'],
            ['Missed Fraud', formatINRCompact(selectedPoint.missedInr), 'text-amber-300'],
          ].map(([lbl, val, cls]) => (
            <div key={lbl} className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">{lbl}</div>
              <div className={`mt-1 text-lg font-bold tabular-nums ${cls}`}>{val}</div>
            </div>
          ))}
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cubeData.thresholdCurve} margin={{ top: 6, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis dataKey="threshold" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis unit="%" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<DarkTooltip suffix="%" />} />
              <ReferenceLine x={selectedPoint.threshold} stroke="#F1F5F9" strokeDasharray="4 4" />
              <Line isAnimationActive={false} type="monotone" dataKey="recall" name="Recall (Caught %)" stroke={EMERALD} strokeWidth={2.5} dot={{ r: 3 }} />
              <Line isAnimationActive={false} type="monotone" dataKey="precision" name="Precision %" stroke={CYAN} strokeWidth={2.5} dot={{ r: 3 }} />
              <Line isAnimationActive={false} type="monotone" dataKey="fpr" name="False Positive %" stroke={ROSE} strokeWidth={2.2} strokeDasharray="5 4" dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Hourly Curve + Behavioral Driver Lift */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="soc-card rounded-2xl p-5">
          <h3 className="text-sm sm:text-base font-semibold text-white">24-Hour Fraud Rate Pattern (IST)</h3>
          <p className="mb-4 text-xs text-slate-400">Late-night window (00:00–04:00) exhibits sharply elevated attack rates</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="rose-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={ROSE} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={ROSE} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval={1} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip suffix="%" />} />
                <Area isAnimationActive={false} type="monotone" dataKey="fraud_rate_pct" name="Fraud Rate" stroke={ROSE} strokeWidth={2.5} fill="url(#rose-area)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soc-card rounded-2xl p-5">
          <h3 className="text-sm sm:text-base font-semibold text-white">Behavioral Risk Driver Lift (Multiplier)</h3>
          <p className="mb-4 text-xs text-slate-400">How many times more likely fraud is when each anomaly signal fires</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cubeData.drivers} layout="vertical" margin={{ top: 0, right: 24, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" unit="×" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="driver" width={145} tick={{ fontSize: 11, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip suffix="×" />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar isAnimationActive={false} dataKey="lift" name="Risk Lift" fill={AMBER} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Amount Band + Device + Segment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="soc-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Fraud Rate by Ticket Size</h3>
          <p className="mb-3 text-xs text-slate-400">High-value transactions carry disproportionate risk</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bandData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="amount_band" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip suffix="%" />} />
                <Bar isAnimationActive={false} dataKey="rate" name="Fraud Rate" fill={ROSE} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soc-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Fraud Rate by Device Type</h3>
          <p className="mb-3 text-xs text-slate-400">Card-not-present web browsers show peak risk</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deviceData} layout="vertical" margin={{ top: 6, right: 16, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="device_type" width={92} tick={{ fontSize: 10.5, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip suffix="%" />} />
                <Bar isAnimationActive={false} dataKey="rate" name="Fraud Rate" fill={CYAN} radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soc-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Fraud Rate by Customer Segment</h3>
          <p className="mb-3 text-xs text-slate-400">Business & affluent accounts drive higher ticket loss</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={segData} layout="vertical" margin={{ top: 6, right: 16, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="customer_segment" width={88} tick={{ fontSize: 10.5, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip suffix="%" />} />
                <Bar isAnimationActive={false} dataKey="rate" name="Fraud Rate" fill={EMERALD} radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
