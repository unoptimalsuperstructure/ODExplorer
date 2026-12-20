
 // @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import type { TaylorResponse } from './types'
import '@testing-library/jest-dom/vitest'

const {
  mockCalculateIVPEntry,
  mockCalculateTaylorApproximation,
} = vi.hoisted(() => ({
  mockCalculateIVPEntry: vi.fn(),
  mockCalculateTaylorApproximation: vi.fn(),
}))

vi.mock('./api/calculations', () => ({
  calculateIVPEntry: mockCalculateIVPEntry,
  calculateTaylorApproximation: mockCalculateTaylorApproximation,
}))

vi.mock('./components/SolutionPlot', () => ({
  default: () => <div data-testid="solution-plot" />,
}))

vi.mock('react-katex', () => ({
  BlockMath: ({ math }: { math: string }) => <div>{math}</div>,
}))

const initialTaylorResponse: TaylorResponse = {
  x0: 0.5,
  degree: 3,
  coefficients: [2, 4, 8, 16],
}

const updatedTaylorResponse: TaylorResponse = {
  x0: 0.75,
  degree: 4,
  coefficients: [2.5, 5, 10, 20, 40],
}

beforeEach(() => {
  vi.clearAllMocks()

  mockCalculateIVPEntry.mockResolvedValue([
    [0, 1],
    [2, 7.389],
  ])

  mockCalculateTaylorApproximation
    .mockResolvedValueOnce(initialTaylorResponse)
    .mockResolvedValue(updatedTaylorResponse)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})


async function createIVPAndTaylorApproximation(
  user: ReturnType<typeof userEvent.setup>,
) {
  // Create an IVP.
  await user.click(screen.getByRole('button', { name: 'Add IVP' }))

  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)
  })

  // Open the Taylor approximation section.
  const ivpEntry = screen.getByText('Exponential').closest<HTMLElement>('.ivp-entry')

  if (!ivpEntry) {
    throw new Error('IVP entry was not rendered.')
  }

  await user.click(
    within(ivpEntry).getByRole('button', {
      name: /Taylor Approximations/,
    }),
  )

  // Add the initial Taylor approximation.
  await user.click(
    within(ivpEntry).getByRole('button', {
      name: '+ Add Taylor Approximation',
    }),
  )

  await user.clear(screen.getByLabelText(/Expansion centre/))
  await user.type(screen.getByLabelText(/Expansion centre/), '0.5')

  await user.clear(screen.getByLabelText(/Polynomial degree/))
  await user.type(screen.getByLabelText(/Polynomial degree/), '3')

  await user.clear(screen.getByLabelText(/Plotting interval start/))
  await user.type(screen.getByLabelText(/Plotting interval start/), '0.2')

  await user.clear(screen.getByLabelText(/Plotting interval end/))
  await user.type(screen.getByLabelText(/Plotting interval end/), '0.9')

  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  await waitFor(() => {
    expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(1)
  })

  return ivpEntry
}

describe('Taylor approximation editing', () => {
  it('can create an IVP and its initial Taylor approximation', async () => {
    const user = userEvent.setup()

    render(<App />)

    await createIVPAndTaylorApproximation(user)

    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)
    expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(1)

    expect(screen.getByText('x₀ = 0.5')).toBeInTheDocument()
    expect(screen.getByText('Degree 3')).toBeInTheDocument()
  })
})

it('can edit an existing Taylor approximation', async () => {
  const user = userEvent.setup()

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  const taylorEntry = ivpEntry.querySelector<HTMLElement>('.taylor-entry')

  if (!taylorEntry) {
    throw new Error('Taylor approximation entry was not rendered.')
  }

  // Open the existing approximation for editing.
  await user.click(
    within(taylorEntry).getByRole('button', { name: 'Edit' }),
  )

  // Check that the existing values are populated.
  expect(screen.getByLabelText(/Expansion centre/)).toHaveValue('0.5')
  expect(screen.getByLabelText(/Polynomial degree/)).toHaveValue(3)
  expect(screen.getByLabelText(/Plotting interval start/)).toHaveValue(0.2)
  expect(screen.getByLabelText(/Plotting interval end/)).toHaveValue(0.9)

  // Change the expansion centre and degree.
  await user.clear(screen.getByLabelText(/Expansion centre/))
  await user.type(screen.getByLabelText(/Expansion centre/), '0.75')

  await user.clear(screen.getByLabelText(/Polynomial degree/))
  await user.type(screen.getByLabelText(/Polynomial degree/), '4')

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  await waitFor(() => {
    expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(2)
  })

  expect(mockCalculateTaylorApproximation).toHaveBeenLastCalledWith(
    expect.any(Object),
    0.75,
    4,
  )

  // Editing should update the existing entry, not create another one.
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)
})

