'use client'

import { memo } from 'react'
import { StartupCard } from './StartupCard'
import { StartupWithRatings } from '@/types/startup'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { LoadingBoundary } from '../loading/LoadingBoundary'
import { StartupGridSkeleton } from './skeletons'

interface StartupGridProps {
  startups: StartupWithRatings[]
  isLoading?: boolean
  showOwner?: boolean
  onSelectStartup?: (id: string) => void
  className?: string
  selectedStartupId?: string | null
  emptyStateContext?: 'dashboard-saved' | 'startups' | 'default'
  columnCount?: number
  isMobile?: boolean
}

export const StartupGrid = memo(function StartupGrid({ 
  startups, 
  showOwner = false, 
  onSelectStartup,
  className,
  selectedStartupId,
  emptyStateContext = 'default',
  columnCount = 1,
  isMobile = false,
  isLoading = false
}: StartupGridProps) {
  // Debug logging
  // console.log('StartupGrid - onSelectStartup function exists:', !!onSelectStartup)
  // console.log('StartupGrid - selectedStartupId:', selectedStartupId)
  // console.log('StartupGrid - startups count:', startups.length)

  if (startups.length === 0) {
    // Different empty state messages based on context
    if (emptyStateContext === 'dashboard-saved') {
      return (
        <div className="py-12 text-center">
          <div className="mb-2 text-lg text-gray-500">No saved startups found</div>
          <p className="mb-4 text-gray-400">
            <div className="flex flex-col items-center">
              <p className="mb-4">Explore existing startups to bookmark them!</p>
              <Link href="/startups" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md">
                Explore Startups
              </Link>
            </div>
          </p>
        </div>
      )
    }

    // Default case (startups page or other contexts)
    return (
      <div className="py-12 text-center">
        <div className="mb-2 text-lg text-gray-500">No startups found</div>
          <div className="flex flex-col items-center">
            <p className="mb-4">Add a startup to the platform!</p>
            <Link href="/startups/new" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md">
              Add Startup
            </Link>
          </div>
      </div>
    )
  }

  return (
    <LoadingBoundary
      isLoading={isLoading}
      fallback={<StartupGridSkeleton />}
    >
      <div
        style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
        className={cn(
          "grid gap-4 transition-all duration-300",
          isMobile ? "px-0" : "px-4 md:px-6",
          className
        )}
      >
        {startups.map((startup) => {
          return (
            <StartupCard
              key={startup.id}
              startup={startup}
              showOwner={showOwner}
              onClick={!isMobile ? (id) => {
                onSelectStartup?.(id)
              } : undefined}
              selected={startup.id === selectedStartupId}
            />
          )
        })}
      </div>
    </LoadingBoundary>
  )
})