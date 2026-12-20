import { odePresets } from '../data/odePresets'
import type { IVPEntry, Point, TaylorResponse } from '../types'

function getCookie(name: string): string | null {
  const cookie = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))

  return cookie
  ? decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1))
  : null
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch('/explorer/api/csrf/', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error('Failed to initialise CSRF cookie.')
  }

  const csrfToken = getCookie('csrftoken')

  if (!csrfToken) {
    throw new Error('CSRF cookie was not set.')
  }

  return csrfToken
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  let result: unknown

  try {
    result = await response.json()
  } catch {
    throw new Error(
      `Server returned an invalid response (HTTP ${response.status}).`
    )
  }

  if (!response.ok) {
    const errorMessage =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : `Request failed (HTTP ${response.status}).`

    throw new Error(errorMessage)
  }

  return result as T
}

export async function calculateIVPEntry(ivp: IVPEntry) {
  try {
    const csrfToken = await getCsrfToken()

    const response = await fetch('/explorer/api/calculate/', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify({
        ode: ivp.ode,
        method: ivp.method,
        initial_x: ivp.initialX,
        initial_y: odePresets[ivp.ode].order >= 2
          ? [ivp.initialY, ivp.initialDy ?? 0]
          : ivp.initialY,
        step_size: ivp.stepSize,
        x_end: ivp.finalX,
        parameters: ivp.parameters,
        forcing: ivp.forcing,
      }),
    })

    const result = await parseApiResponse<{ points: Point[] }>(response)

    return result.points

  } catch (error) {
    console.error('API request failed:', error)

    alert(
      error instanceof TypeError
        ? 'Unable to connect to the server.'
        : error instanceof Error
          ? error.message
          : 'An unexpected error occurred.'
    )

    return null
  }
}

export async function calculateTaylorApproximation(
  ivp: IVPEntry,
  x0: number,
  degree: number,
): Promise<TaylorResponse | null> {
  try {
    const csrfToken = await getCsrfToken()

    const response = await fetch('/explorer/api/taylor/', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken,
      },
      body: JSON.stringify({
        ode: ivp.ode,
        method: ivp.method,
        initial_x: ivp.initialX,
        initial_y: odePresets[ivp.ode].order >= 2
          ? [ivp.initialY, ivp.initialDy ?? 0]
          : ivp.initialY,
        step_size: ivp.stepSize,
        x_end: ivp.finalX,
        parameters: ivp.parameters,
        forcing: ivp.forcing,
        x0,
        degree,
      }),
    })

    return await parseApiResponse<TaylorResponse>(response)

  } catch (error) {
    console.error('Taylor API request failed:', error)

    alert(
      error instanceof TypeError
        ? 'Unable to connect to the server.'
        : error instanceof Error
          ? error.message
          : 'An unexpected error occurred.'
    )

    return null
  }
}