import { useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="px-6 py-8">
      <h1 className="auth-heading">Profile</h1>
      <p className="auth-subtitle">{user?.email}</p>
      <button
        className="btn-primary"
        onClick={() => {
          logout()
          navigate("/login")
        }}
      >
        Log out
      </button>
    </div>
  )
}
