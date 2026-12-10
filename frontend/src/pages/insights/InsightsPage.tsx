import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import Alert from "@mui/material/Alert"
import { getInsights } from "../../api/cycle"
import type { Insights, Regularity } from "../../types"
import { parseISODate, todayISO } from "../../utils/date"
import { pluralDays } from "../../utils/cycle"

const REGULARITY_LABEL: Record<Regularity, string> = {
  unknown: "Not yet",
  regular: "Regular",
  somewhat_irregular: "Somewhat irregular",
  irregular: "Irregular",
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-[#ececf3] ${className}`} />
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function StatTile({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="h-[76px] rounded-[14px] bg-white flex flex-col items-center justify-center gap-1">
      <span className="text-[22px] font-bold leading-none" style={{ color: accent ? "#e85d75" : "#1a1a2e" }}>{value}</span>
      <span className="text-[12px] text-[#6b6b8a]">{label}</span>
    </div>
  )
}

function CycleChart({ history, average }: { history: Insights["cycle_history"]; average: number | null }) {
  const values = history.map(h => h.length)
  const lo = Math.min(...values) - 6
  const hi = Math.max(...values)
  const height = (v: number) => 14 + ((v - lo) / (hi - lo || 1)) * 56
  return (
    <div className="relative h-[130px] flex items-end gap-[18px] px-1" role="img" aria-label={`Cycle lengths: ${values.join(", ")} days`}>
      {average !== null && (
        <div
          className="absolute left-1 right-1 h-px bg-[#e85d75]/45"
          style={{ bottom: `${24 + height(average)}px` }}
        />
      )}
      {history.map((h, i) => {
        const latest = i === history.length - 1
        return (
          <div key={h.start_date} className="flex-1 flex flex-col items-center justify-end gap-1">
            <span className="text-[11px]" style={{ color: latest ? "#e85d75" : "#6b6b8a" }}>{h.length}</span>
            <div className="w-full max-w-[32px] rounded-[6px]" style={{ height: height(h.length), background: latest ? "#e85d75" : "#f9a8bf" }} />
            <span className="text-[11px] text-[#6b6b8a]">
              {parseISODate(h.start_date).toLocaleString("en-US", { month: "short" })}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default function InsightsPage() {
  const navigate = useNavigate()
  const today = todayISO()
  const [data, setData] = useState<Insights | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    getInsights(today)
      .then(d => { if (!cancelled) setData(d) })
      .catch(() => { if (!cancelled) setError(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [today])

  const hasData = data?.has_data === true
  const subtitle = data && data.cycles_tracked > 0
    ? `Based on your last ${data.cycles_tracked} ${data.cycles_tracked === 1 ? "cycle" : "cycles"}`
    : "Your cycle stats"
  const maxMood = Math.max(1, ...(data?.top_moods.map(m => m.count) ?? []))

  return (
    <div className="pb-4">
      <div className="bg-white px-5 pt-6 pb-3">
        <h1 className="text-[20px] font-bold text-[#1a1a2e] m-0">Insights</h1>
        <p className="text-[13px] text-[#6b6b8a] m-0">{subtitle}</p>
      </div>

      <div className="px-6 pt-4 flex flex-col gap-4">
        {error && <Alert severity="error">Couldn't load your insights. Please try again.</Alert>}

        {loading && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[76px] rounded-[14px]" />)}
            </div>
            <Skeleton className="h-[176px] rounded-[14px]" />
            <Skeleton className="h-[140px] rounded-[14px]" />
          </>
        )}

        {!loading && !error && data && !hasData && (
          <div className="rounded-[20px] bg-white border border-[#e8e8f0] p-5 flex flex-col gap-3">
            <p className="text-[18px] font-bold text-[#1a1a2e] m-0">No insights yet</p>
            <p className="text-[13px] text-[#6b6b8a] m-0">{data.insight}</p>
            <button type="button" className="btn-primary" onClick={() => navigate(`/log/${today}`)}>Log today</button>
          </div>
        )}

        {!loading && !error && data && hasData && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <StatTile value={data.average_cycle_length ? pluralDays(data.average_cycle_length) : "-"} label="Average cycle" />
              <StatTile value={data.average_period_length ? pluralDays(data.average_period_length) : "-"} label="Average period" />
              <StatTile value={String(data.cycles_tracked)} label="Cycles tracked" />
              <StatTile
                value={REGULARITY_LABEL[data.regularity]}
                accent={data.regularity === "regular"}
                label={data.std_dev_days !== null ? `Varies by ±${Math.max(1, Math.round(data.std_dev_days))} ${Math.round(data.std_dev_days) <= 1 ? "day" : "days"}` : "Needs 2+ cycles"}
              />
            </div>

            <div className="rounded-[14px] bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[15px] font-semibold text-[#1a1a2e] m-0">Cycle length</h2>
                {data.average_cycle_length && (
                  <span className="text-[12px] font-semibold text-[#e85d75]">avg {pluralDays(data.average_cycle_length)}</span>
                )}
              </div>
              {data.cycle_history.length > 0 ? (
                <CycleChart history={data.cycle_history} average={data.average_cycle_length} />
              ) : (
                <p className="text-[13px] text-[#6b6b8a] m-0 py-6">Log at least two periods to see how long your cycles are.</p>
              )}
            </div>

            <div className="rounded-[14px] bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-semibold text-[#1a1a2e] m-0">Most logged moods</h2>
                <span className="text-[12px] text-[#6b6b8a]">Last 90 days</span>
              </div>
              {data.top_moods.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {data.top_moods.map((m, i) => (
                    <div key={m.mood} className="flex items-center gap-3">
                      <span className="w-[68px] text-[13px] text-[#1a1a2e]">{capitalise(m.mood)}</span>
                      <div className="flex-1 h-2 rounded bg-[#e8e8f0]">
                        <div className="h-full rounded" style={{ width: `${(m.count / maxMood) * 100}%`, background: i === 0 ? "#e85d75" : "#f9a8bf" }} />
                      </div>
                      <span className="w-[34px] text-right text-[13px] text-[#6b6b8a]">{m.count}×</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#6b6b8a] m-0">No moods logged in the last 90 days.</p>
              )}
            </div>

            <div className="rounded-[14px] bg-[#fdf2f4] p-4">
              <p className="text-[12px] font-semibold text-[#e85d75] m-0">Insight</p>
              <p className="text-[13px] text-[#1a1a2e] m-0 mt-1">{data.insight}</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
