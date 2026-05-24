import { NextResponse } from "next/server";
import { getBudgets, deleteBudget, initDB, upsertBudget } from "@/lib/db";
import type { BudgetInput } from "@/types/budget";

export async function GET() {
  try {
    initDB();
    const budgets = getBudgets();
    return NextResponse.json({ data: budgets });
  } catch (error) {
    console.error("Failed to fetch budgets:", error);
    return NextResponse.json(
      { error: "Failed to fetch budgets" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    initDB();
    const body = (await request.json()) as
      | BudgetInput
      | { budgets: BudgetInput[] };

    if ("budgets" in body && Array.isArray(body.budgets)) {
      for (const item of body.budgets) {
        if (typeof item.category !== "string") {
          continue;
        }

        if (typeof item.monthly_limit !== "number" || item.monthly_limit <= 0) {
          deleteBudget(item.category);
          continue;
        }

        upsertBudget(item.category, item.monthly_limit);
      }

      return NextResponse.json({ data: getBudgets() });
    }

    const single = body as BudgetInput;

    if (
      !single ||
      typeof single.category !== "string" ||
      typeof single.monthly_limit !== "number" ||
      single.monthly_limit <= 0
    ) {
      return NextResponse.json(
        { error: "category and monthly_limit (> 0) are required" },
        { status: 400 },
      );
    }

    const budget = upsertBudget(single.category, single.monthly_limit);
    return NextResponse.json({ data: budget }, { status: 201 });
  } catch (error) {
    console.error("Failed to save budget:", error);
    return NextResponse.json(
      { error: "Failed to save budget" },
      { status: 500 },
    );
  }
}
