"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  ExpenseFormFields,
  getDefaultExpenseForm,
  type ExpenseFormErrors,
} from "@/components/expenses/ExpenseFormFields";
import { Toast } from "@/components/shared/Toast";
import type { ExpenseInput } from "@/types/expense";

interface ManualEntryFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  showCancel?: boolean;
}

function validateForm(form: ExpenseInput): ExpenseFormErrors {
  const errors: ExpenseFormErrors = {};

  if (!form.merchant.trim()) {
    errors.merchant = "Merchant is required";
  }

  if (!form.total || form.total <= 0) {
    errors.total = "Total must be greater than 0";
  }

  return errors;
}

export function ManualEntryForm({
  onSuccess,
  onCancel,
  showCancel = false,
}: ManualEntryFormProps) {
  const [form, setForm] = useState<ExpenseInput>(getDefaultExpenseForm);
  const [errors, setErrors] = useState<ExpenseFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  const updateField = <K extends keyof ExpenseInput>(
    key: K,
    value: ExpenseInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const resetForm = () => {
    setForm(getDefaultExpenseForm());
    setErrors({});
    setSubmitError(null);
  };

  const submit = async (addAnother: boolean) => {
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          merchant: form.merchant.trim(),
          notes: form.notes?.trim() || undefined,
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to save expense");
      }

      setShowToast(true);
      onSuccess?.();

      if (addAnother) {
        resetForm();
      } else {
        resetForm();
        onCancel?.();
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Failed to save expense",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(false);
        }}
        className="space-y-4"
      >
        <ExpenseFormFields form={form} onChange={updateField} errors={errors} />

        {submitError ? (
          <p className="text-sm text-red-600">{submitError}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isSaving ? "Saving..." : "Save"}
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void submit(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save & Add Another
          </button>

          {showCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      {showToast ? (
        <Toast message="Expense saved!" onClose={() => setShowToast(false)} />
      ) : null}
    </>
  );
}
