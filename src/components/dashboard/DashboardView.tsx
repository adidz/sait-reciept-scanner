"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  Loader2,
  Receipt,
  Tag,
  Wallet,
  X,
} from "lucide-react";
import {
  BudgetStatusSection,
  getBudgetWarnings,
} from "@/components/dashboard/BudgetStatusSection";
import { CategoryChart } from "@/components/dashboard/CategoryChart";
import { KPICard } from "@/components/dashboard/KPICard";
import { RecentExpenses } from "@/components/dashboard/RecentExpenses";
import { SpendTrendChart } from "@/components/dashboard/SpendTrendChart";
import {
  downloadExpensesCsv,
  getMonthRange,
} from "@/lib/export-csv";
import { getCategoryConfig } from "@/lib/categories";
import { formatCurrency } from "@/lib/utils";
import type { Budget } from "@/types/budget";
import type { DashboardStatsResponse } from "@/types/stats";

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: string): string {
  const [year, monthNum] = month.split("-").map(Number);
  return new Date(year, monthNum - 1, 1).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });
}

function calcTrend(
  current: number,
  previous: number,
): { direction: "up" | "down" | "flat"; label: string } {
  if (previous === 0 && current === 0) {
    return { direction: "flat", label: "vs last month" };
  }

  if (previous === 0) {
    return { direction: "up", label: "New this month" };
  }

  const change = ((current - previous) / previous) * 100;

  if (Math.abs(change) < 1) {
    return { direction: "flat", label: "vs last month" };
  }

  return {
    direction: change > 0 ? "up" : "down",
    label: `${change > 0 ? "+" : ""}${change.toFixed(0)}% vs last month`,
  };
}

export function DashboardView() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [dismissedWarnings, setDismissedWarnings] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const [statsResponse, budgetsResponse] = await Promise.all([
          fetch(`/api/stats?month=${month}`),
          fetch("/api/budgets"),
        ]);

        const statsPayload = (await statsResponse.json()) as DashboardStatsResponse & {
          error?: string;
        };
        const budgetsPayload = (await budgetsResponse.json()) as {
          data: Budget[];
          error?: string;
        };

        if (!statsResponse.ok) {
          throw new Error(statsPayload.error ?? "Failed to load dashboard stats");
        }

        if (!budgetsResponse.ok) {
          throw new Error(budgetsPayload.error ?? "Failed to load budgets");
        }

        setStats(statsPayload);
        setBudgets(budgetsPayload.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard stats",
        );
      } finally {
        setIsLoading(false);
      }
    };

    void fetchDashboardData();
  }, [month]);

  const budgetWarnings = useMemo(() => {
    if (!stats) {
      return [];
    }
    return getBudgetWarnings(stats.byCategory, budgets);
  }, [stats, budgets]);

  const visibleWarnings = budgetWarnings.filter(
    (warning) => !dismissedWarnings.has(warning.category),
  );

  const handleExportThisMonth = async () => {
    setIsExporting(true);
    setExportError(null);

    try {
      const { dateFrom, dateTo } = getMonthRange(month);
      const params = new URLSearchParams({ dateFrom, dateTo });
      await downloadExpensesCsv(params.toString());
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export expenses",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const topCategoryLabel = stats?.topCategory
    ? getCategoryConfig(stats.topCategory.category).label
    : "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Overview</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {formatMonthLabel(month)} spending summary
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none ring-zinc-900 focus:ring-2"
          />
          <button
            type="button"
            onClick={() => void handleExportThisMonth()}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting ? "Exporting..." : "Export This Month"}
          </button>
        </div>
      </div>

      {visibleWarnings.length > 0 ? (
        <div className="space-y-2">
          {visibleWarnings.map((warning) => (
            <div
              key={warning.category}
              className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <p>
                ⚠️ {warning.label} is at {warning.percent.toFixed(0)}% of your
                monthly budget
              </p>
              <button
                type="button"
                onClick={() =>
                  setDismissedWarnings((prev) => new Set(prev).add(warning.category))
                }
                className="rounded-md p-1 text-amber-700 hover:bg-amber-100"
                aria-label="Dismiss warning"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {exportError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {exportError}
        </div>
      ) : null}

      {isLoading || !stats ? (
        <div className="rounded-xl border border-zinc-200 bg-white px-6 py-24 text-center text-sm text-zinc-500">
          Loading dashboard...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KPICard
              label="Total Spent This Month"
              value={formatCurrency(stats.total, "CAD")}
              icon={Wallet}
              iconClassName="bg-emerald-50 text-emerald-700"
              trend={calcTrend(stats.total, stats.previousMonth.total)}
            />
            <KPICard
              label="Number of Expenses"
              value={String(stats.count)}
              icon={Receipt}
              iconClassName="bg-blue-50 text-blue-700"
              trend={calcTrend(stats.count, stats.previousMonth.count)}
            />
            <KPICard
              label="Biggest Category"
              value={
                stats.topCategory
                  ? `${topCategoryLabel} · ${formatCurrency(stats.topCategory.amount, "CAD")}`
                  : "—"
              }
              icon={Tag}
              iconClassName="bg-purple-50 text-purple-700"
              trend={
                stats.topCategory && stats.previousMonth.topCategory
                  ? calcTrend(
                      stats.topCategory.amount,
                      stats.previousMonth.topCategory.amount,
                    )
                  : undefined
              }
            />
            <KPICard
              label="Daily Average"
              value={formatCurrency(stats.avgPerDay, "CAD")}
              icon={CalendarDays}
              iconClassName="bg-amber-50 text-amber-700"
              trend={calcTrend(stats.avgPerDay, stats.previousMonth.avgPerDay)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <CategoryChart byCategory={stats.byCategory} total={stats.total} />
            <SpendTrendChart
              month={month}
              dailyTotals={stats.dailyTotals}
              avgPerDay={stats.avgPerDay}
            />
          </div>

          <BudgetStatusSection
            byCategory={stats.byCategory}
            budgets={budgets}
            currency="CAD"
          />

          <RecentExpenses expenses={stats.recentExpenses} />
        </>
      )}
    </div>
  );
}
