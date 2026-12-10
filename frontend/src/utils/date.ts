/** Local calendar date as YYYY-MM-DD (not UTC). */
export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** Parse a YYYY-MM-DD string as a local date (no UTC shift). */
export function parseISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00`)
}

/** Whole days from one ISO date to another (negative if `to` is earlier). */
export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((parseISODate(toISO).getTime() - parseISODate(fromISO).getTime()) / 86_400_000)
}

/** e.g. "June 16" */
export function formatMonthDay(iso: string): string {
  return parseISODate(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" })
}
