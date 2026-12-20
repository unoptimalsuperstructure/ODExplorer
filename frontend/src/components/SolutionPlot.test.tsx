
 // @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { IVPEntry } from '../types'
import SolutionPlot from './SolutionPlot'

vi.mock('react-plotly.js', () => ({
  default: ({ data }: { data: unknown[] }) => (
    <div data-testid="plot">
      {JSON.stringify(data)}
    </div>
  ),
}))

function createIVP(
  overrides: Partial<IVPEntry> = {},
): IVPEntry {
  return {
    id: '12345678-test',
    ode: 'exponential',
    parameters: {},
    initialX: 0,
    initialY: 1,
    method: 'rk4-method',
    stepSize: 0.1,
    finalX: 2,
    points: [[0, 1], [1, Math.E]],
    visibleY: true,
    visibleDy: false,
    taylorApproximations: [],
    ...overrides,
  }
}

describe('SolutionPlot', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders a visible Taylor approximation without numerical points', () => {
    const ivp = createIVP({
     points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 0,
          degree: 2,
          coefficients: [1, 1, 0.5],
          visible: true,
          xMin: -1,
          xMax: 1,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const plot = screen.getByTestId('plot')
    const traces = JSON.parse(plot.textContent ?? '[]')

    expect(traces).toHaveLength(2)
    expect(traces[0].name).toBe('Taylor (x₀ = 0, degree 2)')
    expect(traces[1].name).toBe('Centre (x₀ = 0)')
  })

  it('does not render hidden Taylor approximations', () => {
    const ivp = createIVP({
      points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 0,
          degree: 2,
          coefficients: [1, 1, 0.5],
          visible: false,
          xMin: -1,
          xMax: 1,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    expect(traces).toHaveLength(0)
  })

  it('positions the expansion-centre marker correctly', () => {
    const ivp = createIVP({
      points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 1,
          degree: 2,
          coefficients: [2, 3, 4],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    const centreTrace = traces.find(
      (trace: { name: string }) =>
        trace.name === 'Centre (x₀ = 1)',
    )

    expect(centreTrace.x).toEqual([1])
    expect(centreTrace.y).toEqual([2])
    expect(centreTrace.mode).toBe('markers')
  })

  it('omits the expansion-centre marker outside the plotting interval', () => {
    const ivp = createIVP({
      points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 3,
          degree: 2,
          coefficients: [2, 3, 4],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    expect(traces).toHaveLength(1)
    expect(traces[0].name).toBe('Taylor (x₀ = 3, degree 2)')
  })

  it('renders multiple Taylor approximations independently', () => {
    const ivp = createIVP({
      points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 0,
          degree: 1,
          coefficients: [1, 2],
          visible: true,
          xMin: -1,
          xMax: 1,
        },
        {
          id: 'taylor-2',
          x0: 1,
          degree: 2,
          coefficients: [3, 4, 5],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    expect(traces).toHaveLength(4)

    expect(traces.map(
      (trace: { name: string }) => trace.name,
    )).toEqual([
      'Taylor (x₀ = 0, degree 1)',
      'Centre (x₀ = 0)',
      'Taylor (x₀ = 1, degree 2)',
      'Centre (x₀ = 1)',
    ])
  })

  it('renders numerical and Taylor traces together', () => {
    const ivp = createIVP({
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 0,
          degree: 2,
          coefficients: [1, 1, 0.5],
          visible: true,
          xMin: -1,
          xMax: 1,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    expect(traces).toHaveLength(3)

    expect(traces.map(
      (trace: { name: string }) => trace.name,
    )).toEqual([
      'Exponential (12345678)',
      'Taylor (x₀ = 0, degree 2)',
      'Centre (x₀ = 0)',
    ])
  })

  it('does not render approximations without coefficients', () => {
    const ivp = createIVP({
      points: null,
      visibleY: false,
      taylorApproximations: [
        {
          id: 'taylor-1',
          x0: 0,
          degree: 2,
          coefficients: null,
          visible: true,
          xMin: -1,
          xMax: 1,
        },
      ],
    })

    render(
      <SolutionPlot
        ivps={[ivp]}
        hoveredIVPId={null}
        selectedIVPId={null}
        hoveredTaylor={null}
      />,
    )

    const traces = JSON.parse(
      screen.getByTestId('plot').textContent ?? '[]',
    )

    expect(traces).toHaveLength(0)
  })
})
