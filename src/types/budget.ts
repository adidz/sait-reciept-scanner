export interface Budget {
  id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
}

export interface BudgetInput {
  category: string;
  monthly_limit: number;
}
