const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const LONG_DATE = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "2026-12-15" -> "December 15, 2026". Returns "" for anything that is not a real date. */
export function formatDate(isoDate: string): string {
  const match = isoDate.match(ISO_DATE);
  if (!match) return "";

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;

  return isRealDate ? LONG_DATE.format(date) : "";
}

/** The local calendar date as yyyy-mm-dd, the format used by date inputs. */
export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** "1" -> "1 year", "3" -> "3 years". Returns "" unless given a whole number of at least 1. */
export function formatYears(years: string): string {
  const trimmed = years.trim();
  if (!/^\d+$/.test(trimmed)) return "";

  const count = Number(trimmed);
  if (count < 1) return "";
  return count === 1 ? "1 year" : `${count} years`;
}
