import { render, screen } from '@testing-library/react'
import { Button } from './button'

describe('Button', () => {
  test('renders button with text', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByText(/click me/i)).toBeInTheDocument()
  })

  test('renders button with variant styles', () => {
    render(<Button variant="outline">Delete</Button>)
    const button = screen.getByText(/delete/i)
    expect(button).toBeInTheDocument()
  })

  test('renders button with different sizes', () => {
    render(<Button size="lg">Large Button</Button>)
    const button = screen.getByText(/large button/i)
    expect(button).toBeInTheDocument()
  })
})
