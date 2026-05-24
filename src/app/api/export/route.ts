import { format } from "date-fns";
import Papa from "papaparse";
import { getCategoryConfig } from "@/lib/categories";
import { getExpenses, initDB } from "@/lib/db";

function normalizeQueryParam(value: string | null): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function getExportFilename(dateFrom?: string): string {
  const month =
    dateFrom && /^\d{4}-\d{2}/.test(dateFrom)
      ? dateFrom.slice(0, 7)
      : format(new Date(), "yyyy-MM");

  return `expenses-${month}.csv`;
}

export async function GET(request: Request) {
  try {
    initDB();

    const { searchParams } = new URL(request.url);
    const dateFrom = normalizeQueryParam(searchParams.get("dateFrom"));
    const dateTo = normalizeQueryParam(searchParams.get("dateTo"));

    const expenses = getExpenses({
      category: normalizeQueryParam(searchParams.get("category")),
      dateFrom,
      dateTo,
      search: normalizeQueryParam(searchParams.get("search")),
    });

    const rows = expenses.map((expense) => ({
      Date: expense.date,
      Merchant: expense.merchant,
      Category: getCategoryConfig(expense.category).label,
      Total: expense.total,
      Subtotal: expense.subtotal ?? "",
      Tax: expense.tax ?? "",
      Currency: expense.currency,
      Notes: expense.notes ?? "",
      Recurring: expense.is_recurring ? "Yes" : "No",
    }));

    const csv = Papa.unparse(rows, {
      columns: [
        "Date",
        "Merchant",
        "Category",
        "Total",
        "Subtotal",
        "Tax",
        "Currency",
        "Notes",
        "Recurring",
      ],
    });

    const filename = getExportFilename(dateFrom);

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Failed to export expenses:", error);
    return Response.json({ error: "Failed to export expenses" }, { status: 500 });
  }
}
