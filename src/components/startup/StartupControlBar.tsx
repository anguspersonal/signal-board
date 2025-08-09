"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Search, Filter, ArrowUpDown, RotateCcw } from "lucide-react";
import { SortConfig, FilterValues } from "@/components/startup-list/StartupListControls";

type StartupControlBarProps = {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filters: FilterValues;
  sort: SortConfig[];
  showFilters: boolean;
  setShowFilters: (show: boolean) => void;
  showSort: boolean;
  setShowSort: (show: boolean) => void;
  onResetAll: () => void;
  isCustomState: boolean;
};

export default function StartupControlBar({
  searchTerm,
  setSearchTerm,
  filters,
  sort,
  showFilters,
  setShowFilters,
  showSort,
  setShowSort,
  onResetAll,
  isCustomState,
}: StartupControlBarProps) {
  const [isMounted, setIsMounted] = useState(false);
  
  // Calculate active filter count
  const activeFilterCount = 
    filters.status.length + 
    filters.tags.length + 
    ((filters.rating.min !== 0 || filters.rating.max !== 5) ? 1 : 0);

  // Ensure component is mounted before rendering dynamic content
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case '/':
          e.preventDefault();
          const searchInput = document.querySelector('input[placeholder*="Search startups"]') as HTMLInputElement;
          searchInput?.focus();
          break;
        case 'f':
        case 'F':
          if (!e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setShowFilters(!showFilters);
          }
          break;
        case 's':
        case 'S':
          if (!e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setShowSort(!showSort);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showFilters, setShowFilters, showSort, setShowSort]);

  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-stretch sm:items-center">
      {/* Search Input */}
      <div className="relative flex-grow min-w-0 order-1 sm:order-1">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search startups... (Press '/' to focus)"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Control Buttons */}
      <TooltipProvider>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0 order-2 sm:order-2">
        {/* Filter Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <Filter className="h-4 w-4" />
              Filters
              {isMounted && activeFilterCount > 0 && (
                <span className="bg-primary-foreground text-primary px-1.5 py-0.5 rounded-full text-xs font-medium">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Press F to toggle filters</p>
          </TooltipContent>
        </Tooltip>

        {/* Sort Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={showSort ? "default" : "outline"}
              onClick={() => setShowSort(!showSort)}
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <ArrowUpDown className="h-4 w-4" />
              Sort
              {isMounted && sort.length > 0 && (
                <span className="bg-primary-foreground text-primary px-1.5 py-0.5 rounded-full text-xs font-medium">
                  {sort.length}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Press S to toggle sort</p>
          </TooltipContent>
        </Tooltip>

        {/* Reset All Button - only show when there are custom filters/sorts */}
        {isCustomState && (
          <Button
            variant="ghost"
            onClick={onResetAll}
            className="flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Reset All
          </Button>
        )}
        </div>
      </TooltipProvider>
    </div>
  );
}