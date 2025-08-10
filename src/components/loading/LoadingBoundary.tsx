import React from 'react'
import { useSmartLoader } from './a11y'

interface LoadingBoundaryProps {
  isLoading: boolean
  fallback: React.ReactNode
  children: React.ReactNode
}

export function LoadingBoundary({ isLoading, fallback, children }: LoadingBoundaryProps) {
  const showFallback = useSmartLoader(isLoading)

  return <div aria-busy={isLoading}>{showFallback ? fallback : children}</div>
}
