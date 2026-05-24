import { NextResponse } from "next/server";
import { ClaudeScanError, scanReceipt } from "@/lib/claude";
import type { ScanReceiptRequest } from "@/types/receipt";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    let body: ScanReceiptRequest;

    try {
      body = (await request.json()) as ScanReceiptRequest;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 },
      );
    }

    const { image_base64, media_type } = body;

    if (!image_base64 || typeof image_base64 !== "string") {
      return NextResponse.json(
        { error: "image_base64 is required" },
        { status: 400 },
      );
    }

    if (!media_type || typeof media_type !== "string") {
      return NextResponse.json(
        { error: "media_type is required" },
        { status: 400 },
      );
    }

    const parsed = await scanReceipt(image_base64, media_type);

    return NextResponse.json(parsed);
  } catch (error) {
    if (error instanceof ClaudeScanError) {
      switch (error.code) {
        case "config":
          return NextResponse.json({ error: error.message }, { status: 500 });
        case "invalid_input":
          return NextResponse.json({ error: error.message }, { status: 400 });
        case "validation":
        case "parse":
          return NextResponse.json({ error: error.message }, { status: 422 });
        case "timeout":
          return NextResponse.json({ error: error.message }, { status: 504 });
        case "api":
        default:
          return NextResponse.json({ error: error.message }, { status: 502 });
      }
    }

    console.error("Unexpected scan-receipt error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while scanning the receipt" },
      { status: 500 },
    );
  }
}
