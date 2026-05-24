"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, FileText, Receipt, RotateCcw, Upload } from "lucide-react";
import type { ParsedReceipt } from "@/types/receipt";

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

const ACCEPTED_EXTENSIONS = ".jpg,.jpeg,.png,.webp,.pdf";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

type UploadState = "idle" | "preview" | "scanning" | "success" | "error";

interface UploadZoneProps {
  onScanComplete: (data: ParsedReceipt) => void;
  onError?: (error: string) => void;
  onStateChange?: (state: "idle" | "uploading" | "scanning" | "success" | "error") => void;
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

function isAcceptedType(type: string): boolean {
  return ACCEPTED_TYPES.includes(type as (typeof ACCEPTED_TYPES)[number]);
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function UploadZone({
  onScanComplete,
  onError,
  onStateChange,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<UploadState>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedReceipt | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const resetPreviewUrl = useCallback((url: string | null) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const reset = useCallback(() => {
    resetPreviewUrl(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setIsPdf(false);
    setErrorMessage(null);
    setParsedResult(null);
    setState("idle");
    onStateChange?.("idle");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [onStateChange, previewUrl, resetPreviewUrl]);

  const scanFile = useCallback(
    async (file: File) => {
      setState("scanning");
      onStateChange?.("scanning");
      setErrorMessage(null);
      setParsedResult(null);

      try {
        const image_base64 = await readFileAsBase64(file);

        const response = await fetch("/api/scan-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_base64,
            media_type: file.type,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to scan receipt");
        }

        const parsed: ParsedReceipt = {
          ...data,
          image_base64,
          media_type: file.type,
        };

        setParsedResult(parsed);
        setState("success");
        onStateChange?.("success");
        onScanComplete(parsed);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to scan receipt";
        setErrorMessage(message);
        setState("error");
        onStateChange?.("error");
        onError?.(message);
      }
    },
    [onScanComplete, onError, onStateChange],
  );

  const handleFile = useCallback(
    (file: File) => {
      if (!isAcceptedType(file.type)) {
        const message = "Please upload a JPEG, PNG, WebP, or PDF file.";
        setErrorMessage(message);
        setState("error");
        onStateChange?.("error");
        onError?.(message);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        const message = "File exceeds the 10MB size limit.";
        setErrorMessage(message);
        setState("error");
        onStateChange?.("error");
        onError?.(message);
        return;
      }

      resetPreviewUrl(previewUrl);

      const pdf = file.type === "application/pdf";
      setIsPdf(pdf);
      setSelectedFile(file);
      setErrorMessage(null);
      setParsedResult(null);

      if (pdf) {
        setPreviewUrl(null);
      } else {
        setPreviewUrl(URL.createObjectURL(file));
      }

      setState("preview");
      onStateChange?.("uploading");
      void scanFile(file);
    },
    [onError, onStateChange, previewUrl, resetPreviewUrl, scanFile],
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleRetry = () => {
    if (selectedFile) {
      void scanFile(selectedFile);
      return;
    }
    reset();
  };

  const isInteractive = state === "idle" || state === "error";
  const isScanning = state === "scanning";
  const showPreview = state === "preview" || isScanning || state === "success";

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={isInteractive ? 0 : -1}
        onClick={() => isInteractive && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (isInteractive && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (isInteractive) {
            setIsDragging(true);
          }
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={isInteractive ? handleDrop : undefined}
        className={`relative flex min-h-[320px] flex-col items-center justify-center rounded-xl border-2 border-dashed bg-white px-6 py-10 transition-all ${
          isScanning
            ? "animate-pulse border-emerald-400"
            : isDragging
              ? "border-zinc-900 bg-zinc-50"
              : errorMessage && state === "error"
                ? "border-red-300"
                : "border-zinc-200 hover:border-zinc-300"
        } ${isInteractive ? "cursor-pointer" : "cursor-default"}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          className="hidden"
          onChange={handleInputChange}
          disabled={!isInteractive}
        />

        {showPreview && selectedFile ? (
          <div className="flex w-full max-w-sm flex-col items-center gap-4">
            {isPdf ? (
              <div className="flex h-40 w-full flex-col items-center justify-center rounded-lg bg-zinc-100">
                <FileText className="h-12 w-12 text-zinc-400" />
                <p className="mt-2 max-w-full truncate px-4 text-sm text-zinc-600">
                  {selectedFile.name}
                </p>
              </div>
            ) : previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Receipt preview"
                className="max-h-48 w-full rounded-lg object-contain"
              />
            ) : null}

            {isScanning && (
              <p className="text-sm font-medium text-zinc-600">
                Scanning receipt...
              </p>
            )}

            {state === "success" && parsedResult && (
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${CONFIDENCE_STYLES[parsedResult.confidence].className}`}
              >
                {CONFIDENCE_STYLES[parsedResult.confidence].label}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
              {state === "error" ? (
                <AlertCircle className="h-7 w-7 text-red-500" />
              ) : (
                <Receipt className="h-7 w-7 text-zinc-400" />
              )}
            </div>

            <p className="mt-4 text-base font-medium text-zinc-900">
              Drop your receipt here
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              or click to browse files
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-400">
              <Upload className="h-3.5 w-3.5" />
              JPEG, PNG, WebP, PDF · max 10MB
            </div>
          </div>
        )}
      </div>

      {errorMessage && state === "error" && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {(state === "success" || state === "error") && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={reset}
            className="text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900"
          >
            Upload another receipt
          </button>
        </div>
      )}
    </div>
  );
}
