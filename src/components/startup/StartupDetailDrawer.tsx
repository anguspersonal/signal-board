'use client'

import React, { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { StartupWithRatings } from '@/types/startup'
import { Button } from '@/components/ui/button'
import { X, ArrowUpRightFromSquare, ArrowLeft, Maximize2 } from 'lucide-react'
import { StartupDetailContent } from './StartupDetailContent'

interface StartupDetailDrawerProps {
  startupId: string
  startup: StartupWithRatings
  canViewSensitiveData: boolean
  onClose: () => void
}

export function StartupDetailDrawer({ 
  startupId,
  startup, 
  canViewSensitiveData,
  onClose
}: StartupDetailDrawerProps) {
  const router = useRouter()

  // Debug logging
  // console.log('StartupDetailDrawer - startupId:', startupId)
  // console.log('StartupDetailDrawer - startup:', startup)
  // console.log('StartupDetailDrawer - canViewSensitiveData:', canViewSensitiveData)

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const handleOpenFullPage = () => {
    router.push(`/startups/${startupId}`)
  }

  return (
    <div 
      className="h-full w-full bg-white flex flex-col"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
    >
      {/* Header */}
      <div className="bg-white p-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Mobile Back Button */}
          <Button 
            onClick={onClose} 
            variant="ghost" 
            size="sm"
            className="md:hidden h-8 w-8 p-0"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          
          {/* Desktop Close Button */}
          <Button 
            onClick={onClose} 
            variant="ghost" 
            size="sm"
            className="hidden md:flex h-8 w-8 p-0"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </Button>
          
          <Button 
            onClick={handleOpenFullPage} 
            variant="ghost" 
            size="sm"
            className="h-8 w-8 p-0"
            aria-label="Open full page"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content - scrollable area */}
      <div className="flex-1 overflow-auto px-4 py-6">
        <StartupDetailContent 
          startup={startup} 
          canViewSensitiveData={canViewSensitiveData} 
        />
      </div>
    </div>
  )
} 