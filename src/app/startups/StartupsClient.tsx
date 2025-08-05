'use client'

import { StartupWithRatings } from '@/types/startup'
import StartupListControls, { SortConfig } from '@/components/startup-list/StartupListControls'
import { StartupGridLayout } from '@/components/startup/StartupGridLayout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface StartupsClientProps {
  startups: StartupWithRatings[]
  urlSearchTerm?: string
}

export function StartupsClient({ 
  startups, 
  urlSearchTerm 
}: StartupsClientProps) {
  // Preset view configurations
  const allStartupsFilters = {
    status: [], // Show ALL startups regardless of status
    tags: [],
    rating: { min: 0, max: 5 },
  };

  const activeOnlyFilters = {
    status: ['Active'],
    tags: [],
    rating: { min: 0, max: 5 },
  };

  const highlyRatedFilters = {
    status: [
      'Discovery',
      'Active',
      'Back-burner',
      'Exited',
      null,
    ],
    tags: [],
    rating: { min: 4, max: 5 },
  };

  const baseDefaultSort: SortConfig[] = [
    { key: 'status_number', direction: 'asc' },
    { key: 'avg_rating', direction: 'desc' },
  ];

  // For the "All Startups" tab we always start from a clean slate.
  // Any filters present in the URL are ignored so switching back
  // to this tab restores the un-filtered view.
  const defaultFilters = allStartupsFilters;

  const defaultSearchTerm = urlSearchTerm || "";

  const allTags = Array.from(new Set(startups.flatMap(s => s.tags ?? [])));
  
  return (
    <div className="space-y-6">
      <Tabs defaultValue="all-startups" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all-startups">All Startups</TabsTrigger>
          <TabsTrigger value="active-only">Active Only</TabsTrigger>
          <TabsTrigger value="highly-rated">Highly Rated</TabsTrigger>
        </TabsList>

        <TabsContent value="all-startups" className="space-y-6">
          <StartupListControls
            key="all-startups"
            startups={startups}
            defaultFilters={defaultFilters}
            defaultSort={baseDefaultSort}
            defaultSearchTerm={defaultSearchTerm}
            allTags={allTags}
            viewType="default"
          >
            {(filteredStartups) => (
              <StartupGridLayout
                variant="explore"
                startups={filteredStartups}
                showOwner={true}
                emptyStateContext="startups"
              />
            )}
          </StartupListControls>
        </TabsContent>

        <TabsContent value="active-only" className="space-y-6">
          <StartupListControls
            key="active-only"
            startups={startups}
            defaultFilters={activeOnlyFilters}
            defaultSort={baseDefaultSort}
            allTags={allTags}
            viewType="active"
          >
            {(filteredStartups) => (
              <StartupGridLayout
                variant="explore"
                startups={filteredStartups}
                showOwner={true}
                emptyStateContext="startups"
              />
            )}
          </StartupListControls>
        </TabsContent>

        <TabsContent value="highly-rated" className="space-y-6">
          <StartupListControls
            key="highly-rated"
            startups={startups}
            defaultFilters={highlyRatedFilters}
            defaultSort={baseDefaultSort}
            allTags={allTags}
            viewType="highly-rated"
          >
            {(filteredStartups) => (
              <StartupGridLayout
                variant="explore"
                startups={filteredStartups}
                showOwner={true}
                emptyStateContext="startups"
              />
            )}
          </StartupListControls>
        </TabsContent>
      </Tabs>
    </div>
  );
}
