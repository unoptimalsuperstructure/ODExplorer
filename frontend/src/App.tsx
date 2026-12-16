import { useEffect, useRef, useState } from 'react'
import { BlockMath } from 'react-katex'
import Layout from './components/Layout'
import './App.css'
import SolutionPlot from './components/SolutionPlot'
import { odePresets, forcingPresets, type ODEType, type ForcingType } from './data/odePresets'
import type { IVPEntry } from './types'
import { createIVPFile, parseIVPFile } from './utils/ivpFile'

function validateIVP(ivp: IVPEntry): boolean {
  if (Object.values(ivp.parameters).some(value => !Number.isFinite(value))) {
    alert('Invalid ODE parameters.')
    return false
  }

  const { initialX, initialY, stepSize, finalX, initialDy } = ivp

  if (![initialX, initialY, stepSize, finalX].every(Number.isFinite)) {
    alert('All numerical inputs must be finite.')
    return false
  }

  if (
    odePresets[ivp.ode].order >= 2 &&
    !Number.isFinite(initialDy)
  ) {
    alert('Initial derivative must be a finite number.')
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

function getForcingEquation(ivp: IVPEntry): string | undefined {
  if (!ivp.forcing) return undefined

  const preset = forcingPresets[ivp.forcing.type as ForcingType]

  let equation = preset.equation.split('=')[1]

  for (const [key, value] of Object.entries(ivp.forcing.parameters)) {
    equation = equation.replace(
      new RegExp(`\\b${key}\\b`, 'g'),
      String(value)
    )
  }

  return equation
}

function getIVPEquation(ivp: IVPEntry): string {
  let equation = odePresets[ivp.ode].equation

  for (const [parameter, value] of Object.entries(ivp.parameters)) {
    if (parameter === 'nu') {
      equation = equation.replaceAll(String.raw`\nu`, String(value))
    } else {
      const pattern = new RegExp(
        String.raw`(?<![A-Za-z\\])${parameter}(?![A-Za-z])`,
        'g'
      )

      equation = equation.replace(pattern, String(value))
    }
  }

  const forcingEquation = getForcingEquation(ivp)

  if (forcingEquation) {
    equation = equation.replace('f(x)', forcingEquation)
  }

  const initialConditions = [
    `y(${ivp.initialX})=${ivp.initialY}`,
  ]

  if (odePresets[ivp.ode].order >= 2) {
    initialConditions.push(
      `y'(${ivp.initialX})=${ivp.initialDy ?? 0}`
    )
  }

  return `${equation},\\quad ${initialConditions.join(',\\quad ')}`
}

function getInitialParameters() {
  return Object.fromEntries(
    Object.entries(odePresets).map(([ode, preset]) => [
      ode,
      Object.fromEntries(
        Object.entries(preset.parameters)
          .filter(([, parameter]) => parameter.type === 'number')
          .map(([key, parameter]) => [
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
  const [selectedForcing, setSelectedForcing] = useState<ForcingType>('polynomial')
  const [forcingParameters, setForcingParameters] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        Object.entries(forcingPresets.polynomial.parameters).map(
          ([key, parameter]) => [key, String(parameter.defaultValue)]
        )
      )
  )
  const [initialX, setInitialX] = useState('0')
  const [initialY, setInitialY] = useState('1')
  const [initialDy, setInitialDy] = useState('0')
  const [stepSize, setStepSize] = useState('0.1')
  const [finalX, setFinalX] = useState('1')
  const [odeParameters, setOdeParameters] = useState(getInitialParameters)
  const [ivps, setIvps] = useState<IVPEntry[]>([])
  const [hoveredIVPId, setHoveredIVPId] = useState<string | null>(null)
  const [selectedIVPId, setSelectedIVPId] = useState<string | null>(null)
  const [editingIVPId, setEditingIVPId] = useState<string | null>(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const currentParameters = odeParameters[selectedODE]
  const selectedPreset = odePresets[selectedODE]
  const pendingImportNotification = useRef<number | null>(null)

  useEffect(() => {
    if (ivps.length === 0 && !isEditorOpen) return

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [ivps.length, isEditorOpen])

  useEffect(() => {
    const count = pendingImportNotification.current

    if (count === null) return

    pendingImportNotification.current = null
    alert(`Successfully imported ${count} IVP(s).`)
  }, [ivps])

  function saveToFile() {
    const data = createIVPFile(ivps)

    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], {
      type: 'application/json',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'odexplorer-ivps.json'
    link.click()

    URL.revokeObjectURL(url)
  }

  async function loadFromFile(file: File) {
    const originalIVPs = ivps

    try {
      const text = await file.text()
      const result = parseIVPFile(text)

      if (!result.success) {
        if (result.error === 'invalid-json') {
          alert('Unable to read the IVP file.')
        } else if (result.error === 'invalid-file') {
          alert('Invalid or unsupported IVP file.')
        } else {
          alert('The file contains an invalid IVP.')
        }

        return
      }

      const importedIVPs = result.ivps

      const calculatedIVPs: IVPEntry[] = []

      for (const ivp of importedIVPs) {
        if (!validateIVP(ivp)) {
          alert('Import failed. Your original IVP list has been restored.')
          return
        }

        const points = await calculateIVPEntry(ivp)

        if (points === null) {
          alert('Import failed. Your original IVP list has been restored.')
          return
        }

        calculatedIVPs.push({
          ...ivp,
          points,
        })
      }

      pendingImportNotification.current = calculatedIVPs.length

      setIvps(previous => [
        ...previous,
        ...calculatedIVPs,
      ])

    } catch (error) {
      console.error('Failed to load IVP file:', error)
      setIvps(originalIVPs)
      alert('Unable to read the IVP file.')
    }
  }

  async function addIVP(ivp: IVPEntry): Promise<boolean> {
    if (!validateIVP(ivp)) return false

    const points = await calculateIVPEntry(ivp)

    if (points === null) return false

    setIvps(previous => [
      ...previous,
      { ...ivp, points },
    ])

    return true
  }

  async function saveIVP() {
    if (Object.values(currentParameters).some(value => value.trim() === '')) {
      alert('Please fill in all parameters.')
      return
    }

    const numericForcingParameters = Object.fromEntries(
      Object.entries(forcingParameters).map(([key, value]) => [
        key,
        Number(value),
      ])
    )

    if (selectedODE === 'second-order-linear') {
      if (
        Object.values(forcingParameters).some(
          (value) => value.trim() === '' || !Number.isFinite(Number(value))
        )
      ) {
        alert('Please enter valid forcing parameters.')
        return
      }
    }

    const existingIVP = editingIVPId
      ? ivps.find(ivp => ivp.id === editingIVPId)
      : undefined

    if (editingIVPId && !existingIVP) return

    const updatedIVP: IVPEntry = {
      id: existingIVP?.id ?? crypto.randomUUID(),
      ode: selectedODE,
      parameters: Object.fromEntries(
        Object.entries(currentParameters).map(([key, value]) => [
          key,
          Number(value),
        ])
      ),
      initialX: Number(initialX),
      initialY: Number(initialY),
      initialDy: odePresets[selectedODE].order >= 2
        ? Number(initialDy)
        : undefined,
      forcing: selectedODE === 'second-order-linear'
        ? {
            type: selectedForcing,
            parameters: Object.fromEntries(
              Object.entries(numericForcingParameters).map(([key, value]) => [
                key,
                Number(value),
              ])
            ),
          }
        : undefined,
      method: selectedMethod,
      stepSize: Number(stepSize),
      finalX: Number(finalX),
      points: existingIVP?.points ?? null,
      visibleY: existingIVP?.visibleY ?? true,
      visibleDy: existingIVP?.visibleDy ?? true,
    }

    if (existingIVP) {
      if (!validateIVP(updatedIVP)) return

      const points = await calculateIVPEntry(updatedIVP)

      if (points === null) return

      updateIVP(existingIVP.id, {
        ...updatedIVP,
        points,
      })
    } else {
      const success = await addIVP(updatedIVP)

      if (!success) return
    }

    setEditingIVPId(null)
    setIsEditorOpen(false)
  }

  function updateIVP(id: string, changes: Partial<IVPEntry>) {
    setIvps(previous =>
      previous.map(ivp =>
        ivp.id === id ? { ...ivp, ...changes } : ivp
      )
    )
  }

  function selectIVP(id: string) {
    setSelectedIVPId(previous =>
      previous === id ? null : id
    )
  }

  function editIVP(id: string) {
    const ivp = ivps.find(item => item.id === id)

    if (!ivp) return

    setEditingIVPId(id)

    setSelectedODE(ivp.ode)
    setSelectedMethod(ivp.method)
    if (ivp.forcing) {
      const forcingType = ivp.forcing.type as ForcingType

      setSelectedForcing(forcingType)

      setForcingParameters(
        Object.fromEntries(
          Object.entries(forcingPresets[forcingType].parameters).map(
            ([key, parameter]) => [
              key,
              String(
                ivp.forcing?.parameters[key] ?? parameter.defaultValue
              ),
            ]
          )
        )
      )
    } else {
      // Reset to the default forcing function
      setSelectedForcing('polynomial')

      setForcingParameters(
        Object.fromEntries(
          Object.entries(forcingPresets.polynomial.parameters).map(
            ([key, parameter]) => [key, String(parameter.defaultValue)]
          )
        )
      )
    }
    setInitialX(String(ivp.initialX))
    setInitialY(String(ivp.initialY))
    setInitialDy(String(ivp.initialDy ?? 0))
    setStepSize(String(ivp.stepSize))
    setFinalX(String(ivp.finalX))

    setOdeParameters(previous => ({
      ...previous,
      [ivp.ode]: Object.fromEntries(
        Object.entries(ivp.parameters).map(([key, value]) => [
          key,
          String(value),
        ])
      ),
    }))

    setIsEditorOpen(true)
  }

  function deleteIVP(id: string) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this IVP?'
    )

    if (!confirmed) return

    if (selectedIVPId === id) {
      setSelectedIVPId(null)
    }

    setIvps(previous => previous.filter(ivp => ivp.id !== id))
  }

  function toggleIVPVisibility(id: string, component: 'y' | 'dy') {
    setIvps(previous =>
      previous.map(ivp => {
        if (ivp.id !== id) return ivp

        return component === 'y'
          ? { ...ivp, visibleY: !ivp.visibleY }
          : { ...ivp, visibleDy: !ivp.visibleDy }
      })
    )
  }

  async function calculateIVPEntry(ivp: IVPEntry) {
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
          initial_y: odePresets[ivp.ode].order >= 2
            ? [ivp.initialY, ivp.initialDy ?? 0]
            : ivp.initialY,
          step_size: ivp.stepSize,
          x_end: ivp.finalX,
          parameters: ivp.parameters,
          forcing: ivp.forcing,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        alert(result.error)
        return null
      }

      return result.points

    } catch (error) {
      console.error('API request failed:', error)
      alert('Unable to connect to the server.')
      return null
    }
  }

  return (
    <Layout>
      <input
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        id="load-ivp-file"
        onChange={event => {
          const file = event.target.files?.[0]

          if (file) {
            loadFromFile(file)
          }

          event.target.value = ''
        }}
      />

      <div className="calculator-layout">
        <section className="ivp-list">
          <div className="ivp-list-header">
            <h2>My IVPs</h2>
            <div className="ivp-list-actions">
              <button
                type="button"
                className="add-ivp-button"
                onClick={() => setIsEditorOpen(true)}
                aria-label="Add IVP"
                title="Add IVP"
              >
                +
              </button>
            </div>
          </div>

          {ivps.length === 0 ? (
            <p>No IVPs created yet.</p>
          ) : (
            ivps.map(ivp => (
              <div
                key={ivp.id}
                className={`ivp-entry ${
                  selectedIVPId === ivp.id ? 'selected' : ''
                }`}
                onMouseEnter={() => setHoveredIVPId(ivp.id)}
                onMouseLeave={() => setHoveredIVPId(null)}
                onClick={() => selectIVP(ivp.id)}
              >
                <div className="ivp-entry-header">
                  <h3>{odePresets[ivp.ode].label}</h3>

                  <div className="ivp-entry-actions">
                    <button
                      type="button"
                      aria-label="Edit IVP"
                      title="Edit IVP"
                      onClick={(event) => {
                        event.stopPropagation()
                        editIVP(ivp.id)
                      }}
                    >
                      ✏️
                    </button>
                    <span> </span>
                    <button
                      type="button"
                      aria-label="Delete IVP"
                      title="Delete IVP"
                      onClick={(event) => {
                        event.stopPropagation()
                        deleteIVP(ivp.id)
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="ivp-equation">
                  <BlockMath math={getIVPEquation(ivp)} />
                </div>

                <div className="ivp-entry-controls">
                  <label>
                    <input
                      type="checkbox"
                      checked={ivp.visibleY}
                      onChange={(event) => {
                        event.stopPropagation()
                        toggleIVPVisibility(ivp.id, 'y')
                      }}
                    />
                    <span> Show y</span>
                  </label>
                </div>

                {odePresets[ivp.ode].order >= 2 && (
                  <div className="ivp-entry-controls">
                    <label>
                      <input
                        type="checkbox"
                        checked={ivp.visibleDy}
                        onChange={(event) => {
                          event.stopPropagation()
                          toggleIVPVisibility(ivp.id, 'dy')
                        }}
                      />
                      <span> Show y′</span>
                    </label>
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        <section className="plot-panel">
          <div className="plot-panel-header">
            <h2>Numerical Solutions</h2>

            <div className="plot-panel-actions">
              <button
                type="button"
                aria-label="Load IVPs"
                title="Load IVPs"
                onClick={() => document.getElementById('load-ivp-file')?.click()}
              >
                📥 Load
              </button>

              <button
                type="button"
                aria-label="Save IVPs"
                title="Save IVPs"
                onClick={saveToFile}
              >
                💾 Save
              </button>
            </div>
          </div>

          {ivps.filter(ivp => (ivp.visibleY || ivp.visibleDy) && ivp.points !== null).length === 0 ? (
            <p>Add an IVP to generate a graph.</p>
          ) : (
            <SolutionPlot
              ivps={ivps}
              hoveredIVPId={hoveredIVPId}
              selectedIVPId={selectedIVPId}
            />
          )}
        </section>
      </div>

      {isEditorOpen && (
        <div className="editor-overlay">
          <section className="calculator">
            <div className="calculator-header">
              <h1>{editingIVPId ? 'Edit IVP' : 'Add IVP'}</h1>
              <button
                type="button"
                onClick={() => {
                  setEditingIVPId(null)
                  setIsEditorOpen(false)
                }}
                aria-label="Cancel"
              >
                ×
              </button>
            </div>

            <form
              className="calculator-form"
              onSubmit={(event) => {
                event.preventDefault()
                saveIVP()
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

                  {parameter.type === 'number' ? (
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
                  ) : parameter.type === 'select' ? (
                    <select
                      id={key}
                      value={selectedForcing}
                      onChange={(event) => {
                        const forcing = event.target.value as ForcingType

                        setSelectedForcing(forcing)

                        setForcingParameters(
                          Object.fromEntries(
                            Object.entries(forcingPresets[forcing].parameters).map(
                              ([key, parameter]) => [key, String(parameter.defaultValue)]
                            )
                          )
                        )
                      }}
                    >
                      {parameter.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </div>
              ))}

              {selectedODE === 'second-order-linear' && (
                <div>
                  <BlockMath
                    math={forcingPresets[selectedForcing].equation}
                  />

                  {Object.entries(
                    forcingPresets[selectedForcing].parameters
                  ).map(([key, parameter]) => (
                    <div key={key}>
                      <label htmlFor={`forcing-${key}`}>
                        {parameter.label}:
                      </label>
                      <input
                        id={`forcing-${key}`}
                        type="text"
                        inputMode="decimal"
                        value={forcingParameters[key]}
                        onChange={(event) => {
                          setForcingParameters((previous) => ({
                            ...previous,
                            [key]: event.target.value,
                          }))
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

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

              {odePresets[selectedODE].order >= 2 && (
                <div>
                  <label htmlFor="y'_0">Initial value of y' (y'_0):</label>
                  <input
                  id="y'_0"
                  type="text"
                  inputMode="decimal"
                  value={initialDy}
                  onChange={(event) => setInitialDy(event.target.value)}
                  />
                </div>
              )}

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
              <button type="submit">
                {editingIVPId ? 'Save Changes' : 'Calculate'}
              </button>
            </form>
          </section>
        </div>
      )}
    </Layout>
    
  )
}

export default App