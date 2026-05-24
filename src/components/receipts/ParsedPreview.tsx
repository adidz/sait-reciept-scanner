"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Loader2 } from "lucide-react";
import { ExpenseFormFields } from "@/components/expenses/ExpenseFormFields";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ParsedReceipt } from "@/types/receipt";
import type { ExpenseInput } from "@/types/expense";

interface ParsedPreviewProps {
  parsedData: ParsedReceipt;
  onSave: () => void;
  onRescan: () => void;
}

const CONFIDENCE_STYLES: Record<
  ParsedReceipt["confidence"],
  { label: string; className: string }
> = {
  high: {
    label: "High confidence",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  medium: {
    label: "Medium confidence",
    className: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  low: {
    label: "Low confidence",
    className: "bg-red-50 text-red-700 ring-red-600/20",
  },
};

export function ParsedPreview({
  parsedData,
  onSave,
  onRescan,
}: ParsedPreviewProps) {
  const [form, setForm] = useState<ExpenseInput>({
    merchant: parsedData.merchant,
    date: parsedData.date,
    total: parsedData.total,
    subtotal: parsedData.subtotal,
    tax: parsedData.tax,
    currency: parsedData.currency,
    category: parsedData.category,
    notes: "",
    is_recurring: false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const confidenceUi = CONFIDENCE_STYLES[parsedData.confidence];

  const isPdf = parsedData.media_type === "application/pdf";
  const previewSrc = useMemo(() => {
    if (isPdf) {
      return null;
    }
    return `data:${parsedData.media_type};base64,${parsedData.image_base64}`;
  }, [isPdf, parsedData.image_base64, parsedData.media_type]);

  const updateField = <K extends keyof ExpenseInput>(key: K, value: ExpenseInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          image_base64: parsedData.image_base64,
          media_type: parsedData.media_type,
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to save expense");
      }

      setSaved(true);
      onSave();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save expense",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-zinc-900">Review Receipt</h2>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${confidenceUi.className}`}
        >
          {confidenceUi.label}
        </span>
      </div>

      {parsedData.confidence === "low" ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Low confidence scan — please verify all fields</p>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
            {isPdf ? (
              <div className="flex h-56 flex-col items-center justify-center">
                <FileText className="h-12 w-12 text-zinc-400" />
                <p className="mt-2 text-sm text-zinc-600">PDF receipt</p>
              </div>
            ) : previewSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewSrc}
                alt="Receipt thumbnail"
                className="h-56 w-full object-contain"
              />
            ) : null}
          </div>

          <div className="rounded-lg border border-zinc-200 p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Line items</h3>
            {parsedData.line_items.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {parsedData.line_items.map((item, index) => (
                  <li
                    key={`${item.description}-${index}`}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-zinc-700">{item.description}</span>
                    <span className="font-medium text-zinc-900">
                      {formatCurrency(item.amount, form.currency ?? "CAD")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">No line items detected.</p>
            )}
          </div>
        </div>

        <ExpenseFormFields form={form} onChange={updateField} />
      </div>

      {saveError ? <p className="mt-4 text-sm text-red-600">{saveError}</p> : null}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isSaving ? "Saving..." : "Save Expense"}
        </button>

        <button
          type="button"
          onClick={onRescan}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Scan Another
        </button>

        {saved ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Expense saved! ({formatDate(form.date)} · {formatCurrency(form.total, form.currency ?? "CAD")})
          </span>
        ) : null}
      </div>
    </section>
  );
}
