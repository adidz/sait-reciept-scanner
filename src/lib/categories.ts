import {
  Briefcase,
  Car,
  Film,
  Heart,
  ShoppingBag,
  Tag,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type CategoryId =
  | "food-dining"
  | "travel-transport"
  | "office-supplies"
  | "utilities"
  | "health-wellness"
  | "entertainment"
  | "shopping"
  | "other";

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  icon: LucideIcon;
  bgClass: string;
  textClass: string;
  borderClass: string;
  chartColor: string;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: "food-dining",
    label: "Food & Dining",
    icon: UtensilsCrossed,
    bgClass: "bg-orange-100",
    textClass: "text-orange-800",
    borderClass: "border-orange-200",
    chartColor: "#f97316",
  },
  {
    id: "travel-transport",
    label: "Travel & Transport",
    icon: Car,
    bgClass: "bg-blue-100",
    textClass: "text-blue-800",
    borderClass: "border-blue-200",
    chartColor: "#3b82f6",
  },
  {
    id: "office-supplies",
    label: "Office & Supplies",
    icon: Briefcase,
    bgClass: "bg-slate-100",
    textClass: "text-slate-800",
    borderClass: "border-slate-200",
    chartColor: "#64748b",
  },
  {
    id: "utilities",
    label: "Utilities",
    icon: Zap,
    bgClass: "bg-amber-100",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    chartColor: "#f59e0b",
  },
  {
    id: "health-wellness",
    label: "Health & Wellness",
    icon: Heart,
    bgClass: "bg-emerald-100",
    textClass: "text-emerald-800",
    borderClass: "border-emerald-200",
    chartColor: "#10b981",
  },
  {
    id: "entertainment",
    label: "Entertainment",
    icon: Film,
    bgClass: "bg-purple-100",
    textClass: "text-purple-800",
    borderClass: "border-purple-200",
    chartColor: "#a855f7",
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: ShoppingBag,
    bgClass: "bg-pink-100",
    textClass: "text-pink-800",
    borderClass: "border-pink-200",
    chartColor: "#ec4899",
  },
  {
    id: "other",
    label: "Other",
    icon: Tag,
    bgClass: "bg-zinc-100",
    textClass: "text-zinc-800",
    borderClass: "border-zinc-200",
    chartColor: "#71717a",
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryConfig> = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, CategoryConfig>;

const OTHER_CATEGORY = CATEGORY_MAP.other;

export function getCategoryConfig(id: string): CategoryConfig {
  return CATEGORY_MAP[id as CategoryId] ?? OTHER_CATEGORY;
}
