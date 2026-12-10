import { useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"

// The backend redirects here as /auth/callback#token=<jwt>. The token is in the
// URL fragment so it never reaches a server log; we move it into storage and clear the URL.
export default function GoogleCallbackPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const handled = useRef(false) // StrictMode runs effects twice in dev; only handle the hash once

  useEffect(() => {
    if (handled.current) return
    handled.current = true
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token")
    window.history.replaceState(null, "", window.location.pathname)
    if (!token) {
      navigate("/login?error=oauth_failed", { replace: true })
      return
    }
    login(token)
    navigate("/", { replace: true })
  }, [login, navigate])

  return (
    <div className="auth-page">
      <p className="auth-wordmark">bloom</p>
      <p className="auth-subtitle">Signing you in...</p>
    </div>
  )
}