it('preserves visibility and plotting interval when editing', async () => {
  const user = userEvent.setup()

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  const taylorEntry = ivpEntry.querySelector<HTMLElement>('.taylor-entry')

  if (!taylorEntry) {
    throw new Error('Taylor approximation entry was not rendered.')
  }

  // Hide the existing approximation.
  const visibilityCheckbox = within(taylorEntry).getByRole('checkbox', {
    name: 'Show',
  })

  await user.click(visibilityCheckbox)
  expect(visibilityCheckbox).not.toBeChecked()

  // Edit and save without changing the plotting interval.
  await user.click(
    within(taylorEntry).getByRole('button', { name: 'Edit' }),
  )

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  // Reopen the editor and verify the saved values.
  await user.click(
    within(taylorEntry).getByRole('button', { name: 'Edit' }),
  )

  expect(screen.getByLabelText(/Plotting interval start/)).toHaveValue(0.2)
  expect(screen.getByLabelText(/Plotting interval end/)).toHaveValue(0.9)

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  expect(
    within(taylorEntry).getByRole('checkbox', { name: 'Show' }),
  ).not.toBeChecked()

  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)
})

it('preserves the existing approximation when an edit calculation fails', async () => {
  const user = userEvent.setup()

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  const taylorEntry = ivpEntry.querySelector<HTMLElement>('.taylor-entry')

  if (!taylorEntry) {
    throw new Error('Taylor approximation entry was not rendered.')
  }

  // Record the original displayed approximation.
  const originalContent = taylorEntry.textContent

  // Make the next Taylor calculation fail.
  mockCalculateTaylorApproximation.mockResolvedValueOnce(null)

  await user.click(
    within(taylorEntry).getByRole('button', { name: 'Edit' }),
  )

  await user.clear(screen.getByLabelText(/Expansion centre/))
  await user.type(screen.getByLabelText(/Expansion centre/), '0.75')

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  // The editor should remain open after failure.
  expect(screen.getByLabelText(/Expansion centre/)).toHaveValue('0.75')

  // The original approximation should remain unchanged.
  expect(taylorEntry.textContent).toBe(originalContent)
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)

  expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(2)
})

it('keeps the plot visible when only a Taylor approximation is visible', async () => {
  const user = userEvent.setup()

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  // The plot should initially be visible.
  expect(screen.getByTestId('solution-plot')).toBeInTheDocument()

  // Hide the numerical solution.
  const yCheckbox = within(ivpEntry).getByRole('checkbox', {
    name: /Show y/,
  })

  await user.click(yCheckbox)

  expect(yCheckbox).not.toBeChecked()

  // The visible Taylor approximation should keep the plot rendered.
  expect(screen.getByTestId('solution-plot')).toBeInTheDocument()

  // Hide the Taylor approximation as well.
  const taylorEntry = ivpEntry.querySelector<HTMLElement>('.taylor-entry')

  if (!taylorEntry) {
    throw new Error('Taylor approximation entry was not rendered.')
  }

  const taylorCheckbox = within(taylorEntry).getByRole('checkbox', {
    name: 'Show',
  })

  await user.click(taylorCheckbox)

  // With no visible curves remaining, the empty-state message should appear.
  expect(screen.queryByTestId('solution-plot')).not.toBeInTheDocument()
  expect(screen.getByText('Add an IVP to generate a graph.')).toBeInTheDocument()
})

