import { cn } from "@/lib/utils/cn";

const severityConfig = [
  { label: "Low", color: "text-slate-300 bg-slate-800 border-slate-700" },
  { label: "Mild", color: "text-blue-300 bg-blue-900/40 border-blue-700/50" },
  { label: "Medium", color: "text-amber-300 bg-amber-900/40 border-amber-700/50" },
  { label: "High", color: "text-orange-300 bg-orange-900/40 border-orange-700/50" },
  { label: "Critical", color: "text-red-300 bg-red-900/40 border-red-700/50" },
];

export function SeverityBadge({
  severity,
  showLabel = true,
  size = "md",
}: {
  severity: number;
  showLabel?: boolean;
  size?: "sm" | "md";
}) {
  const cfg = severityConfig[Math.min(severity - 1, 4)] || severityConfig[0];
  const isCritical = severity >= 4;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border font-medium",
        cfg.color,
        size === "sm" ? "text-[11px] px-1.5 py-0.5" : "text-xs px-2 py-1"
      )}
    >
      {isCritical && <span>🔥</span>}
      {severity}/5
      {showLabel && ` · ${cfg.label}`}
    </span>
  );
}

export function SeverityDot({ severity }: { severity: number }) {
  const colors = ["bg-slate-500", "bg-blue-500", "bg-amber-500", "bg-orange-500", "bg-red-500"];
  return (
    <span
      className={cn("inline-block w-2 h-2 rounded-full shrink-0", colors[Math.min(severity - 1, 4)])}
    />
  );
}
