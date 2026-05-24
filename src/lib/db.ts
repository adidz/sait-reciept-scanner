import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import type { Expense, ExpenseInput, ExpenseQueryOptions } from "@/types/expense";
import {
  deleteReceiptFile,
  getReceiptPublicUrl,
  isBase64ImageData,
  saveReceiptFile,
} from "@/lib/receipt-storage";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Budget {
  id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
}

export interface ExpenseStats {
  total: number;
  byCategory: Record<string, number>;
  count: number;
}

export interface TopCategory {
  category: string;
  amount: number;
}

export interface DashboardStats extends ExpenseStats {
  dailyTotals: Record<string, number>;
  avgPerDay: number;
  topCategory: TopCategory | null;
}

export function getMonthDateRange(month: string): {
  dateFrom: string;
  dateTo: string;
} {
  const [year, monthNum] = month.split("-").map(Number);
  const monthStr = String(monthNum).padStart(2, "0");
  const lastDay = new Date(year, monthNum, 0).getDate();

  return {
    dateFrom: `${year}-${monthStr}-01`,
    dateTo: `${year}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getPreviousMonth(month: string): string {
  const [year, monthNum] = month.split("-").map(Number);
  const date = new Date(year, monthNum - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getDaysElapsedInMonth(month: string): number {
  const [year, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const now = new Date();
  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() + 1 === monthNum;

  return isCurrentMonth ? now.getDate() : daysInMonth;
}

function getTopCategory(
  byCategory: Record<string, number>,
): TopCategory | null {
  let topCategory: TopCategory | null = null;

  for (const [category, amount] of Object.entries(byCategory)) {
    if (!topCategory || amount > topCategory.amount) {
      topCategory = { category, amount };
    }
  }

  return topCategory;
}

export interface ExpenseFilters {
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

function buildExpenseWhere(filters: ExpenseFilters): {
  where: string;
  params: Record<string, string>;
} {
  const conditions: string[] = [];
  const params: Record<string, string> = {};

  if (filters.category) {
    conditions.push("category = @category");
    params.category = filters.category;
  }

  if (filters.dateFrom) {
    conditions.push("date >= @dateFrom");
    params.dateFrom = filters.dateFrom;
  }

  if (filters.dateTo) {
    conditions.push("date <= @dateTo");
    params.dateTo = filters.dateTo;
  }

  if (filters.search) {
    conditions.push("(merchant LIKE @search OR notes LIKE @search)");
    params.search = `%${filters.search}%`;
  }

  const where =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return { where, params };
}

const SORT_COLUMNS: Record<string, string> = {
  date: "date",
  merchant: "merchant",
  category: "category",
  total: "total",
  notes: "notes",
};

function rowToExpense(
  row: ExpenseRow,
  options?: { includeImage?: boolean },
): Expense {
  const hasReceipt = Boolean(row.image_url);
  const expense: Expense = {
    id: row.id,
    merchant: row.merchant,
    date: row.date,
    total: row.total,
    subtotal: row.subtotal ?? undefined,
    tax: row.tax ?? undefined,
    currency: row.currency,
    category: row.category,
    notes: row.notes ?? undefined,
    is_recurring: row.is_recurring === 1,
    created_at: row.created_at,
  };

  if (options?.includeImage) {
    if (row.image_url && isBase64ImageData(row.image_url)) {
      expense.image_url = row.image_url;
    } else {
      expense.image_url = getReceiptPublicUrl(row.image_url);
    }
    expense.has_receipt = hasReceipt;
  } else {
    expense.has_receipt = hasReceipt;
  }

  return expense;
}

interface ExpenseRow {
  id: string;
  merchant: string;
  date: string;
  total: number;
  subtotal: number | null;
  tax: number | null;
  currency: string;
  category: string;
  notes: string | null;
  image_url: string | null;
  is_recurring: number;
  created_at: string;
}

interface BudgetRow {
  id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "expenses.db");

let db: Database.Database | null = null;

function rowToBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    category: row.category,
    monthly_limit: row.monthly_limit,
    created_at: row.created_at,
  };
}

function createTables(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      merchant TEXT NOT NULL,
      date TEXT NOT NULL,
      total REAL NOT NULL,
      subtotal REAL,
      tax REAL,
      currency TEXT DEFAULT 'CAD',
      category TEXT NOT NULL,
      notes TEXT,
      image_url TEXT,
      is_recurring INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category TEXT UNIQUE NOT NULL,
      monthly_limit REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
  `);
}

