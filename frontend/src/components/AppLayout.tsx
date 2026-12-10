import { Outlet } from "react-router-dom"
import BottomNav from "./BottomNav"
import InstallPrompt from "./InstallPrompt"

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f8f8fc] pb-[116px]">
      <div className="max-w-[430px] mx-auto">
        <Outlet />
      </div>
      <InstallPrompt />
      <BottomNav />
    </div>
  )
}
