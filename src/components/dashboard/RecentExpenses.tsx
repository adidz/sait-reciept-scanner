import Link from "next/link";
import { getCategoryConfig } from "@/lib/categories";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Expense } from "@/types/expense";

interface RecentExpensesProps {
  expenses: Expense[];
}

export function RecentExpenses({ expenses }: RecentExpensesProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-900">Recent Expenses</h3>
        <Link
          href="/expenses"
          className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          View all
        </Link>
      </div>

      {expenses.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500">No expenses recorded this month.</p>
      ) : (
        <ul className="mt-4 divide-y divide-zinc-100">
          {expenses.map((expense) => {
            const config = getCategoryConfig(expense.category);
            const Icon = config.icon;

            return (
              <li
                key={expense.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${config.bgClass} ${config.textClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-900">
                      {expense.merchant}
                    </p>
                    <p className="text-sm text-zinc-500">
                      {formatDate(expense.date)}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 font-medium text-zinc-900">
                  {formatCurrency(expense.total, "CAD")}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
