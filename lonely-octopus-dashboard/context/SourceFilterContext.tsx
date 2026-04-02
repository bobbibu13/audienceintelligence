"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface SourceFilterContextValue {
  selectedSourceIds: number[];
  setSelectedSourceIds: (ids: number[]) => void;
  toggleSource: (id: number) => void;
  clearFilter: () => void;
  sourceParam: string; // comma-separated for query strings
}

const SourceFilterContext = createContext<SourceFilterContextValue | null>(null);

export function SourceFilterProvider({ children }: { children: ReactNode }) {
  const [selectedSourceIds, setSelectedSourceIds] = useState<number[]>([]);

  const toggleSource = useCallback((id: number) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }, []);

  const clearFilter = useCallback(() => setSelectedSourceIds([]), []);

  const sourceParam = selectedSourceIds.join(",");

  return (
    <SourceFilterContext.Provider
      value={{ selectedSourceIds, setSelectedSourceIds, toggleSource, clearFilter, sourceParam }}
    >
      {children}
    </SourceFilterContext.Provider>
  );
}

export function useSourceFilter() {
  const ctx = useContext(SourceFilterContext);
  if (!ctx) throw new Error("useSourceFilter must be used within SourceFilterProvider");
  return ctx;
}
