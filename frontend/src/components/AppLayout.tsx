import { useEffect } from "react"
import { Outlet } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { prefetchAppData } from "../api/queries"
import BottomNav from "./BottomNav"
import InstallPrompt from "./InstallPrompt"

export default function AppLayout() {
  const qc = useQueryClient()
  // Start loading the other tabs' data as soon as the user is signed in, so they open instantly.
  useEffect(() => { prefetchAppData(qc) }, [qc])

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
