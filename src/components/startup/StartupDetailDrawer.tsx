'use client'

import React, { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { StartupWithRatings } from '@/types/startup'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { X, ArrowUpRightFromSquare, ArrowLeft } from 'lucide-react'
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
      aria-labelledby="drawer-title"
    >
      {/* Header */}
      <div className="bg-white p-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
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
            
            {startup.logo_url && (
              <div className="h-10 w-10 overflow-hidden rounded-lg bg-gray-100">
                <Image
                  src={startup.logo_url}
                  alt={startup.name ? `${startup.name} logo` : 'Startup logo'}
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 id="drawer-title" className="text-lg font-semibold text-slate-900 truncate">
                {startup.name}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={startup.visibility === 'public' ? 'default' : 'secondary'} className="text-xs">
                  {startup.visibility === 'public' ? 'Public' : startup.visibility === 'invite-only' ? 'Invite Only' : 'Private'}
                </Badge>
                {startup.tags?.slice(0, 3).map(tag => (
                  <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                ))}
                {startup.tags && startup.tags.length > 3 && (
                  <Badge className="text-xs border">
                    +{startup.tags.length - 3} more
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              onClick={handleOpenFullPage} 
              variant="ghost" 
              size="sm"
              className="h-8 w-8 p-0"
              aria-label="Open full page"
            >
              <ArrowUpRightFromSquare className="h-4 w-4" />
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
          </div>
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