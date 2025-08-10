'use client'

import { useState, useEffect, memo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { ImageWithSkeleton } from '@/components/loading/ImageWithSkeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { 
  MoreHorizontal, 
  Bookmark, 
  Share2,
  Edit,
  Trash2,
  Maximize2,
  ExternalLink
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StartupWithRatings } from '@/types/startup'
import { toggleStartupEngagementClient } from '@/lib/startups-client'
import { DeleteStartupDialog } from './DeleteStartupDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { getRatingColor, formatRating, cn, capitalizeFirstLetter } from '@/lib/utils'
import { useDrawer } from '@/components/DrawerContext'

interface StartupCardProps {
  startup: StartupWithRatings
  showOwner?: boolean
  onClick?: (id: string) => void
  selected?: boolean
}

export const StartupCard = memo(function StartupCard({ startup, showOwner = false, onClick, selected }: StartupCardProps) {
  const router = useRouter()
  const { selectedStartupId, setSelectedStartupId } = useDrawer()
  const [user, setUser] = useState<{ id: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [localStartup, setLocalStartup] = useState(startup)
  const [isDeleted, setIsDeleted] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showUnsaveDialog, setShowUnsaveDialog] = useState(false)
  const isDesktop = useMediaQuery('(min-width: 768px)')

  // Get the authenticated user
  useEffect(() => {
    const getUser = async () => {
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
        const { data: { user } } = await supabase.auth.getUser()
        setUser(user)
      } catch {
        // console.error('Error getting user:', error)
      }
    }
    getUser()
  }, []) // Empty dependency array - this effect should only run once on mount

  const isOwner = localStartup.user_id === user?.id

  const executeToggle = useCallback(async () => {
    setLoading(true);
    try {
      const success = await toggleStartupEngagementClient(localStartup.id, 'saved');
      if (success) {
        setLocalStartup(prev => ({ ...prev, saved: !prev.saved }));
        // Card will hide itself due to !localStartup.saved check above
      }
    } catch (error) {
      console.error('Error toggling save:', error);
    } finally {
      setLoading(false);
      setShowUnsaveDialog(false);
    }
  }, [localStartup.id]);

  const handleSaveToggle = useCallback(async () => {
    if (!user) return;

    const isSavedView = typeof window !== 'undefined' &&
      window.location.pathname === '/dashboard' &&
      new URLSearchParams(window.location.search).get('saved') === 'true';

    // If attempting to unsave while in the Saved view, confirm first
    if (localStartup.saved && isSavedView) {
      setShowUnsaveDialog(true);
      return;
    }

    await executeToggle();
  }, [user, localStartup.saved, executeToggle]);

  const handleDeleteClick = useCallback(() => {
    if (!user || !isOwner) return
    setShowDeleteDialog(true)
  }, [user, isOwner])

  const handleDeleteSuccess = () => {
    // Optimistic update: hide this card immediately
    setIsDeleted(true)
    
    // If this startup is currently selected in the drawer, close it
    if (selectedStartupId === startup.id) {
      setSelectedStartupId(null)
      
      // Clean up URL if it contains this startup ID
      const currentUrl = new URL(window.location.href)
      if (currentUrl.searchParams.get('startupId') === startup.id) {
        currentUrl.searchParams.delete('startupId')
        window.history.replaceState({}, '', currentUrl.toString())
      }
    }
    
    // If user is on the dedicated startup detail page, redirect to startups list
    if (window.location.pathname === `/startups/${startup.id}`) {
      router.push('/startups')
    }
  }

  const handleCardClick = useCallback(() => {
    // console.log('StartupCard - handleCardClick called for startup:', startup.id)
   // console.log('StartupCard - onClick function exists:', !!onClick)
    
    if (onClick) {
      // console.log('StartupCard - calling onClick with startup.id:', startup.id)
      onClick(startup.id)
    } else if (isDesktop) {
      // Open drawer on desktop if no onClick provided
      setSelectedStartupId(startup.id)
    } else {
      // Navigate to detail page on mobile and store scroll position
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('gridScroll', window.scrollY.toString())
      }
      router.push(`/startups/${startup.id}`)
    }
  }, [onClick, startup.id, isDesktop, router, setSelectedStartupId])

  // When viewing the Saved tab, hide cards that have just been unsaved.
  const isSavedView = typeof window !== 'undefined' &&
    window.location.pathname === '/dashboard' &&
    new URLSearchParams(window.location.search).get('saved') === 'true';

  if (isSavedView && !localStartup.saved) {
    return null;
  }

  // Hide card if it has been deleted
  if (isDeleted) {
    return null;
  }

  // Helper function to render stars inline
  const renderStars = (rating?: number) => {
    if (!rating || rating === 0) return null
    
    const filledStars = Math.round(rating)
    const stars = []
    
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= filledStars
      const colorClass = isFilled ? getRatingColor(rating) : 'text-slate-300'
      stars.push(
        <span key={i} className={`inline-block ${colorClass}`}>
          ★
        </span>
      )
    }
    
    return stars
  }

  return (
    <>
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 w-full hover:shadow-lg hover:bg-muted/10 flex flex-col",
        {
          "ring-2 ring-blue-600": selected
        }
      )}
      onClick={handleCardClick}
    >
      <CardHeader className="pb-3">
        <div className="flex gap-3 items-start">
          {/* Logo/Icon - Fixed width but responsive */}
          <div className="flex-shrink-0">
            {startup.logo_url ? (
              <ImageWithSkeleton 
                src={startup.logo_url} 
                alt={startup.name || 'Startup'}
                width={48}
                height={48}
                className="h-10 object-cover rounded-lg sm:h-12 sm:w-12 w-10"
                sizes="(max-width: 640px) 40px, 48px"
                loading="lazy"
                placeholder="blur"
                blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
              />
            ) : (
              <div className="bg-gradient-to-br flex from-blue-500 h-10 items-center justify-center rounded-lg sm:h-12 sm:w-12 to-purple-600 w-10">
                <span className="font-bold sm:text-lg text-sm text-white">
                  {(startup.name || 'S').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
          
          {/* Title and Owner Info - Flexible width with proper truncation */}
          <div className="flex flex-1 flex-col min-w-0">
            <div className="flex gap-2 items-start justify-between">
              <CardTitle className="leading-tight text-base truncate sm:text-lg">
                {startup.name || 'Unnamed Startup'}
              </CardTitle>
              
              {/* Dropdown Menu - Fixed position, won't overflow */}
              <div className="flex-shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="aria-label flex-shrink-0 h-8 p-0 w-8" 
                      aria-label="More options"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {/* Actions for All Users */}
                    <DropdownMenuItem onClick={(e) => {
                      e.stopPropagation()
                      router.push(`/startups/${startup.id}`)
                    }}>
                      <Maximize2 className="mr-2 h-4 w-4" />
                      View Details
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Share2 className="mr-2 h-4 w-4" />
                      Share
                    </DropdownMenuItem>
                    
                    {/* Owner-Only Actions */}
                    {isOwner && (
                      <>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/startups/${startup.id}/edit`)
                        }}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleDeleteClick} className="text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </>
                    )}
                    
                    {/* Non-Owner Only Actions */}
                    {!isOwner && (
                      <DropdownMenuItem onClick={handleSaveToggle} disabled={loading}>
                        <Bookmark className={`mr-2 h-4 w-4 ${localStartup.saved ? 'fill-current text-blue-600' : 'text-slate-400'}`} />
                        {localStartup.saved ? 'Unsave' : 'Save'}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            
            {showOwner && startup.users && (
              <div className="flex gap-2 items-center mt-1">
                <Avatar className="flex-shrink-0 h-4 w-4">
                  <AvatarFallback className="text-xs">
                    {startup.users.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <span className="text-slate-500 text-xs truncate">{startup.users.name}</span>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between">
        {/* Main content section */}
        <div className="space-y-4">
          {/* Summary - Close to title for clarity */}
          <p className="line-clamp-2 text-sm text-slate-600">
            {startup.summary || startup.description || 'No summary provided'}
          </p>

          {/* Status */}
          {startup.status && (
            <div className="flex gap-2 items-center">
              <StatusBadge status={startup.status} />
            </div>
          )}

          {startup.website_url && (
            <a
              href={startup.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="aria-label flex items-center hover:text-blue-700 text-blue-600 text-xs"
              aria-label={`Visit ${startup.name} website`}
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink className="flex-shrink-0 mr-1 h-3 w-3" />
              <span className="truncate">Visit Website</span>
            </a>
          )}

          {/* Rating Display  */}
          <div id="rating-display" className="flex gap-2 items-start min-w-0">
            <div id="rating-value" className="flex gap-1 items-center flex-shrink-0">
              <span id="rating-value-text" className={`font-medium text-sm ${startup.avg_rating === 0 ? 'text-slate-400' : startup.avg_rating && startup.avg_rating > 0 ? getRatingColor(startup.avg_rating) : 'text-slate-400'}`}>
                {formatRating(startup.avg_rating)}
              </span>
                  <div id="rating-value-stars" className="flex gap-0.5 items-center">
                    {renderStars(startup.avg_rating)}
                  </div>
            </div>
            <span id="rating-count" className="text-slate-500 text-xs truncate">
              {startup.user_ratings?.length > 1 ? startup.user_ratings?.length + ' ratings' : (startup.user_ratings?.length === 1 ? startup.user_ratings?.length + ' rating' : "")}
            </span>
          </div>
          
          {/* Tags and Bookmark Row */}
          <div className="flex justify-between items-center">
            {/* Tags */}
            <div className="flex flex-wrap gap-1">
              {startup.tags && startup.tags.length > 0 && (
                <>
                  {startup.tags.slice(0, 3).map(tag => (
                    <Badge key={tag} variant="outline" className="text-xs text-muted-foreground border-muted px-2 py-0.5">
                      {capitalizeFirstLetter(tag)}
                    </Badge>
                  ))}
                  {startup.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs text-muted-foreground border-muted px-2 py-0.5">
                      +{startup.tags.length - 3} more
                    </Badge>
                  )}
                </>
              )}
            </div>

            {/* Bookmark Button - Bottom Right */}
            {!isOwner && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleSaveToggle()
                }}
                disabled={loading}
                className="aria-label h-8 p-0 w-8"
                aria-label={localStartup.saved ? 'Unsave startup' : 'Save startup'}
              >
                <Bookmark className={`h-4 w-4 ${localStartup.saved ? 'fill-current text-blue-600' : 'text-slate-400'}`} />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>

    <DeleteStartupDialog
      open={showDeleteDialog}
      onOpenChange={setShowDeleteDialog}
      startupId={startup.id}
      startupName={startup.name}
      onSuccess={handleDeleteSuccess}
    />

    {/* Confirm Unsave Dialog */}
    <AlertDialog open={showUnsaveDialog} onOpenChange={setShowUnsaveDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove Bookmark</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to remove this startup from your saved list?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={executeToggle} disabled={loading}>
            {loading ? 'Updating...' : 'Remove'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
  )
})