/** Format a number as Nigerian Naira. */
export function naira(amount: number | null | undefined): string {
  const n = Number(amount ?? 0);
  return (
    "\u20a6" +
    n.toLocaleString("en-NG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}

/** Short date like 03 Dec 2026 */
export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Date-time like 03 Dec 2026, 14:05 */
export function formatDateTime(input: string | Date | null | undefined): string {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Local YYYY-MM-DD for <input type="date"> */
export function toDateInput(d: Date = new Date()): string {
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

/** Build a WhatsApp deep link with pre-filled text. */
export function whatsappLink(phone: string | null | undefined, text: string): string {
  const clean = (phone ?? "").replace(/[^0-9]/g, "");
  const withCountry = clean.startsWith("0")
    ? "234" + clean.slice(1)
    : clean.startsWith("234")
      ? clean
      : clean;
  const target = withCountry ? `https://wa.me/${withCountry}` : "https://wa.me/";
  return `${target}?text=${encodeURIComponent(text)}`;
}

/** Copy text to clipboard with graceful fallback. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Download a CSV file from rows. */
export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = rows
    .map((r) =>
      r
        .map((cell) => {
          const s = String(cell ?? "");
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}