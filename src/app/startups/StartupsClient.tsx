'use client'

import { StartupWithRatings } from '@/types/startup'
import StartupListControls, { SortConfig, FilterValues } from '@/components/startup-list/StartupListControls'
import { ExploreGridClient } from '@/components/startup/ExploreGridClient'

interface StartupsClientProps {
  startups: StartupWithRatings[]
  urlFilters?: FilterValues
  urlSort?: SortConfig[]
  urlSearchTerm?: string
}

export function StartupsClient({ 
  startups, 
  urlFilters, 
  urlSort, 
  urlSearchTerm 
}: StartupsClientProps) {
  // Default filters and sort when no URL parameters are present
  const baseDefaultFilters = {
    status: [
      'Discovery',
      'Active',
      'Back-burner',
      'Exited',
      null,
    ],
    tags: [],
    rating: { min: 0, max: 5 },
  };

  const baseDefaultSort: SortConfig[] = [
    { key: 'status_number', direction: 'asc' },
    { key: 'avg_rating', direction: 'desc' },
  ];

  // Use URL parameters if available, otherwise use base defaults
  const defaultFilters = urlFilters && (
    urlFilters.status?.length || 
    urlFilters.tags?.length || 
    urlFilters.rating?.min !== 0 || 
    urlFilters.rating?.max !== 5
  ) ? urlFilters : baseDefaultFilters;

  const defaultSort = (urlSort && urlSort.length > 0) ? urlSort : baseDefaultSort;
  const defaultSearchTerm = urlSearchTerm || "";

  const allTags = Array.from(new Set(startups.flatMap(s => s.tags ?? [])));
  
  return (
    <StartupListControls
      startups={startups}
      defaultFilters={defaultFilters}
      defaultSort={defaultSort}
      defaultSearchTerm={defaultSearchTerm}
      allTags={allTags}
    >
      {(filteredStartups) => (
        <ExploreGridClient
          variant="explore"
          startups={filteredStartups}
          showOwner={true}
        />
      )}
    </StartupListControls>
  )
}
