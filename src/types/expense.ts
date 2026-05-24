export interface Expense {
  id: string;
  merchant: string;
  date: string;
  total: number;
  subtotal?: number;
  tax?: number;
  currency: string;
  category: string;
  notes?: string;
  image_url?: string;
  has_receipt?: boolean;
  is_recurring: boolean;
  created_at: string;
}

export interface ExpenseInput {
  merchant: string;
  date: string;
  total: number;
  subtotal?: number;
  tax?: number;
  currency?: string;
  category: string;
  notes?: string;
  image_url?: string;
  image_base64?: string;
  media_type?: string;
  is_recurring?: boolean;
}

export type ExpenseSortField = "date" | "merchant" | "category" | "total" | "notes";

export interface ExpenseFilters {
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export interface ExpenseQueryOptions extends ExpenseFilters {
  limit?: number;
  offset?: number;
  sortBy?: ExpenseSortField;
  sortOrder?: "asc" | "desc";
  includeImage?: boolean;
}

export interface PaginatedExpenses {
  data: Expense[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
