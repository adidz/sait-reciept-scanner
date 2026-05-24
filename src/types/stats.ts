import type { Expense } from "@/types/expense";

export interface TopCategory {
  category: string;
  amount: number;
}

export interface DashboardStatsResponse {
  total: number;
  count: number;
  byCategory: Record<string, number>;
  dailyTotals: Record<string, number>;
  avgPerDay: number;
  topCategory: TopCategory | null;
  previousMonth: {
    total: number;
    count: number;
    avgPerDay: number;
    topCategory: TopCategory | null;
  };
  recentExpenses: Expense[];
}
