"use client";

import useSWR from "swr";
import { useSourceFilter } from "@/context/SourceFilterContext";
import type { ThemesResponse } from "@/types/api";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useThemes() {
  const { sourceParam } = useSourceFilter();
  const url = sourceParam ? `/api/themes?source=${sourceParam}` : "/api/themes";
  return useSWR<ThemesResponse>(url, fetcher, { refreshInterval: 30000 });
}
