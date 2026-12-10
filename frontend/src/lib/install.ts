import { useSyncExternalStore } from "react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

// Chrome-style browsers fire `beforeinstallprompt` once, early, and never again. These listeners are
// registered when this module loads (at app start), so the event is kept for whichever screen
// (the banner or the Profile button) wants to use it later.
let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault() // stop the browser's own mini-bar; we show our own button
  deferred = e as BeforeInstallPromptEvent
  emit()
})
window.addEventListener("appinstalled", () => {
  deferred = null
  emit()
})

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}
const getSnapshot = () => deferred

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIOSDevice(): boolean {
  // iPadOS 13+ reports itself as a Mac, so also look for a touch screen.
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
}

export function useInstall() {
  const event = useSyncExternalStore(subscribe, getSnapshot)

  async function promptInstall() {
    if (!deferred) return
    const pending = deferred
    await pending.prompt()
    await pending.userChoice
    deferred = null // a prompt can only be used once
    emit()
  }

  return {
    /** The browser can show its install dialog right now (Android and desktop Chrome/Edge). */
    canPrompt: event !== null,
    /** Already running as an installed app. */
    standalone: isStandalone(),
    /** iOS has no install API; the user has to use Share, then Add to Home Screen. */
    isIOS: isIOSDevice(),
    promptInstall,
  }
}
