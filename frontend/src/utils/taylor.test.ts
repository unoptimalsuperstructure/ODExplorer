
import { describe, expect, it } from 'vitest'
import { evaluateTaylorPolynomial, formatTaylorPolynomial, generateTaylorPoints, validateTaylorInterval } from './taylor'

describe('formatTaylorPolynomial', () => {
  it('includes the expansion centre and degree in the equation label', () => {
    expect(formatTaylorPolynomial(1, 4, [1, 2, 3, 4, 5])).toBe(
      'P_{1,4}(x) = 1.000 + 2.000(x - 1) + 3.000(x - 1)^{2} + 4.000(x - 1)^{3} + 5.000(x - 1)^{4}',
    )
  })

  it('formats positive coefficients correctly', () => {
    expect(formatTaylorPolynomial(0, 2, [1.5, 2.25, 3.75])).toBe(
      'P_{0,2}(x) = 1.500 + 2.250(x - 0) + 3.750(x - 0)^{2}',
    )
  })

  it('formats negative coefficients using subtraction', () => {
    expect(formatTaylorPolynomial(0, 2, [1, -2, -3])).toBe(
      'P_{0,2}(x) = 1.000 - 2.000(x - 0) - 3.000(x - 0)^{2}',
    )
  })

  it('preserves zero coefficients', () => {
    expect(formatTaylorPolynomial(0, 3, [1, 0, 0, 2])).toBe(
      'P_{0,3}(x) = 1.000 + 0.000(x - 0) + 0.000(x - 0)^{2} + 2.000(x - 0)^{3}',
    )
  })

  it('rounds coefficients to three decimal places', () => {
    expect(formatTaylorPolynomial(0, 2, [1.23456, 2.34567, 3.45678])).toBe(
      'P_{0,2}(x) = 1.235 + 2.346(x - 0) + 3.457(x - 0)^{2}',
    )
  })

  it('does not display rounded negative zero', () => {
    expect(formatTaylorPolynomial(0, 2, [1, -0.0004, -0.0006])).toBe(
      'P_{0,2}(x) = 1.000 + 0.000(x - 0) - 0.001(x - 0)^{2}',
    )
  })

  it('formats a negative constant coefficient correctly', () => {
    expect(formatTaylorPolynomial(2, 1, [-1.5, 2])).toBe(
      'P_{2,1}(x) = -1.500 + 2.000(x - 2)',
    )
  })
})


describe('evaluateTaylorPolynomial', () => {
  it('evaluates a constant polynomial', () => {
    expect(evaluateTaylorPolynomial(5, 2, [3])).toBe(3)
  })

  it('evaluates a linear polynomial', () => {
    // P(x) = 2 + 3(x - 1)
    expect(evaluateTaylorPolynomial(4, 1, [2, 3])).toBe(11)
  })

  it('evaluates a higher-degree polynomial', () => {
    // P(x) = 1 + 2(x - 1) + 3(x - 1)^2
    expect(evaluateTaylorPolynomial(3, 1, [1, 2, 3])).toBe(17)
  })

  it('evaluates a polynomial at its expansion centre', () => {
    expect(evaluateTaylorPolynomial(2, 2, [5, 3, 7, 1])).toBe(5)
  })

  it('handles negative coefficients', () => {
    // P(x) = 1 - 2(x - 0) + 3(x - 0)^2
    expect(evaluateTaylorPolynomial(2, 0, [1, -2, 3])).toBe(9)
  })

  it('evaluates a polynomial with zero coefficients', () => {
    expect(evaluateTaylorPolynomial(2, 0, [1, 0, 3])).toBe(13)
  })
})

describe('generateTaylorPoints', () => {
  it('generates 200 points by default', () => {
    const points = generateTaylorPoints(0, -1, 1, [1, 2])

    expect(points).toHaveLength(200)
  })

  it('includes both interval endpoints', () => {
    const points = generateTaylorPoints(0, -2, 2, [1])

    expect(points[0][0]).toBe(-2)
    expect(points[points.length - 1][0]).toBe(2)
  })

  it('generates equally spaced x-coordinates', () => {
    const points = generateTaylorPoints(0, 0, 10, [1], 5)

    expect(points.map(([x]) => x)).toEqual([0, 2.5, 5, 7.5, 10])
  })

  it('evaluates the polynomial at every generated point', () => {
    // P(x) = 1 + 2x + 3x^2
    const points = generateTaylorPoints(0, 0, 2, [1, 2, 3], 3)

    expect(points).toEqual([
      [0, 1],
      [1, 6],
      [2, 17],
    ])
  })

  it('uses the expansion centre when evaluating points', () => {
    // P(x) = 2 + 3(x - 1)
    const points = generateTaylorPoints(1, 0, 2, [2, 3], 3)

    expect(points).toEqual([
      [0, -1],
      [1, 2],
      [2, 5],
    ])
  })
})


describe('validateTaylorInterval', () => {
  const ivpStart = 0
  const ivpEnd = 10

  it('rejects empty bounds', () => {
    expect(
      validateTaylorInterval('', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })

    expect(
      validateTaylorInterval('5', '   ', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })
  })

  it('rejects nonnumeric bounds', () => {
    expect(
      validateTaylorInterval('abc', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })

    expect(
      validateTaylorInterval('2', 'xyz', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })
  })

  it('rejects non-finite bounds', () => {
    expect(
      validateTaylorInterval('Infinity', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })

    expect(
      validateTaylorInterval('2', '-Infinity', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })

    expect(
      validateTaylorInterval('NaN', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'invalid-bounds',
    })
  })

  it('rejects bounds outside the IVP interval', () => {
    expect(
      validateTaylorInterval('-1', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'out-of-range',
    })

    expect(
      validateTaylorInterval('5', '11', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'out-of-range',
    })
  })

  it('rejects equal bounds', () => {
    expect(
      validateTaylorInterval('5', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'out-of-range',
    })
  })

  it('rejects reversed bounds', () => {
    expect(
      validateTaylorInterval('8', '3', ivpStart, ivpEnd),
    ).toEqual({
      valid: false,
      error: 'out-of-range',
    })
  })

  it('accepts the full IVP interval', () => {
    expect(
      validateTaylorInterval('0', '10', ivpStart, ivpEnd),
    ).toEqual({
      valid: true,
      xMin: 0,
      xMax: 10,
    })
  })

  it('accepts a strict subset of the IVP interval', () => {
    expect(
      validateTaylorInterval('2', '8', ivpStart, ivpEnd),
    ).toEqual({
      valid: true,
      xMin: 2,
      xMax: 8,
    })
  })

  it('accepts intervals touching either IVP endpoint', () => {
    expect(
      validateTaylorInterval('0', '5', ivpStart, ivpEnd),
    ).toEqual({
      valid: true,
      xMin: 0,
      xMax: 5,
    })

    expect(
      validateTaylorInterval('5', '10', ivpStart, ivpEnd),
    ).toEqual({
      valid: true,
      xMin: 5,
      xMax: 10,
    })
  })
})
