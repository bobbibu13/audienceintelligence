import { cn } from "@/lib/utils/cn";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info" | "muted";
  size?: "sm" | "md";
  className?: string;
}

const variants = {
  default: "bg-zinc-700 text-zinc-200",
  success: "bg-emerald-900/60 text-emerald-300 border border-emerald-700/50",
  warning: "bg-amber-900/60 text-amber-300 border border-amber-700/50",
  danger: "bg-red-900/60 text-red-300 border border-red-700/50",
  info: "bg-blue-900/60 text-blue-300 border border-blue-700/50",
  muted: "bg-zinc-800 text-zinc-400",
};

const sizes = {
  sm: "text-xs px-1.5 py-0.5",
  md: "text-xs px-2 py-1",
};

export function Badge({ children, variant = "default", size = "md", className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded font-medium", variants[variant], sizes[size], className)}>
      {children}
    </span>
  );
}
