import { describe, expect, it } from 'vitest'
import { createIVPFile, parseIVPFile } from './ivpFile'
import type { IVPEntry, SavedIVPV1 } from '../types'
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
  overrides: Partial<SavedIVPV1> = {},
): SavedIVPV1 {
  const preset = odePresets[ode]

  const base: SavedIVPV1 = {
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
      version: 2,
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

    expect(result.version).toBe(2)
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

  it('exports Taylor approximations without their IDs', () => {
  const ivp: IVPEntry = {
    id: 'test-id',
    ode: 'logistic',
    parameters: { a: 2, b: 3 },
    initialX: 0,
    initialY: 1,
    method: 'rk4',
    stepSize: 0.1,
    finalX: 2,
    points: null,
    visibleY: true,
    visibleDy: false,
    taylorApproximations: [{
      id: 'taylor-id',
      x0: 0.5,
      degree: 2,
      coefficients: [1, 2, 3],
      visible: true,
      xMin: 0,
      xMax: 2,
    }],
  }

  const result = createIVPFile([ivp])

  expect(result.version).toBe(2)
  expect(result.ivps[0].taylorApproximations).toEqual([{
    x0: 0.5,
    degree: 2,
    coefficients: [1, 2, 3],
    visible: true,
    xMin: 0,
    xMax: 2,
  }])

  expect(result.ivps[0].taylorApproximations[0])
    .not.toHaveProperty('id')
  })

  it('omits Taylor approximations with invalid coefficients', () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'logistic',
      parameters: { a: 2, b: 3 },
      initialX: 0,
      initialY: 1,
      method: 'rk4',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [
        {
          id: 'valid',
          x0: 0.5,
          degree: 2,
          coefficients: [1, 2, 3],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
        {
          id: 'null-coefficients',
          x0: 0.5,
          degree: 2,
          coefficients: null,
          visible: true,
          xMin: 0,
          xMax: 2,
        },
        {
          id: 'wrong-length',
          x0: 0.5,
          degree: 2,
          coefficients: [1, 2],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
        {
          id: 'non-finite',
          x0: 0.5,
          degree: 2,
          coefficients: [1, NaN, 3],
          visible: true,
          xMin: 0,
          xMax: 2,
        },
      ],
    }

    const result = createIVPFile([ivp])

    expect(result.ivps[0].taylorApproximations).toHaveLength(1)
    expect(result.ivps[0].taylorApproximations[0].coefficients)
      .toEqual([1, 2, 3])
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
    const result = parseIVPFile(makeFileText([], -1))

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

describe('parseIVPFile v2', () => {
  it('successfully imports a Taylor approximation', () => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0.5,
        degree: 2,
        coefficients: [1, 2, 3],
        visible: true,
        xMin: 0,
        xMax: 1,
      }],
    }

    const result = parseIVPFile(
      makeFileText([savedIVP], 2),
      () => 'generated-id',
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps[0].taylorApproximations).toEqual([{
      id: 'generated-id',
      x0: 0.5,
      degree: 2,
      coefficients: [1, 2, 3],
      visible: true,
      xMin: 0,
      xMax: 1,
    }])
  })

  it('generates a different ID for every imported approximation', () => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [
        {
          x0: 0,
          degree: 1,
          coefficients: [1, 2],
          visible: true,
          xMin: 0,
          xMax: 1,
        },
        {
          x0: 0.5,
          degree: 2,
          coefficients: [1, 2, 3],
          visible: false,
          xMin: 0,
          xMax: 1,
        },
      ],
    }

    let id = 0

    const result = parseIVPFile(
      makeFileText([savedIVP], 2),
      () => `generated-${++id}`,
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    expect(result.ivps[0].id).toBe('generated-1')
    expect(
      result.ivps[0].taylorApproximations.map(approximation => approximation.id),
    ).toEqual(['generated-2', 'generated-3'])
  })

  it('allows the expansion centre outside the plotting interval', () => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0,
        degree: 1,
        coefficients: [1, 2],
        visible: true,
        xMin: 0.5,
        xMax: 1,
      }],
    }

    const result = parseIVPFile(
      makeFileText([savedIVP], 2),
      () => 'generated-id',
    )

    expect(result.success).toBe(true)
  })

  it.each([
    ['x0 below the IVP interval', { x0: -0.1 }],
    ['x0 above the IVP interval', { x0: 1.1 }],
    ['non-integer degree', { degree: 2.5 }],
    ['degree below 1', { degree: 0 }],
    ['degree above 10', { degree: 11 }],
    ['missing coefficient', { coefficients: [1, 2] }],
    ['extra coefficient', { coefficients: [1, 2, 3, 4] }],
    ['non-finite coefficient', { coefficients: [1, Infinity, 3] }],
    ['invalid visibility flag', { visible: 'true' }],
    ['xMin below the IVP interval', { xMin: -0.1 }],
    ['xMax above the IVP interval', { xMax: 1.1 }],
    ['xMin equal to xMax', { xMin: 0.5, xMax: 0.5 }],
    ['xMin greater than xMax', { xMin: 0.8, xMax: 0.2 }],
  ])('rejects an approximation with %s', (_description, override) => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0.5,
        degree: 2,
        coefficients: [1, 2, 3],
        visible: true,
        xMin: 0,
        xMax: 1,
        ...override,
      }],
    }

    const result = parseIVPFile(makeFileText([savedIVP], 2))

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })

  it('rejects a non-array Taylor approximation list', () => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: {},
    }

    const result = parseIVPFile(makeFileText([savedIVP], 2))

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })

  it('rejects an invalid approximation even if other approximations are valid', () => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [
        {
          x0: 0.5,
          degree: 1,
          coefficients: [1, 2],
          visible: true,
          xMin: 0,
          xMax: 1,
        },
        {
          x0: 0.5,
          degree: 2,
          coefficients: [1, 2],
          visible: true,
          xMin: 0,
          xMax: 1,
        },
      ],
    }

    const result = parseIVPFile(makeFileText([savedIVP], 2))

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })
})

