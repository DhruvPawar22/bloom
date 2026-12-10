import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import axios from "axios"
import { ChevronLeft } from "lucide-react"
import { CalendarView } from "../../components/CalendarView"
import { getPrediction } from "../../api/cycle"
import { getSharedWithMe } from "../../api/sharing"
import type { Prediction } from "../../types"
import { formatMonthDay, todayISO } from "../../utils/date"
import { PHASE_LABEL, pluralDays } from "../../utils/cycle"

export default function PartnerViewPage() {
  const { ownerId = "" } = useParams<{ ownerId: string }>()
  const navigate = useNavigate()
  const [name, setName] = useState<string | null>(null)
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [noAccess, setNoAccess] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPrediction(todayISO(), ownerId)
      .then(p => { if (!cancelled) setPrediction(p) })
      .catch(err => {
        if (cancelled) return
        if (axios.isAxiosError(err) && err.response?.status === 403) setNoAccess(true)
        else setError(true)
      })
    getSharedWithMe()
      .then(list => {
        const owner = list.find(s => s.owner_id === ownerId)
        if (!cancelled && owner) setName(owner.owner_display_name ?? owner.owner_email)
      })
      .catch(() => { /* the name is a nicety; the header falls back to "Partner" */ })
    return () => { cancelled = true }
  }, [ownerId])

  return (
    <div>
      <div className="bg-white px-5 pt-6 pb-3 flex items-center gap-2">
        <button type="button" aria-label="Back" onClick={() => navigate("/profile")}>
          <ChevronLeft />
        </button>
        <h1 className="text-[20px] font-bold text-[#1a1a2e] m-0">{noAccess ? "Calendar" : `${name ?? "Partner"}'s cycle`}</h1>
      </div>

      {noAccess ? (
        <div className="px-6 pt-6 flex flex-col gap-3">
          <p className="text-[14px] text-[#1a1a2e] m-0">You no longer have access to this calendar.</p>
          <Link to="/profile" className="auth-link">Back to profile</Link>
        </div>
      ) : (
        <>
          {error && <p className="px-6 pt-4 text-[13px] text-[#e85d75] m-0">Couldn't load this calendar.</p>}
          {prediction?.has_data && prediction.current_phase && (
            <div className="mx-6 mt-4 rounded-[16px] bg-white p-4">
              <p className="text-[16px] font-bold text-[#1a1a2e] m-0">{PHASE_LABEL[prediction.current_phase]}</p>
              <p className="text-[12px] text-[#6b6b8a] m-0 mt-1">
                Day {prediction.cycle_day} of {prediction.average_cycle_length}
              </p>
              {prediction.next_period_start && (
                <p className="text-[12px] text-[#6b6b8a] m-0 mt-1">
                  {prediction.is_late
                    ? `Period is ${pluralDays(prediction.days_late)} late`
                    : prediction.days_until_next_period === 0
                      ? "Period due today"
                      : `Next period in ${pluralDays(prediction.days_until_next_period ?? 0)} (around ${formatMonthDay(prediction.next_period_start)})`}
                </p>
              )}
            </div>
          )}
          <CalendarView ownerId={ownerId} readOnly />
        </>
      )}
    </div>
  )
}
