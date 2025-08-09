"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { STARTUP_STATUSES } from "@/lib/constants";
import { FilterValues } from "./StartupListControls";
import { Filter, Tag, Star } from "lucide-react";
import { capitalizeFirstLetter } from "@/lib/utils";

type StartupFilterPanelProps = {
  filters: FilterValues;
  setFilters: (filters: FilterValues) => void;
  allTags: string[];
};

export default function StartupFilterPanel({
  filters,
  setFilters,
  allTags,
}: StartupFilterPanelProps) {
  const handleStatusChange = (status: string | null, checked: boolean) => {
    const newStatusFilters = checked
      ? [...filters.status, status]
      : filters.status.filter((s) => s !== status);
    setFilters({ ...filters, status: newStatusFilters });
  };

  return (
    <div className="p-6 border rounded-xl bg-card/50 backdrop-blur-sm transition-all duration-300 ease-in-out animate-in slide-in-from-top-2 fade-in-0 shadow-sm">
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-12">
        {/* Status Filter */}
        <div className="flex-1 lg:flex-none">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Filter by Status</h3>
          </div>
          <div className="space-y-2.5">
            {/* Null status option */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="status-null"
                checked={filters.status.includes(null)}
                onCheckedChange={(checked) => handleStatusChange(null, !!checked)}
              />
              <Label htmlFor="status-null" className="text-sm cursor-pointer">
                No Status
              </Label>
            </div>

            {/* Other statuses */}
            {Object.entries(STARTUP_STATUSES).map(([key, value]) => {
              if (!value) return null;
              const { label } = value;
              return (
                <div key={key} className="flex items-center space-x-2">
                  <Checkbox
                    id={`status-${key}`}
                    checked={filters.status.includes(key)}
                    onCheckedChange={(checked) =>
                      handleStatusChange(key, !!checked)
                    }
                  />
                  <Label htmlFor={`status-${key}`} className="text-sm cursor-pointer">
                    {label}
                  </Label>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tags Filter */}
        {allTags.length > 0 && (
          <div className="w-48 mt-4 lg:mt-0 lg:flex-none">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Filter by Tags</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <span
                  key={tag}
                  onClick={() => {
                    const selected = filters.tags.includes(tag);
                    const newTags = selected
                      ? filters.tags.filter((t) => t !== tag)
                      : [...filters.tags, tag];
                    setFilters({ ...filters, tags: newTags });
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 hover:scale-105 ${
                    filters.tags.includes(tag) 
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm' 
                      : 'bg-muted/50 text-muted-foreground border-muted hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {capitalizeFirstLetter(tag)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Rating Filter */}
        <div className="flex-1 mt-4 lg:mt-0 lg:flex-none">
          <div className="flex items-center gap-2 mb-3">
            <Star className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Filter by Average Rating</h3>
          </div>
          <div className="space-y-3">
            <Slider
              min={0}
              max={5}
              step={0.5}
              value={[filters.rating.min, filters.rating.max]}
              onValueChange={(value) =>
                setFilters({ 
                  ...filters, 
                  rating: { min: value[0], max: value[1] } 
                })
              }
              className="w-48"
            />
            <div className="text-xs text-muted-foreground font-medium">
              {filters.rating.min.toFixed(1)} — {filters.rating.max.toFixed(1)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
