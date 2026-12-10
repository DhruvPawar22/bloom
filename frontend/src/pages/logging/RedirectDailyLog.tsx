import { Navigate, useParams } from "react-router-dom"

// Old route /DailyLog/:date -> /log/:date
export default function RedirectDailyLog() {
  const { date } = useParams<{ date: string }>()
  return <Navigate to={`/log/${date}`} replace />
}
