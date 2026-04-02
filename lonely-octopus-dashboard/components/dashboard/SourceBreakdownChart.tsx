"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS: Record<string, string> = {
  youtube: "#ef4444",
  linkedin: "#0ea5e9",
  csv: "#10b981",
};

interface SourceData {
  source_id: number;
  source_label: string;
  source_type: string;
  count: number;
}

export function SourceBreakdownChart({ data }: { data: SourceData[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-zinc-600 text-sm">
        No sources yet
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: d.source_label,
    value: d.count,
    type: d.source_type,
  }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={45}
          outerRadius={70}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell
              key={index}
              fill={COLORS[entry.type] || "#6366f1"}
              strokeWidth={0}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 6, fontSize: 12 }}
          itemStyle={{ color: "#a1a1aa" }}
          formatter={(value) => [`${value} comments`, ""]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(value) => <span style={{ fontSize: 12, color: "#a1a1aa" }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
