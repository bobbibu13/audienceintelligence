"use client";

import useSWR from "swr";
import { useSourceFilter } from "@/context/SourceFilterContext";
import type { PainPointsResponse } from "@/types/api";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function usePainPoints(opts?: {
  severity?: number;
  category?: string;
  themeId?: number;
  resolved?: boolean;
  page?: number;
}) {
  const { sourceParam } = useSourceFilter();
  const params = new URLSearchParams();
  if (sourceParam) params.set("source", sourceParam);
  if (opts?.severity) params.set("severity", String(opts.severity));
  if (opts?.category) params.set("category", opts.category);
  if (opts?.themeId) params.set("theme", String(opts.themeId));
  if (opts?.resolved !== undefined) params.set("resolved", String(opts.resolved));
  if (opts?.page) params.set("page", String(opts.page));

  const url = `/api/pain-points?${params.toString()}`;
  return useSWR<PainPointsResponse>(url, fetcher, { refreshInterval: 30000 });
}