describe('v2 round-trip', () => {
  it('preserves IVP settings and Taylor approximations', () => {
    const ivps: IVPEntry[] = [
      {
        id: 'first-id',
        ode: 'gompertz',
        parameters: { r: 5, K: 100 },
        initialX: 0,
        initialY: 1,
        method: 'euler-method',
        stepSize: 0.01,
        finalX: 2,
        points: [[0, 1], [0.01, 1.05]],
        visibleY: true,
        visibleDy: false,
        taylorApproximations: [{
          id: 'first-taylor-id',
          x0: 1,
          degree: 2,
          coefficients: [96.5, 14.8, -36.1],
          visible: true,
          xMin: 0.5,
          xMax: 1.5,
        }],
      },
      {
        id: 'second-id',
        ode: 'second-order-linear',
        parameters: { a: 1, b: 3, c: 2 },
        initialX: -1,
        initialY: -1,
        initialDy: 0,
        forcing: {
          type: 'polynomial',
          parameters: { p: 4, q: 5, r: 6 },
        },
        method: 'heun-method',
        stepSize: 0.01,
        finalX: 2,
        points: [[-1, [-1, 0]]],
        visibleY: true,
        visibleDy: true,
        taylorApproximations: [{
          id: 'second-taylor-id',
          x0: 0.5,
          degree: 3,
          coefficients: [1.2, 2, 0.5, 0.3],
          visible: false,
          xMin: 0,
          xMax: 1,
        }],
      },
    ]

    const savedFile = createIVPFile(ivps)

    let id = 0

    const result = parseIVPFile(
      JSON.stringify(savedFile),
      () => `imported-${++id}`,
    )

    expect(result.success).toBe(true)

    if (!result.success) return

    // IDs are regenerated and numerical points are not imported.
    expect(result.ivps.map(ivp => ivp.id)).toEqual([
      'imported-1',
      'imported-3',
    ])

    expect(result.ivps[0].taylorApproximations[0].id)
      .toBe('imported-2')

    expect(result.ivps[1].taylorApproximations[0].id)
      .toBe('imported-4')

    expect(result.ivps.every(ivp => ivp.points === null)).toBe(true)

    // Exporting the imported IVPs should reproduce the saved file.
    expect(createIVPFile(result.ivps)).toEqual(savedFile)
  })

  it.each([
    ['null entry', null],
    ['number entry', 123],
    ['string entry', 'invalid'],
    ['array entry', []],
  ])('rejects a Taylor approximation with a %s', (_description, approximation) => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [approximation],
    }

    const result = parseIVPFile(makeFileText([savedIVP], 2))

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })

  it.each([
    ['null coefficient', [1, null, 3]],
    ['string coefficient', [1, '2', 3]],
    ['object coefficient', [1, {}, 3]],
    ['nested array coefficient', [1, [2], 3]],
  ])('rejects an approximation with a %s', (_description, coefficients) => {
    const savedIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0.5,
        degree: 2,
        coefficients,
        visible: true,
        xMin: 0,
        xMax: 1,
      }],
    }

    const result = parseIVPFile(makeFileText([savedIVP], 2))

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })

  it('rejects the entire file if a later IVP has an invalid approximation', () => {
    const validIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0.5,
        degree: 1,
        coefficients: [1, 2],
        visible: true,
        xMin: 0,
        xMax: 1,
      }],
    }

    const invalidIVP = {
      ...makeSavedIVP(firstOrderODEType),
      taylorApproximations: [{
        x0: 0.5,
        degree: 2,
        coefficients: [1, 2],
        visible: true,
        xMin: 0,
        xMax: 1,
      }],
    }

    const result = parseIVPFile(
      makeFileText([validIVP, invalidIVP], 2),
    )

    expect(result).toEqual({
      success: false,
      error: 'invalid-ivp',
    })
  })
})