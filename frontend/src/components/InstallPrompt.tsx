import { useEffect, useState } from "react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const DISMISS_KEY = "bloomInstallDismissed"

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export default function InstallPrompt() {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "1")
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [standalone] = useState(isStandalone)
  const [isIOS] = useState(() => /iphone|ipad|ipod/i.test(navigator.userAgent))

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault() // keep the event so we can show our own button
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener("beforeinstallprompt", onPrompt)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  if (standalone || dismissed) return null
  // Android/desktop Chrome fires beforeinstallprompt; iOS Safari never does, so show manual steps there.
  if (!installEvent && !isIOS) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1")
    setDismissed(true)
  }

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  return (
    <div className="fixed left-0 right-0 bottom-[88px] z-30 px-4">
      <div className="max-w-[398px] mx-auto bg-white border border-[#e8e8f0] rounded-[14px] shadow-md p-3 flex items-center gap-3">
        <p className="flex-1 text-[12px] text-[#1a1a2e] m-0">
          {installEvent ? "Install Bloom for quick access" : "Install Bloom: tap Share, then Add to Home Screen"}
        </p>
        {installEvent && (
          <button type="button" onClick={install} className="text-[12px] font-semibold text-white bg-[#e85d75] rounded-[10px] px-3 h-8">
            Install
          </button>
        )}
        <button type="button" onClick={dismiss} className="text-[12px] text-[#6b6b8a] h-8 px-1">
          Not now
        </button>
      </div>
    </div>
  )
}
