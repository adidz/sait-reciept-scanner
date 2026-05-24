"use client";

import { useState } from "react";
import { ManualEntryForm } from "@/components/expenses/ManualEntryForm";
import { ParsedPreview } from "@/components/receipts/ParsedPreview";
import { UploadZone } from "@/components/receipts/UploadZone";
import type { ParsedReceipt } from "@/types/receipt";

type ScanPageState = "idle" | "uploading" | "scanning" | "review" | "saved";
type ScanTab = "scan" | "manual";

export default function ScanPage() {
  const [activeTab, setActiveTab] = useState<ScanTab>("scan");
  const [pageState, setPageState] = useState<ScanPageState>("idle");
  const [parsedReceipt, setParsedReceipt] = useState<ParsedReceipt | null>(null);

  const resetToIdle = () => {
    setParsedReceipt(null);
    setPageState("idle");
  };

  const switchTab = (tab: ScanTab) => {
    setActiveTab(tab);
    if (tab === "manual") {
      resetToIdle();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1">
        <button
          type="button"
          onClick={() => switchTab("scan")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "scan"
              ? "bg-zinc-900 text-white"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Scan Receipt
        </button>
        <button
          type="button"
          onClick={() => switchTab("manual")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "manual"
              ? "bg-zinc-900 text-white"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Enter Manually
        </button>
      </div>

      {activeTab === "scan" ? (
        <>
          <p className="text-sm text-zinc-500">
            Upload a receipt image or PDF to extract merchant, date, and amount
            automatically.
          </p>

          {(pageState === "idle" ||
            pageState === "uploading" ||
            pageState === "scanning") && (
            <UploadZone
              onScanComplete={(data) => {
                setParsedReceipt(data);
                setPageState("review");
              }}
              onError={(error) => {
                console.error("Scan error:", error);
                setPageState("idle");
              }}
              onStateChange={(state) => {
                if (
                  state === "uploading" ||
                  state === "scanning" ||
                  state === "idle"
                ) {
                  setPageState(state);
                }
              }}
            />
          )}

          {pageState === "review" && parsedReceipt ? (
            <ParsedPreview
              parsedData={parsedReceipt}
              onSave={() => {
                setPageState("saved");
                setTimeout(() => {
                  resetToIdle();
                }, 1200);
              }}
              onRescan={resetToIdle}
            />
          ) : null}

          {pageState === "saved" ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              Expense saved!
            </div>
          ) : null}
        </>
      ) : (
        <>
          <p className="text-sm text-zinc-500">
            Add an expense without a receipt image.
          </p>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <ManualEntryForm />
          </div>
        </>
      )}
    </div>
  );
}
