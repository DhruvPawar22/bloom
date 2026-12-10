import { NavLink, useNavigate } from "react-router-dom"
import { Home, CalendarDays, Plus, User, BarChart3 } from "lucide-react"
import type { ReactNode } from "react"
import { todayISO } from "../utils/date"

function NavItem({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className="flex flex-col items-center gap-1 w-16">
      {({ isActive }) => (
        <>
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: isActive ? "#fce8ec" : "#f8f8fc", color: isActive ? "#e85d75" : "#6b6b8a" }}
          >
            {icon}
          </span>
          <span
            className="text-[10px]"
            style={{ color: isActive ? "#e85d75" : "#6b6b8a", fontWeight: isActive ? 600 : 400 }}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  )
}

export default function BottomNav() {
  const navigate = useNavigate()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40">
      <div className="max-w-[430px] mx-auto h-[76px] bg-white border-t border-[#e8e8f0] flex items-center justify-around px-4">
        <NavItem to="/" end label="Home" icon={<Home size={16} />} />
        <NavItem to="/calendar" label="Calendar" icon={<CalendarDays size={16} />} />
        <button
          type="button"
          aria-label="Log today"
          onClick={() => navigate(`/log/${todayISO()}`)}
          className="w-12 h-12 -translate-y-[46px] rounded-full bg-[#e85d75] text-white flex items-center justify-center ring-4 ring-[#f8f8fc] shadow-[0_6px_14px_rgba(232,93,117,0.35)] active:scale-95 transition-transform"
        >
          <Plus size={24} />
        </button>
        <NavItem to="/insights" label="Insights" icon={<BarChart3 size={16} />} />
        <NavItem to="/profile" label="Profile" icon={<User size={16} />} />
      </div>
    </nav>
  )
}
