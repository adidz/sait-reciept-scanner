import { getCategoryConfig } from "@/lib/categories";

export function CategoryBadge({ category }: { category: string }) {
  const config = getCategoryConfig(category);
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${config.bgClass} ${config.textClass} ${config.borderClass}`}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}