export function initDB(): Database.Database {
  if (db) {
    return db;
  }

  fs.mkdirSync(DB_DIR, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  createTables(db);

  return db;
}

export function getDb(): Database.Database {
  if (!db) {
    initDB();
  }
  return db!;
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

export function createExpense(data: ExpenseInput): Expense {
  const database = getDb();
  const id = `exp_${nanoid(12)}`;

  let imagePath: string | null = data.image_url ?? null;

  if (data.image_base64 && data.media_type) {
    imagePath = saveReceiptFile(id, data.image_base64, data.media_type);
  } else if (data.image_url && isBase64ImageData(data.image_url)) {
    imagePath = saveReceiptFile(id, data.image_url, data.media_type ?? "image/jpeg");
  }

  database
    .prepare(
      `INSERT INTO expenses (
        id, merchant, date, total, subtotal, tax, currency,
        category, notes, image_url, is_recurring
      ) VALUES (
        @id, @merchant, @date, @total, @subtotal, @tax, @currency,
        @category, @notes, @image_url, @is_recurring
      )`,
    )
    .run({
      id,
      merchant: data.merchant,
      date: data.date,
      total: data.total,
      subtotal: data.subtotal ?? null,
      tax: data.tax ?? null,
      currency: data.currency ?? "CAD",
      category: data.category,
      notes: data.notes ?? null,
      image_url: imagePath,
      is_recurring: data.is_recurring ? 1 : 0,
    });

  const row = database
    .prepare("SELECT * FROM expenses WHERE id = ?")
    .get(id) as ExpenseRow;

  return rowToExpense(row, { includeImage: true });
}

export function countExpenses(filters: ExpenseFilters = {}): number {
  const database = getDb();
  const { where, params } = buildExpenseWhere(filters);

  const result = database
    .prepare(`SELECT COUNT(*) AS count FROM expenses ${where}`)
    .get(params) as { count: number };

  return result.count;
}

export function getExpenses(
  options: ExpenseQueryOptions = {},
): Expense[] {
  const database = getDb();
  const {
    limit,
    offset,
    sortBy = "date",
    sortOrder = "desc",
    includeImage = false,
    ...filters
  } = options;

  const { where, params: filterParams } = buildExpenseWhere(filters);
  const sortColumn = SORT_COLUMNS[sortBy] ?? "date";
  const direction = sortOrder === "asc" ? "ASC" : "DESC";
  const params: Record<string, string | number> = { ...filterParams };

  let query = `SELECT * FROM expenses ${where} ORDER BY ${sortColumn} ${direction}, created_at DESC`;

  if (typeof limit === "number") {
    query += " LIMIT @limit";
    params.limit = limit;
  }

  if (typeof offset === "number") {
    query += " OFFSET @offset";
    params.offset = offset;
  }

  const rows = database.prepare(query).all(params) as ExpenseRow[];

  return rows.map((row) => rowToExpense(row, { includeImage }));
}

export function getExpenseById(id: string): Expense | null {
  const database = getDb();
  const row = database
    .prepare("SELECT * FROM expenses WHERE id = ?")
    .get(id) as ExpenseRow | undefined;

  return row ? rowToExpense(row, { includeImage: true }) : null;
}

const EXPENSE_UPDATABLE_FIELDS = [
  "merchant",
  "date",
  "total",
  "subtotal",
  "tax",
  "currency",
  "category",
  "notes",
  "image_url",
  "is_recurring",
] as const;

export function updateExpense(
  id: string,
  data: Partial<ExpenseInput>,
): Expense {
  const database = getDb();
  const existingRow = database
    .prepare("SELECT * FROM expenses WHERE id = ?")
    .get(id) as ExpenseRow | undefined;

  if (!existingRow) {
    throw new Error(`Expense not found: ${id}`);
  }

  const setClauses: string[] = [];
  const params: Record<string, string | number | null> = { id };

  for (const field of EXPENSE_UPDATABLE_FIELDS) {
    if (!(field in data)) {
      continue;
    }

    setClauses.push(`${field} = @${field}`);

    if (field === "is_recurring") {
      params[field] = data.is_recurring ? 1 : 0;
      continue;
    }

    const value = data[field];
    params[field] = value ?? null;
  }

  if (setClauses.length === 0) {
    return rowToExpense(existingRow, { includeImage: true });
  }

  database
    .prepare(`UPDATE expenses SET ${setClauses.join(", ")} WHERE id = @id`)
    .run(params);

  return getExpenseById(id)!;
}

export function deleteExpense(id: string): void {
  const database = getDb();
  const existingRow = database
    .prepare("SELECT image_url FROM expenses WHERE id = ?")
    .get(id) as { image_url: string | null } | undefined;

  if (!existingRow) {
    throw new Error(`Expense not found: ${id}`);
  }

  database.prepare("DELETE FROM expenses WHERE id = ?").run(id);
  deleteReceiptFile(existingRow.image_url);
}

export function getExpenseStats(month: string): ExpenseStats {
  const database = getDb();

  const rows = database
    .prepare(
      `SELECT category, SUM(total) AS category_total, COUNT(*) AS category_count
       FROM expenses
       WHERE strftime('%Y-%m', date) = @month
       GROUP BY category`,
    )
    .all({ month }) as {
    category: string;
    category_total: number;
    category_count: number;
  }[];

  const byCategory: Record<string, number> = {};
  let total = 0;
  let count = 0;

  for (const row of rows) {
    byCategory[row.category] = row.category_total;
    total += row.category_total;
    count += row.category_count;
  }

  return { total, byCategory, count };
}

export function getDashboardStats(month: string): DashboardStats {
  const database = getDb();
  const baseStats = getExpenseStats(month);

  const dailyRows = database
    .prepare(
      `SELECT date, SUM(total) AS daily_total
       FROM expenses
       WHERE strftime('%Y-%m', date) = @month
       GROUP BY date
       ORDER BY date ASC`,
    )
    .all({ month }) as { date: string; daily_total: number }[];

  const dailyTotals: Record<string, number> = {};
  for (const row of dailyRows) {
    dailyTotals[row.date] = row.daily_total;
  }

  const daysElapsed = getDaysElapsedInMonth(month);
  const avgPerDay = daysElapsed > 0 ? baseStats.total / daysElapsed : 0;

  return {
    ...baseStats,
    dailyTotals,
    avgPerDay,
    topCategory: getTopCategory(baseStats.byCategory),
  };
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

export function getBudgets(): Budget[] {
  const database = getDb();
  const rows = database
    .prepare("SELECT * FROM budgets ORDER BY category ASC")
    .all() as BudgetRow[];

  return rows.map(rowToBudget);
}

export function deleteBudget(category: string): void {
  const database = getDb();
  database.prepare("DELETE FROM budgets WHERE category = ?").run(category);
}

export function upsertBudget(category: string, limit: number): Budget {
  const database = getDb();
  const existing = database
    .prepare("SELECT id FROM budgets WHERE category = ?")
    .get(category) as { id: string } | undefined;

  const id = existing?.id ?? `budget_${nanoid(12)}`;

  database
    .prepare(
      `INSERT INTO budgets (id, category, monthly_limit)
       VALUES (@id, @category, @monthly_limit)
       ON CONFLICT(category) DO UPDATE SET monthly_limit = excluded.monthly_limit`,
    )
    .run({ id, category, monthly_limit: limit });

  const row = database
    .prepare("SELECT * FROM budgets WHERE category = ?")
    .get(category) as BudgetRow;

  return rowToBudget(row);
}
