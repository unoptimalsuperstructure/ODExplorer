import Plot from 'react-plotly.js'
import { memo } from 'react'
import type { IVPEntry, Point } from '../types'
import { odePresets } from '../data/odePresets'

interface SolutionPlotProps {
  ivps: IVPEntry[]
  hoveredIVPId: string | null
  selectedIVPId: string | null
}

function getIVPColour(id: string): string {
  const hash = Number.parseInt(id.slice(0, 8), 16)
  const hue = hash % 360

  return `hsl(${hue}, 70%, 45%)`
}

function SolutionPlot({
  ivps,
  hoveredIVPId,
  selectedIVPId,
}: SolutionPlotProps) {
  const traces = ivps
    .filter(ivp =>
      ivp.points !== null &&
      (
        ivp.visibleY ||
        (odePresets[ivp.ode].order >= 2 && ivp.visibleDy)
      )
    )
    .flatMap(ivp => {
      const displayPoints = downsamplePoints(ivp.points!, 1000)

      const isSelected = ivp.id === selectedIVPId
      const isHovered = ivp.id === hoveredIVPId
      const isHighlighted = isSelected || isHovered
      
      const commonTrace = {
        x: displayPoints.map(([x]) => x),
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        line: {
          color: getIVPColour(ivp.id),
          width: isSelected ? 5 : isHovered ? 4 : 2,
        },
        opacity: isHighlighted ? 1 : 0.45,
      }

      const yTrace = {
        ...commonTrace,
        y: displayPoints.map(([, values]) =>
          Array.isArray(values) ? values[0] : values
        ),
        name: `${odePresets[ivp.ode].label} (${ivp.id.slice(0, 8)})`,
        yaxis: 'y' as const,
      }

      const dyTrace = {
        ...commonTrace,
        y: displayPoints.map(([, values]) =>
          Array.isArray(values) ? values[1] : null
        ),
        name: `${odePresets[ivp.ode].label} (${ivp.id.slice(0, 8)}) y′`,
        yaxis: 'y2' as const,
        line: {
          ...commonTrace.line,
          dash: 'dash' as const,
        },
      }

      const isSecondOrder = odePresets[ivp.ode].order >= 2

      return [
        ...(ivp.visibleY ? [yTrace] : []),
        ...(isSecondOrder && ivp.visibleDy ? [dyTrace] : []),
      ]
    })

  return (
    <Plot
      data={traces}
      layout={{
        autosize: true,
        showlegend: false,
        uirevision: 'odexplorer',
        xaxis: {
          title: { text: 'x' },
          range: [-10, 10],
        },
        yaxis: {
          title: { text: 'y' },
          range: [-10, 10],
        },
        yaxis2: {
          title: { text: "y′" },
          overlaying: 'y',
          side: 'right',
          range: [-10, 10],
        },
        margin: { l: 60, r: 20, t: 50, b: 50 },
      }}
      config={{
        responsive: true,
        displaylogo: false,
      }}
      useResizeHandler
      style={{ width: '100%', height: '100%' }}
    />
  )
}

function downsamplePoints(
  points: Point[],
  maxPoints: number
): Point[] {
  if (points.length <= maxPoints) {
    return points
  }

  const sampled: Point[] = []
  const interval = (points.length - 1) / (maxPoints - 1)

  for (let i = 0; i < maxPoints; i++) {
    sampled.push(points[Math.round(i * interval)])
  }

  return sampled
}

export default memo(SolutionPlot)