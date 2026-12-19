import { describe, expect, it } from 'vitest'
import { createIVPFile, parseIVPFile } from './ivpFile'
import type { IVPEntry, SavedIVP } from '../types'
import { odePresets, forcingPresets, type ODEType } from '../data/odePresets'

function getNumericParameters(
  parameters: typeof odePresets[ODEType]['parameters'],
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(parameters)
      .filter(([, parameter]) => parameter.type === 'number')
      .map(([key, parameter]) => [
        key,
        Number(parameter.defaultValue),
      ]),
  )
}

const firstOrderODE = Object.entries(odePresets).find(
  ([, preset]) => preset.order === 1,
)

if (!firstOrderODE) {
  throw new Error('No first-order ODE preset found.')
}

const firstOrderODEType = firstOrderODE[0] as ODEType

function makeSavedIVP(
  ode: ODEType,
  overrides: Partial<SavedIVP> = {},
): SavedIVP {
  const preset = odePresets[ode]

  const base: SavedIVP = {
    ode,
    parameters: getNumericParameters(preset.parameters),
    initialX: 0,
    initialY: 1,
    method: 'rk4-method',
    stepSize: 0.1,
    finalX: 1,
    visibleY: true,
    visibleDy: true,
    taylorApproximations: [],
  }

  if (preset.order >= 2) {
    base.initialDy = 0
  }

  if (ode === 'second-order-linear') {
    base.forcing = {
      type: 'polynomial',
      parameters: getNumericParameters(
        forcingPresets.polynomial.parameters,
      ),
    }
  }

  return {
    ...base,
    ...overrides,
  }
}

function makeFileText(
  ivps: unknown[],
  version = 1,
): string {
  return JSON.stringify({ version, ivps })
}

// Tests saving IVP files.

describe('createIVPFile', () => {
  it('exports an empty IVP list', () => {
    expect(createIVPFile([])).toEqual({
      version: 1,
      ivps: [],
    })
  })

  it('exports a first-order IVP without id or points', () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'logistic',
      parameters: { a: 2, b: 3 },
      initialX: 0,
      initialY: 1,
      method: 'euler',
      stepSize: 0.1,
      finalX: 2,
      points: [[0, 1], [0.1, 1.2]],
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    const result = createIVPFile([ivp])

    expect(result.version).toBe(1)
    expect(result.ivps).toHaveLength(1)
    expect(result.ivps[0]).toEqual({
      ode: ivp.ode,
      parameters: ivp.parameters,
      initialX: ivp.initialX,
      initialY: ivp.initialY,
      method: ivp.method,
      stepSize: ivp.stepSize,
      finalX: ivp.finalX,
      visibleY: ivp.visibleY,
      visibleDy: ivp.visibleDy,
      taylorApproximations: ivp.taylorApproximations,
    })

    expect(result.ivps[0]).not.toHaveProperty('id')
    expect(result.ivps[0]).not.toHaveProperty('points')
  })

  it('exports multiple IVPs with their individual settings', () => {
    const firstOrder: IVPEntry = {
      id: 'first-id',
      ode: 'gompertz',
      parameters: { a: 2, b: 3 },
      initialX: 0,
      initialY: 1,
      method: 'euler',
      stepSize: 0.1,
      finalX: 2,
      points: [[0, 1]],
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    const secondOrder: IVPEntry = {
      id: 'second-id',
      ode: 'second-order-linear',
      parameters: { a: 1, b: 2 },
      initialX: 0,
      initialY: 1,
      initialDy: 0.5,
      forcing: {
        type: 'constant',
        parameters: { c: 4 },
      },
      method: 'rk4',
      stepSize: 0.05,
      finalX: 3,
      points: [[0, [1, 0.5]]],
      visibleY: true,
      visibleDy: true,
      taylorApproximations: [],
    }

    const result = createIVPFile([firstOrder, secondOrder])

    expect(result.ivps).toHaveLength(2)
    expect(result.ivps[0]).toMatchObject({
      ode: firstOrder.ode,
      method: firstOrder.method,
      parameters: firstOrder.parameters,
    })
    expect(result.ivps[1]).toMatchObject({
      ode: secondOrder.ode,
      method: secondOrder.method,
      parameters: secondOrder.parameters,
      initialDy: secondOrder.initialDy,
      forcing: secondOrder.forcing,
      visibleY: secondOrder.visibleY,
      visibleDy: secondOrder.visibleDy,
    })

    for (const savedIVP of result.ivps) {
      expect(savedIVP).not.toHaveProperty('id')
      expect(savedIVP).not.toHaveProperty('points')
    }
  })

  it('does not mutate the original IVPs', () => {
    const ivps: IVPEntry[] = [{
      id: 'test-id',
      ode: 'newton',
      parameters: { a: 2 },
      initialX: 0,
      initialY: 1,
      method: 'euler',
      stepSize: 0.1,
      finalX: 1,
      points: [[0, 1]],
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }]

    const original = structuredClone(ivps)

    createIVPFile(ivps)

    expect(ivps).toEqual(original)
  })
})

