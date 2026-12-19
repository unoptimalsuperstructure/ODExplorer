import { odePresets, forcingPresets, type ODEType, type ForcingType } from '../data/odePresets'
import type { IVPEntry, IVPFile } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function convertSavedIVP(
  value: unknown,
  createId: () => string,
): IVPEntry | null {
  if (!isRecord(value)) return null

  const ode = value.ode

  if (
    typeof ode !== 'string' ||
    !Object.prototype.hasOwnProperty.call(odePresets, ode)
  ) {
    return null
  }

  const preset = odePresets[ode as ODEType]
  const isSecondOrder = preset.order >= 2

  const method = value.method

  if (
    method !== 'euler-method' &&
    method !== 'heun-method' &&
    method !== 'rk4-method'
  ) {
    return null
  }

  // Validate and copy the numerical ODE parameters.
  const rawParameters = value.parameters

  if (!isRecord(rawParameters)) return null

  const numericParameterKeys = Object.entries(preset.parameters)
    .filter(([, parameter]) => parameter.type === 'number')
    .map(([key]) => key)

  if (
    numericParameterKeys.some(
      key => !isFiniteNumber(rawParameters[key]),
    )
  ) {
    return null
  }

  const parameters = Object.fromEntries(
    numericParameterKeys.map(key => [key, rawParameters[key]]),
  ) as Record<string, number>

  // Validate the main IVP values.
  const initialX = value.initialX
  const initialY = value.initialY
  const stepSize = value.stepSize
  const finalX = value.finalX

  if (
    !isFiniteNumber(initialX) ||
    !isFiniteNumber(initialY) ||
    !isFiniteNumber(stepSize) ||
    !isFiniteNumber(finalX)
  ) {
    return null
  }

  // Second-order equations require an initial derivative.
  let initialDy: number | undefined

  if (isSecondOrder) {
    if (!isFiniteNumber(value.initialDy)) return null
    initialDy = value.initialDy
  }

  // Validate forcing only for the second-order linear equation.
  let forcing: IVPEntry['forcing']

  if (ode === 'second-order-linear') {
    const rawForcing = value.forcing

    if (!isRecord(rawForcing)) return null

    const forcingType = rawForcing.type

    if (
      typeof forcingType !== 'string' ||
      !Object.prototype.hasOwnProperty.call(forcingPresets, forcingType)
    ) {
      return null
    }

    const forcingPreset = forcingPresets[forcingType as ForcingType]
    const rawForcingParameters = rawForcing.parameters

    if (!isRecord(rawForcingParameters)) return null

    const forcingKeys = Object.keys(forcingPreset.parameters)

    if (
      forcingKeys.some(
        key => !isFiniteNumber(rawForcingParameters[key]),
      )
    ) {
      return null
    }

    forcing = {
      type: forcingType,
      parameters: Object.fromEntries(
        forcingKeys.map(key => [key, rawForcingParameters[key]]),
      ) as Record<string, number>,
    }
  }

  if (
    typeof value.visibleY !== 'boolean' ||
    typeof value.visibleDy !== 'boolean'
  ) {
    return null
  }

  return {
    id: createId(),
    ode: ode as ODEType,
    parameters,
    initialX,
    initialY,
    initialDy,
    forcing,
    method,
    stepSize,
    finalX,
    points: null,
    visibleY: value.visibleY,
    visibleDy: value.visibleDy,
    taylorApproximations: [],
  }
}

export function createIVPFile(ivps: IVPEntry[]): IVPFile {
  return {
    version: 1,
    ivps: ivps.map(ivp => ({
      ode: ivp.ode,
      parameters: ivp.parameters,
      initialX: ivp.initialX,
      initialY: ivp.initialY,
      initialDy: ivp.initialDy,
      forcing: ivp.forcing,
      method: ivp.method,
      stepSize: ivp.stepSize,
      finalX: ivp.finalX,
      visibleY: ivp.visibleY,
      visibleDy: ivp.visibleDy,
      taylorApproximations: [],
    })),
  }
}

export type IVPFileParseResult =
  | { success: true; ivps: IVPEntry[] }
  | {
      success: false
      error: 'invalid-json' | 'invalid-file' | 'invalid-ivp'
    }

export function parseIVPFile(
  text: string,
  createId: () => string = () => crypto.randomUUID(),
): IVPFileParseResult {
  let data: unknown

  try {
    data = JSON.parse(text)
  } catch {
    return { success: false, error: 'invalid-json' }
  }

  if (
    !isRecord(data) ||
    data.version !== 1 ||
    !Array.isArray(data.ivps)
  ) {
    return { success: false, error: 'invalid-file' }
  }

  const ivps: IVPEntry[] = []

  for (const savedIVP of data.ivps) {
    const ivp = convertSavedIVP(savedIVP, createId)

    if (ivp === null) {
      return { success: false, error: 'invalid-ivp' }
    }

    ivps.push(ivp)
  }

  return { success: true, ivps }
}