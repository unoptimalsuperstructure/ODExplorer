import { useState } from 'react'
import { BlockMath } from 'react-katex'
import Layout from './components/Layout'
import './App.css'
import SolutionPlot from './components/SolutionPlot'
import { odePresets, type ODEType } from './data/odePresets'

interface IVPEntry {
  id: string
  ode: ODEType
  parameters: Record<string, number>
  initialX: number
  initialY: number
  method: string
  stepSize: number
  finalX: number
  points: [number, number][] | null
  visible: boolean
}

function validateIVP(ivp: IVPEntry): boolean {
  if (Object.values(ivp.parameters).some(value => !Number.isFinite(value))) {
    alert('Invalid ODE parameters.')
    return false
  }

  const { initialX, initialY, stepSize, finalX } = ivp

  if (![initialX, initialY, stepSize, finalX].every(Number.isFinite)) {
    alert('All numerical inputs must be finite.')
    return false
  }

  if (finalX <= initialX) {
    alert('Final value of x must be greater than initial value of x.')
    return false
  }

  if (stepSize < 0.001 || stepSize > 1) {
    alert('Step size must be between 0.001 and 1.')
    return false
  }

  if (stepSize > finalX - initialX) {
    alert('Step size must not be bigger than the interval.')
    return false
  }

  return true
}

function getInitialParameters() {
  return Object.fromEntries(
    Object.entries(odePresets).map(([ode, preset]) => [
      ode,
      Object.fromEntries(
        Object.entries(preset.parameters).map(([key, parameter]) => [
          key,
          parameter.defaultValue.toString()
        ])
      ),
    ])
  )
}

function getCookie(name: string): string | null {
  const cookie = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))

  return cookie ? decodeURIComponent(cookie.split('=')[1]) : null
}