// Tests loading IVP files.

describe('parseIVPFile', () => {
  it('successfully imports a first-order IVP', () => {
    const savedIVP = makeSavedIVP(firstOrderODEType)

    const result = parseIVPFile(
      makeFileText([savedIVP]),
      () => 'generated-id',
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps).toHaveLength(1)
    expect(result.ivps[0]).toEqual({
      ...savedIVP,
      id: 'generated-id',
      initialDy: undefined,
      forcing: undefined,
      points: null,
    })
  })

  it('successfully imports a second-order linear IVP', () => {
    const savedIVP = makeSavedIVP('second-order-linear')

    const result = parseIVPFile(
      makeFileText([savedIVP]),
      () => 'generated-id',
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps[0]).toMatchObject({
      ...savedIVP,
      id: 'generated-id',
      points: null,
    })
  })

  it('generates a different ID for every imported IVP', () => {
    const savedIVPs = [
      makeSavedIVP(firstOrderODEType),
      makeSavedIVP(firstOrderODEType),
      makeSavedIVP(firstOrderODEType),
    ]

    let id = 0

    const result = parseIVPFile(
      makeFileText(savedIVPs),
      () => `generated-${++id}`,
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps.map(ivp => ivp.id)).toEqual([
      'generated-1',
      'generated-2',
      'generated-3',
    ])
  })

  it('successfully imports an empty IVP list', () => {
    const result = parseIVPFile(
      makeFileText([]),
      () => 'generated-id',
    )

    expect(result).toEqual({
      success: true,
      ivps: [],
    })
  })

  it('rejects malformed JSON', () => {
    const result = parseIVPFile('{invalid json')

    expect(result).toEqual({
        success: false,
        error: 'invalid-json',
    })
  })

    it('rejects unsupported file versions', () => {
    const result = parseIVPFile(makeFileText([], 2))

    expect(result).toEqual({
        success: false,
        error: 'invalid-file',
    })
  })

    it('rejects files without an IVP array', () => {
    const result = parseIVPFile(
        JSON.stringify({ version: 1, ivps: {} }),
    )

    expect(result).toEqual({
        success: false,
        error: 'invalid-file',
    })
  })

    it('rejects an unsupported ODE', () => {
    const savedIVP = {
        ...makeSavedIVP(firstOrderODEType),
        ode: 'unknown-ode',
    }

    const result = parseIVPFile(makeFileText([savedIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

    it('rejects an unsupported numerical method', () => {
    const savedIVP = makeSavedIVP(firstOrderODEType, {
        method: 'unknown-method',
    })

    const result = parseIVPFile(makeFileText([savedIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

    it('rejects missing numerical ODE parameters', () => {
    const savedIVP = makeSavedIVP(firstOrderODEType)
    const parameterKey = Object.keys(savedIVP.parameters)[0]

    const invalidIVP = {
        ...savedIVP,
        parameters: {
        ...savedIVP.parameters,
        [parameterKey]: null,
        },
    }

    const result = parseIVPFile(makeFileText([invalidIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

    it('rejects a second-order IVP without an initial derivative', () => {
    const savedIVP = makeSavedIVP('second-order-linear')
    const invalidIVP = { ...savedIVP }
    delete invalidIVP.initialDy

    const result = parseIVPFile(makeFileText([invalidIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

    it('rejects an invalid forcing function', () => {
    const savedIVP = makeSavedIVP('second-order-linear')

    const invalidIVP = {
        ...savedIVP,
        forcing: {
        ...savedIVP.forcing!,
        type: 'unknown-forcing',
        },
    }

    const result = parseIVPFile(makeFileText([invalidIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

    it('rejects invalid visibility flags', () => {
    const savedIVP = {
        ...makeSavedIVP(firstOrderODEType),
        visibleY: 'true',
    }

    const result = parseIVPFile(makeFileText([savedIVP]))

    expect(result).toEqual({
        success: false,
        error: 'invalid-ivp',
    })
  })

  it('ignores unknown additional properties', () => {
    const savedIVP = makeSavedIVP(firstOrderODEType)

    const extendedIVP = {
        ...savedIVP,
        someFutureProperty: 'ignored',
        parameters: {
        ...savedIVP.parameters,
        unknownParameter: 123,
        },
    }

    const result = parseIVPFile(
        makeFileText([extendedIVP]),
        () => 'generated-id',
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps[0]).not.toHaveProperty('someFutureProperty')
    expect(result.ivps[0].parameters).not.toHaveProperty('unknownParameter')
    })
})