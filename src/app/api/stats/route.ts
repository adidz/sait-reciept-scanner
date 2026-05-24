import { NextResponse } from "next/server";
import {
  getDashboardStats,
  getExpenses,
  getMonthDateRange,
  getPreviousMonth,
  initDB,
} from "@/lib/db";
import type { DashboardStatsResponse } from "@/types/stats";

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export async function GET(request: Request) {
  try {
    initDB();

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month")?.trim() || getCurrentMonth();

    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json(
        { error: "month must be in YYYY-MM format" },
        { status: 400 },
      );
    }

    const stats = getDashboardStats(month);
    const previousMonthKey = getPreviousMonth(month);
    const previousStats = getDashboardStats(previousMonthKey);
    const { dateFrom, dateTo } = getMonthDateRange(month);
    const recentExpenses = getExpenses({ dateFrom, dateTo }).slice(0, 5);

    const payload: DashboardStatsResponse = {
      total: stats.total,
      count: stats.count,
      byCategory: stats.byCategory,
      dailyTotals: stats.dailyTotals,
      avgPerDay: stats.avgPerDay,
      topCategory: stats.topCategory,
      previousMonth: {
        total: previousStats.total,
        count: previousStats.count,
        avgPerDay: previousStats.avgPerDay,
        topCategory: previousStats.topCategory,
      },
      recentExpenses,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 },
    );
  }
}