it('does not open the IVP editor when the initial warning is cancelled', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  expect(confirmSpy).toHaveBeenCalledTimes(1)

  // The IVP editor should remain closed.
  expect(screen.queryByLabelText(/Step size/)).not.toBeInTheDocument()

  // No recalculation should have occurred.
  expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)

  // The existing approximation should remain untouched.
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)
})

it('preserves Taylor approximations when saving an unchanged IVP', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  // Open the IVP editor.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  // Save without changing any configuration.
  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(2)
  })

  expect(confirmSpy).toHaveBeenCalledTimes(1)
  expect(confirmSpy).not.toHaveBeenCalledWith(
    'Changing this IVP will delete all its Taylor approximations. Continue?',
  )

  // The original Taylor approximation should still be present.
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)
  expect(ivpEntry).toHaveTextContent('x₀ = 0.5')
  expect(ivpEntry).toHaveTextContent('Degree 3')

  expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(1)
})


it('does not show Taylor deletion warnings when an IVP has no approximations', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm')

  render(<App />)

  // Create an IVP without Taylor approximations.
  await user.click(screen.getByRole('button', { name: 'Add IVP' }))
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)
  })

  const ivpEntry = screen
    .getByRole('heading', { name: 'Exponential' })
    .closest<HTMLElement>('.ivp-entry')

  if (!ivpEntry) {
    throw new Error('IVP entry was not rendered.')
  }

  expect(ivpEntry).toHaveTextContent('Taylor Approximations (0)')

  // Open the IVP editor.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  expect(confirmSpy).not.toHaveBeenCalled()

  // Change the step size.
  const stepSizeInput = screen.getByLabelText(/Step size/)
  await user.clear(stepSizeInput)
  await user.type(stepSizeInput, '0.05')

  // Save the changed IVP.
  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(2)
  })

  // Neither editing nor saving should have triggered a warning.
  expect(confirmSpy).not.toHaveBeenCalled()

  // The IVP should remain, with no Taylor approximations.
  expect(ivpEntry).toHaveTextContent('Taylor Approximations (0)')
})

it('preserves Taylor approximations when confirmation to change an IVP is cancelled', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi
    .spyOn(window, 'confirm')
    .mockReturnValueOnce(true)
    .mockReturnValueOnce(false)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  // Open the IVP editor and change its step size.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  const stepSizeInput = screen.getByLabelText(/Step size/)
  await user.clear(stepSizeInput)
  await user.type(stepSizeInput, '0.05')

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  // The user should be asked to confirm deletion of approximations.
  expect(confirmSpy).toHaveBeenCalledTimes(2)

  expect(confirmSpy).toHaveBeenNthCalledWith(
    2,
    'Changing this IVP will delete all its Taylor approximations. Continue?',
  )

  // Cancelling should prevent recalculation and preserve the original data.
  expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(1)
  expect(ivpEntry).toHaveTextContent('x₀ = 0.5')
  expect(ivpEntry).toHaveTextContent('Degree 3')

  // The editor should remain open, allowing the user to reconsider.
  expect(stepSizeInput).toHaveValue('0.05')
})

it('deletes Taylor approximations when an IVP change is confirmed', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi
    .spyOn(window, 'confirm')
    .mockReturnValue(true)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  // Open the IVP editor and change its step size.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  const stepSizeInput = screen.getByLabelText(/Step size/)
  await user.clear(stepSizeInput)
  await user.type(stepSizeInput, '0.05')

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  // Confirm that deletion was requested.
  expect(confirmSpy).toHaveBeenCalledTimes(2)

  expect(confirmSpy).toHaveBeenNthCalledWith(
    2,
    'Changing this IVP will delete all its Taylor approximations. Continue?',
  )

  // Wait for the IVP recalculation.
  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(2)
  })

  // The IVP should remain, but its Taylor approximation should be gone.
  expect(screen.getByText('Exponential')).toBeInTheDocument()
  expect(ivpEntry.querySelectorAll('.taylor-entry')).toHaveLength(0)
  expect(ivpEntry).toHaveTextContent('Taylor Approximations (0)')

  // The Taylor API should not have been called again.
  expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(1)
})

