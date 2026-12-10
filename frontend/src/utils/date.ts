/** Local calendar date as YYYY-MM-DD (not UTC). */
export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}
