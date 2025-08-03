"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { STARTUP_STATUSES } from "@/lib/constants";
import { FilterValues } from "./StartupListControls";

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
    <div className="p-4 border rounded-lg bg-card transition-all duration-300 ease-in-out animate-in slide-in-from-top-2 fade-in-0">
      <h3 className="font-semibold mb-2">Filter by Status</h3>
      <div className="space-y-2">
        {/* Null status option */}
        <div>
          <Checkbox
            id="status-null"
            checked={filters.status.includes(null)}
            onCheckedChange={(checked) => handleStatusChange(null, !!checked)}
          />
          <Label htmlFor="status-null" className="ml-2">
            No Status
          </Label>
        </div>

        {/* Other statuses */}
        {Object.entries(STARTUP_STATUSES).map(([key, value]) => {
          if (!value) return null;
          const { label } = value;
          return (
            <div key={key}>
              <Checkbox
                id={`status-${key}`}
                checked={filters.status.includes(key)}
                onCheckedChange={(checked) =>
                  handleStatusChange(key, !!checked)
                }
              />
              <Label htmlFor={`status-${key}`} className="ml-2">
                {label}
              </Label>
            </div>
          );
        })}
      </div>
      {/* Tags Filter */}
      {allTags.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Filter by Tags</h3>
          <div className="flex flex-wrap gap-2">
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
                className={`cursor-pointer rounded-full border px-2 py-0.5 text-xs ${filters.tags.includes(tag) ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Rating Filter */}
      <div className="mt-4">
        <h3 className="font-semibold mb-2">Filter by Average Rating</h3>
        <input
          type="range"
          min={0}
          max={5}
          step={0.5}
          value={filters.rating.min}
          onChange={(e) =>
            setFilters({ ...filters, rating: { ...filters.rating, min: Number(e.target.value) } })
          }
        />
        <input
          type="range"
          min={0}
          max={5}
          step={0.5}
          value={filters.rating.max}
          onChange={(e) =>
            setFilters({ ...filters, rating: { ...filters.rating, max: Number(e.target.value) } })
          }
        />
        <div className="text-xs mt-1">
          {filters.rating.min} — {filters.rating.max}
        </div>
      </div>
    </div>
  );
}
