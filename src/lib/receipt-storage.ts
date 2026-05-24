import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
export const RECEIPTS_DIR = path.join(DATA_DIR, "receipts");

const MEDIA_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export function ensureReceiptsDir(): void {
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
}

function extensionForMediaType(mediaType: string): string {
  return MEDIA_EXTENSIONS[mediaType] ?? "jpg";
}

export function isBase64ImageData(value: string): boolean {
  if (value.startsWith("data:")) {
    return true;
  }
  return value.length > 256 && /^[A-Za-z0-9+/=\s]+$/.test(value);
}

export function saveReceiptFile(
  expenseId: string,
  base64Data: string,
  mediaType: string,
): string {
  ensureReceiptsDir();

  const sanitized = base64Data.replace(/\s/g, "");
  const extension = extensionForMediaType(mediaType);
  const filename = `${expenseId}.${extension}`;
  const absolutePath = path.join(RECEIPTS_DIR, filename);

  fs.writeFileSync(absolutePath, Buffer.from(sanitized, "base64"));

  return `receipts/${filename}`;
}

export function deleteReceiptFile(storedPath: string | null | undefined): void {
  if (!storedPath || isBase64ImageData(storedPath)) {
    return;
  }

  const absolutePath = path.join(DATA_DIR, storedPath);

  if (fs.existsSync(absolutePath)) {
    fs.unlinkSync(absolutePath);
  }
}

export function getReceiptAbsolutePath(storedPath: string): string | null {
  if (!storedPath || isBase64ImageData(storedPath)) {
    return null;
  }

  const absolutePath = path.join(DATA_DIR, storedPath);
  return fs.existsSync(absolutePath) ? absolutePath : null;
}

export function getReceiptPublicUrl(storedPath: string | null | undefined): string | undefined {
  if (!storedPath || isBase64ImageData(storedPath)) {
    return undefined;
  }

  const filename = path.basename(storedPath);
  return `/api/receipts/${filename}`;
}

export function getReceiptContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".pdf":
      return "application/pdf";
    default:
      return "image/jpeg";
  }
}
