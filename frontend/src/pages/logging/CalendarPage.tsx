import { useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"
import { CalendarView } from "../../components/CalendarView"
import { toISODate, todayISO } from "../../utils/date"

const INTENSITY_LABEL: Record<string, string> = {
    spotting: "Spotting", light: "Light", medium: "Medium", heavy: "Heavy",
}

export function CalendarPage() {
    const navigate = useNavigate()
    const today = new Date()
    const todayIso = todayISO()
    const todayLabel = today.toLocaleDateString("en-US", { month: "long", day: "numeric" })

    return (
        <CalendarView>
            {({ month, logMap }) => {
                const todayLog = logMap.get(todayIso)
                const intensity = todayLog?.flow_entries[0]?.intensity
                const flowText = intensity && intensity !== "none"
                    ? `${INTENSITY_LABEL[intensity]} flow logged`
                    : "No flow logged - tap + to log today"
                const showPhaseSlot = toISODate(month).slice(0, 7) === todayIso.slice(0, 7)
                return (
                    <>
                        <div className="mt-4 rounded-[12px] bg-[#f8f8fc] border border-[#e8e8f0] p-3 flex items-center justify-between">
                            <div>
                                <p className="text-[14px] font-semibold text-[#1a1a2e] m-0">{todayLabel} - Today</p>
                                <p className="text-[12px] text-[#6b6b8a] m-0 mt-1">{flowText}</p>
                            </div>
                            <button
                                type="button"
                                aria-label="Log today"
                                onClick={() => navigate(`/log/${todayIso}`)}
                                className="w-7 h-7 rounded-full bg-[#fce8ec] text-[#e85d75] flex items-center justify-center"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                        {/* PHASE CARD SLOT (filled in by the dashboard work, issue #14) */}
                        {showPhaseSlot && <div data-slot="phase-card" />}
                    </>
                )
            }}
        </CalendarView>
    )
}
