"use client";

import { StartupWithRatings } from "@/types/startup";
import { useState, useMemo, ReactNode } from "react";
import StartupSearchBar from "./StartupSearchBar";
import StartupFilterPanel from "./StartupFilterPanel";
import StartupSortControls from "./StartupSortControls";
import { Button } from "@/components/ui/button";
import { STARTUP_STATUSES } from "@/lib/constants";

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
  context: "dashboard" | "explore";
  allTags?: string[];
  children: (filteredStartups: StartupWithRatings[]) => ReactNode;
};

export default function StartupListControls({
  startups,
  defaultFilters,
  defaultSort,
  context: _context,
  allTags = [],
  children,
}: StartupListControlsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const initialFilters: FilterValues = {
    status: defaultFilters.status ?? [],
    tags: defaultFilters.tags ?? [],
    rating: defaultFilters.rating ?? { min: 1, max: 5 },
  };
  const [filters, setFilters] = useState<FilterValues>(initialFilters);
  const [sort, setSort] = useState<SortConfig[]>(defaultSort);
  const [showFilters, setShowFilters] = useState(false);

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

    // Rating filter
    if (filters.rating) {
      const { min, max } = filters.rating;
      filtered = filtered.filter((startup) => {
        const rating = startup.avg_rating ?? 0;
        return rating >= min && rating <= max;
      });
    }

    // Sorting
    filtered.sort((a, b) => {
      for (const { key, direction } of sort) {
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
  }, [startups, searchTerm, filters, sort]);

  const activeFilterCount = filters.status.length + filters.tags.length + ((filters.rating.min !== 1 || filters.rating.max !== 5) ? 1 : 0);
  const filterText = `Filtered: ${filters.status
    .map((s) => (s === null ? "No Status" : STARTUP_STATUSES[s]?.label || s))
    .join(" + ")}`;

  const sortText = `Sorted by ${sort
    .map(
      (s) =>
        `${s.key.charAt(0).toUpperCase() + s.key.slice(1).replace('_', ' ')} ${s.direction.toUpperCase()}`
    )
    .join(", ")}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-grow">
          <StartupSearchBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
          />
        </div>
        <div className="flex items-center gap-2">
          <StartupSortControls sort={sort} setSort={setSort} />
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters ({activeFilterCount})
          </Button>
        </div>
      </div>
      {showFilters && (
        <StartupFilterPanel filters={filters} setFilters={setFilters} allTags={allTags} />
      )}
      <div className="text-sm text-muted-foreground">
        {activeFilterCount > 0 && <span>{filterText}, </span>}
        <span>{sortText}</span>
      </div>
      <div>{children(filteredAndSortedStartups)}</div>
    </div>
  );
}
