import type { Point } from '../types'

export function formatTaylorPolynomial(
  x0: number,
  degree: number,
  coefficients: number[],
): string {
  const terms = coefficients.map((coefficient, index) => {
    const rounded = Number(coefficient.toFixed(3))
    const sign = rounded < 0 ? '-' : '+'
    const magnitude = Math.abs(rounded).toFixed(3)

    if (index === 0) {
      return `${rounded < 0 ? '-' : ''}${magnitude}`
    }

    const power = index === 1 ? '' : `^{${index}}`
    return ` ${sign} ${magnitude}(x - ${x0})${power}`
  })

  return `P_{${x0},${degree}}(x) = ${terms.join('')}`
}

export function evaluateTaylorPolynomial(
  x: number,
  x0: number,
  coefficients: number[],
): number {
  const shiftedX = x - x0

  return coefficients.reduceRight(
    (result, coefficient) => result * shiftedX + coefficient,
    0,
  )
}

export function generateTaylorPoints(
  x0: number,
  xMin: number,
  xMax: number,
  coefficients: number[],
  numberOfPoints = 200,
): Point[] {
  return Array.from(
    { length: numberOfPoints },
    (_, index) => {
      const x = xMin + (xMax - xMin) *
        index / (numberOfPoints - 1)

      return [
        x,
        evaluateTaylorPolynomial(x, x0, coefficients),
      ]
    }
  )
}

export type TaylorIntervalValidation =
  | { valid: true; xMin: number; xMax: number }
  | { valid: false; error: 'invalid-bounds' | 'out-of-range' }

export function validateTaylorInterval(
  xMin: string,
  xMax: string,
  ivpStart: number,
  ivpEnd: number,
): TaylorIntervalValidation {
  if (
    xMin.trim() === '' ||
    xMax.trim() === '' ||
    !Number.isFinite(Number(xMin)) ||
    !Number.isFinite(Number(xMax))
  ) {
    return { valid: false, error: 'invalid-bounds' }
  }

  const plotStart = Number(xMin)
  const plotEnd = Number(xMax)

  if (
    plotStart < ivpStart ||
    plotEnd > ivpEnd ||
    plotStart >= plotEnd
  ) {
    return { valid: false, error: 'out-of-range' }
  }

  return {
    valid: true,
    xMin: plotStart,
    xMax: plotEnd,
  }
}