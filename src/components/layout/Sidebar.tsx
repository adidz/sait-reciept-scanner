"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  LayoutDashboard,
  List,
  Receipt,
  Settings,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/scan", label: "Scan Receipt", icon: Camera },
  { href: "/expenses", label: "Expenses", icon: List },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

interface SidebarProps {
  monthTotalSpend: number;
}

export function Sidebar({ monthTotalSpend }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-16 flex-col bg-[#0f172a] lg:w-60">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-3 lg:px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
          <Receipt className="h-5 w-5" />
        </div>
        <span className="hidden truncate text-lg font-semibold tracking-tight text-white lg:block">
          ReceiptIQ
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-l-2 border-emerald-400 bg-emerald-500/10 pl-[10px] text-emerald-400"
                  : "border-l-2 border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="hidden truncate lg:block">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 lg:p-4">
        <div className="rounded-lg bg-white/5 px-3 py-3">
          <p className="hidden text-xs font-medium uppercase tracking-wider text-slate-500 lg:block">
            This month
          </p>
          <p
            className="truncate text-sm font-semibold text-white lg:mt-1 lg:text-base"
            title={formatCurrency(monthTotalSpend, "CAD")}
          >
            {formatCurrency(monthTotalSpend, "CAD")}
          </p>
        </div>
      </div>
    </aside>
  );
}
