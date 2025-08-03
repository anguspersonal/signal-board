'use client'

import { StartupWithRatings } from '@/types/startup'
import StartupListControls, { SortConfig } from '@/components/startup-list/StartupListControls'
import { ExploreGridClient } from '@/components/startup/ExploreGridClient'

interface StartupsClientProps {
  startups: StartupWithRatings[]
}

export function StartupsClient({ startups }: StartupsClientProps) {
  const defaultFilters = {
    status: [
      'Discovery',
      'Active',
      'Back-burner',
      'Exited',
      null,
    ],
    tags: [],
    rating: { min: 1, max: 5 },
  };

  const defaultSort: SortConfig[] = [
    { key: 'status_number', direction: 'asc' },
    { key: 'avg_rating', direction: 'desc' },
  ];

  const allTags = Array.from(new Set(startups.flatMap(s => s.tags ?? [])));
  
  return (
    <StartupListControls
      startups={startups}
      defaultFilters={defaultFilters}
      defaultSort={defaultSort}
      context="explore"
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
