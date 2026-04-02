"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format, parseISO } from "date-fns";

interface TrendPoint { date: string; count: number }

export function TrendOverviewChart({ data }: { data: TrendPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-zinc-600 text-sm">
        No data yet — ingest some comments to see trends
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="commentGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#4d76ff" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#4d76ff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => {
            try { return format(parseISO(d), "MMM d"); } catch { return d; }
          }}
          tick={{ fontSize: 11, fill: "#71717a" }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis tick={{ fontSize: 11, fill: "#71717a" }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 6, fontSize: 12 }}
          labelStyle={{ color: "#a1a1aa" }}
          itemStyle={{ color: "#818cf8" }}
          labelFormatter={(d) => { try { return format(parseISO(d as string), "MMM d, yyyy"); } catch { return d; } }}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#4d76ff"
          strokeWidth={2}
          fill="url(#commentGrad)"
          name="Comments"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
