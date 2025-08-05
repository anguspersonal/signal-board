'use client'

import { memo } from 'react'
import { StartupCard } from './StartupCard'
import { StartupWithRatings } from '@/types/startup'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface StartupGridProps {
  startups: StartupWithRatings[]
  showOwner?: boolean
  onSelectStartup?: (id: string) => void
  className?: string
  selectedStartupId?: string | null
  emptyStateContext?: 'dashboard-saved' | 'startups' | 'default'
}

export const StartupGrid = memo(function StartupGrid({ 
  startups, 
  showOwner = false, 
  onSelectStartup,
  className,
  selectedStartupId,
  emptyStateContext = 'default'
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
        <p className="mb-4 text-gray-400">
          <div className="flex flex-col items-center">
            <p className="mb-4">Add a startup to the platform!</p>
            <Link href="/startups/new" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md">
              Add Startup
            </Link>
          </div>
        </p>
      </div>
    )
  }

  return (
    <div 
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3 transition-all duration-300 px-4",
        className
      )}
    >
      {startups.map((startup) => {
        return (
          <StartupCard 
            key={startup.id}
            startup={startup} 
            showOwner={showOwner}
            onClick={(id) => {
              // console.log('StartupGrid - StartupCard onClick called with id:', id)
              onSelectStartup?.(id)
            }}
            selected={startup.id === selectedStartupId}
          />
        )
      })}
    </div>
  )
}) 