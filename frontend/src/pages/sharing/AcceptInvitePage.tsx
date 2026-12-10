import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import axios from "axios"
import { useAuth } from "../../context/AuthContext"
import { acceptInvite } from "../../api/sharing"

function messageFor(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 403) return "This invite was sent to a different email address."
    if (err.response?.status === 404) return "This invite link is invalid or was revoked."
    if (err.response?.status === 409) return "This invite has already been accepted by someone else."
  }
  return "Something went wrong. Please try again."
}

export default function AcceptInvitePage() {
  const { token: inviteToken = "" } = useParams<{ token: string }>()
  const { token: authToken } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState("")

  useEffect(() => {
    if (!authToken) return
    let cancelled = false
    acceptInvite(inviteToken)
      .then(share => { if (!cancelled) navigate(`/partner/${share.owner_id}`, { replace: true }) })
      .catch(err => { if (!cancelled) setError(messageFor(err)) })
    return () => { cancelled = true }
  }, [authToken, inviteToken, navigate])

  if (!authToken) {
    return <Navigate to={`/login?next=${encodeURIComponent(`/accept/${inviteToken}`)}`} replace />
  }

  return (
    <div className="auth-page">
      <p className="auth-wordmark">bloom</p>
      {error ? (
        <>
          <h1 className="auth-heading text-center">Couldn't accept invite</h1>
          <p className="auth-subtitle text-center">{error}</p>
          <Link to="/" className="auth-link">Go to Bloom</Link>
        </>
      ) : (
        <p className="auth-subtitle">Accepting invite...</p>
      )}
    </div>
  )
}
