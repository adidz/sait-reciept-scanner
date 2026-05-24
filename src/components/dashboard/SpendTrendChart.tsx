"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/utils";

interface SpendTrendChartProps {
  month: string;
  dailyTotals: Record<string, number>;
  avgPerDay: number;
}

function getDaysInMonth(month: string): string[] {
  const [year, monthNum] = month.split("-").map(Number);
  const days = new Date(year, monthNum, 0).getDate();

  return Array.from({ length: days }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    return `${month}-${day}`;
  });
}

export function SpendTrendChart({
  month,
  dailyTotals,
  avgPerDay,
}: SpendTrendChartProps) {
  const chartData = getDaysInMonth(month).map((date) => ({
    date,
    label: String(Number(date.slice(-2))),
    amount: dailyTotals[date] ?? 0,
  }));

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-zinc-900">Daily Spend</h3>
      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#71717a" }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#71717a" }}
              tickFormatter={(value: number) => `$${value}`}
              width={48}
            />
            <Tooltip
              cursor={{ fill: "#f4f4f5" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as { date: string; amount: number };
                return (
                  <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-md">
                    <p className="font-medium text-zinc-900">
                      {formatDate(item.date, "MMM d, yyyy")}
                    </p>
                    <p className="text-zinc-600">
                      {formatCurrency(item.amount, "CAD")}
                    </p>
                  </div>
                );
              }}
            />
            <ReferenceLine
              y={avgPerDay}
              stroke="#71717a"
              strokeDasharray="4 4"
              label={{
                value: "Avg",
                position: "insideTopRight",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <Bar dataKey="amount" fill="#18181b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
