import { BudgetSettingsForm } from "@/components/settings/BudgetSettingsForm";

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Settings</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Configure monthly budget limits by category.
        </p>
      </div>
      <BudgetSettingsForm />
    </div>
  );
}
