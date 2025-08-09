"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { X, ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";

interface FilterSummaryChipProps {
  label: string;
  values: string[];
  displayValues?: string[];
  onRemoveAll: () => void;
  onRemoveValue: (value: string) => void;
  showPopover?: boolean;
}

export default function FilterSummaryChip({
  label,
  values,
  displayValues,
  onRemoveAll,
  onRemoveValue,
  showPopover = true,
}: FilterSummaryChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Ensure component is mounted before rendering dynamic content
  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  if (values.length === 0) {
    return null;
  }

  const displayLabels = displayValues || values;
  const displayText = displayLabels.slice(0, 2).join(", ");
  const hasMore = displayLabels.length > 2;
  const moreCount = displayLabels.length - 2;

  const chipContent = (
    <>
      <span className="text-sm font-medium">{label}:</span>
      <span className="text-sm">
        {displayText}
        {isMounted && hasMore && <span className="text-muted-foreground"> +{moreCount}</span>}
      </span>
      {showPopover && <ChevronDown className="h-3 w-3 ml-1" />}
      <Button
        variant="ghost"
        size="sm"
        className="h-auto p-0.5 hover:bg-transparent ml-1"
        onClick={(e) => {
          e.stopPropagation();
          onRemoveAll();
        }}
      >
        <X className="h-3 w-3" />
      </Button>
    </>
  );

  if (!showPopover) {
    return (
      <Badge variant="secondary" className="flex items-center gap-1 pr-1">
        {chipContent}
      </Badge>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Badge 
          variant="secondary" 
          className="flex items-center gap-1 pr-1 cursor-pointer hover:bg-secondary/80"
        >
          {chipContent}
        </Badge>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <div className="space-y-1">
          <div className="text-sm font-medium text-muted-foreground pb-1 border-b">
            {label} Filters
          </div>
          {values.map((value, index) => {
            const displayValue = displayLabels[index];
            return (
              <div
                key={value}
                className="flex items-center justify-between py-1 px-2 rounded hover:bg-muted/50"
              >
                <span className="text-sm">{displayValue}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 hover:bg-transparent"
                  onClick={() => {
                    onRemoveValue(value);
                    // Close popover if no more values
                    if (values.length === 1) {
                      setIsOpen(false);
                    }
                  }}
                >
                  <X className="h-3 w-3" />
                  <span className="sr-only">Remove {displayValue}</span>
                </Button>
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}