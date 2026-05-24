"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";

const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/scan": "Scan Receipt",
  "/expenses": "Expenses",
  "/settings": "Settings",
};

interface AppShellProps {
  children: React.ReactNode;
  monthTotalSpend: number;
}

export function AppShell({ children, monthTotalSpend }: AppShellProps) {
  const pathname = usePathname();
  const title = PAGE_TITLES[pathname] ?? "ReceiptIQ";

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar monthTotalSpend={monthTotalSpend} />

      <div className="flex min-h-screen flex-col pl-16 lg:pl-60">
        <Header title={title} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
