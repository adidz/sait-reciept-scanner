"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { ExpenseTable } from "@/components/expenses/ExpenseTable";
import { ManualEntryForm } from "@/components/expenses/ManualEntryForm";

export function ExpensesView() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showManualEntry, setShowManualEntry] = useState(false);

  const handleExpenseSaved = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <>
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Expense Log</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Recent transactions from scanned receipts and manual entries.
          </p>
        </div>
        <ExpenseTable refreshTrigger={refreshTrigger} />
      </div>

      <button
        type="button"
        onClick={() => setShowManualEntry(true)}
        className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition-colors hover:bg-zinc-800"
        aria-label="Add expense"
      >
        <Plus className="h-6 w-6" />
      </button>

      {showManualEntry ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30">
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900">Add Expense</h3>
              <button
                type="button"
                onClick={() => setShowManualEntry(false)}
                className="rounded-md border border-zinc-300 px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-50"
              >
                Close
              </button>
            </div>
            <ManualEntryForm
              showCancel
              onSuccess={handleExpenseSaved}
              onCancel={() => setShowManualEntry(false)}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
