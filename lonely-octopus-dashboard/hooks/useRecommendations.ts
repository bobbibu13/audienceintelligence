"use client";

import useSWR from "swr";
import type { RecommendationsResponse } from "@/types/api";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useRecommendations() {
  return useSWR<RecommendationsResponse>("/api/recommendations", fetcher, {
    refreshInterval: 60000,
  });
}
