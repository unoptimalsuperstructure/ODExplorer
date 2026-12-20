import type { ODEType } from './data/odePresets'

export type Point = [number, number | number[]]

export interface IVPEntry {
  id: string
  ode: ODEType
  parameters: Record<string, number>
  initialX: number
  initialY: number
  initialDy?: number
  forcing?: {
    type: string
    parameters: Record<string, number>
  }
  method: string
  stepSize: number
  finalX: number
  points: Point[] | null
  visibleY: boolean
  visibleDy: boolean
  taylorApproximations: TaylorApproximation[]
}

export type SavedTaylorApproximation =
  Omit<TaylorApproximation, 'id'>

export type SavedIVPV1 =
  Omit<IVPEntry, 'id' | 'points'>

export type SavedIVPV2 =
  Omit<IVPEntry, 'id' | 'points' | 'taylorApproximations'> & {
    taylorApproximations: SavedTaylorApproximation[]
  }

export interface IVPFileV1 {
  version: 1
  ivps: SavedIVPV1[]
}

export interface IVPFileV2 {
  version: 2
  ivps: SavedIVPV2[]
}

export type IVPFile = IVPFileV1 | IVPFileV2

export interface NumberParameter {
  type: 'number'
  label: string
  defaultValue: number
}

export interface SelectParameter {
  type: 'select'
  label: string
  defaultValue: string
  options: {
    value: string
    label: string
  }[]
}

export type ParameterDefinition =
  | NumberParameter
  | SelectParameter

export interface ODEPreset {
  label: string
  equation: string
  order: number
  parameters: Record<string, ParameterDefinition>
}

export interface TaylorApproximation {
  id: string
  x0: number
  degree: number
  coefficients: number[] | null
  visible: boolean
  xMin: number
  xMax: number
}

export interface TaylorResponse {
  x0: number
  degree: number
  coefficients: number[]
}