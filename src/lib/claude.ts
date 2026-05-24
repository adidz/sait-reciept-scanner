import { CATEGORIES } from "@/lib/categories";
import type {
  ConfidenceLevel,
  LineItem,
  ParsedReceipt,
} from "@/types/receipt";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const CLAUDE_MODEL = "claude-sonnet-4-20250514";
const ANTHROPIC_VERSION = "2023-06-01";
export const REQUEST_TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = `You are a receipt data extractor. Given an image of a receipt, extract data and return ONLY valid JSON with this exact schema. No markdown, no explanation, JSON only:

{
  "merchant": "string — store/restaurant name",
  "date": "YYYY-MM-DD — transaction date",
  "total": number — final amount paid,
  "subtotal": number or null,
  "tax": number or null,
  "currency": "CAD or USD",
  "category": "one of: Food & Dining | Travel & Transport | Office & Supplies | Utilities | Health & Wellness | Entertainment | Shopping | Other",
  "line_items": [{"description": "string", "amount": number}],
  "confidence": "high | medium | low — your confidence in the extraction"
}

Return null for any field you cannot extract with confidence.`;

const VALID_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const VALID_CONFIDENCE = new Set<ConfidenceLevel>(["high", "medium", "low"]);

export type ScannedReceipt = Omit<ParsedReceipt, "image_base64" | "media_type">;

interface RawClaudeReceipt {
  merchant: string | null;
  date: string | null;
  total: number | null;
  subtotal?: number | null;
  tax?: number | null;
  currency?: string | null;
  category?: string | null;
  line_items?: LineItem[] | null;
  confidence?: string | null;
}

interface AnthropicTextBlock {
  type: "text";
  text: string;
}

interface AnthropicResponse {
  content: AnthropicTextBlock[];
  error?: { type: string; message: string };
}

export class ClaudeScanError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "config"
      | "invalid_input"
      | "api"
      | "parse"
      | "validation"
      | "timeout",
  ) {
    super(message);
    this.name = "ClaudeScanError";
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return (
      message.includes("fetch failed") ||
      message.includes("network") ||
      message.includes("econnreset") ||
      message.includes("enotfound") ||
      message.includes("socket")
    );
  }

  return false;
}

async function withNetworkRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error;
    }

    return operation();
  }
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fenced) {
    return fenced[1].trim();
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return trimmed;
}

function normalizeCategory(category: string | null | undefined): string {
  if (!category) {
    return "other";
  }

  const byLabel = CATEGORIES.find(
    (item) => item.label.toLowerCase() === category.toLowerCase(),
  );

  if (byLabel) {
    return byLabel.id;
  }

  const byId = CATEGORIES.find((item) => item.id === category);

  return byId?.id ?? "other";
}

function validateBase64(data: string): void {
  if (!data || typeof data !== "string") {
    throw new ClaudeScanError("Invalid image data", "invalid_input");
  }

  const sanitized = data.replace(/\s/g, "");

  if (sanitized.length === 0) {
    throw new ClaudeScanError("Invalid image data", "invalid_input");
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(sanitized)) {
    throw new ClaudeScanError("Invalid base64 image encoding", "invalid_input");
  }
}

function buildContentBlock(imageBase64: string, mediaType: string) {
  const sanitized = imageBase64.replace(/\s/g, "");

  if (mediaType === "application/pdf") {
    return {
      type: "document" as const,
      source: {
        type: "base64" as const,
        media_type: mediaType,
        data: sanitized,
      },
    };
  }

  return {
    type: "image" as const,
    source: {
      type: "base64" as const,
      media_type: mediaType,
      data: sanitized,
    },
  };
}

function parseClaudeResponse(text: string): RawClaudeReceipt {
  try {
    return JSON.parse(extractJson(text)) as RawClaudeReceipt;
  } catch {
    throw new ClaudeScanError(
      "Failed to parse receipt data from AI response",
      "parse",
    );
  }
}

function normalizeReceipt(raw: RawClaudeReceipt): ScannedReceipt {
  if (
    !raw.merchant ||
    typeof raw.merchant !== "string" ||
    raw.merchant.trim() === ""
  ) {
    throw new ClaudeScanError(
      "Could not extract merchant from receipt",
      "validation",
    );
  }

  if (!raw.date || typeof raw.date !== "string") {
    throw new ClaudeScanError("Could not extract date from receipt", "validation");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) {
    throw new ClaudeScanError(
      "Extracted date is not in YYYY-MM-DD format",
      "validation",
    );
  }

  if (raw.total === null || typeof raw.total !== "number" || raw.total <= 0) {
    throw new ClaudeScanError("Could not extract total from receipt", "validation");
  }

  const currency =
    raw.currency === "USD" || raw.currency === "CAD" ? raw.currency : "CAD";

  const confidence = VALID_CONFIDENCE.has(raw.confidence as ConfidenceLevel)
    ? (raw.confidence as ConfidenceLevel)
    : "medium";

  const line_items = Array.isArray(raw.line_items)
    ? raw.line_items.filter(
        (item) =>
          item &&
          typeof item.description === "string" &&
          typeof item.amount === "number",
      )
    : [];

  return {
    merchant: raw.merchant.trim(),
    date: raw.date,
    total: raw.total,
    subtotal:
      typeof raw.subtotal === "number" && raw.subtotal >= 0
        ? raw.subtotal
        : undefined,
    tax: typeof raw.tax === "number" && raw.tax >= 0 ? raw.tax : undefined,
    currency,
    category: normalizeCategory(raw.category),
    line_items,
    confidence,
  };
}

async function callAnthropicApi(
  imageBase64: string,
  mediaType: string,
  apiKey: string,
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              buildContentBlock(imageBase64, mediaType),
              {
                type: "text",
                text: "Extract all receipt data from this image.",
              },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    const payload = (await response.json()) as AnthropicResponse;

    if (!response.ok) {
      const message =
        payload.error?.message ??
        `Anthropic API request failed with status ${response.status}`;
      throw new ClaudeScanError(message, "api");
    }

    const textBlock = payload.content?.find((block) => block.type === "text");

    if (!textBlock?.text) {
      throw new ClaudeScanError(
        "Anthropic API returned an empty response",
        "api",
      );
    }

    return textBlock.text;
  } catch (error) {
    if (error instanceof ClaudeScanError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ClaudeScanError(
        "Receipt scan timed out after 30 seconds",
        "timeout",
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function scanReceipt(
  imageBase64: string,
  mediaType: string,
): Promise<ScannedReceipt> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new ClaudeScanError(
      "ANTHROPIC_API_KEY is not configured",
      "config",
    );
  }

  if (!VALID_MEDIA_TYPES.has(mediaType)) {
    throw new ClaudeScanError(
      "Unsupported media type. Use JPEG, PNG, WebP, or PDF.",
      "invalid_input",
    );
  }

  validateBase64(imageBase64);

  const responseText = await withNetworkRetry(() =>
    callAnthropicApi(imageBase64, mediaType, apiKey),
  );

  const raw = parseClaudeResponse(responseText);
  return normalizeReceipt(raw);
}
