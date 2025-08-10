import { render, screen } from '@testing-library/react'
import { Navigation } from './Navigation'
import { UserProfile } from '@/lib/profile'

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
      signOut: jest.fn(() => Promise.resolve({ error: null })),
    },
  })),
}))

// Mock logger
jest.mock('@/lib/logger', () => ({
  logger: {
    debug: jest.fn(),
    error: jest.fn(),
  },
}))

// Mock getDisplayName function
jest.mock('@/lib/profile', () => ({
  ...jest.requireActual('@/lib/profile'),
  getDisplayName: jest.fn((profile, email) => {
    if (profile?.name) return profile.name
    if (email) return email.split('@')[0]
    return 'User'
  }),
}))

const mockUser = {
  id: 'user-123',
  email: 'test@example.com',
}

const mockUserProfile: UserProfile = {
  id: 'profile-123',
  name: 'Test User',
  profile_pic_url: null,
  created_at: '2024-01-01T00:00:00Z',
}

describe('Navigation', () => {
  it('renders StartIn logo and brand', () => {
    render(<Navigation user={mockUser} userProfile={mockUserProfile} />)
    
    expect(screen.getByText('StartIn')).toBeInTheDocument()
    expect(screen.getByText('Sn')).toBeInTheDocument()
  })

  it('displays user information correctly', () => {
    render(<Navigation user={mockUser} userProfile={mockUserProfile} />)
    
    expect(screen.getByText('TU')).toBeInTheDocument() // Avatar fallback
  })

  it('shows notification count when notifications exist', () => {
    render(<Navigation user={mockUser} userProfile={mockUserProfile} />)
    
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('renders theme toggle button', () => {
    render(<Navigation user={mockUser} userProfile={mockUserProfile} />)
    
    // Theme toggle should be present (though we can't easily test its exact content)
    expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument()
  })

  it('renders user menu dropdown', () => {
    render(<Navigation user={mockUser} userProfile={mockUserProfile} />)
    
    expect(screen.getByText('TU')).toBeInTheDocument()
  })

  it('renders without user when user is null', () => {
    render(<Navigation user={null} userProfile={null} />)
    
    expect(screen.getByText('StartIn')).toBeInTheDocument()
    // Should still render but without user-specific content
  })
})
