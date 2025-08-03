"use client";

import { Input } from "@/components/ui/input";

type StartupSearchBarProps = {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
};

export default function StartupSearchBar({
  searchTerm,
  setSearchTerm,
}: StartupSearchBarProps) {
  return (
    <Input
      placeholder="Search startups..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />
  );
}

