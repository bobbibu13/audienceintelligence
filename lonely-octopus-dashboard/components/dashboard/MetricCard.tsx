import { cn } from "@/lib/utils/cn";

interface MetricCardProps {
  label: string;
  value: string | number;
  delta?: number;
  suffix?: string;
  icon?: string;
  className?: string;
}

export function MetricCard({ label, value, delta, suffix, icon, className }: MetricCardProps) {
  const isPositive = delta !== undefined && delta > 0;
  const isNegative = delta !== undefined && delta < 0;

  return (
    <div className={cn("bg-zinc-900 border border-zinc-800 rounded-lg p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-zinc-500 uppercase tracking-wide font-medium">{label}</p>
        {icon && <span className="text-zinc-600 text-lg">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-zinc-100 tabular-nums">{value}</span>
        {suffix && <span className="text-sm text-zinc-500">{suffix}</span>}
      </div>
      {delta !== undefined && (
        <p className={cn("text-xs mt-1", isPositive ? "text-emerald-400" : isNegative ? "text-red-400" : "text-zinc-500")}>
          {isPositive ? "+" : ""}{delta} vs last week
        </p>
      )}
    </div>
  );
}

export function MetricsRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{children}</div>;
}
