'use client'

import { memo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus } from 'lucide-react'
import { getDisplayName } from '@/lib/profile'
import { StartupWithRatings } from '@/types/startup'
import { UserProfile } from '@/lib/profile'
import { ExploreGridClient } from '@/components/startup/ExploreGridClient'
import StartupListControls, { SortConfig } from '@/components/startup-list/StartupListControls'

interface DashboardClientProps {
  userProfile: UserProfile | null
  startups: StartupWithRatings[]
  savedStartups: StartupWithRatings[]
}

export const DashboardClient = memo(function DashboardClient({ 
  userProfile, 
  startups, 
  savedStartups,
}: DashboardClientProps) {
  const allTags = Array.from(new Set(startups.flatMap(s => s.tags ?? [])));

  const router = useRouter()
  const searchParams = useSearchParams()
  const isSaved = searchParams.get('saved') === 'true'
  const defaultTab = isSaved ? 'saved' : 'my-startups'



  const defaultFilters = {
    status: [], // Show ALL startups regardless of status
    tags: [],
    rating: { min: 0, max: 5 },
  };

  const defaultSort: SortConfig[] = [
    { key: 'created_at', direction: 'asc' },
    { key: 'name', direction: 'asc' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {getDisplayName(userProfile)}
          </p>
        </div>
        <Button 
          onClick={() => router.push('/startups/new')}
          className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 flex-shrink-0" />
          <span className="truncate hidden sm:inline">Add Startup</span>
        </Button>
      </div>

      {/* Main Content */}
      <Tabs defaultValue={defaultTab} className="space-y-6">
        <TabsList>
          <TabsTrigger
              value="my-startups"
              onClick={() => router.replace('/dashboard')}
            >
              My Startups
            </TabsTrigger>
          <TabsTrigger
              value="saved"
              onClick={() => router.replace('/dashboard?saved=true')}
            >
              Saved
            </TabsTrigger>
        </TabsList>

        <TabsContent value="my-startups" className="space-y-6">
          <StartupListControls
            startups={startups}
            defaultFilters={defaultFilters}
            defaultSort={defaultSort}
            allTags={allTags}
          >
            {(filteredStartups) => (
              <ExploreGridClient
                variant="dashboard"
                startups={filteredStartups}
                showOwner={false}
              />
            )}
          </StartupListControls>
        </TabsContent>

        <TabsContent value="saved" className="space-y-6">
          <StartupListControls
            startups={savedStartups}
            defaultFilters={defaultFilters}
            defaultSort={defaultSort}
            allTags={allTags}
          >
            {(filteredStartups) => (
              <ExploreGridClient
                variant="dashboard"
                startups={filteredStartups}
                showOwner={true}
                emptyStateContext="dashboard-saved"
              />
            )}
          </StartupListControls>
        </TabsContent>
      </Tabs>
    </div>
  )
})
