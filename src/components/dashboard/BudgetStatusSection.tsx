import { getCategoryConfig } from "@/lib/categories";
import { BudgetProgress } from "@/components/dashboard/BudgetProgress";
import type { Budget } from "@/types/budget";

interface BudgetStatusSectionProps {
  byCategory: Record<string, number>;
  budgets: Budget[];
  currency?: string;
}

export function BudgetStatusSection({
  byCategory,
  budgets,
  currency = "CAD",
}: BudgetStatusSectionProps) {
  const budgetMap = Object.fromEntries(
    budgets.map((budget) => [budget.category, budget.monthly_limit]),
  );

  const items = Object.entries(byCategory)
    .filter(([category, spent]) => {
      const budget = budgetMap[category];
      return budget !== undefined && budget > 0 && spent > 0;
    })
    .map(([category, spent]) => ({
      category,
      spent,
      budget: budgetMap[category],
    }))
    .sort((a, b) => b.spent / b.budget - a.spent / a.budget);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Budget Status</h3>
        <p className="mt-3 text-sm text-zinc-500">
          Set category budgets in Settings to track spending against limits.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-zinc-900">Budget Status</h3>
      <div className="mt-4 space-y-5">
        {items.map((item) => (
          <BudgetProgress
            key={item.category}
            category={item.category}
            spent={item.spent}
            budget={item.budget}
            currency={currency}
          />
        ))}
      </div>
    </div>
  );
}

export function getBudgetWarnings(
  byCategory: Record<string, number>,
  budgets: Budget[],
): { category: string; label: string; percent: number }[] {
  const budgetMap = Object.fromEntries(
    budgets.map((budget) => [budget.category, budget.monthly_limit]),
  );

  return Object.entries(byCategory)
    .map(([category, spent]) => {
      const budget = budgetMap[category];
      if (!budget || budget <= 0) {
        return null;
      }
      const percent = (spent / budget) * 100;
      if (percent < 85) {
        return null;
      }
      return {
        category,
        label: getCategoryConfig(category).label,
        percent,
      };
    })
    .filter((item): item is { category: string; label: string; percent: number } =>
      item !== null,
    )
    .sort((a, b) => b.percent - a.percent);
}
