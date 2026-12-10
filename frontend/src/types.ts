import type { ODEType } from './data/odePresets'

export type Point = [number, number]

export interface IVPEntry {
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