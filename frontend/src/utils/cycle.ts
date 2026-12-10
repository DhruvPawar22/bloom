import type { CyclePhase, PeriodRange } from "../types"

export const PHASE_LABEL: Record<CyclePhase, string> = {
  menstrual: "Menstrual Phase",
  follicular: "Follicular Phase",
  ovulation: "Ovulation Phase",
  luteal: "Luteal Phase",
}

export const PHASE_TIPS: Record<CyclePhase, string> = {
  menstrual: "Take it easy - gentle movement and extra rest can help during your period.",
  follicular: "You're in follicular phase - great time for high-energy workouts!",
  ovulation: "You're near ovulation - energy and confidence tend to peak.",
  luteal: "You're in luteal phase - prioritise rest and nourishing food.",
}

// Shown on the calendar's phase card.
export const PHASE_MOOD: Record<CyclePhase, string> = {
  menstrual: "Rest and be gentle with yourself",
  follicular: "High energy, positive mood expected",
  ovulation: "Peak energy and confidence",
  luteal: "Energy may dip - prioritise rest",
}

/** True when the ISO date falls inside any predicted period (inclusive). */
export function isPredictedDay(iso: string, upcoming: PeriodRange[]): boolean {
  // YYYY-MM-DD strings compare correctly as text.
  return upcoming.some(p => iso >= p.start && iso <= p.end)
}

export function pluralDays(n: number): string {
  return `${n} ${n === 1 ? "day" : "days"}`
}
