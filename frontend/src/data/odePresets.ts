export const odePresets = {
  'exponential': {
    label: 'Exponential',
    equation: String.raw`\frac{dy}{dx}=k y`,
    order: 1,
    parameters: {
      k: { label: 'Growth/decay rate (k)', defaultValue: 1 },
    },
  },
  'logistic': {
    label: 'Logistic Growth',
    equation: String.raw`\frac{dy}{dx}=r y\left(1-\frac{y}{K}\right)`,
    order: 1,
    parameters: {
      r: { label: 'Growth rate (r)', defaultValue: 1 },
      K: { label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'newton': {
    label: 'Newton\'s law of cooling',
    equation: String.raw`\frac{dy}{dx}=-k(y-T_a)`,
    order: 1,
    parameters: {
      k: { label: 'Cooling rate (k)', defaultValue: 1 },
      T_a: { label: 'Equilibrium temperature (T_a)', defaultValue: 25 },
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
      r: { label: 'Growth rate (r)', defaultValue: 1 },
      K: { label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'reciprocal': {
    label: 'Reciprocal',
    order: 1,
    equation: String.raw`\frac{dy}{dx}=\frac{1}{x}`,
    parameters: {}
  },
  'harmonic-oscillator': {
    label: 'Harmonic Oscillator',
    order: 2,
    equation: String.raw`\frac{d^2y}{dx^2}=-y`,
    parameters: {}
  }
} as const

export type ODEType = keyof typeof odePresets