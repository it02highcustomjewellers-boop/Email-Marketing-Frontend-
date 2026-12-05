import { render, screen } from '@testing-library/react'
import { vi, test, expect } from 'vitest'
import LeadFormPage from './LeadFormPage'

vi.mock('../../lib/api', () => ({ apiRequest: vi.fn().mockResolvedValue({ schema: { categories: [] } }) }))

test('renders the lead form master page', async () => {
  render(<LeadFormPage onNavigate={vi.fn()} />)
  expect(await screen.findAllByText(/lead form/i)).not.toHaveLength(0)
})
