"use client";

import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/Spinner";
import { RelativeTime } from "@/components/ui/RelativeTime";
import type { Source } from "@/types/db";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const TYPE_ICONS: Record<string, string> = { youtube: "▶", linkedin: "in", csv: "↑" };

function SourceRow({ source, onDelete, onSync }: {
  source: Source;
  onDelete: (id: number) => void;
  onSync: (source: Source) => void;
}) {
  return (
    <tr className="border-b border-zinc-800/50 hover:bg-zinc-900/30">
      <td className="py-3 px-4">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded bg-zinc-800 flex items-center justify-center text-xs text-zinc-400 shrink-0">
            {TYPE_ICONS[source.type] || "?"}
          </span>
          <div>
            <p className="text-sm text-zinc-200 font-medium">{source.label}</p>
            {source.external_id && (
              <p className="text-xs text-zinc-600 truncate max-w-48">{source.external_id}</p>
            )}
          </div>
        </div>
      </td>
      <td className="py-3 px-4">
        <Badge variant="muted" size="sm">{source.type}</Badge>
      </td>
      <td className="py-3 px-4">
        <Badge
          variant={source.status === "success" ? "success" : source.status === "error" ? "danger" : source.status === "running" ? "info" : "muted"}
          size="sm"
        >
          {source.status}
        </Badge>
      </td>
      <td className="py-3 px-4 text-xs text-zinc-500">
        {source.last_synced_at
          ? <RelativeTime date={source.last_synced_at} />
          : "Never"}
      </td>
      <td className="py-3 px-4 text-right">
        <div className="flex items-center gap-2 justify-end">
          {source.type !== "csv" && (
            <Button size="sm" variant="secondary" onClick={() => onSync(source)}>
              Sync now
            </Button>
          )}
          <Button size="sm" variant="danger" onClick={() => onDelete(source.id)}>
            Remove
          </Button>
        </div>
      </td>
    </tr>
  );
}

export default function SourcesPage() {
  const { data, isLoading, mutate } = useSWR<{ sources: Source[] }>("/api/sources", fetcher);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addType, setAddType] = useState<"youtube" | "linkedin">("youtube");
  const [form, setForm] = useState({ label: "", externalId: "", apiKey: "" });
  const [adding, setAdding] = useState(false);
  const [syncing, setSyncing] = useState<number | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    const config = addType === "youtube" && form.apiKey ? { apiKey: form.apiKey } : {};
    await fetch("/api/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: addType, label: form.label, externalId: form.externalId, config }),
    });
    mutate();
    setShowAddForm(false);
    setForm({ label: "", externalId: "", apiKey: "" });
    setAdding(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this source and all its comments?")) return;
    await fetch(`/api/sources/${id}`, { method: "DELETE" });
    mutate();
  };

  const handleSync = async (source: Source) => {
    setSyncing(source.id);
    const endpoint = source.type === "youtube" ? "/api/ingest/youtube" : "/api/ingest/linkedin";
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: source.id }),
    });
    mutate();
    setSyncing(null);
  };

  const sources = data?.sources || [];

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-zinc-100">Sources</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Manage data ingestion sources</p>
        </div>
        <Button variant="primary" onClick={() => setShowAddForm((v) => !v)}>
          {showAddForm ? "Cancel" : "+ Add Source"}
        </Button>
      </div>

      {/* Add source form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-medium text-zinc-300">Add New Source</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="flex gap-2">
                {(["youtube", "linkedin"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setAddType(t)}
                    className={`px-3 py-1.5 rounded text-sm transition-colors ${
                      addType === t ? "bg-zinc-700 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    {TYPE_ICONS[t]} {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Label"
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="e.g. Tina Huang YouTube"
                  required
                />
                <Input
                  label={addType === "youtube" ? "Video or Channel ID/URL" : "Organization ID"}
                  value={form.externalId}
                  onChange={(e) => setForm((f) => ({ ...f, externalId: e.target.value }))}
                  placeholder={addType === "youtube" ? "https://youtube.com/watch?v=..." : "12345678"}
                />
                {addType === "youtube" && (
                  <Input
                    label="API Key (optional, uses env default)"
                    value={form.apiKey}
                    onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
                    placeholder="AIza..."
                  />
                )}
              </div>
              <Button type="submit" variant="primary" loading={adding}>Add Source</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Sources table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState />
          ) : sources.length === 0 ? (
            <div className="text-center py-12 text-zinc-600">
              <p className="text-sm">No sources configured</p>
              <p className="text-xs mt-1">Add a YouTube or LinkedIn source to start ingesting data</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left py-2 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Source</th>
                  <th className="text-left py-2 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Type</th>
                  <th className="text-left py-2 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Status</th>
                  <th className="text-left py-2 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Last Synced</th>
                  <th className="py-2 px-4"></th>
                </tr>
              </thead>
              <tbody>
                {sources.map((s) => (
                  <SourceRow
                    key={s.id}
                    source={{ ...s, status: syncing === s.id ? "running" : s.status }}
                    onDelete={handleDelete}
                    onSync={handleSync}
                  />
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
