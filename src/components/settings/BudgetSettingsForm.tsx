"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { Toast } from "@/components/shared/Toast";
import type { Budget } from "@/types/budget";

export function BudgetSettingsForm() {
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    const fetchBudgets = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/budgets");
        const payload = (await response.json()) as {
          data: Budget[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to load budgets");
        }

        const nextLimits: Record<string, string> = {};
        for (const category of CATEGORIES) {
          const existing = payload.data.find(
            (budget) => budget.category === category.id,
          );
          nextLimits[category.id] = existing
            ? String(existing.monthly_limit)
            : "";
        }
        setLimits(nextLimits);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load budgets");
      } finally {
        setIsLoading(false);
      }
    };

    void fetchBudgets();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const budgets = CATEGORIES.map((category) => ({
        category: category.id,
        monthly_limit: Number(limits[category.id] || 0),
      }));

      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budgets }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to save budgets");
      }

      setShowToast(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save budgets");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Loading budgets...
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-zinc-900">Monthly Budgets</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Set a spending limit for each category. Leave blank to skip.
          </p>
        </div>

        <div className="space-y-4">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <div
                key={category.id}
                className="flex flex-col gap-3 border-b border-zinc-100 pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${category.bgClass} ${category.textClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium text-zinc-900">
                    {category.label}
                  </span>
                </div>
                <div className="relative sm:w-48">
                  <span className="pointer-events-none absolute left-3 top-2.5 text-sm text-zinc-400">
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={limits[category.id] ?? ""}
                    onChange={(event) =>
                      setLimits((prev) => ({
                        ...prev,
                        [category.id]: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-zinc-300 py-2 pl-7 pr-3 text-sm outline-none ring-zinc-900 focus:ring-2"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

        <div className="mt-6">
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isSaving ? "Saving..." : "Save Budgets"}
          </button>
        </div>
      </div>

      {showToast ? (
        <Toast message="Budgets saved!" onClose={() => setShowToast(false)} />
      ) : null}
    </>
  );
}
