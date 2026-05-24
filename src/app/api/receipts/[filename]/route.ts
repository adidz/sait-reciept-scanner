import fs from "fs";
import {
  getReceiptAbsolutePath,
  getReceiptContentType,
} from "@/lib/receipt-storage";

interface RouteContext {
  params: Promise<{ filename: string }>;
}

const SAFE_FILENAME = /^exp_[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|pdf)$/;

export async function GET(_: Request, context: RouteContext) {
  try {
    const { filename } = await context.params;

    if (!SAFE_FILENAME.test(filename)) {
      return new Response("Not found", { status: 404 });
    }

    const storedPath = `receipts/${filename}`;
    const absolutePath = getReceiptAbsolutePath(storedPath);

    if (!absolutePath) {
      return new Response("Not found", { status: 404 });
    }

    const buffer = fs.readFileSync(absolutePath);

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": getReceiptContentType(filename),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Failed to serve receipt:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
