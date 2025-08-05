'use client'

import { useState, memo, useEffect, useCallback, useMemo, useRef } from 'react'

import { createBrowserClient } from '@supabase/ssr'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { StartupWithRatings } from '@/types/startup'
import { StartupDetailDrawer } from '@/components/startup/StartupDetailDrawer'
import { StartupGrid } from '@/components/startup/StartupGrid'
import { useDrawer } from '@/components/DrawerContext'

// Responsive grid configuration hook
function useGridConfig(containerRef: React.RefObject<HTMLDivElement | null>, drawerOpen: boolean) {
  const [columnCount, setColumnCount] = useState(1)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const mediaQuery = window.matchMedia('(max-width: 767px)')

    const updateConfig = () => {
      const mobile = mediaQuery.matches
      setIsMobile(mobile)

      if (!containerRef.current) {
        setColumnCount(1)
        return
      }

      // Account for drawer width on desktop
      const drawerWidth = drawerOpen && !mobile ? 480 : 0
      const minCardWidth = 280
      const maxColumns = 4

      const availableWidth = containerRef.current.offsetWidth - drawerWidth
      const tentativeColumns = Math.max(1, Math.floor(availableWidth / minCardWidth))
      const columns = Math.min(maxColumns, tentativeColumns)

      setColumnCount(columns)
    }

    updateConfig()

    // Observe resize of container and window
    const resizeObserver = new ResizeObserver(updateConfig)
    if (containerRef.current) resizeObserver.observe(containerRef.current)
    window.addEventListener('resize', updateConfig)
    const handleChange = () => updateConfig()

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange)
    } else {
      // Fallback for browsers that support the older API
      mediaQuery.addListener(handleChange)
    }

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateConfig)
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleChange)
      } else {
        mediaQuery.removeListener(handleChange)
      }
    }
  }, [containerRef, drawerOpen])

  return { columnCount, isMobile }
}

interface StartupGridLayoutProps {
  variant: 'dashboard' | 'explore'
  startups: StartupWithRatings[]
  showOwner?: boolean
  emptyStateContext?: 'dashboard-saved' | 'startups' | 'default'
}

export const StartupGridLayout = memo(function StartupGridLayout({ 
  variant, 
  startups, 
  showOwner = true,
  emptyStateContext = 'default'
}: StartupGridLayoutProps) {
  const [user, setUser] = useState<{ id: string } | null>(null)
  const { selectedStartupId, setSelectedStartupId } = useDrawer()
  
  // Ref for measuring container width
  const containerRef = useRef<HTMLDivElement>(null)
  const { columnCount, isMobile } = useGridConfig(containerRef, !!selectedStartupId)
  
  // Track when drawer has been manually closed to prevent rehydration
  const hasClosedDrawerRef = useRef(false)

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
      } catch (error) {
        console.error('Error getting user:', error)
      }
    }
    getUser()
  }, [])

  // Restore scroll position if available
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('gridScroll')
      if (saved) {
        window.scrollTo(0, parseInt(saved, 10))
        sessionStorage.removeItem('gridScroll')
      }
    }
  }, [])

  // Deep linking: Check URL for startupId on initial load (explore variant only)
  const searchParams = useSearchParams()
  const router = useRouter()
  
  useEffect(() => {
    if (variant === 'explore' && !selectedStartupId && !hasClosedDrawerRef.current) {
      const startupIdFromUrl = searchParams.get('startupId')
      if (startupIdFromUrl) {
        // Check if the startup exists in our data
        const startupExists = startups.some(s => s.id === startupIdFromUrl)
        if (startupExists) {
          setSelectedStartupId(startupIdFromUrl)
        } else {
          console.warn('Startup ID in URL not found in data:', startupIdFromUrl)
        }
      }
    }
  }, [variant, searchParams, selectedStartupId, startups, setSelectedStartupId])



  // Deep linking: Sync selectedStartupId to URL (explore variant only)
  useEffect(() => {
    if (variant === 'explore') {
      const currentStartupId = searchParams.get('startupId')
      
      if (selectedStartupId && currentStartupId !== selectedStartupId) {
        // Add or update startupId in URL
        const newSearchParams = new URLSearchParams(searchParams.toString())
        newSearchParams.set('startupId', selectedStartupId)
        router.replace(`?${newSearchParams.toString()}`)
      } else if (!selectedStartupId && currentStartupId) {
        // Remove startupId from URL when drawer is closed
        const newSearchParams = new URLSearchParams(searchParams.toString())
        newSearchParams.delete('startupId')
        router.replace(`?${newSearchParams.toString()}`)
      }
    }
  }, [variant, selectedStartupId, searchParams, router])

  // Get the selected startup
  const selectedStartup = useMemo(() => 
    selectedStartupId ? startups.find(s => s.id === selectedStartupId) : null, 
    [selectedStartupId, startups]
  )

  // Handle startup card click
  const handleStartupClick = useCallback((startupId: string) => {
    if (selectedStartupId === startupId) {
      setSelectedStartupId(null) // Close drawer if clicking same card
    } else {
      setSelectedStartupId(startupId) // Open drawer or switch content
    }
  }, [selectedStartupId, setSelectedStartupId])

  return (
    <div className={variant === 'dashboard' ? 'space-y-4' : 'space-y-8'}>
      {/* Header - Only show for explore variant */}
      {variant === 'explore' && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Startups</h1>
            <p className="mt-1 text-slate-600">
              Discover and explore early-stage startups
            </p>
          </div>
          <Link href="/startups/new">
            <Button className="flex items-center gap-2 whitespace-nowrap">
              <Plus className="h-4 w-4 flex-shrink-0" />
              <span className="hidden truncate sm:inline">Add Startup</span>
            </Button>
          </Link>
        </div>
      )}

      {/* Main Content with Unified Side-by-Side Layout */}
      <div className="flex w-full rounded-xl border border-border bg-card shadow-sm p-4 md:p-6">
        {/* Grid Area */}
        <div ref={containerRef} className="transition-all duration-300 flex-1">
          {/* Startups Grid */}
          <StartupGrid
            startups={startups}
            showOwner={showOwner}
            onSelectStartup={!isMobile ? handleStartupClick : undefined}
            selectedStartupId={selectedStartupId}
            emptyStateContext={emptyStateContext}
            columnCount={columnCount}
            isMobile={isMobile}
          />
        </div>

        {/* Drawer Area (desktop only) */}
        {selectedStartupId && selectedStartup && (
          <div className="hidden md:block w-[480px] shrink-0 bg-white">
            <StartupDetailDrawer
              startupId={selectedStartupId}
              startup={selectedStartup}
              canViewSensitiveData={selectedStartup.visibility === 'public' || selectedStartup.user_id === user?.id}
              onClose={() => {
                setSelectedStartupId(null)
                hasClosedDrawerRef.current = true
              }}
            />
          </div>
        )}
      </div>

      {/* Mobile Drawer Overlay */}
      {selectedStartupId && selectedStartup && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-30" onClick={() => setSelectedStartupId(null)} />
          <div className="absolute inset-0 bg-white">
            <StartupDetailDrawer
              startupId={selectedStartupId}
              startup={selectedStartup}
              canViewSensitiveData={selectedStartup.visibility === 'public' || selectedStartup.user_id === user?.id}
              onClose={() => {
                setSelectedStartupId(null)
                hasClosedDrawerRef.current = true
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
})
