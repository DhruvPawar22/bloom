import { useState, useEffect, useMemo } from "react"
import { DayPicker } from "react-day-picker"
import "react-day-picker/dist/style.css"
import Alert from "@mui/material/Alert"
import { useNavigate } from "react-router-dom"
import { getLogsByRange } from "../api/log"
import { getPrediction } from "../api/cycle"
import { type LogOutput, type Prediction } from "../types"
import { CalendarDay } from "./CalendarDay"
import { toISODate, todayISO } from "../utils/date"
import { PHASE_LABEL, PHASE_MOOD, isPredictedDay } from "../utils/cycle"

const LEGEND_ROWS: string[][] = [
    ["Spotting", "Light", "Medium", "Heavy"],
    ["Activity", "Medication", "Predicted"],
]
const LEGEND_COLOR: Record<string, string> = {
    Spotting: "#FDDDE6",
    Light: "#F9A8BF",
    Medium: "#E85D75",
    Heavy: "#9B1B35",
    Predicted: "#FFE8EC",
    Medication: "#10B981",
    Activity: "#8B5CF6",
}

type Props = {
    ownerId?: string
    readOnly?: boolean
    /** Rendered between the legend and the phase card (e.g. the today card). */
    children?: (ctx: { month: Date; logMap: Map<string, LogOutput> }) => React.ReactNode
}

export function CalendarView({ ownerId, readOnly = false, children }: Props) {
    const [month, setMonth] = useState(new Date())
    const [status, setStatus] = useState<"success" | "error" | null>(null)
    const [log, setLog] = useState<LogOutput[]>([])
    const [prediction, setPrediction] = useState<Prediction | null>(null)
    const navigate = useNavigate()
    const logMap = useMemo(() => new Map(log.map(l => [l.date, l])), [log])

    function onDayClick(day: Date) {
        navigate(`/log/${toISODate(day)}`)
    }

    useEffect(() => {
        let cancelled = false
        const start = new Date(month.getFullYear(), month.getMonth(), 1)
        const end = new Date(month.getFullYear(), month.getMonth() + 1, 0)
        getLogsByRange(toISODate(start), toISODate(end), ownerId)
            .then(r => { if (!cancelled) { setLog(r); setStatus("success") } })
            .catch(() => { if (!cancelled) setStatus("error") })
        return () => { cancelled = true }
    }, [month, ownerId])

    useEffect(() => {
        let cancelled = false
        getPrediction(todayISO(), ownerId)
            .then(p => { if (!cancelled) setPrediction(p) })
            .catch(() => { if (!cancelled) setPrediction(null) }) // predictions are optional; the calendar still works
        return () => { cancelled = true }
    }, [ownerId])

    const hasPrediction = prediction?.has_data === true
    const phase = hasPrediction ? prediction.current_phase : null
    const showPhaseCard = phase !== null && toISODate(month).slice(0, 7) === todayISO().slice(0, 7)

    return (
        <div className="flex flex-col px-4 py-6">
            <DayPicker
                month={month}
                animate={true}
                onMonthChange={setMonth}
                components={{
                    Day: (props) => (
                        <CalendarDay
                            {...props}
                            logMap={logMap}
                            onDayClick={onDayClick}
                            readOnly={readOnly}
                            predicted={hasPrediction && isPredictedDay(toISODate(props.day.date), prediction.upcoming_periods)}
                        />
                    ),
                }}
            />
            <div className="border-t border-[#e8e8f0] mt-3" />
            {status === "error" && <Alert severity="error" sx={{ mt: 1 }}>Error fetching Entries.</Alert>}
            <p className="text-[11px] font-semibold text-[#1a1a2e] mt-3 mb-1">Flow intensity</p>
            {LEGEND_ROWS.map((row, i) => (
                <ul key={i} className="flex gap-4 m-0 mb-1 p-0">
                    {row.map(item => (
                        <li key={item} className="flex items-center gap-1.5 list-none">
                            <span
                                style={{
                                    width: 10, height: 10, borderRadius: item === "Activity" || item === "Medication" ? "50%" : 3,
                                    background: LEGEND_COLOR[item],
                                    border: item === "Predicted" ? "1px solid #f9a8bf" : undefined,
                                }}
                            />
                            <span className="text-[10px] text-[#6b6b8a]">{item}</span>
                        </li>
                    ))}
                </ul>
            ))}
            {children?.({ month, logMap })}
            {showPhaseCard && phase && prediction && (
                <div className="mt-3 rounded-[10px] bg-[#fdf2f4] p-3">
                    <p className="text-[13px] font-semibold text-[#1a1a2e] m-0">
                        {PHASE_LABEL[phase]} - Day {prediction.cycle_day}
                    </p>
                    <p className="text-[11px] text-[#6b6b8a] m-0 mt-1">{PHASE_MOOD[phase]}</p>
                </div>
            )}
        </div>
    )
}

