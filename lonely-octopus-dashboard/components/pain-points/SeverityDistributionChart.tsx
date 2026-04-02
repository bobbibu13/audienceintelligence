"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const SEVERITY_COLORS = ["#64748b", "#3b82f6", "#f59e0b", "#f97316", "#ef4444"];
const SEVERITY_LABELS = ["Low", "Mild", "Medium", "High", "Critical"];

interface SeverityData { severity: number; count: number }

export function SeverityDistributionChart({ data }: { data: SeverityData[] }) {
  // Fill missing levels with 0
  const chartData = [1, 2, 3, 4, 5].map((s) => ({
    severity: s,
    label: SEVERITY_LABELS[s - 1],
    count: data.find((d) => d.severity === s)?.count || 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "#71717a" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis tick={{ fontSize: 11, fill: "#71717a" }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 6, fontSize: 12 }}
          cursor={{ fill: "rgba(255,255,255,0.03)" }}
          formatter={(value) => [`${value} issues`, "Count"]}
        />
        <Bar dataKey="count" radius={[3, 3, 0, 0]}>
          {chartData.map((entry, index) => (
            <Cell key={index} fill={SEVERITY_COLORS[index]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
