/** Only allow same-site relative paths as post-login redirects (blocks //evil.com and absolute URLs). */
export function safeNext(next: string | null): string | null {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next
  return null
}

export function inviteLink(token: string): string {
  return `${window.location.origin}/accept/${token}`
}
