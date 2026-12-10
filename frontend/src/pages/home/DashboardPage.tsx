import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import Alert from "@mui/material/Alert"
import { useAuth } from "../../context/AuthContext"
import { getPrediction } from "../../api/cycle"
import { getLogByDate } from "../../api/log"
import type { LogOutput, Prediction } from "../../types"
import { daysBetween, formatMonthDay, todayISO } from "../../utils/date"
import { PHASE_LABEL, PHASE_TIPS, pluralDays } from "../../utils/cycle"

function greeting(hour: number): string {
  if (hour < 12) return "Good morning!"
  if (hour < 18) return "Good afternoon!"
  return "Good evening!"
}

function nextPeriodText(p: Prediction): string {
  if (p.is_late) return `Period is ${pluralDays(p.days_late)} late`
  if (p.days_until_next_period === 0) return "Period due today"
  return `Next period in ${pluralDays(p.days_until_next_period ?? 0)}`
}

function fertileText(p: Prediction, today: string): string | null {
  if (!p.fertile_window_start || !p.fertile_window_end) return null
  if (today >= p.fertile_window_start && today <= p.fertile_window_end) return "You're in your fertile window"
  const until = daysBetween(today, p.fertile_window_start)
  if (until > 0 && until <= 3) return "Fertile window starting soon"
  return null
}

