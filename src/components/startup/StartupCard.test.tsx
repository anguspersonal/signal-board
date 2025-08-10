import { render, screen } from '@testing-library/react'
import { StartupCard } from './StartupCard'
import { StartupWithRatings } from '@/types/startup'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}))

// Mock Supabase client
jest.mock('@supabase/ssr', () => ({
  createBrowserClient: jest.fn(() => ({
    auth: {
      getUser: jest.fn(() => Promise.resolve({ data: { user: null } })),
    },
  })),
}))

// Mock DrawerContext
jest.mock('@/components/DrawerContext', () => ({
  useDrawer: () => ({
    selectedStartupId: null,
    setSelectedStartupId: jest.fn(),
  }),
}))

// Mock useMediaQuery hook
jest.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: () => true, // Default to desktop
}))

const mockStartup: StartupWithRatings = {
  id: 'test-123',
  name: 'Test Startup',
  description: 'A test startup for testing',
  website_url: 'https://teststartup.com',
  logo_url: undefined, // Changed from null to undefined
  status: 'active',
  user_id: 'user-123',
  created_at: '2024-01-01T00:00:00Z',
  visibility: 'public',
  one_liner: 'Test one liner',
  creator_name: 'Test User',
  user_ratings: [],
  avg_rating: 0, // Add this field to prevent undefined rating errors
  users: {
    name: 'Test User',
    email: 'test@example.com',
  },
}

describe('StartupCard', () => {
  it('renders startup information correctly', () => {
    render(<StartupCard startup={mockStartup} />)
    
    expect(screen.getByText('Test Startup')).toBeInTheDocument()
    expect(screen.getByText('A test startup for testing')).toBeInTheDocument()
    expect(screen.getByText('T')).toBeInTheDocument() // Initial letter fallback
  })

  it('shows owner information when showOwner is true', () => {
    render(<StartupCard startup={mockStartup} showOwner={true} />)
    
    expect(screen.getByText('TU')).toBeInTheDocument() // Avatar fallback
    expect(screen.getByText('Test User')).toBeInTheDocument()
  })

  it('renders without owner information when showOwner is false', () => {
    render(<StartupCard startup={mockStartup} showOwner={false} />)
    
    expect(screen.queryByText('Test User')).not.toBeInTheDocument()
  })

  it('displays correct status badge', () => {
    render(<StartupCard startup={mockStartup} />)
    
    expect(screen.getByText('active')).toBeInTheDocument()
  })

  it('renders more options button', () => {
    render(<StartupCard startup={mockStartup} />)
    
    expect(screen.getByLabelText('More options')).toBeInTheDocument()
  })
})
