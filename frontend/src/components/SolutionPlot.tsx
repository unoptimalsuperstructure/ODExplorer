
import Plot from 'react-plotly.js'
import { memo } from 'react'

interface SolutionPlotProps {
  points: [number, number][]
}

function SolutionPlot({ points }: SolutionPlotProps) {
  const displayPoints = downsamplePoints(points, 1000)

  const xValues = displayPoints.map(([x]) => x)
  const yValues = displayPoints.map(([, y]) => y)

  return (
    <Plot
      data={[
        {
          x: xValues,
          y: yValues,
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Numerical solution',
        },
      ]}
      layout={{
        autosize: true,
        title: { text: 'Numerical Solution' },
        xaxis: { title: { text: 'x' } },
        yaxis: { title: { text: 'y' } },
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
  points: [number, number][],
  maxPoints: number
): [number, number][] {
  if (points.length <= maxPoints) {
    return points
  }

  const sampled: [number, number][] = []
  const interval = (points.length - 1) / (maxPoints - 1)

  for (let i = 0; i < maxPoints; i++) {
    sampled.push(points[Math.round(i * interval)])
  }

  return sampled
}

export default memo(SolutionPlot)
