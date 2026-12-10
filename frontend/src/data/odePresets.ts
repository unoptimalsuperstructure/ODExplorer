export const odePresets = {
  'exponential': {
    label: 'Exponential',
    equation: String.raw`\frac{dy}{dx}=k y`,
    parameters: {
      k: { label: 'Growth/decay rate (k)', defaultValue: 1 },
    },
  },
  'logistic': {
    label: 'Logistic Growth',
    equation: String.raw`\frac{dy}{dx}=r y\left(1-\frac{y}{K}\right)`,
    parameters: {
      r: { label: 'Growth rate (r)', defaultValue: 1 },
      K: { label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'newton': {
    label: 'Newton\'s law of cooling',
    equation: String.raw`\frac{dy}{dx}=-k(y-T_a)`,
    parameters: {
      k: { label: 'Cooling rate (k)', defaultValue: 1 },
      T_a: { label: 'Equilibrium temperature (T_a)', defaultValue: 25 },
    },
  },
  'quadratic': {
    label: 'Quadratic growth',
    equation: String.raw`\frac{dy}{dx}=y^2`,
    parameters: {}
  },
  'gompertz': {
    label: 'Gompertz growth',
    equation: String.raw`\frac{dy}{dx}=r y\ln\left(\frac{K}{y}\right)`,
    parameters: {
      r: { label: 'Growth rate (r)', defaultValue: 1 },
      K: { label: 'Carrying capacity (K)', defaultValue: 100 },
    },
  },
  'reciprocal': {
    label: 'Reciprocal',
    equation: String.raw`\frac{dy}{dx}=\frac{1}{x}`,
    parameters: {}
  }
} as const

export type ODEType = keyof typeof odePresets