"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

const STAGES = [
  "Fetching comments…",
  "Clustering batches…",
  "Merging themes…",
  "Extracting pain points…",
  "Saving results…",
];

export function ClusterTriggerButton() {
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<{ themesGenerated: number; commentsProcessed: number } | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleCluster = async () => {
    setRunning(true);
    setError("");
    setResult(null);
    setStage(0);

    // Simulate stage progression while waiting
    const interval = setInterval(() => {
      setStage((s) => Math.min(s + 1, STAGES.length - 1));
    }, 8000);

    try {
      const res = await fetch("/api/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      clearInterval(interval);

      if (res.ok) {
        const data = await res.json();
        setResult(data);
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || "Clustering failed");
      }
    } catch (e) {
      clearInterval(interval);
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <Button variant="primary" onClick={handleCluster} loading={running}>
        {running ? STAGES[stage] : "Run AI Clustering"}
      </Button>

      {result && !running && (
        <p className="text-sm text-emerald-400">
          ✓ Generated {result.themesGenerated} themes from {result.commentsProcessed} comments
        </p>
      )}
      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}
    </div>
  );
}
