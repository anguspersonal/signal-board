"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SortConfig, SortOption } from "@/components/startup-list/StartupListControls";
import { ArrowUp, ArrowDown, X, ChevronUp, ChevronDown, Plus, RotateCcw, ArrowUpDown } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


type StartupSortPanelProps = {
  sort: SortConfig[];
  onMoveSortUp: (index: number) => void;
  onMoveSortDown: (index: number) => void;
  onToggleSortDirection: (index: number) => void;
  onRemoveSortConfig: (index: number) => void;
  onAddSortConfig: (key: SortOption) => void;
  onClearAllSorts: () => void;
  onApply?: () => void;
};

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "created_at", label: "Date Added" },
  { value: "name", label: "Name" },
  { value: "avg_rating", label: "Average Rating" },
  { value: "status_number", label: "Status" },
];

export default function StartupSortPanel({
  sort,
  onMoveSortUp,
  onMoveSortDown,
  onToggleSortDirection,
  onRemoveSortConfig,
  onAddSortConfig,
  onClearAllSorts,
  onApply,
}: StartupSortPanelProps) {
  // Get available sort options (not already in use)
  const usedSortKeys = sort.map(s => s.key);
  const availableSortOptions = sortOptions.filter(option => !usedSortKeys.includes(option.value));

  return (
    <TooltipProvider>
      <div className="p-4 border rounded-lg bg-card transition-all duration-300 ease-in-out animate-in slide-in-from-top-2 fade-in-0">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">Sort Configuration</h3>
          {sort.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearAllSorts}
              className="text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        {/* Available Sort Options */}
        {availableSortOptions.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Add Sort Criteria:</h4>
            <div className="flex flex-wrap gap-2">
              {availableSortOptions.map((option) => (
                <Button
                  key={option.value}
                  variant="outline"
                  size="sm"
                  onClick={() => onAddSortConfig(option.value)}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" />
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Current Sort Configuration */}
        {sort.length > 0 ? (
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Current Sort Order:</h4>
            {sort.map((sortConfig, index) => {
              const sortOption = sortOptions.find(opt => opt.value === sortConfig.key);
              return (
                <div
                  key={`${sortConfig.key}-${index}`}
                  className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30"
                >
                  {/* Priority Badge */}
                  <Badge variant="default" className="flex-shrink-0">
                    {index + 1}
                  </Badge>

                  {/* Sort Label */}
                  <div className="flex-grow">
                    <span className="font-medium">{sortOption?.label}</span>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs text-muted-foreground">
                        Direction:
                      </span>
                      {sortConfig.direction === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-green-600" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-blue-600" />
                      )}
                      <span className="text-xs text-muted-foreground">
                        {sortConfig.direction === "asc" ? "Ascending" : "Descending"}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1">
                    {/* Move Up */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onMoveSortUp(index)}
                          disabled={index === 0}
                          className="h-8 w-8 p-0"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Move up in priority</TooltipContent>
                    </Tooltip>

                    {/* Move Down */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onMoveSortDown(index)}
                          disabled={index === sort.length - 1}
                          className="h-8 w-8 p-0"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Move down in priority</TooltipContent>
                    </Tooltip>

                    {/* Toggle Direction */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onToggleSortDirection(index)}
                          className="h-8 w-8 p-0"
                        >
                          {sortConfig.direction === "asc" ? (
                            <ArrowDown className="h-4 w-4" />
                          ) : (
                            <ArrowUp className="h-4 w-4" />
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
                          onClick={() => onRemoveSortConfig(index)}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Remove this sort criteria</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <ArrowUpDown className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No sort criteria active</p>
            <p className="text-sm">Add sort criteria above to organize your results</p>
          </div>
        )}

        {/* Apply Button (optional, for mobile or when needed) */}
        {onApply && (
          <div className="mt-4 pt-4 border-t">
            <Button onClick={onApply} className="w-full">
              Apply Sort
            </Button>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}