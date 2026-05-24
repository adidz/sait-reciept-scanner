export async function downloadExpensesCsv(queryString = ""): Promise<void> {
  const response = await fetch(
    `/api/export${queryString ? `?${queryString}` : ""}`,
  );

  if (!response.ok) {
    const payload = (await response.json()) as { error?: string };
    throw new Error(payload.error ?? "Failed to export expenses");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition");
  const filenameMatch = disposition?.match(/filename="([^"]+)"/);
  const filename = filenameMatch?.[1] ?? "expenses.csv";

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function getMonthRange(month: string): { dateFrom: string; dateTo: string } {
  const [year, monthNum] = month.split("-").map(Number);
  const monthStr = String(monthNum).padStart(2, "0");
  const lastDay = new Date(year, monthNum, 0).getDate();

  return {
    dateFrom: `${year}-${monthStr}-01`,
    dateTo: `${year}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getCurrentMonthRange(): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return getMonthRange(month);
}
