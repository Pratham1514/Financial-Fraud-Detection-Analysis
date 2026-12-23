import { useMemo, useState } from 'react'
import indiaMap from '@svg-maps/india'
import { formatINRCompact } from '../lib/format'

// Official high-resolution 36-state/UT India SVG (viewBox "0 0 612 696")
// Mainland bounding box (excluding islands an/ld) calibrated to Mercator extremes:
// West: 68.18°E (Ghuar Mota) -> 0.0 | East: 97.40°E (Kibithu) -> 611.9
// North: 37.09°N (Indira Col) -> 0.0 | South: 8.07°N (Kanyakumari) -> 667.8
const MIN_X = 0.0
const MAX_X = 611.9
const MIN_Y = 0.0
const MAX_Y = 667.8
const LON_MIN = 68.18
const LON_MAX = 97.40
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const MY_TOP = mercY(37.09)
const MY_BOT = mercY(8.07)

function projectIndia(lat, lon) {
  const x = MIN_X + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (MAX_X - MIN_X)
  const y = MIN_Y + ((MY_TOP - mercY(lat)) / (MY_TOP - MY_BOT)) * (MAX_Y - MIN_Y)
  return [x, y]
}

// Map city names to @svg-maps/india state IDs for subtle choropleth risk shading
const CITY_TO_STATE = {
  Mumbai: 'mh',
  'Navi Mumbai': 'mh',
  Pune: 'mh',
  Nagpur: 'mh',
  'Delhi NCR': 'dl',
  Bengaluru: 'ka',
  Hyderabad: 'tg',
  Chennai: 'tn',
  Kolkata: 'wb',
  Ahmedabad: 'gj',
  Surat: 'gj',
  Jaipur: 'rj',
  Lucknow: 'up',
  Kochi: 'kl',
}

// Gentle visual offsets (SVG px) so adjacent metro bubbles don't eclipse each other
const LABEL_OFFSETS = {
  Mumbai: { dx: -8, dy: 4, anchor: 'end' },
  'Delhi NCR': { dx: 8, dy: 3, anchor: 'start' },
  Bengaluru: { dx: -8, dy: 4, anchor: 'end' },
  Hyderabad: { dx: 8, dy: 4, anchor: 'start' },
}

const BUBBLE_NUDGE = {
  'Navi Mumbai': { dx: 12, dy: 8 },
}

function stateFill(exposure, maxStateExposure, isSelectedState) {
  if (isSelectedState) return 'rgba(56, 189, 248, 0.24)'
  if (!exposure || maxStateExposure <= 0) return '#0F1724'
  const t = Math.pow(exposure / maxStateExposure, 0.55)
  const r = Math.round(22 + t * 58)
  const g = Math.round(28 + t * 2)
  const b = Math.round(44 + t * 8)
  return `rgb(${r}, ${g}, ${b})`
}

