import { useState } from 'react'
import { BlockMath } from 'react-katex'
import Layout from './components/Layout'
import './App.css'
import Results from './components/Results'

const odePresets = {
  'exponential': {
    label: 'Exponential',
    equation: String.raw`\frac{dy}{dx}=ky`,
    parameters: {
      k: { label: 'Growth/decay rate (k)', defaultValue: 1 },
    },
  },
  'logistic': {
    label: 'Logistic Growth',
    equation: String.raw`\frac{dy}{dx}=ry\left(1-\frac{y}{K}\right)`,
    parameters: {
      r: { label: 'Growth rate (r)', defaultValue: 1 },
      K: { label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
}

type ODEType = keyof typeof odePresets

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
  const currentParameters = odeParameters[selectedODE]

  const selectedPreset = odePresets[selectedODE]

  const [points, setPoints] = useState<[number, number][]>([])
  const [showResults, setShowResults] = useState(false)

  async function handleCalculate() {
    console.log({
      ode: selectedODE,
      parameters: currentParameters,
      method: selectedMethod,
      x_0: initialX,
      y_0: initialY,
      step_size: stepSize,
      x_end: finalX
    })

    if (Object.values(currentParameters).some(value => value.trim() === '')) {
      alert('Please fill in all parameters.')
      return
    }

    const numericParameters = Object.fromEntries(
      Object.entries(currentParameters).map(([key, value]) => [
        key,
        Number(value),
      ])
    )

    if (Object.values(numericParameters).some(value => !Number.isFinite(value))) {
      alert('Please enter valid numbers for all ODE parameters.')
      return
    }

    const numericInputs = {
      initialX,
      initialY,
      finalX,
    }

    if (Object.values(numericInputs).some(value => value.trim() === '' || !Number.isFinite(Number(value)))) {
      alert('Please enter valid numbers for all initial and final values.')
      return
    }

    if (Number(finalX) <= Number(initialX)) {
      alert('Final value of x must be greater than initial value of x.')
      return
    }

    const h = Number(stepSize)

    if (!Number.isFinite(h) || h < 0.001 || h > 1) {
      alert('Step size must be between 0.001 and 1.')
      return
    }

    if (h > Number(finalX) - Number(initialX)) {
      alert('Step size must not be bigger than the interval.')
      return
    }

    try {
      const response = await fetch('/explorer/api/calculate/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken') ?? '',
        },
        body: JSON.stringify({
          ode: selectedODE,
          method: selectedMethod,
          initial_x: Number(initialX),
          initial_y: Number(initialY),
          step_size: h,
          x_end: Number(finalX),
          parameters: numericParameters,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        alert(result.error)
        return
      }

      setPoints(result.points)
      setShowResults(true)

    } catch (error) {
      console.error('API request failed:', error)
      alert('Unable to connect to the server.')
    }

  }

  if (showResults) {
    return (
      <Layout>
        <Results
          points={points}
          onBack={() => setShowResults(false)}
        />
      </Layout>
    )
  }

  return (
    <Layout>
      <section className="calculator">
        <h1>ODE Calculator</h1>
        <p>Explore ordinary differential equations numerically.</p>

        <form
          className="calculator-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleCalculate()
          }}
        >

          <label htmlFor="ode">Select an ODE:</label>
          <select
            id="ode"
            value={selectedODE}
            onChange={(event) => setSelectedODE(event.target.value as ODEType)}
          >
            <option value="exponential">Exponential Growth or Decay</option>
            <option value="logistic">Logistic Growth</option>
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
    </Layout>
    
  )
}

export default App