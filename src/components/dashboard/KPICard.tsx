import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  iconClassName?: string;
  trend?: {
    direction: "up" | "down" | "flat";
    label: string;
  };
}

const trendStyles = {
  up: "text-emerald-600",
  down: "text-red-600",
  flat: "text-zinc-500",
};

export function KPICard({
  label,
  value,
  icon: Icon,
  iconClassName = "bg-zinc-100 text-zinc-600",
  trend,
}: KPICardProps) {
  const TrendIcon =
    trend?.direction === "up"
      ? ArrowUpRight
      : trend?.direction === "down"
        ? ArrowDownRight
        : Minus;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconClassName}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        {trend ? (
          <div
            className={`inline-flex items-center gap-1 text-xs font-medium ${trendStyles[trend.direction]}`}
          >
            <TrendIcon className="h-3.5 w-3.5" />
            {trend.label}
          </div>
        ) : null}
      </div>
      <p className="mt-4 text-sm font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
        {value}
      </p>
    </div>
  );
}
