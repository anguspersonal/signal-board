"use client";

import { StartupWithRatings } from "@/types/startup";
import { useState, useMemo, ReactNode, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import StartupFilterPanel from "./StartupFilterPanel";
import StartupControlBar from "@/components/startup/StartupControlBar";
import StartupActiveFilters from "@/components/startup/StartupActiveFilters";
import StartupSortPanel from "@/components/startup/StartupSortPanel";
import { createQueryString, decodeFilters, decodeSort, getSearchTerm } from "@/lib/url";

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
  viewType?: "default" | "active" | "highly-rated" | "custom";
  children: (filteredStartups: StartupWithRatings[]) => ReactNode;
};

export default function StartupListControls({
  startups,
  defaultFilters,
  defaultSort,
  defaultSearchTerm = "",
  allTags = [],
  viewType = "default",
  children,
}: StartupListControlsProps) {
  const router = useRouter();
  // Parse any existing query parameters on initial mount so that switching tabs retains state.
  const paramsInit = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const decodedFiltersInit = paramsInit ? decodeFilters(paramsInit) : {};
  const decodedSortInit = paramsInit && paramsInit.get('sort') ? decodeSort(paramsInit.get('sort')!) : [];
  const decodedSearchInit = paramsInit ? getSearchTerm(paramsInit) : '';

  const initialFilters: FilterValues = {
    status: decodedFiltersInit.status ?? (defaultFilters.status ?? []),
    tags: decodedFiltersInit.tags ?? (defaultFilters.tags ?? []),
    rating: decodedFiltersInit.rating ?? (defaultFilters.rating ?? { min: 0, max: 5 }),
  };
  const initialSort: SortConfig[] = decodedSortInit.length > 0 ? decodedSortInit : defaultSort;
  const initialSearchTerm = decodedSearchInit || defaultSearchTerm;

  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  
  // Defaults for the current preset/view (e.g. Active Only).
  const presetDefaults: FilterValues = {
    status: defaultFilters.status ?? [],
    tags: defaultFilters.tags ?? [],
    rating: defaultFilters.rating ?? { min: 0, max: 5 },
  };

  // Absolute baseline defaults used when hitting "Reset All" (Startups spec).
  const resetDefaults: FilterValues = {
    status: [],
    tags: [],
    rating: { min: 0, max: 5 },
  };
  // The base "default" sort for this instance – mirrors the defaultSort passed from parent.
  // Using a separate constant makes it easy to compare against when determining custom state.
  const resetDefaultSort: SortConfig[] = defaultSort;
  
  const [filters, setFilters] = useState<FilterValues>(initialFilters);
    const [sort, setSort] = useState<SortConfig[]>(initialSort);
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [isTabSwitching, setIsTabSwitching] = useState(false);

  // Helper function to check if arrays are equal
  const arraysEqual = (a: (string | null)[], b: (string | null)[]) => {
    if (a.length !== b.length) return false;
    const aSorted = [...a].sort();
    const bSorted = [...b].sort();
    return aSorted.every((val, index) => val === bSorted[index]);
  };

  // Helper function to check if sort configs are equal
  const sortConfigsEqual = (a: SortConfig[], b: SortConfig[]) => {
    if (a.length !== b.length) return false;
    return a.every((sortA, index) => {
      const sortB = b[index];
      return sortA.key === sortB.key && sortA.direction === sortB.direction;
    });
  };

  // Reset state when defaultFilters change (e.g., when switching tabs)
  useEffect(() => {
    setIsTabSwitching(true);
    
    const newFilters: FilterValues = {
      status: defaultFilters.status ?? [],
      tags: defaultFilters.tags ?? [],
      rating: defaultFilters.rating ?? { min: 0, max: 5 },
    };
    setFilters(newFilters);
    setSort(defaultSort);
    setSearchTerm(defaultSearchTerm);
    setShowFilters(false);
    setShowSort(false);
    
    // AGGRESSIVE URL clearing - force clean URL for tab switches
    const currentPath = window.location.pathname;
    // Only clear the URL if there are query parameters present.
    if (currentPath === '/startups' && window.location.search) {
      // Force immediate URL clean-up without triggering a navigation.
      window.history.replaceState({}, '', '/startups');
      // Do NOT call router.replace here unless the path truly changes, to avoid a re-render loop.
    }
    
    // Reset tab switching flag after a brief delay
    setTimeout(() => setIsTabSwitching(false), 100);
  }, [defaultFilters.status, defaultFilters.tags, defaultFilters.rating, defaultSort, defaultSearchTerm, router]);

  // Check if current state is custom (different from defaults)
  const isCustomState = !(
    searchTerm === "" &&
    arraysEqual(filters.status, presetDefaults.status) &&
    arraysEqual(filters.tags, presetDefaults.tags) &&
    filters.rating.min === presetDefaults.rating.min &&
    filters.rating.max === presetDefaults.rating.max &&
    sortConfigsEqual(sort, resetDefaultSort)
  );

  // Debounced URL update function
  const updateURL = useCallback(() => {
    // Sync URL when on /startups OR /dashboard (filters shared between tabs via URL).
    const currentPath = window.location.pathname;
    if ((currentPath === '/startups' || currentPath === '/dashboard') && !isTabSwitching) {
      // Omit sort when it matches the instance's default to keep URL tidy
      const sortToEncode = sortConfigsEqual(sort, defaultSort) ? [] : sort;
      const queryString = createQueryString(filters, sortToEncode, searchTerm);

      // Preserve the saved=true flag on /dashboard when switching tabs
      const existingParams = new URLSearchParams(window.location.search);
      const savedFlag = currentPath === '/dashboard' && existingParams.get('saved') === 'true';

      const parts: string[] = [];
      if (savedFlag) parts.push('saved=true');
      if (queryString) parts.push(queryString);

      let newUrl = currentPath;
      if (parts.length > 0) {
        newUrl += `?${parts.join('&')}`;
      }

      // Prevent needless navigations
      const currentSearch = window.location.search;
      if (newUrl !== `${currentPath}${currentSearch}`) {
        // Update URL without triggering Next.js navigation / re-render
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, [filters, sort, searchTerm, router, isTabSwitching, defaultSort]);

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

  // Reset all filters, sorts, and search to true base defaults
  const resetAll = () => {
    setSearchTerm("");
    setFilters(resetDefaults);
    setSort(resetDefaultSort);
    setShowFilters(false);
    setShowSort(false);

    const currentPath = window.location.pathname;
    if (currentPath === '/startups') {
      window.history.replaceState({}, '', '/startups');
    } else if (currentPath === '/dashboard') {
      const existingParams = new URLSearchParams(window.location.search);
      const savedFlag = existingParams.get('saved') === 'true';
      const resetUrl = savedFlag ? '/dashboard?saved=true' : '/dashboard';
      window.history.replaceState({}, '', resetUrl);
    }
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
        isCustomState={isCustomState}
      />

      {/* Active Filters Display */}
      <StartupActiveFilters
        searchTerm={searchTerm}
        filters={filters}
        sort={sort}
        defaultFilters={presetDefaults}
        defaultSort={resetDefaultSort}
        viewType={viewType}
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
