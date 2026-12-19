import { odePresets } from '../data/odePresets'
import type { IVPEntry, TaylorResponse } from '../types'

function getCookie(name: string): string | null {
  const cookie = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))

  return cookie ? decodeURIComponent(cookie.split('=')[1]) : null
}

export async function calculateIVPEntry(ivp: IVPEntry) {
  try {
    const csrfResponse = await fetch('/explorer/api/csrf/', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })

    if (!csrfResponse.ok) {
      throw new Error('Failed to initialise CSRF cookie.')
    }

    const csrfToken = getCookie('csrftoken')

    if (!csrfToken) {
      throw new Error('CSRF cookie was not set.')
    }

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

    const result = await response.json()

    if (!response.ok) {
      alert(result.error)
      return null
    }

    return result.points

  } catch (error) {
    console.error('API request failed:', error)
    alert('Unable to connect to the server.')
    return null
  }
}

export async function calculateTaylorApproximation(
  ivp: IVPEntry,
  x0: number,
  degree: number,
): Promise<TaylorResponse | null> {
  try {
    const csrfResponse = await fetch('/explorer/api/csrf/', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })

    if (!csrfResponse.ok) {
      throw new Error('Failed to initialise CSRF cookie.')
    }

    const csrfToken = getCookie('csrftoken')

    if (!csrfToken) {
      throw new Error('CSRF cookie was not set.')
    }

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

    const result = await response.json()

    if (!response.ok) {
      alert(result.error)
      return null
    }

    return result as TaylorResponse

  } catch (error) {
    console.error('Taylor API request failed:', error)
    alert('Unable to connect to the server.')
    return null
  }
}