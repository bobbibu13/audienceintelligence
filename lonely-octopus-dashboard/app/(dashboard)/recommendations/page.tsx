"use client";

import { useState } from "react";
import { useRecommendations } from "@/hooks/useRecommendations";
import { RecommendationCard } from "@/components/recommendations/RecommendationCard";
import { Button } from "@/components/ui/Button";
import { LoadingState, EmptyState } from "@/components/ui/Spinner";
import { RelativeTime } from "@/components/ui/RelativeTime";

export default function RecommendationsPage() {
  const { data, isLoading, mutate } = useRecommendations();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/recommendations", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Generation failed");
      } else {
        mutate();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const recs = data?.recommendations || [];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-zinc-100">Feature Recommendations</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            AI-generated suggestions based on audience pain patterns
            {data?.generatedAt && (
              <span className="ml-2 text-zinc-600">
                · Generated <RelativeTime date={data.generatedAt} />
              </span>
            )}
          </p>
        </div>
        <Button variant="primary" onClick={handleGenerate} loading={generating} className="shrink-0">
          Generate Recommendations
        </Button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700/40 rounded-lg p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingState />
      ) : recs.length === 0 ? (
        <EmptyState
          title="No recommendations yet"
          description="Click 'Generate Recommendations' after running AI clustering and having at least 3 pain points."
          icon="✦"
        />
      ) : (
        <div className="space-y-3">
          {recs.map((rec) => (
            <RecommendationCard key={rec.id} rec={rec} />
          ))}
        </div>
      )}
    </div>
  );
}