export default function IndiaRiskMap({ byCity, selectedCityIdx, onSelectCity }) {
  const [hovered, setHovered] = useState(null)

  const { maxExposure, stateExposure, maxStateExposure, selectedStateId } = useMemo(() => {
    let maxE = 1
    const stMap = new Map()
    let selState = null
    for (const c of byCity) {
      if (c.fAmt > maxE) maxE = c.fAmt
      const sid = CITY_TO_STATE[c.name]
      if (sid) stMap.set(sid, (stMap.get(sid) || 0) + c.fAmt)
      if (c.idx === selectedCityIdx) selState = sid
    }
    const maxSE = Math.max(1, ...Array.from(stMap.values()))
    return { maxExposure: maxE, stateExposure: stMap, maxStateExposure: maxSE, selectedStateId: selState }
  }, [byCity, selectedCityIdx])

  return (
    <div className="relative flex flex-col h-full">
      <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#070B12]">
        <svg
          viewBox="-16 -14 644 724"
          className="block w-full h-[318px] select-none"
          role="img"
          aria-label="Official high-resolution India state map with city fraud hotspots"
        >
          <defs>
            <radialGradient id="india-bg-glow" cx="46%" cy="48%" r="55%">
              <stop offset="0%" stopColor="rgba(244,63,94,0.08)" />
              <stop offset="100%" stopColor="rgba(7,11,18,0)" />
            </radialGradient>
            <filter id="city-pulse-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#F43F5E" floodOpacity="0.65" />
            </filter>
          </defs>
          <rect x="-16" y="-14" width="644" height="724" fill="url(#india-bg-glow)" />

          {/* All 36 Official States & UTs */}
          <g>
            {indiaMap.locations.map((loc) => {
              const exp = stateExposure.get(loc.id) || 0
              const isSel = loc.id === selectedStateId
              return (
                <path
                  key={loc.id}
                  d={loc.path}
                  fill={stateFill(exp, maxStateExposure, isSel)}
                  stroke={isSel ? 'rgba(56,189,248,0.7)' : 'rgba(148,163,184,0.28)'}
                  strokeWidth={isSel ? 1.5 : 0.75}
                  strokeLinejoin="round"
                >
                  <title>{loc.name}</title>
                </path>
              )
            })}
          </g>

          {/* City Fraud Bubbles (sorted largest first so smaller metros stay clickable!) */}
          <g>
            {[...byCity]
              .sort((a, b) => b.fAmt - a.fAmt)
              .map((c) => {
                const raw = projectIndia(c.lat, c.lon)
                const nudge = BUBBLE_NUDGE[c.name] || { dx: 0, dy: 0 }
                const cx = raw[0] + nudge.dx
                const cy = raw[1] + nudge.dy
                const r = 6.5 + Math.sqrt(c.fAmt / maxExposure) * 19.5
                const isSelected = c.idx === selectedCityIdx
                const isHover = hovered?.idx === c.idx
                const isHighRate = c.rate >= 1.2
                const lbl = LABEL_OFFSETS[c.name]

                return (
                  <g
                    key={c.idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ ...c, cx })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectCity(c.idx)}
                  >
                    {(isSelected || isHover) && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r + 7}
                        fill="none"
                        stroke={isSelected ? '#38BDF8' : '#FFFFFF'}
                        strokeWidth={2}
                        opacity={0.85}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={
                        isSelected
                          ? 'rgba(56, 189, 248, 0.85)'
                          : isHighRate
                          ? 'rgba(244, 63, 94, 0.80)'
                          : 'rgba(245, 158, 11, 0.78)'
                      }
                      stroke={isSelected ? '#E0F2FE' : isHighRate ? '#FDA4AF' : '#FDE68A'}
                      strokeWidth={isSelected ? 2.2 : 1.4}
                      filter={isSelected ? undefined : 'url(#city-pulse-glow)'}
                    />
                  </g>
                )
              })}
          </g>

          {/* Dedicated Top Label Layer (never occluded by adjacent bubbles!) */}
          <g className="pointer-events-none">
            {byCity.map((c) => {
              const lbl = LABEL_OFFSETS[c.name]
              if (!lbl) return null
              const raw = projectIndia(c.lat, c.lon)
              const nudge = BUBBLE_NUDGE[c.name] || { dx: 0, dy: 0 }
              const cx = raw[0] + nudge.dx
              const cy = raw[1] + nudge.dy
              const r = 6.5 + Math.sqrt(c.fAmt / maxExposure) * 19.5
              return (
                <text
                  key={`lbl-${c.idx}`}
                  x={cx + (lbl.anchor === 'end' ? -r - 6 : r + 6)}
                  y={cy + lbl.dy}
                  textAnchor={lbl.anchor}
                  fontSize={16}
                  fontWeight={700}
                  fill="#F8FAFC"
                  stroke="#070B12"
                  strokeWidth={5.5}
                  paintOrder="stroke"
                >
                  {c.name}
                </text>
              )
            })}
          </g>
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute z-20 min-w-[172px] rounded-xl border border-white/15 bg-[#0A0F18]/96 px-3 py-2 shadow-2xl backdrop-blur-md text-[11px]"
            style={{
              left: hovered.cx > 310 ? '12px' : undefined,
              right: hovered.cx <= 310 ? '12px' : undefined,
              top: '12px',
            }}
          >
            <div className="font-semibold text-white text-xs">{hovered.name}</div>
            <div className="mt-1 space-y-0.5">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Fraud Exposure</span>
                <span className="font-bold text-rose-400 tabular-nums">{formatINRCompact(hovered.fAmt)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Fraud Cases</span>
                <span className="text-white tabular-nums">{hovered.fraud.toLocaleString()}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Transactions</span>
                <span className="text-slate-200 tabular-nums">{hovered.tx.toLocaleString()}</span>
              </div>
              <div className="flex justify-between gap-3 border-t border-white/10 pt-1">
                <span className="text-slate-400">Fraud Rate</span>
                <span className="font-semibold text-amber-300 tabular-nums">{hovered.rate.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-3 rounded-lg border border-white/10 bg-[#070B12]/90 px-2.5 py-1 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> ≥1.2%</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> &lt;1.2%</span>
          <span>State shade = exposure</span>
        </div>
      </div>

      {/* Top-4 quick city pills */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {byCity.slice(0, 4).map((c) => {
          const active = c.idx === selectedCityIdx
          return (
            <button
              key={c.idx}
              onClick={() => onSelectCity(c.idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] cursor-pointer transition-all ${
                active
                  ? 'border-sky-400/60 bg-sky-400/15 text-white font-semibold'
                  : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <span>{c.name}</span>
              <span className="text-rose-400 font-semibold tabular-nums">{formatINRCompact(c.fAmt)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