const CONFIDENCE_LABEL = { none: "", low: "Low", medium: "Medium", high: "High" } as const

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-[#ececf3] ${className}`} />
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = todayISO()
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [log, setLog] = useState<LogOutput | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([getPrediction(today), getLogByDate(today)])
      .then(([p, l]) => {
        if (cancelled) return
        setPrediction(p)
        setLog(l)
      })
      .catch(() => { if (!cancelled) setError(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [today])

  const initial = (user?.display_name ?? user?.email ?? "?").charAt(0).toUpperCase()
  const intensity = log?.flow_entries[0]?.intensity
  const flowValue = intensity && intensity !== "none" ? intensity.charAt(0).toUpperCase() + intensity.slice(1) : "None"
  const flowIsSet = flowValue !== "None"
  const activityValue = log?.sexual_activity[0]?.occurred ? "Yes" : "None"
  const hasData = prediction?.has_data === true
  const phase = prediction?.current_phase ?? null
  const fertile = prediction && hasData ? fertileText(prediction, today) : null

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="bg-white px-5 pt-6 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold text-[#1a1a2e] m-0">{greeting(new Date().getHours())}</h1>
          <p className="text-[13px] text-[#6b6b8a] m-0">Today, {formatMonthDay(today)}</p>
        </div>
        <Link
          to="/profile"
          aria-label="Profile"
          className="w-10 h-10 rounded-full bg-[#fce8ec] text-[#e85d75] text-[16px] font-bold flex items-center justify-center no-underline"
        >
          {initial}
        </Link>
      </div>

      <div className="px-6 pt-4 flex flex-col gap-5">
        {error && <Alert severity="error">Couldn't load your cycle info. Please try again.</Alert>}

        {/* Cycle card, or the empty state */}
        {loading ? (
          <Skeleton className="h-[170px] rounded-[20px]" />
        ) : !error && !hasData ? (
          <div className="rounded-[20px] bg-white border border-[#e8e8f0] p-5 flex flex-col gap-3">
            <p className="text-[18px] font-bold text-[#1a1a2e] m-0">Log your first period to see predictions</p>
            <p className="text-[13px] text-[#6b6b8a] m-0">Once you've logged a period, Bloom shows your phase and when the next one is due.</p>
            <button type="button" className="btn-primary" onClick={() => navigate(`/log/${today}`)}>
              Log today
            </button>
          </div>
        ) : prediction && hasData ? (
          <div
            className="relative overflow-hidden rounded-[20px] p-5 h-[170px]"
            style={{ background: "linear-gradient(rgba(232,93,117,0.04), rgba(232,93,117,0.04)), #ffffff" }}
          >
            <div className="absolute right-[-30px] top-[-10px] w-[110px] h-[110px] rounded-full" style={{ background: "rgba(232,93,117,0.07)" }} />
            <div className="absolute right-[-12px] top-[8px] w-[76px] h-[76px] rounded-full" style={{ background: "rgba(232,93,117,0.13)" }} />
            <div className="absolute right-[6px] top-[26px] w-[40px] h-[40px] rounded-full" style={{ background: "rgba(232,93,117,0.45)" }} />
            <div className="relative">
              <p className="text-[18px] font-bold text-[#1a1a2e] m-0">{phase ? PHASE_LABEL[phase] : ""}</p>
              <p className="text-[13px] text-[#6b6b8a] m-0 mt-1">
                Day {prediction.cycle_day} of {prediction.average_cycle_length}
              </p>
              <div className="w-[200px] h-[6px] rounded-[3px] bg-[#e8e8f0] mt-3">
                <div
                  className="h-full rounded-[3px] bg-[#e85d75]"
                  style={{ width: `${Math.min((prediction.cycle_day ?? 0) / prediction.average_cycle_length, 1) * 100}%` }}
                />
              </div>
              <p className="text-[12px] text-[#6b6b8a] m-0 mt-3">{nextPeriodText(prediction)}</p>
              {fertile && <p className="text-[11px] text-[#e85d75] m-0 mt-1">{fertile}</p>}
              <p className="text-[11px] text-[#6b6b8a] m-0 mt-1">
                Prediction confidence: {CONFIDENCE_LABEL[prediction.confidence]}
              </p>
            </div>
          </div>
        ) : null}

        {/* Today's summary */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[15px] font-semibold text-[#1a1a2e] m-0">Today's Summary</h2>
            <Link to={`/log/${today}`} className="text-[12px] text-[#e85d75] no-underline">View all</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map(i => <Skeleton key={i} className="h-[80px] rounded-[14px]" />)}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Flow", value: flowValue, color: flowIsSet ? "#e85d75" : "#6b6b8a" },
                { label: "Activity", value: activityValue, color: "#6b6b8a" },
                { label: "Cycle day", value: hasData ? `Day ${prediction?.cycle_day}` : "-", color: "#1a1a2e" },
              ].map(tile => (
                <div key={tile.label} className="h-[80px] rounded-[14px] bg-white flex flex-col items-center justify-center gap-1">
                  <span className="text-[16px] font-bold" style={{ color: tile.color }}>{tile.value}</span>
                  <span className="text-[11px] text-[#6b6b8a]">{tile.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming */}
        {!loading && prediction && hasData && prediction.next_period_start && (
          <div>
            <h2 className="text-[15px] font-semibold text-[#1a1a2e] m-0 mb-2">Upcoming</h2>
            <div className="rounded-[14px] bg-white p-4 flex items-center gap-4 min-h-[78px]">
              <div className="w-10 h-10 shrink-0 rounded-full bg-[#fce8ec] flex items-center justify-center">
                <div className="w-[18px] h-[18px] rounded-[5px] bg-[#e85d75]" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1a1a2e] m-0">
                  {prediction.is_late
                    ? `Period is ${pluralDays(prediction.days_late)} late`
                    : prediction.days_until_next_period === 0
                      ? "Period due today"
                      : `Period due in ${pluralDays(prediction.days_until_next_period ?? 0)}`}
                </p>
                <p className="text-[12px] text-[#6b6b8a] m-0 mt-0.5">
                  {prediction.is_late
                    ? `Expected around ${formatMonthDay(prediction.next_period_start)}`
                    : `Around ${formatMonthDay(prediction.next_period_start)}, based on your average cycle`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tip */}
        {!loading && hasData && phase && (
          <div className="rounded-[14px] bg-[#fdf2f4] p-4">
            <p className="text-[12px] font-semibold text-[#e85d75] m-0">Tip</p>
            <p className="text-[12px] text-[#1a1a2e] m-0 mt-1">{PHASE_TIPS[phase]}</p>
          </div>
        )}
      </div>
    </div>
  )
}
