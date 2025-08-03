"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SortConfig, SortOption } from "./StartupListControls";
import { ArrowUp, ArrowDown, X } from "lucide-react";

type StartupSortControlsProps = {
  sort: SortConfig[];
  setSort: (sort: SortConfig[]) => void;
};

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "created_at", label: "Date Added" },
  { value: "name", label: "Name" },
  { value: "avg_rating", label: "Average Rating" },
  { value: "status_number", label: "Status" },
];

export default function StartupSortControls({
  sort,
  setSort,
}: StartupSortControlsProps) {
  const handleSortChange = (
    index: number,
    key: SortOption,
    direction?: "asc" | "desc"
  ) => {
    const newSort = [...sort];
    newSort[index] = {
      key,
      direction: direction || newSort[index].direction,
    };
    setSort(newSort);
  };

  const handleDirectionChange = (index: number) => {
    const newSort = [...sort];
    newSort[index].direction =
      newSort[index].direction === "asc" ? "desc" : "asc";
    setSort(newSort);
  };

  const removeSort = (index: number) => {
    const newSort = [...sort];
    newSort.splice(index, 1);
    setSort(newSort);
  };

  return (
    <div className="flex items-center gap-2">
      {sort.map((sortConfig, index) => (
        <div key={index} className="flex items-center gap-1">
          <Select
            value={sortConfig.key}
            onValueChange={(value) =>
              handleSortChange(index, value as SortOption)
            }
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleDirectionChange(index)}
          >
            {sortConfig.direction === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowDown className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => removeSort(index)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
