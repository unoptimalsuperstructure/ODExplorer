import type { ODEPreset } from '../types'

export const odePresets = {
  'exponential': {
    label: 'Exponential',
    equation: String.raw`\frac{dy}{dx}=k y`,
    order: 1,
    parameters: {
      k: { type: 'number',  label: 'Growth/decay rate (k)', defaultValue: 1 },
    },
  },
  'logistic': {
    label: 'Logistic Growth',
    equation: String.raw`\frac{dy}{dx}=r y\left(1-\frac{y}{K}\right)`,
    order: 1,
    parameters: {
      r: { type: 'number', label: 'Growth rate (r)', defaultValue: 1 },
      K: { type: 'number', label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'newton': {
    label: 'Newton\'s law of cooling',
    equation: String.raw`\frac{dy}{dx}=-k(y-T_a)`,
    order: 1,
    parameters: {
      k: { type: 'number', label: 'Cooling rate (k)', defaultValue: 1 },
      T_a: { type: 'number', label: 'Equilibrium temperature (T_a)', defaultValue: 25 },
    },
  },
  'quadratic': {
    label: 'Quadratic growth',
    equation: String.raw`\frac{dy}{dx}=y^2`,
    order: 1,
    parameters: {}
  },
  'gompertz': {
    label: 'Gompertz growth',
    equation: String.raw`\frac{dy}{dx}=r y\ln\left(\frac{K}{y}\right)`,
    order: 1,
    parameters: {
      r: { type: 'number', label: 'Growth rate (r)', defaultValue: 1 },
      K: { type: 'number', label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'reciprocal': {
    label: 'Reciprocal',
    order: 1,
    equation: String.raw`\frac{dy}{dx}=\frac{1}{x}`,
    parameters: {}
  },
  'second-order-linear': {
    label: '2nd order linear',
    order: 2,
    equation: String.raw`a\frac{d^2y}{dx^2}+b\frac{dy}{dx}+c y=f(x)`,
    parameters: {
      a: {
        type: 'number',
        label: 'a',
        defaultValue: 1,
      },
      b: {
        type: 'number',
        label: 'b',
        defaultValue: 0,
      },
      c: {
        type: 'number',
        label: 'c',
        defaultValue: 1,
      },
      forcing: {
        type: 'select',
        label: 'Forcing function',
        defaultValue: 'polynomial',
        options: [
          { value: 'polynomial', label: 'Polynomial' },
          { value: 'trigonometric', label: 'Trigonometric' },
          { value: 'exponential', label: 'Exponential' },
        ],
      },
    },
  },
    'bessel': {
    label: 'Bessel Equation',
    equation: String.raw`x^2\frac{d^2y}{dx^2}+x\frac{dy}{dx}+(x^2-\nu^2)y=0`,
    order: 2,
    parameters: {
      nu: {
        type: 'number',
        label: 'Order (ν)',
        defaultValue: 0,
      },
    },
  },
} satisfies Record<string, ODEPreset>

export const forcingPresets = {
  polynomial: {
    equation: String.raw`f(x)=p x^2+q x+r`,
    parameters: {
      p: { type: 'number', label: 'p', defaultValue: 1 },
      q: { type: 'number', label: 'q', defaultValue: 0 },
      r: { type: 'number', label: 'r', defaultValue: 0 },
    },
  },
  trigonometric: {
    equation: String.raw`f(x)=p\cos(rx)+q\sin(rx)`,
    parameters: {
      p: { type: 'number', label: 'p', defaultValue: 1 },
      q: { type: 'number', label: 'q', defaultValue: 1 },
      r: { type: 'number', label: 'r', defaultValue: 1 },
    },
  },
  exponential: {
    equation: String.raw`f(x)=A e^{k x}`,
    parameters: {
      A: { type: 'number', label: 'A', defaultValue: 1 },
      k: { type: 'number', label: 'k', defaultValue: 1 },
    },
  },
}

export type ODEType = keyof typeof odePresets
export type ForcingType = keyof typeof forcingPresets
