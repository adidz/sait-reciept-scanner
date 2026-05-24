import { CATEGORIES, getCategoryConfig } from "@/lib/categories";
import type { ExpenseInput } from "@/types/expense";

const inputClassName =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-zinc-900 transition focus:ring-2";

const inputErrorClassName =
  "w-full rounded-lg border border-red-300 px-3 py-2 text-sm outline-none ring-red-500 transition focus:ring-2";

export type ExpenseFormErrors = Partial<Record<keyof ExpenseInput, string>>;

interface ExpenseFormFieldsProps {
  form: ExpenseInput;
  onChange: <K extends keyof ExpenseInput>(
    key: K,
    value: ExpenseInput[K],
  ) => void;
  errors?: ExpenseFormErrors;
}

export function ExpenseFormFields({
  form,
  onChange,
  errors = {},
}: ExpenseFormFieldsProps) {
  const categoryConfig = getCategoryConfig(form.category);
  const CategoryIcon = categoryConfig.icon;

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-zinc-700">
          Merchant name
        </span>
        <input
          type="text"
          value={form.merchant}
          onChange={(event) => onChange("merchant", event.target.value)}
          className={errors.merchant ? inputErrorClassName : inputClassName}
        />
        {errors.merchant ? (
          <p className="mt-1 text-xs text-red-600">{errors.merchant}</p>
        ) : null}
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">
            Date
          </span>
          <input
            type="date"
            value={form.date}
            onChange={(event) => onChange("date", event.target.value)}
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">
            Total amount
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.total || ""}
            onChange={(event) =>
              onChange("total", Number(event.target.value || 0))
            }
            className={errors.total ? inputErrorClassName : inputClassName}
          />
          {errors.total ? (
            <p className="mt-1 text-xs text-red-600">{errors.total}</p>
          ) : null}
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">
            Tax (optional)
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.tax ?? ""}
            onChange={(event) =>
              onChange(
                "tax",
                event.target.value === ""
                  ? undefined
                  : Number(event.target.value),
              )
            }
            className={inputClassName}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">
            Category
          </span>
          <select
            value={form.category}
            onChange={(event) => onChange("category", event.target.value)}
            className={`${inputClassName} bg-white`}
          >
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <div className="mt-2 inline-flex items-center gap-2 text-xs text-zinc-500">
            <CategoryIcon className="h-3.5 w-3.5" />
            <span>{categoryConfig.label}</span>
          </div>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-zinc-700">
          Notes (optional)
        </span>
        <textarea
          rows={3}
          value={form.notes ?? ""}
          onChange={(event) => onChange("notes", event.target.value)}
          className={inputClassName}
        />
      </label>

      <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
        <input
          type="checkbox"
          checked={Boolean(form.is_recurring)}
          onChange={(event) => onChange("is_recurring", event.target.checked)}
          className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
        />
        Is recurring?
      </label>
    </div>
  );
}

function getDefaultExpenseForm(): ExpenseInput {
  const today = new Date();
  const date = today.toISOString().slice(0, 10);

  return {
    merchant: "",
    date,
    total: 0,
    currency: "CAD",
    category: "other",
    notes: "",
    is_recurring: false,
  };
}

export { getDefaultExpenseForm };
