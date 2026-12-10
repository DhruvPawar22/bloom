import { keepPreviousData, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import type { LogOutput } from "../types"
import { toISODate, todayISO } from "../utils/date"
import { getInsights, getPrediction } from "./cycle"
import { getLogByDate, getLogsByRange } from "./log"
import { getMyShares, getSharedWithMe } from "./sharing"

const owner = (ownerId?: string) => ownerId ?? "me"

/** Every cached query is addressed by one of these keys, so writers and readers always agree. */
export const keys = {
  prediction: (today: string, ownerId?: string) => ["prediction", owner(ownerId), today] as const,
  insights: (today: string, ownerId?: string) => ["insights", owner(ownerId), today] as const,
  /** All of one month's logs; `month` is "YYYY-MM". */
  monthLogs: (month: string, ownerId?: string) => ["logs", owner(ownerId), month] as const,
  log: (date: string) => ["log", date] as const,
  shares: ["shares"] as const,
  sharedWithMe: ["shared-with-me"] as const,
}

/** "2026-12" for a Date or a "YYYY-MM-DD" string. */
export const monthOf = (d: Date | string) => (typeof d === "string" ? d : toISODate(d)).slice(0, 7)

function fetchMonthLogs(month: string, ownerId?: string): Promise<LogOutput[]> {
  const [y, m] = month.split("-").map(Number)
  return getLogsByRange(toISODate(new Date(y, m - 1, 1)), toISODate(new Date(y, m, 0)), ownerId)
}

export function usePrediction(ownerId?: string) {
  const today = todayISO()
  return useQuery({ queryKey: keys.prediction(today, ownerId), queryFn: () => getPrediction(today, ownerId) })
}

export function useInsights(ownerId?: string) {
  const today = todayISO()
  return useQuery({ queryKey: keys.insights(today, ownerId), queryFn: () => getInsights(today, ownerId) })
}

/** While the next month loads, the previous month stays on screen instead of flashing empty. */
export function useMonthLogs(month: string, ownerId?: string) {
  return useQuery({
    queryKey: keys.monthLogs(month, ownerId),
    queryFn: () => fetchMonthLogs(month, ownerId),
    placeholderData: keepPreviousData,
  })
}

/**
 * One day's log (null when nothing is logged). If that day's month is already cached we already know
 * the answer, so the form opens instantly without a request.
 */
export function useLog(date: string) {
  const qc = useQueryClient()
  const monthKey = keys.monthLogs(monthOf(date))
  return useQuery({
    queryKey: keys.log(date),
    queryFn: () => getLogByDate(date),
    initialData: () => {
      const month = qc.getQueryData<LogOutput[]>(monthKey)
      return month ? (month.find(l => l.date === date) ?? null) : undefined
    },
    initialDataUpdatedAt: () => qc.getQueryState(monthKey)?.dataUpdatedAt,
  })
}

export const useMyShares = () => useQuery({ queryKey: keys.shares, queryFn: getMyShares })
export const useSharedWithMe = () => useQuery({ queryKey: keys.sharedWithMe, queryFn: getSharedWithMe })

/** Warm the cache for the tabs the user is likely to open next. Safe to call repeatedly: fresh data is skipped. */
export function prefetchAppData(qc: QueryClient) {
  const today = todayISO()
  void qc.prefetchQuery({ queryKey: keys.prediction(today), queryFn: () => getPrediction(today) })
  void qc.prefetchQuery({ queryKey: keys.insights(today), queryFn: () => getInsights(today) })
  const month = monthOf(today)
  void qc.prefetchQuery({ queryKey: keys.monthLogs(month), queryFn: () => fetchMonthLogs(month) })
}

/** After saving a log: update what we can instantly, and refresh what is derived from it in the background. */
export function applySavedLog(qc: QueryClient, saved: LogOutput) {
  qc.setQueryData(keys.log(saved.date), saved)
  qc.setQueryData<LogOutput[]>(keys.monthLogs(monthOf(saved.date)), old =>
    old ? [...old.filter(l => l.date !== saved.date), saved] : old,
  )
  // Predictions and insights are computed on the server from the logs. `refetchType: "all"` refreshes them
  // now even if no page is showing them, so they are already updated when the user next opens that tab.
  void qc.invalidateQueries({ queryKey: ["prediction", "me"], refetchType: "all" })
  void qc.invalidateQueries({ queryKey: ["insights", "me"], refetchType: "all" })
}
