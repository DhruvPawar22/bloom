import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import type { ReactNode } from "react"

// Works both wrapping children and as a layout route (renders <Outlet/> when no children).
const ProtectedRoute = ({ children }: { children?: ReactNode }) => {
  const { token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return <>{children ?? <Outlet />}</>
}

export default ProtectedRoute
