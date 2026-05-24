import { NextResponse } from "next/server";
import { countExpenses, createExpense, getExpenses } from "@/lib/db";
import type { ExpenseInput, ExpenseSortField } from "@/types/expense";

function normalizeQueryParam(value: string | null): string | undefined {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const VALID_SORT_FIELDS: ExpenseSortField[] = [
  "date",
  "merchant",
  "category",
  "total",
  "notes",
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize") ?? "20")),
    );
    const sortByParam = searchParams.get("sortBy") ?? "date";
    const sortBy = VALID_SORT_FIELDS.includes(sortByParam as ExpenseSortField)
      ? (sortByParam as ExpenseSortField)
      : "date";
    const sortOrder =
      searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const includeImage = searchParams.get("includeImage") === "true";

    const filters = {
      category: normalizeQueryParam(searchParams.get("category")),
      dateFrom: normalizeQueryParam(searchParams.get("dateFrom")),
      dateTo: normalizeQueryParam(searchParams.get("dateTo")),
      search: normalizeQueryParam(searchParams.get("search")),
    };

    const total = countExpenses(filters);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const offset = (page - 1) * pageSize;

    const expenses = getExpenses({
      ...filters,
      limit: pageSize,
      offset,
      sortBy,
      sortOrder,
      includeImage,
    });

    return NextResponse.json({
      data: expenses,
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (error) {
    console.error("Failed to fetch expenses:", error);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExpenseInput;

    if (
      !body ||
      typeof body.merchant !== "string" ||
      typeof body.date !== "string" ||
      typeof body.total !== "number" ||
      typeof body.category !== "string"
    ) {
      return NextResponse.json(
        { error: "merchant, date, total, and category are required" },
        { status: 400 },
      );
    }

    const created = createExpense({
      merchant: body.merchant.trim(),
      date: body.date,
      total: body.total,
      subtotal: body.subtotal,
      tax: body.tax,
      currency: body.currency,
      category: body.category,
      notes: body.notes?.trim() || undefined,
      image_url: body.image_url,
      image_base64: body.image_base64,
      media_type: body.media_type,
      is_recurring: body.is_recurring,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create expense:", error);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 },
    );
  }
}
