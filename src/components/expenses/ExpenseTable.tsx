"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Pencil, Search, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { downloadExpensesCsv } from "@/lib/export-csv";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import type { Expense, ExpenseInput, ExpenseSortField } from "@/types/expense";

type SortKey = ExpenseSortField;
type SortDirection = "asc" | "desc";

const PAGE_SIZE = 20;

interface ApiListResponse {
  data: Expense[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface ApiSingleResponse {
  data: Expense;
  error?: string;
}

function useDebouncedValue(value: string, delay = 300): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [delay, value]);

  return debounced;
}

export function ExpenseTable({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [editForm, setEditForm] = useState<Partial<ExpenseInput>>({});
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  const filterQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    if (category) params.set("category", category);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    return params.toString();
  }, [category, dateFrom, dateTo, debouncedSearch]);

  const fetchExpenses = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(filterQueryString);
      params.set("page", String(currentPage));
      params.set("pageSize", String(PAGE_SIZE));
      params.set("sortBy", sortKey);
      params.set("sortOrder", sortDirection);

      const response = await fetch(`/api/expenses?${params.toString()}`);
      const payload = (await response.json()) as ApiListResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to fetch expenses");
      }
      setExpenses(payload.data);
      setTotalCount(payload.total);
      setTotalPages(payload.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch expenses");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [filterQueryString]);

  useEffect(() => {
    void fetchExpenses();
  }, [filterQueryString, refreshTrigger, currentPage, sortKey, sortDirection]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection("asc");
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setDateFrom("");
    setDateTo("");
  };

  const startEdit = (expense: Expense) => {
    setEditing(expense);
    setEditError(null);
    setEditForm({
      merchant: expense.merchant,
      date: expense.date,
      total: expense.total,
      subtotal: expense.subtotal,
      tax: expense.tax,
      currency: expense.currency,
      category: expense.category,
      notes: expense.notes,
      is_recurring: expense.is_recurring,
    });
  };

  const saveEdit = async () => {
    if (!editing) return;
    setIsSavingEdit(true);
    setEditError(null);
    try {
      const response = await fetch(`/api/expenses/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const payload = (await response.json()) as ApiSingleResponse;
      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to update expense");
      }

      setEditing(null);
      await fetchExpenses();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed to update expense");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const response = await fetch(`/api/expenses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to delete expense");
      }
      setDeleteTarget(null);
      await fetchExpenses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete expense");
      setDeleteTarget(null);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await downloadExpensesCsv(filterQueryString);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export expenses",
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-5">
            <label className="relative md:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search merchant"
                className="w-full rounded-lg border border-zinc-300 py-2 pl-9 pr-3 text-sm outline-none ring-zinc-900 focus:ring-2"
              />
            </label>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none ring-zinc-900 focus:ring-2"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-zinc-900 focus:ring-2"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-zinc-900 focus:ring-2"
              />
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Clear
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={isExporting}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {exportError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {exportError}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="rounded-xl border border-zinc-200 bg-white px-6 py-20 text-center text-sm text-zinc-500">
          Loading expenses...
        </div>
      ) : expenses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-white px-6 py-20 text-center">
          <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-zinc-100" />
          <p className="text-sm font-medium text-zinc-600">
            No expenses yet - scan your first receipt
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
                <tr>
                  <th className="px-4 py-3 font-medium">
                    <button type="button" onClick={() => toggleSort("date")}>
                      Date
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button type="button" onClick={() => toggleSort("merchant")}>
                      Merchant
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button type="button" onClick={() => toggleSort("category")}>
                      Category
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <button type="button" onClick={() => toggleSort("total")}>
                      Amount
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button type="button" onClick={() => toggleSort("notes")}>
                      Notes
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr key={expense.id} className="border-b border-zinc-100 last:border-b-0">
                    <td className="px-4 py-3 text-zinc-700">{formatDate(expense.date)}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{expense.merchant}</td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={expense.category} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-zinc-900">
                      {formatCurrency(expense.total, "CAD")}
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-zinc-600">
                      {expense.notes || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(expense)}
                          className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-50"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(expense)}
                          className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-3 text-sm">
            <p className="text-zinc-500">
              Page {currentPage} of {totalPages} · {totalCount} expenses
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {editing ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30">
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900">Edit Expense</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-zinc-300 px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-50"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={editForm.merchant ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, merchant: event.target.value }))
                }
                placeholder="Merchant"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={editForm.date ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, date: event.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={editForm.total ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({
                    ...prev,
                    total: Number(event.target.value || 0),
                  }))
                }
                placeholder="Total"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={editForm.tax ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({
                    ...prev,
                    tax:
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                  }))
                }
                placeholder="Tax"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <select
                value={editForm.category ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, category: event.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={editForm.notes ?? ""}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, notes: event.target.value }))
                }
                placeholder="Notes"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.is_recurring)}
                  onChange={(event) =>
                    setEditForm((prev) => ({
                      ...prev,
                      is_recurring: event.target.checked,
                    }))
                  }
                />
                Is recurring
              </label>
            </div>

            {editError ? <p className="mt-3 text-sm text-red-600">{editError}</p> : null}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => void saveEdit()}
                disabled={isSavingEdit}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                {isSavingEdit ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-zinc-900">Delete expense?</h3>
            <p className="mt-2 text-sm text-zinc-600">
              This action cannot be undone. Delete {deleteTarget.merchant} on{" "}
              {formatDate(deleteTarget.date)}?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
