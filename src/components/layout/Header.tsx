import Link from "next/link";
import { Plus } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const today = formatDate(new Date(), "EEEE, MMMM d, yyyy");

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-zinc-200/80 bg-[#fafafa]/95 px-6 backdrop-blur-sm">
      <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
        {title}
      </h1>

      <div className="flex items-center gap-4">
        <time
          dateTime={new Date().toISOString().slice(0, 10)}
          className="hidden text-sm text-zinc-500 sm:block"
        >
          {today}
        </time>

        <Link
          href="/expenses"
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add Expense</span>
          <span className="sm:hidden">Add</span>
        </Link>
      </div>
    </header>
  );
}
