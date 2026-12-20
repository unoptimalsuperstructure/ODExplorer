import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculateTaylorApproximation } from './calculations'
import type { IVPEntry } from '../types'

describe('calculateTaylorApproximation', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('successfully requests a Taylor approximation', async () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: [[0, 1]],
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    vi.stubGlobal('document', {
      cookie: 'csrftoken=test-token',
    })

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          x0: 1,
          degree: 3,
          coefficients: [Math.E, Math.E, Math.E / 2, Math.E / 6],
        }),
      } as Response)

    const result = await calculateTaylorApproximation(ivp, 1, 3)

    expect(fetchMock).toHaveBeenCalledTimes(2)

    expect(fetchMock.mock.calls[0][0]).toBe('/explorer/api/csrf/')

    expect(fetchMock.mock.calls[1][0]).toBe('/explorer/api/taylor/')

    const requestOptions = fetchMock.mock.calls[1][1]

    expect(requestOptions?.method).toBe('POST')
    expect(requestOptions?.credentials).toBe('include')
    expect(requestOptions?.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-CSRFToken': 'test-token',
    })

    expect(JSON.parse(requestOptions?.body as string)).toMatchObject({
      ode: 'exponential',
      method: 'rk4-method',
      initial_x: 0,
      initial_y: 1,
      step_size: 0.1,
      x_end: 2,
      x0: 1,
      degree: 3,
    })

    expect(result).toEqual({
      x0: 1,
      degree: 3,
      coefficients: [Math.E, Math.E, Math.E / 2, Math.E / 6],
    })
  })

  it('handles a backend error response', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    vi.stubGlobal('document', {
      cookie: 'csrftoken=test-token',
    })

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
      ok: true,
      } as Response)
      .mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Taylor expansion is undefined at this point.',
      }),
      } as Response)

    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    const result = await calculateTaylorApproximation(ivp, 0, 5)

    expect(result).toBeNull()
    expect(alertMock).toHaveBeenCalledWith(
      'Taylor expansion is undefined at this point.',
    )
  })

  it('handles a network failure', async () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    vi.stubGlobal('document', {
      cookie: 'csrftoken=test-token',
    })

    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Network unavailable'))

    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {})

    const result = await calculateTaylorApproximation(ivp, 1, 5)

    expect(result).toBeNull()
    expect(alertMock).toHaveBeenCalledWith(
      'Unable to connect to the server.',
    )
    expect(consoleErrorMock).toHaveBeenCalled()
  })

  it('handles a network failure during the Taylor request', async () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    vi.stubGlobal('document', {
      cookie: 'csrftoken=test-token',
    })

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
      } as Response)
      .mockRejectedValueOnce(new TypeError('Network unavailable'))

    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await calculateTaylorApproximation(ivp, 1, 5)

    expect(result).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(alertMock).toHaveBeenCalledWith(
      'Unable to connect to the server.',
    )
  })

  it('handles a failed CSRF initialisation request', async () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
      } as Response)

    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await calculateTaylorApproximation(ivp, 1, 5)

    expect(result).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/explorer/api/csrf/',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      }),
    )
    expect(alertMock).toHaveBeenCalledWith(
      'Failed to initialise CSRF cookie.',
    )
  })

  it('handles a missing CSRF cookie', async () => {
    const ivp: IVPEntry = {
      id: 'test-id',
      ode: 'exponential',
      parameters: {},
      initialX: 0,
      initialY: 1,
      method: 'rk4-method',
      stepSize: 0.1,
      finalX: 2,
      points: null,
      visibleY: true,
      visibleDy: false,
      taylorApproximations: [],
    }

    vi.stubGlobal('document', {
      cookie: '',
    })

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
      } as Response)

    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await calculateTaylorApproximation(ivp, 1, 5)

    expect(result).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(alertMock).toHaveBeenCalledWith(
      'CSRF cookie was not set.',
    )
  })
})