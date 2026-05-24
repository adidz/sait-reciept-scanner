export type ConfidenceLevel = "high" | "medium" | "low";

export interface LineItem {
  description: string;
  amount: number;
}

export interface ParsedReceipt {
  merchant: string;
  date: string;
  total: number;
  subtotal?: number;
  tax?: number;
  currency: string;
  category: string;
  line_items: LineItem[];
  confidence: ConfidenceLevel;
  image_base64: string;
  media_type: string;
}

export interface ScanReceiptRequest {
  image_base64: string;
  media_type: string;
}
