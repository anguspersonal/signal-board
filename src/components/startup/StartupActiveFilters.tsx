"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Search, ArrowUp, ArrowDown, ChevronUp, ChevronDown } from "lucide-react";
import { SortConfig, FilterValues } from "@/components/startup-list/StartupListControls";
import { STARTUP_STATUSES } from "@/lib/constants";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type StartupActiveFiltersProps = {
  searchTerm: string;
  filters: FilterValues;
  sort: SortConfig[];
  onRemoveSearch: () => void;
  onRemoveStatusFilter: (status: string | null) => void;
  onRemoveTagFilter: (tag: string) => void;
  onRemoveRatingFilter: () => void;
  onRemoveSortConfig: (index: number) => void;
  onMoveSortUp: (index: number) => void;
  onMoveSortDown: (index: number) => void;
  onToggleSortDirection: (index: number) => void;
  onClearAll: () => void;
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
  onRemoveSearch,
  onRemoveStatusFilter,
  onRemoveTagFilter,
  onRemoveRatingFilter,
  onRemoveSortConfig,
  onMoveSortUp,
  onMoveSortDown,
  onToggleSortDirection,
  onClearAll,
}: StartupActiveFiltersProps) {
  const hasActiveItems = 
    searchTerm.length > 0 ||
    filters.status.length > 0 ||
    filters.tags.length > 0 ||
    (filters.rating.min !== 0 || filters.rating.max !== 5) ||
    sort.length > 0;

  if (!hasActiveItems) {
    return null;
  }

  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center gap-2 p-3 bg-muted/30 rounded-lg border">
        <span className="text-sm font-medium text-muted-foreground">Active:</span>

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
        {filters.status.map((status) => (
          <Badge key={status || "null"} variant="secondary" className="flex items-center gap-1 pr-1">
            {status === null ? "No Status" : STARTUP_STATUSES[status]?.label || status}
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0.5 hover:bg-transparent"
              onClick={() => onRemoveStatusFilter(status)}
            >
              <X className="h-3 w-3" />
            </Button>
          </Badge>
        ))}

        {/* Tag Filters */}
        {filters.tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="flex items-center gap-1 pr-1">
            #{tag}
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0.5 hover:bg-transparent"
              onClick={() => onRemoveTagFilter(tag)}
            >
              <X className="h-3 w-3" />
            </Button>
          </Badge>
        ))}

        {/* Rating Filter */}
        {(filters.rating.min !== 0 || filters.rating.max !== 5) && (
          <Badge variant="secondary" className="flex items-center gap-1 pr-1">
            Rating: {filters.rating.min}–{filters.rating.max}
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0.5 hover:bg-transparent"
              onClick={onRemoveRatingFilter}
            >
              <X className="h-3 w-3" />
            </Button>
          </Badge>
        )}

        {/* Sort Configs */}
        {sort.map((sortConfig, index) => (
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

        {/* Clear All */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="ml-auto text-muted-foreground hover:text-foreground"
        >
          Clear All
        </Button>
      </div>
    </TooltipProvider>
  );
}