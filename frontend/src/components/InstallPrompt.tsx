import { useState } from "react"
import { useInstall } from "../lib/install"

const DISMISS_KEY = "bloomInstallDismissed"

/** Small banner that offers installing once; "Not now" hides it for good (the Profile page keeps a permanent button). */
export default function InstallPrompt() {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "1")
  const { canPrompt, standalone, isIOS, promptInstall } = useInstall()

  if (standalone || dismissed) return null
  // Android/desktop Chrome fires beforeinstallprompt; iOS Safari never does, so show manual steps there.
  if (!canPrompt && !isIOS) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1")
    setDismissed(true)
  }

  return (
    <div className="fixed left-0 right-0 bottom-[88px] z-30 px-4">
      <div className="max-w-[398px] mx-auto bg-white border border-[#e8e8f0] rounded-[14px] shadow-md p-3 flex items-center gap-3">
        <p className="flex-1 text-[12px] text-[#1a1a2e] m-0">
          {canPrompt ? "Install Bloom for quick access" : "Install Bloom: tap Share, then Add to Home Screen"}
        </p>
        {canPrompt && (
          <button type="button" onClick={promptInstall} className="text-[12px] font-semibold text-white bg-[#e85d75] rounded-[10px] px-3 h-8">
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
