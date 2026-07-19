import { useMemo, useState } from 'react'

/**
 * Minimal dependency-free SVG charts, styled with the app's HSL theme tokens.
 * Series colors come from a fixed CVD-validated categorical order (blue, green,
 * magenta, yellow) stepped for the dark-first surface; identity is never
 * carried by color alone — every mark is direct-labeled or paired with a legend.
 */
export const SERIES_COLORS = ['#3987e5', '#008300', '#d55181', '#c98500'] as const

const INK_MUTED = 'hsl(var(--muted-foreground))'
const GRID = 'hsl(var(--border))'

export function ChartEmpty({ label = 'No data for this range' }: { label?: string }) {
  return <p className="text-xs text-muted-foreground py-8 text-center">{label}</p>
}

/* ---------------------------------- Line ---------------------------------- */

interface LinePoint {
  label: string
  value: number
}

export function LineChart({ data, height = 180, color = SERIES_COLORS[0] }: {
  data: LinePoint[]
  height?: number
  color?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const width = 560
  const pad = { top: 12, right: 12, bottom: 24, left: 36 }

  const { points, max } = useMemo(() => {
    const max = Math.max(1, ...data.map((d) => d.value))
    const innerW = width - pad.left - pad.right
    const innerH = height - pad.top - pad.bottom
    const points = data.map((d, i) => ({
      x: pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
      y: pad.top + innerH - (d.value / max) * innerH,
      ...d,
    }))
    return { points, max }
  }, [data, height, pad.left, pad.right, pad.top, pad.bottom])

  if (!data.length) return <ChartEmpty />

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const ticks = [0, 0.5, 1]

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Line chart">
      {ticks.map((t) => {
        const y = pad.top + (height - pad.top - pad.bottom) * (1 - t)
        return (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke={GRID} strokeWidth={1} />
            <text x={pad.left - 6} y={y + 3} textAnchor="end" fontSize={9} fill={INK_MUTED}>
              {Math.round(max * t)}
            </text>
          </g>
        )
      })}
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={hover === i ? 5 : 3.5} fill={color} stroke="hsl(var(--card))" strokeWidth={2} />
          {/* oversized invisible hit target for the tooltip */}
          <rect
            x={p.x - 14} y={pad.top - 6} width={28} height={height - pad.top - 10}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <title>{`${p.label}: ${p.value}`}</title>
          </rect>
          {(i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0) && (
            <text x={p.x} y={height - 8} textAnchor="middle" fontSize={9} fill={INK_MUTED}>
              {p.label}
            </text>
          )}
          {hover === i && (
            <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize={10} fontWeight={600} fill="hsl(var(--foreground))">
              {p.value}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

/* ------------------------------ Horizontal bars ---------------------------- */

interface BarDatum {
  label: string
  value: number
  /** optional secondary text shown after the value, e.g. "92% SLA" */
  hint?: string
}

export function BarList({ data, color = SERIES_COLORS[0], formatValue }: {
  data: BarDatum[]
  color?: string
  formatValue?: (v: number) => string
}) {
  if (!data.length) return <ChartEmpty />
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="space-y-2.5">
      {data.map((d) => (
        <div key={d.label} title={`${d.label}: ${formatValue ? formatValue(d.value) : d.value}`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-foreground truncate pr-2">{d.label}</span>
            <span className="text-xs tabular-nums text-muted-foreground flex-shrink-0">
              {formatValue ? formatValue(d.value) : d.value}
              {d.hint && <span className="ml-1.5 text-[10px]">{d.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-sm bg-muted overflow-hidden">
            <div
              className="h-full rounded-sm transition-all duration-500 ease-out"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: color }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------------------------------- Donut ---------------------------------- */

interface DonutSlice {
  label: string
  value: number
}

/** Donut with at most 4 direct slices; the rest fold into "Other". */
export function DonutChart({ data, centerLabel }: { data: DonutSlice[]; centerLabel?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const sorted = [...data].filter((d) => d.value > 0).sort((a, b) => b.value - a.value)
  const head = sorted.slice(0, 4)
  const rest = sorted.slice(4).reduce((s, d) => s + d.value, 0)
  const slices = rest > 0 ? [...head, { label: 'Other', value: rest }] : head
  const total = slices.reduce((s, d) => s + d.value, 0)

  if (!total) return <ChartEmpty />

  const R = 52
  const STROKE = 14
  const C = 2 * Math.PI * R
  let offset = 0

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg viewBox="0 0 140 140" className="w-32 h-32 flex-shrink-0" role="img" aria-label="Donut chart">
        {slices.map((s, i) => {
          const frac = s.value / total
          const dash = frac * C
          // 2px surface gap between fills
          const el = (
            <circle
              key={s.label}
              cx={70} cy={70} r={R}
              fill="none"
              stroke={s.label === 'Other' ? 'hsl(var(--muted-foreground))' : SERIES_COLORS[i % SERIES_COLORS.length]}
              strokeWidth={hover === i ? STROKE + 3 : STROKE}
              strokeDasharray={`${Math.max(dash - 2, 0.5)} ${C - Math.max(dash - 2, 0.5)}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <title>{`${s.label}: ${s.value} (${Math.round(frac * 100)}%)`}</title>
            </circle>
          )
          offset += dash
          return el
        })}
        <text x={70} y={66} textAnchor="middle" fontSize={18} fontWeight={700} fill="hsl(var(--foreground))">
          {total}
        </text>
        {centerLabel && (
          <text x={70} y={82} textAnchor="middle" fontSize={9} fill={INK_MUTED}>
            {centerLabel}
          </text>
        )}
      </svg>
      <div className="space-y-1.5 min-w-0">
        {slices.map((s, i) => (
          <div key={s.label} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-sm flex-shrink-0"
              style={{ backgroundColor: s.label === 'Other' ? 'hsl(var(--muted-foreground))' : SERIES_COLORS[i % SERIES_COLORS.length] }}
            />
            <span className="text-foreground truncate">{s.label}</span>
            <span className="text-muted-foreground tabular-nums ml-auto pl-3">
              {s.value} · {Math.round((s.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
