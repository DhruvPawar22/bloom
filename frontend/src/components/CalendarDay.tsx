import { type LogOutput } from "../types"
import { toISODate } from "../utils/date"

type CalendarDayProps = {
    day: { date: Date }
    modifiers: Record<string, boolean>
    logMap: Map<string, LogOutput>
    onDayClick: (day: Date) => void
    predicted?: boolean
    readOnly?: boolean
}

const FLOW_COLORS = {
    spotting: "#FDDDE6",
    light: "#F9A8BF",
    medium: "#E85D75",
    heavy: "#9B1B35",
}
const PREDICTED_BG = "#FFE8EC"

export function CalendarDay({ day, modifiers, logMap, onDayClick, predicted = false, readOnly = false }: CalendarDayProps) {
    if (modifiers.outside) return <td className="rdp-day rdp-outside" />
    const log = logMap.get(toISODate(day.date))
    const intensity = log?.flow_entries[0]?.intensity
    const flowBg = intensity && intensity !== "none" ? FLOW_COLORS[intensity] : undefined
    const isPredicted = predicted && !flowBg

    const bg = flowBg ?? (isPredicted ? PREDICTED_BG : undefined)
    const textcolor = intensity === "medium" || intensity === "heavy"
        ? "#ffffff"
        : modifiers.today || isPredicted ? "#e85d75" : "#1a1a2e"
    const border = modifiers.today ? "2px solid #e85d75" : "1px solid #d0d0e0"
    const fontWeight = modifiers.today ? "700" : "500"

    const activity = log?.sexual_activity[0]?.occurred
    const medication = log?.medications[0]?.occurred

    return (
        <td
            onClick={readOnly ? undefined : () => onDayClick(day.date)}
            style={{ backgroundColor: bg, color: textcolor, border, fontWeight, position: "relative", cursor: readOnly ? "default" : "pointer" }}
            className="rdp-day"
        >
            {day.date.getDate()}
            {(activity || medication) && (
                <span style={{ position: "absolute", right: 3, bottom: 3, display: "flex", gap: 2 }}>
                    {activity && <span data-testid="dot-activity" style={{ width: 6, height: 6, borderRadius: "50%", background: "#8B5CF6" }} />}
                    {medication && <span data-testid="dot-medication" style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981" }} />}
                </span>
            )}
        </td>
    )
}
