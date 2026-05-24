"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { getCategoryConfig } from "@/lib/categories";
import { formatCurrency } from "@/lib/utils";

interface CategoryChartProps {
  byCategory: Record<string, number>;
  total: number;
}

interface ChartSlice {
  category: string;
  name: string;
  value: number;
  fill: string;
}

export function CategoryChart({ byCategory, total }: CategoryChartProps) {
  const chartData: ChartSlice[] = Object.entries(byCategory)
    .map(([category, value]) => {
      const config = getCategoryConfig(category);
      return {
        category,
        name: config.label,
        value,
        fill: config.chartColor,
      };
    })
    .sort((a, b) => b.value - a.value);

  if (chartData.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center rounded-xl border border-zinc-200 bg-white text-sm text-zinc-500">
        No spending data for this month
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-zinc-900">Spending by Category</h3>
      <div className="relative mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={105}
              paddingAngle={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.category} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as ChartSlice;
                const pct = total > 0 ? (item.value / total) * 100 : 0;
                return (
                  <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-md">
                    <p className="font-medium text-zinc-900">{item.name}</p>
                    <p className="text-zinc-600">
                      {formatCurrency(item.value, "CAD")} ({pct.toFixed(1)}%)
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Total</p>
          <p className="text-lg font-semibold text-zinc-900">
            {formatCurrency(total, "CAD")}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {chartData.map((entry) => (
          <div key={entry.category} className="inline-flex items-center gap-2 text-xs text-zinc-600">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: entry.fill }}
            />
            {entry.name}
          </div>
        ))}
      </div>
    </div>
  );
}