function App() {
  const [selectedODE, setSelectedODE] = useState<ODEType>('exponential')
  const [selectedMethod, setSelectedMethod] = useState('euler-method')
  const [initialX, setInitialX] = useState('0')
  const [initialY, setInitialY] = useState('1')
  const [stepSize, setStepSize] = useState('0.1')
  const [finalX, setFinalX] = useState('1')
  const [odeParameters, setOdeParameters] = useState(getInitialParameters)
  const [ivps, setIvps] = useState<IVPEntry[]>([])
  const currentParameters = odeParameters[selectedODE]
  const selectedPreset = odePresets[selectedODE]

  async function addIVP() {
    if (Object.values(currentParameters).some(value => value.trim() === '')) {
      alert('Please fill in all parameters.')
      return
    }

    const newIVP: IVPEntry = {
      id: crypto.randomUUID(),
      ode: selectedODE,
      parameters: Object.fromEntries(
        Object.entries(currentParameters).map(([key, value]) => [
          key,
          Number(value),
        ])
      ),
      initialX: Number(initialX),
      initialY: Number(initialY),
      method: selectedMethod,
      stepSize: Number(stepSize),
      finalX: Number(finalX),
      points: null,
      visible: true,
    }

    if (!validateIVP(newIVP)) return

    setIvps(previous => [...previous, newIVP])

    await calculateIVPEntry(newIVP)
  }

  function updateIVP(id: string, changes: Partial<IVPEntry>) {
    setIvps(previous =>
      previous.map(ivp =>
        ivp.id === id ? { ...ivp, ...changes } : ivp
      )
    )
  }

  function deleteIVP(id: string) {
    setIvps(previous => previous.filter(ivp => ivp.id !== id))
  }

  function toggleIVPVisibility(id: string) {
    setIvps(previous =>
      previous.map(ivp =>
        ivp.id === id
          ? { ...ivp, visible: !ivp.visible }
          : ivp
      )
    )
  }

  async function calculateIVPEntry(ivp: IVPEntry) {
    if (!validateIVP(ivp)) return

    try {
      const csrfResponse = await fetch('/explorer/api/csrf/', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })

      if (!csrfResponse.ok) {
        throw new Error('Failed to initialise CSRF cookie.')
      }

      const csrfToken = getCookie('csrftoken')

      if (!csrfToken) {
        throw new Error('CSRF cookie was not set.')
      }

      const response = await fetch('/explorer/api/calculate/', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken,
        },
        body: JSON.stringify({
          ode: ivp.ode,
          method: ivp.method,
          initial_x: ivp.initialX,
          initial_y: ivp.initialY,
          step_size: ivp.stepSize,
          x_end: ivp.finalX,
          parameters: ivp.parameters,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        alert(result.error)
        return
      }

      updateIVP(ivp.id, { points: result.points })

    } catch (error) {
      console.error('API request failed:', error)
      alert('Unable to connect to the server.')
    }
  }

  async function calculateIVP(id: string) {
    const ivp = ivps.find(item => item.id === id)

    if (!ivp) return

    await calculateIVPEntry(ivp)
  }

  return (
    <Layout>
      <div className="calculator-layout">
        <section className="calculator">
          <h1>ODE Calculator</h1>
          <p>Explore ordinary differential equations numerically.</p>

          <form
            className="calculator-form"
            onSubmit={(event) => {
              event.preventDefault()
              addIVP()
            }}
          >

            <label htmlFor="ode">Select an ODE:</label>
            <select
              id="ode"
              value={selectedODE}
              onChange={(event) => setSelectedODE(event.target.value as ODEType)}
            >
              {Object.entries(odePresets).map(([key, preset]) => (
                <option key={key} value={key}>
                  {preset.label}
                </option>
              ))}
            </select>

            <BlockMath math={selectedPreset.equation} />

            <label htmlFor="method">Select a solving method:</label>
            <select
              id="method"
              value={selectedMethod}
              onChange={(event) => setSelectedMethod(event.target.value)}
            >
              <option value="euler-method">Euler Method</option>
              <option value="heun-method">Heun Method</option>
              <option value="rk4-method">Runge-Kutta 4</option>
            </select>

            {Object.entries(selectedPreset.parameters).map(([key, parameter]) => (
              <div key={key}>
                <label htmlFor={key}>{parameter.label}:</label>
                <input
                  id={key}
                  type="text"
                  inputMode="decimal"
                  value={currentParameters[key]}
                  onChange={(event) => {
                    setOdeParameters((previous) => ({
                      ...previous,
                      [selectedODE]: {
                        ...previous[selectedODE],
                        [key]: event.target.value,
                      },
                    }))
                  }}
                />
              </div>
            ))}

            <div>
              <label htmlFor="x_0">Initial value of x (x_0):</label>
              <input
              id="x_0"
              type="text"
              inputMode="decimal"
              value={initialX}
              onChange={(event) => setInitialX(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="y_0">Initial value of y (y_0):</label>
              <input
              id="y_0"
              type="text"
              inputMode="decimal"
              value={initialY}
              onChange={(event) => setInitialY(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="h">Step size (h):</label>
              <input
              id="h"
              type="text"
              inputMode="decimal"
              value={stepSize}
              onChange={(event) => setStepSize(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="x_end">End value of x (x_end):</label>
              <input
              id="x_end"
              type="text"
              inputMode="decimal"
              value={finalX}
              onChange={(event) => setFinalX(event.target.value)}
              />
            </div>

            <button type="submit">Calculate</button>
          </form>
        </section>

        <section className="ivp-list">
          <h2>My IVPs</h2>

          {ivps.length === 0 ? (
            <p>No IVPs created yet.</p>
          ) : (
            ivps.map(ivp => (
              <div key={ivp.id} className="ivp-entry">
                <h3>
                  {odePresets[ivp.ode].label} (ID: {ivp.id.slice(0, 8)})
                </h3>

                <p>
                  Parameters: {JSON.stringify(ivp.parameters)}
                </p>

                <p>
                  Initial conditions: ({ivp.initialX}, {ivp.initialY})
                </p>

                <button onClick={() => calculateIVP(ivp.id)}>
                  Recalculate
                </button>

                <button onClick={() => toggleIVPVisibility(ivp.id)}>
                  {ivp.visible ? 'Hide' : 'Show'}
                </button>

                <button onClick={() => deleteIVP(ivp.id)}>
                  Delete
                </button>
              </div>
            ))
          )}
        </section>

        <section className="plot-panel">
          <h2>Numerical Solutions</h2>

          {ivps.filter(ivp => ivp.visible && ivp.points !== null).length === 0 ? (
            <p>Add an IVP to generate a graph.</p>
          ) : (
            ivps
              .filter(ivp => ivp.visible && ivp.points !== null)
              .map(ivp => (
                <div key={ivp.id}>
                  <h3>{odePresets[ivp.ode].label}</h3>
                  <SolutionPlot points={ivp.points!} />
                </div>
              ))
          )}
        </section>
      </div>
    </Layout>
    
  )
}

export default App