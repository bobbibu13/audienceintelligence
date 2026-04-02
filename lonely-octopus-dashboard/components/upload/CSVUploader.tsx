"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import Papa from "papaparse";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface CSVUploaderProps {
  onSuccess?: (result: { added: number; skipped: number }) => void;
}

export function CSVUploader({ onSuccess }: CSVUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({ body: "" });
  const [label, setLabel] = useState("");
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);
  const [error, setError] = useState("");

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setFile(f);
    setLabel(f.name.replace(/\.csv$/i, ""));
    setResult(null);
    setError("");

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
        preview: 10,
      });
      setHeaders(parsed.meta.fields || []);
      setPreview(parsed.data);
      // Auto-detect body column
      const bodyCol = parsed.meta.fields?.find((h) =>
        ["body", "comment", "text", "feedback", "response", "message"].includes(h.toLowerCase())
      ) || "";
      setMapping({ body: bodyCol, author: "", published_at: "" });
    };
    reader.readAsText(f);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"], "application/vnd.ms-excel": [".csv"] },
    maxFiles: 1,
  });

  const handleUpload = async () => {
    if (!file || !mapping.body) return;
    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mapping", JSON.stringify(mapping));
    formData.append("label", label || file.name);

    try {
      const res = await fetch("/api/ingest/csv", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        onSuccess?.(data);
        setFile(null);
        setHeaders([]);
        setPreview([]);
      } else {
        setError(data.error || "Upload failed");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const headerOptions = [{ value: "", label: "— not mapped —" }, ...headers.map((h) => ({ value: h, label: h }))];

  return (
    <div className="space-y-5">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors",
          isDragActive ? "border-blue-500 bg-blue-900/10" : "border-zinc-700 hover:border-zinc-600"
        )}
      >
        <input {...getInputProps()} />
        <p className="text-zinc-400 text-sm">
          {file ? (
            <span className="text-blue-400 font-medium">{file.name}</span>
          ) : isDragActive ? (
            "Drop the CSV here…"
          ) : (
            <>Drag & drop a CSV file here, or <span className="text-blue-400">click to browse</span></>
          )}
        </p>
        {file && (
          <p className="text-xs text-zinc-600 mt-1">{headers.length} columns · {preview.length}+ rows detected</p>
        )}
      </div>

      {/* Column mapping */}
      {headers.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-4">
          <h3 className="text-sm font-medium text-zinc-300">Map columns</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Comment body *"
              options={headerOptions}
              value={mapping.body}
              onChange={(e) => setMapping((m) => ({ ...m, body: e.target.value }))}
            />
            <Select
              label="Author (optional)"
              options={headerOptions}
              value={mapping.author || ""}
              onChange={(e) => setMapping((m) => ({ ...m, author: e.target.value }))}
            />
            <Select
              label="Date (optional)"
              options={headerOptions}
              value={mapping.published_at || ""}
              onChange={(e) => setMapping((m) => ({ ...m, published_at: e.target.value }))}
            />
          </div>

          {/* Preview table */}
          {preview.length > 0 && mapping.body && (
            <div>
              <p className="text-xs text-zinc-500 mb-2">Preview (first {preview.length} rows):</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-zinc-700">
                      {[mapping.body, mapping.author, mapping.published_at].filter(Boolean).map((col) => (
                        <th key={col} className="text-left py-1.5 px-2 text-zinc-500 font-medium">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 5).map((row, i) => (
                      <tr key={i} className="border-b border-zinc-800/50">
                        {[mapping.body, mapping.author, mapping.published_at].filter(Boolean).map((col) => (
                          <td key={col} className="py-1.5 px-2 text-zinc-400 max-w-xs truncate">
                            {row[col!] || <span className="text-zinc-700">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            onClick={handleUpload}
            loading={uploading}
            disabled={!mapping.body}
          >
            Import {preview.length}+ rows
          </Button>
        </div>
      )}

      {result && (
        <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-3 text-sm text-emerald-300">
          ✓ Imported {result.added} comments ({result.skipped} duplicates skipped)
        </div>
      )}
      {error && (
        <div className="bg-red-900/20 border border-red-700/40 rounded-lg p-3 text-sm text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
