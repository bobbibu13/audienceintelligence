"use client";

import { useState } from "react";
import { usePainPoints } from "@/hooks/usePainPoints";
import { PainPointTable } from "@/components/pain-points/PainPointTable";
import { SeverityDistributionChart } from "@/components/pain-points/SeverityDistributionChart";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Input";
import { LoadingState } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function PainPointsPage() {
  const [severity, setSeverity] = useState<number | undefined>();
  const [category, setCategory] = useState("");
  const [resolved, setResolved] = useState<boolean | undefined>(false);

  const { data, isLoading } = usePainPoints({ severity, category, resolved });
  const { data: statsData } = useSWR("/api/pain-points?limit=500", fetcher);

  const severityDist = statsData
    ? [1, 2, 3, 4, 5].map((s) => ({
        severity: s,
        count: statsData.painPoints?.filter((p: { severity: number }) => p.severity === s).length || 0,
      }))
    : [];

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-lg font-bold text-zinc-100">Pain Points</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Extracted and categorized audience pain points
        </p>
      </div>

      {/* Charts + filters row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Severity Distribution</h2>
          </CardHeader>
          <CardContent>
            <SeverityDistributionChart data={severityDist} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Filters</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Select
                label="Severity"
                value={severity?.toString() || ""}
                onChange={(e) => setSeverity(e.target.value ? parseInt(e.target.value) : undefined)}
                options={[
                  { value: "", label: "All severities" },
                  { value: "5", label: "5 — Critical" },
                  { value: "4", label: "4 — High" },
                  { value: "3", label: "3 — Medium" },
                  { value: "2", label: "2 — Mild" },
                  { value: "1", label: "1 — Low" },
                ]}
              />
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={[
                  { value: "", label: "All categories" },
                  { value: "pain_point", label: "Pain Point" },
                  { value: "feature_request", label: "Feature Request" },
                  { value: "competitor_frustration", label: "Competitor" },
                ]}
              />
              <Select
                label="Status"
                value={resolved === undefined ? "all" : resolved ? "resolved" : "open"}
                onChange={(e) => {
                  if (e.target.value === "all") setResolved(undefined);
                  else if (e.target.value === "resolved") setResolved(true);
                  else setResolved(false);
                }}
                options={[
                  { value: "open", label: "Open only" },
                  { value: "resolved", label: "Resolved only" },
                  { value: "all", label: "All" },
                ]}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-300">Pain Points</h2>
            {data && (
              <Badge variant="muted" size="sm">{data.total} total</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState />
          ) : (
            <PainPointTable painPoints={data?.painPoints || []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