it('preserves the original IVP and Taylor approximations when recalculation fails', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  // Make the next IVP calculation fail.
  mockCalculateIVPEntry.mockResolvedValueOnce(null)

  // Open the IVP editor and change its step size.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Edit IVP' }),
  )

  const stepSizeInput = screen.getByLabelText(/Step size/)
  await user.clear(stepSizeInput)
  await user.type(stepSizeInput, '0.05')

  await user.click(screen.getByRole('button', { name: 'Save Changes' }))

  expect(confirmSpy).toHaveBeenCalledTimes(2)

  expect(confirmSpy).toHaveBeenNthCalledWith(
    2,
    'Changing this IVP will delete all its Taylor approximations. Continue?',
  )

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(2)
  })

  const updatedIVPEntry = screen
    .getByRole('heading', { name: 'Exponential' })
    .closest<HTMLElement>('.ivp-entry')

  // The original IVP and its Taylor approximation should remain.
  expect(updatedIVPEntry).not.toBeNull()
  expect(updatedIVPEntry!.querySelectorAll('.taylor-entry')).toHaveLength(1)
  expect(updatedIVPEntry).toHaveTextContent('Taylor Approximations (1)')
  expect(updatedIVPEntry).toHaveTextContent('x₀ = 0.5')
  expect(updatedIVPEntry).toHaveTextContent('Degree 3')

  // No new Taylor calculation should have occurred.
  expect(mockCalculateTaylorApproximation).toHaveBeenCalledTimes(1)
})

it('preserves an IVP and its Taylor approximations when deletion is cancelled', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Delete IVP' }),
  )

  expect(confirmSpy).toHaveBeenCalled()

  const confirmationMessage = confirmSpy.mock.calls[0][0]

  expect(confirmationMessage).toContain('Taylor')
  expect(confirmationMessage).toContain('approximation')

  // Cancelling should preserve the IVP and its approximation.
  const updatedIVPEntry = screen
    .getByRole('heading', { name: 'Exponential' })
    .closest<HTMLElement>('.ivp-entry')

  expect(updatedIVPEntry).not.toBeNull()
  expect(updatedIVPEntry!.querySelectorAll('.taylor-entry')).toHaveLength(1)
  expect(updatedIVPEntry).toHaveTextContent('Taylor Approximations (1)')
})

it('deletes an IVP and its Taylor approximations when confirmed', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

  render(<App />)

  const ivpEntry = await createIVPAndTaylorApproximation(user)

  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Delete IVP' }),
  )

  expect(confirmSpy).toHaveBeenCalled()

  await waitFor(() => {
    expect(screen.getByText('No IVPs created yet.')).toBeInTheDocument()
  })

  expect(screen.queryByRole('heading', { name: 'Exponential' })).not.toBeInTheDocument()
  expect(document.querySelectorAll('.taylor-entry')).toHaveLength(0)
})

it('can delete an IVP without Taylor approximations', async () => {
  const user = userEvent.setup()
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

  render(<App />)

  // Create an IVP without Taylor approximations.
  await user.click(screen.getByRole('button', { name: 'Add IVP' }))
  await user.click(screen.getByRole('button', { name: 'Calculate' }))

  await waitFor(() => {
    expect(mockCalculateIVPEntry).toHaveBeenCalledTimes(1)
  })

  const ivpEntry = screen
    .getByRole('heading', { name: 'Exponential' })
    .closest<HTMLElement>('.ivp-entry')

  if (!ivpEntry) {
    throw new Error('IVP entry was not rendered.')
  }

  expect(ivpEntry).toHaveTextContent('Taylor Approximations (0)')

  // Delete the IVP.
  await user.click(
    within(ivpEntry).getByRole('button', { name: 'Delete IVP' }),
  )

  expect(confirmSpy).toHaveBeenCalledTimes(1)

  expect(confirmSpy.mock.calls[0][0]).not.toContain('Taylor')

  await waitFor(() => {
    expect(screen.getByText('No IVPs created yet.')).toBeInTheDocument()
  })

  expect(screen.queryByRole('heading', { name: 'Exponential' })).not.toBeInTheDocument()
  expect(document.querySelectorAll('.taylor-entry')).toHaveLength(0)
})