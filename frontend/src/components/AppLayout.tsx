import { Outlet } from "react-router-dom"
import BottomNav from "./BottomNav"

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f8f8fc] pb-[96px]">
      <div className="max-w-[430px] mx-auto">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  )
}
