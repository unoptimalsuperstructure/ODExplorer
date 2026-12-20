import Plot from 'react-plotly.js'
import { memo } from 'react'
import type { IVPEntry, Point } from '../types'
import { odePresets } from '../data/odePresets'
import { evaluateTaylorPolynomial, generateTaylorPoints } from '../utils/taylor'

interface SolutionPlotProps {
  ivps: IVPEntry[]
  hoveredIVPId: string | null
  selectedIVPId: string | null
  hoveredTaylor: {
    ivpId: string
    approximationId: string
  } | null
}

function getIVPColour(id: string): string {
  const hash = Number.parseInt(id.slice(0, 8), 16)
  const hue = hash % 360

  return `hsl(${hue}, 70%, 45%)`
}

function invertHSLColour(colour: string): string {
  const match = colour.match(
    /^hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)$/,
  )

  if (!match) {
    return colour
  }

  const [, hue, saturation, lightness] = match

  return `hsl(${(Number(hue) + 180) % 360}, ${saturation}%, ${100 - Number(lightness)}%)`
}

function SolutionPlot({
  ivps,
  hoveredIVPId,
  selectedIVPId,
  hoveredTaylor,
}: SolutionPlotProps) {
  const traces = ivps
    .filter(ivp =>
      (
        ivp.points !== null &&
        (
          ivp.visibleY ||
          (odePresets[ivp.ode].order >= 2 && ivp.visibleDy)
        )
      ) ||
      ivp.taylorApproximations.some(
        approximation =>
          approximation.visible &&
          approximation.coefficients !== null
      )
    )
    .flatMap(ivp => {
      const displayPoints = ivp.points
        ? downsamplePoints(ivp.points, 1000)
        : []

      const isSelected = ivp.id === selectedIVPId
      const isHovered = ivp.id === hoveredIVPId
      const isTaylorHovered = hoveredTaylor?.ivpId === ivp.id

      const isHighlighted = isSelected || (
        isHovered && !isTaylorHovered
      )
      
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

      const taylorTraces = ivp.taylorApproximations
        .filter(approximation =>
          approximation.visible &&
          approximation.coefficients !== null
        )
        .flatMap(approximation => {
          const isApproximationHovered =
            hoveredTaylor?.ivpId === ivp.id &&
            hoveredTaylor.approximationId === approximation.id

          const isTaylorHighlighted = isSelected || isApproximationHovered

          const coefficients = approximation.coefficients!

          const points = generateTaylorPoints(
            approximation.x0,
            approximation.xMin,
            approximation.xMax,
            coefficients,
          )

          const polynomialTrace = {
            x: points.map(([x]) => x),
            y: points.map(([, y]) => y),
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: `Taylor (x₀ = ${approximation.x0}, degree ${approximation.degree})`,
            line: {
              color: getIVPColour(ivp.id),
              width: isApproximationHovered ? 4 : 2,
              dash: 'dot' as const,
            },
            opacity: isTaylorHighlighted ? 1 : 0.45,
            yaxis: 'y' as const,
          }

          const curveColour = getIVPColour(ivp.id)

          const centreTrace = {
            x: [approximation.x0],
            y: [evaluateTaylorPolynomial(
              approximation.x0,
              approximation.x0,
              coefficients,
            )],
            type: 'scatter' as const,
            mode: 'markers' as const,
            name: `Centre (x₀ = ${approximation.x0})`,
            marker: {
              color: invertHSLColour(curveColour),
              size: 12,
              line: {
                color: curveColour,
                width: 2,
              },
            },
            opacity: isTaylorHighlighted ? 1 : 0.45,
            yaxis: 'y' as const,
            showlegend: false,
          }

          return [
            polynomialTrace,
            ...(approximation.x0 >= approximation.xMin &&
            approximation.x0 <= approximation.xMax
              ? [centreTrace]
              : []),
          ]
        })

      return [
        ...(ivp.points !== null && ivp.visibleY ? [yTrace] : []),
        ...(ivp.points !== null && isSecondOrder && ivp.visibleDy
          ? [dyTrace]
          : []),
        ...taylorTraces,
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