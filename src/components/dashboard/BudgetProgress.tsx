import { getCategoryConfig } from "@/lib/categories";
import { formatCurrency } from "@/lib/utils";

interface BudgetProgressProps {
  category: string;
  spent: number;
  budget: number;
  currency: string;
}

function getProgressColor(percent: number, isOver: boolean): string {
  if (isOver || percent > 85) {
    return "bg-red-500";
  }
  if (percent >= 60) {
    return "bg-amber-500";
  }
  return "bg-emerald-500";
}

export function BudgetProgress({
  category,
  spent,
  budget,
  currency,
}: BudgetProgressProps) {
  const config = getCategoryConfig(category);
  const Icon = config.icon;
  const percent = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const displayPercent = budget > 0 ? (spent / budget) * 100 : 0;
  const isOver = spent > budget;
  const barColor = getProgressColor(displayPercent, isOver);
  const overBy = spent - budget;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${config.bgClass} ${config.textClass}`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium text-zinc-900">{config.label}</span>
        </div>
        {isOver ? (
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200">
            Over budget by {formatCurrency(overBy, currency)}
          </span>
        ) : null}
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${isOver ? 100 : percent}%` }}
        />
      </div>

      <p className="text-xs text-zinc-500">
        {formatCurrency(spent, currency)} spent of {formatCurrency(budget, currency)}{" "}
        budget
        {!isOver ? ` (${displayPercent.toFixed(0)}%)` : null}
      </p>
    </div>
  );
}
