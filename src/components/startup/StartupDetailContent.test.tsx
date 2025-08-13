import React, { type ReactElement } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { StartupDetailContent } from './StartupDetailContent'
import { StartupWithRatings } from '@/types/startup'

// Mock next/dynamic to immediately render the loading fallback
jest.mock('next/dynamic', () => (
  _fn: () => Promise<unknown>,
  options: { loading?: () => ReactElement }
) => {
  const Component = () => (options && options.loading ? options.loading() : null)
  Component.displayName = 'DynamicComponent'
  return Component
})

// Mock modules that rely on ESM or heavy implementations
jest.mock('react-markdown', () => {
  const MockMarkdown = () => <div />
  MockMarkdown.displayName = 'MockReactMarkdown'
  return MockMarkdown
})

// Mock Supabase client to provide an authenticated user
  jest.mock('@supabase/ssr', () => ({
    createBrowserClient: jest.fn(() => ({
      auth: {
        getUser: jest.fn(() => ({ data: { user: { id: 'user-123' } } })),
      },
    })),
  }))

describe('StartupDetailContent', () => {
  it('shows loading fallbacks for dynamic components', async () => {
    const mockStartup: StartupWithRatings = {
      id: 'test-1',
      user_id: 'user-123',
      name: 'Test Startup',
      description: 'Test description',
      visibility: 'public',
      created_at: '2024-01-01T00:00:00Z',
      creator_name: 'Test Creator',
      user_ratings: [],
      tags: [],
      avg_rating: 0,
    }

    render(
      <StartupDetailContent startup={mockStartup} canViewSensitiveData={true} />
    )

    // Comment thread should display its loading fallback immediately
    expect(screen.getByText('Loading comments...')).toBeInTheDocument()

    // Wait for Rate button to appear (user has loaded) and click it to show the rating form
    const rateButton = await screen.findByRole('button', { name: /rate/i })
    fireEvent.click(rateButton)

    // Rating form should display its loading fallback while loading
    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })
})
