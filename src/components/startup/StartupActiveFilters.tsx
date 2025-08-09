"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Search, ArrowUp, ArrowDown, ChevronUp, ChevronDown, ChevronRight, ChevronLeft } from "lucide-react";
import { SortConfig, FilterValues } from "@/components/startup-list/StartupListControls";
import { STARTUP_STATUSES } from "@/lib/constants";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { capitalizeFirstLetter } from "@/lib/utils";
import FilterSummaryChip from "../startup-list/FilterSummaryChip";

type StartupActiveFiltersProps = {
  searchTerm: string;
  filters: FilterValues;
  sort: SortConfig[];
  defaultFilters: FilterValues;
  defaultSort: SortConfig[];
  viewType?: "default" | "active" | "highly-rated" | "custom";
  onRemoveSearch: () => void;
  onRemoveStatusFilter: (status: string | null) => void;
  onRemoveTagFilter: (tag: string) => void;
  onRemoveRatingFilter: () => void;
  onRemoveAllStatusFilters: () => void;
  onRemoveAllTagFilters: () => void;
  onRemoveSortConfig: (index: number) => void;
  onMoveSortUp: (index: number) => void;
  onMoveSortDown: (index: number) => void;
  onToggleSortDirection: (index: number) => void;
};

const sortOptionLabels: Record<string, string> = {
  created_at: "Date Added",
  name: "Name", 
  avg_rating: "Rating",
  status_number: "Status"
};

export default function StartupActiveFilters({
  searchTerm,
  filters,
  sort,
  defaultFilters,
  defaultSort,
  viewType = "default",
  onRemoveSearch,
  onRemoveStatusFilter,
  onRemoveTagFilter,
  onRemoveRatingFilter,
  onRemoveAllStatusFilters,
  onRemoveAllTagFilters,
  onRemoveSortConfig,
  onMoveSortUp,
  onMoveSortDown,
  onToggleSortDirection,
}: StartupActiveFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Ensure component is mounted before rendering dynamic content
  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  // Check if current state matches defaults
  const isDefaultState = 
    searchTerm === "" &&
    arraysEqual(filters.status, defaultFilters.status) &&
    arraysEqual(filters.tags, defaultFilters.tags) &&
    filters.rating.min === defaultFilters.rating.min &&
    filters.rating.max === defaultFilters.rating.max &&
    sortConfigsEqual(sort, defaultSort);

  // Determine view label based on preset type and customization
  const getViewLabel = () => {
    if (isDefaultState) {
      switch (viewType) {
        case "active":
          return "Active View";
        case "highly-rated":
          return "Highly Rated View";
        default:
          return "Default View";
      }
    } else {
      return "Custom View";
    }
  };

  // Auto-expand when state becomes custom, auto-collapse when state becomes default
  useEffect(() => {
    if (!isDefaultState) {
      setIsExpanded(true);
    } else {
      // Reset to collapsed when returning to default state
      setIsExpanded(false);
    }
  }, [isDefaultState]);

  const hasActiveItems = 
    searchTerm.length > 0 ||
    filters.status.length > 0 ||
    filters.tags.length > 0 ||
    (filters.rating.min !== 0 || filters.rating.max !== 5) ||
    sort.length > 0;

  if (!hasActiveItems) {
    return null;
  }

  // If default state and not manually expanded, show collapsed view
  if (isDefaultState && !isExpanded) {
    return (
      <div className="flex items-center gap-2 py-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
        >
          {getViewLabel()}
          <ChevronRight className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center gap-2 p-3 bg-muted/30 rounded-lg border">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {getViewLabel()}
          </span>
          {isDefaultState && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(false)}
              className="h-auto p-0.5 hover:bg-transparent opacity-70 hover:opacity-100"
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
          )}
        </div>

        {/* Search Term */}
        {searchTerm && (
          <Badge variant="secondary" className="flex items-center gap-1 pr-1">
            <Search className="h-3 w-3" />
            "{searchTerm}"
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0.5 hover:bg-transparent"
              onClick={onRemoveSearch}
            >
              <X className="h-3 w-3" />
            </Button>
          </Badge>
        )}

        {/* Status Filters */}
        {isMounted && filters.status.length > 0 && (
          <FilterSummaryChip
            label="Status"
            values={filters.status.map(status => status || "null")}
            displayValues={filters.status.map(status => 
              status === null ? "No Status" : STARTUP_STATUSES[status]?.label || status
            )}
            onRemoveAll={onRemoveAllStatusFilters}
            onRemoveValue={(value) => onRemoveStatusFilter(value === "null" ? null : value)}
          />
        )}

        {/* Tag Filters */}
        {isMounted && filters.tags.length > 0 && (
          <FilterSummaryChip
            label="Tags"
            values={filters.tags}
            displayValues={filters.tags.map(tag => `#${capitalizeFirstLetter(tag)}`)}
            onRemoveAll={onRemoveAllTagFilters}
            onRemoveValue={onRemoveTagFilter}
          />
        )}

        {/* Rating Filter */}
        {isMounted && (filters.rating.min !== 0 || filters.rating.max !== 5) && (
          <FilterSummaryChip
            label="Rating"
            values={[`${filters.rating.min}–${filters.rating.max}`]}
            onRemoveAll={onRemoveRatingFilter}
            onRemoveValue={onRemoveRatingFilter}
            showPopover={false}
          />
        )}

        {/* Sort Configs */}
        {isMounted && sort.map((sortConfig, index) => (
          <Badge 
            key={`${sortConfig.key}-${index}`} 
            variant="outline" 
            className="flex items-center gap-1 pr-1"
          >
            <span className="bg-primary text-primary-foreground px-1 py-0.5 rounded text-xs font-medium">
              {index + 1}
            </span>
            {sortOptionLabels[sortConfig.key]} 
            {sortConfig.direction === "asc" ? (
              <ArrowUp className="h-3 w-3" />
            ) : (
              <ArrowDown className="h-3 w-3" />
            )}
            
            {/* Sort Controls */}
            <div className="flex items-center">
              {/* Move Up */}
              {index > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0.5 hover:bg-transparent opacity-70 hover:opacity-100"
                      onClick={() => onMoveSortUp(index)}
                    >
                      <ChevronUp className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Move up priority</TooltipContent>
                </Tooltip>
              )}
              
              {/* Move Down */}
              {index < sort.length - 1 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0.5 hover:bg-transparent opacity-70 hover:opacity-100"
                      onClick={() => onMoveSortDown(index)}
                    >
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Move down priority</TooltipContent>
                </Tooltip>
              )}

              {/* Toggle Direction */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0.5 hover:bg-transparent opacity-70 hover:opacity-100"
                    onClick={() => onToggleSortDirection(index)}
                  >
                    {sortConfig.direction === "asc" ? (
                      <ArrowDown className="h-3 w-3" />
                    ) : (
                      <ArrowUp className="h-3 w-3" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Change to {sortConfig.direction === "asc" ? "descending" : "ascending"}
                </TooltipContent>
              </Tooltip>

              {/* Remove */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0.5 hover:bg-transparent opacity-70 hover:opacity-100"
                    onClick={() => onRemoveSortConfig(index)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Remove sort</TooltipContent>
              </Tooltip>
            </div>
          </Badge>
        ))}


      </div>
    </TooltipProvider>
  );
}