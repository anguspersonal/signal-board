"use client";

import { StartupWithRatings } from "@/types/startup";
import { useState, useMemo, ReactNode, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import StartupFilterPanel from "./StartupFilterPanel";
import StartupControlBar from "@/components/startup/StartupControlBar";
import StartupActiveFilters from "@/components/startup/StartupActiveFilters";
import StartupSortPanel from "@/components/startup/StartupSortPanel";
import { createQueryString } from "@/lib/url";

export type SortOption = "created_at" | "name" | "avg_rating" | "status_number";
export type SortConfig = { key: SortOption; direction: "asc" | "desc" };
export type FilterValues = {
  status: (string | null)[];
  tags: string[];
  rating: { min: number; max: number };
};

type StartupListControlsProps = {
  startups: StartupWithRatings[];
  defaultFilters: Partial<FilterValues>;
  defaultSort: SortConfig[];
  defaultSearchTerm?: string;
  allTags?: string[];
  children: (filteredStartups: StartupWithRatings[]) => ReactNode;
};

export default function StartupListControls({
  startups,
  defaultFilters,
  defaultSort,
  defaultSearchTerm = "",
  allTags = [],
  children,
}: StartupListControlsProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(defaultSearchTerm);
  const initialFilters: FilterValues = {
    status: defaultFilters.status ?? [],
    tags: defaultFilters.tags ?? [],
    rating: defaultFilters.rating ?? { min: 0, max: 5 },
  };
  const [filters, setFilters] = useState<FilterValues>(initialFilters);
  const [sort, setSort] = useState<SortConfig[]>(defaultSort);
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);

  // Debounced URL update function
  const updateURL = useCallback(() => {
    // Only update URL if we're on the startups page
    const currentPath = window.location.pathname;
    if (currentPath === '/startups') {
      const queryString = createQueryString(filters, sort, searchTerm);
      const newUrl = queryString ? `/startups?${queryString}` : '/startups';
      router.replace(newUrl, { scroll: false });
    }
  }, [filters, sort, searchTerm, router]);

  // Debounce URL updates to avoid rapid changes
  useEffect(() => {
    const timeoutId = setTimeout(updateURL, 300);
    return () => clearTimeout(timeoutId);
  }, [updateURL]);

  // Sort management functions
  const moveSortUp = (index: number) => {
    if (index > 0) {
      const newSort = [...sort];
      [newSort[index - 1], newSort[index]] = [newSort[index], newSort[index - 1]];
      setSort(newSort);
    }
  };

  const moveSortDown = (index: number) => {
    if (index < sort.length - 1) {
      const newSort = [...sort];
      [newSort[index], newSort[index + 1]] = [newSort[index + 1], newSort[index]];
      setSort(newSort);
    }
  };

  const toggleSortDirection = (index: number) => {
    const newSort = [...sort];
    newSort[index].direction = newSort[index].direction === "asc" ? "desc" : "asc";
    setSort(newSort);
  };

  const removeSortConfig = (index: number) => {
    const newSort = [...sort];
    newSort.splice(index, 1);
    setSort(newSort);
  };

  const addSortConfig = (key: SortOption) => {
    const newSort = [...sort, { key, direction: "asc" as const }];
    setSort(newSort);
  };

  const clearAllSorts = () => {
    setSort([]);
  };

  // Filter management functions
  const removeStatusFilter = (status: string | null) => {
    setFilters({
      ...filters,
      status: filters.status.filter(s => s !== status)
    });
  };

  const removeTagFilter = (tag: string) => {
    setFilters({
      ...filters,
      tags: filters.tags.filter(t => t !== tag)
    });
  };

  const removeRatingFilter = () => {
    setFilters({
      ...filters,
      rating: { min: 0, max: 5 }
    });
  };

  const removeAllStatusFilters = () => {
    setFilters({
      ...filters,
      status: []
    });
  };

  const removeAllTagFilters = () => {
    setFilters({
      ...filters,
      tags: []
    });
  };

  // Reset all filters, sorts, and search
  const resetAll = () => {
    setSearchTerm("");
    setFilters(initialFilters);
    setSort([]);
    setShowFilters(false);
    setShowSort(false);
  };

  const clearAll = () => {
    resetAll();
  };

  const filteredAndSortedStartups = useMemo(() => {
    let filtered = [...startups];

    // Search
    if (searchTerm) {
      const lowercasedTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (startup) =>
          startup.name.toLowerCase().includes(lowercasedTerm) ||
          (startup.one_liner &&
            startup.one_liner.toLowerCase().includes(lowercasedTerm))
      );
    }

    // Filters
    if (filters.status.length > 0) {
      filtered = filtered.filter((startup) => {
        const startupStatus = startup.status === undefined ? null : startup.status;
        return filters.status.includes(startupStatus);
      });
    }

    // Tags filter
    if (filters.tags.length > 0) {
      filtered = filtered.filter((startup) =>
        filters.tags.some((tag) => startup.tags?.includes(tag))
      );
    }

    // Rating filter - treat unrated as 0, let user control inclusion via min rating
    if (filters.rating && (filters.rating.min > 0 || filters.rating.max < 5)) {
      const { min, max } = filters.rating;
      filtered = filtered.filter((startup) => {
        // Treat unrated startups (null/undefined) as having rating 0
        const rating = startup.avg_rating ?? 0;
        return rating >= min && rating <= max;
      });
    }

    // Sorting
    const sortCriteria = sort.length > 0 ? sort : defaultSort;
    filtered.sort((a, b) => {
      for (const { key, direction } of sortCriteria) {
        let aValue, bValue;

        if (key === 'avg_rating') {
          aValue = a.avg_rating ?? -1;
          bValue = b.avg_rating ?? -1;
        } else if (key === 'status_number') {
          aValue = a.status_number ?? Infinity;
          bValue = b.status_number ?? Infinity;
        } else {
          aValue = a[key];
          bValue = b[key];
        }

        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;

        const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        if (comparison !== 0) {
          return direction === "asc" ? comparison : -comparison;
        }
      }
      return 0;
    });

    return filtered;
  }, [startups, searchTerm, filters, sort, defaultSort]);

  return (
    <div className="space-y-4">
      {/* Main Control Bar */}
      <StartupControlBar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        filters={filters}
        sort={sort}
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        showSort={showSort}
        setShowSort={setShowSort}
        onResetAll={resetAll}
      />

      {/* Active Filters Display */}
      <StartupActiveFilters
        searchTerm={searchTerm}
        filters={filters}
        sort={sort}
        onRemoveSearch={() => setSearchTerm("")}
        onRemoveStatusFilter={removeStatusFilter}
        onRemoveTagFilter={removeTagFilter}
        onRemoveRatingFilter={removeRatingFilter}
        onRemoveAllStatusFilters={removeAllStatusFilters}
        onRemoveAllTagFilters={removeAllTagFilters}
        onRemoveSortConfig={removeSortConfig}
        onMoveSortUp={moveSortUp}
        onMoveSortDown={moveSortDown}
        onToggleSortDirection={toggleSortDirection}
        onClearAll={clearAll}
      />

      {/* Filter Panel */}
      {showFilters && (
        <StartupFilterPanel 
          filters={filters} 
          setFilters={setFilters} 
          allTags={allTags} 
        />
      )}

      {/* Sort Panel */}
      {showSort && (
        <StartupSortPanel
          sort={sort}
          onMoveSortUp={moveSortUp}
          onMoveSortDown={moveSortDown}
          onToggleSortDirection={toggleSortDirection}
          onRemoveSortConfig={removeSortConfig}
          onAddSortConfig={addSortConfig}
          onClearAllSorts={clearAllSorts}
        />
      )}

      {/* Results */}
      <div>{children(filteredAndSortedStartups)}</div>
    </div>
  );
}
