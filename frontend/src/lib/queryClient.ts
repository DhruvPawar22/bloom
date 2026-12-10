import { QueryClient } from "@tanstack/react-query"
import axios from "axios"

const NO_RETRY_STATUSES = [401, 403, 404]

/**
 * One cache for the whole app.
 * - staleTime: data younger than this is shown as is, with no request. Older data is still shown
 *   instantly and refreshed in the background. Anything the user changes (saving a log) updates or
 *   invalidates the affected queries explicitly, so a long staleTime doesn't mean stale numbers.
 * - gcTime: how long unused data stays in memory (so going back to a tab is instant).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
      // Retry flaky network/cold-start failures once, but not answers that won't change (no access, not found).
      retry: (failureCount, error) => {
        if (axios.isAxiosError(error) && NO_RETRY_STATUSES.includes(error.response?.status ?? 0)) return false
        return failureCount < 1
      },
    },
  },
})
