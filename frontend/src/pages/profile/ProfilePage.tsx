import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "react-router-dom"
import axios from "axios"
import { Check, Download, Mail } from "lucide-react"
import Alert from "@mui/material/Alert"
import { useAuth } from "../../context/AuthContext"
import InputField from "../../components/InputField"
import { invitePartner, revokeShare } from "../../api/sharing"
import { keys, useMyShares, useSharedWithMe } from "../../api/queries"
import type { Share } from "../../types"
import { inviteLink } from "../../utils/nav"
import { useInstall } from "../../lib/install"

function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && typeof err.response?.data?.detail === "string") return err.response.data.detail
  return fallback
}

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-[16px] p-4 flex flex-col gap-3">
      {title && <h2 className="text-[15px] font-semibold text-[#1a1a2e] m-0">{title}</h2>}
      {children}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="text-[12px] font-semibold text-[#e85d75]"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? "Copied!" : "Copy link"}
    </button>
  )
}

/** Permanent "Add to Home Screen" entry (the banner can be dismissed for good). */
function InstallCard() {
  const { canPrompt, standalone, isIOS, promptInstall } = useInstall()

  return (
    <Card title="Install app">
      {standalone ? (
        <p className="text-[13px] text-[#1a1a2e] m-0 flex items-center gap-2">
          <Check size={16} className="text-[#10b981] shrink-0" /> Bloom is installed on this device.
        </p>
      ) : canPrompt ? (
        <>
          <p className="text-[12px] text-[#6b6b8a] m-0">Add Bloom to your home screen to open it like any other app.</p>
          <button
            type="button"
            className="btn-primary mt-0 flex items-center justify-center gap-2"
            onClick={promptInstall}
          >
            <Download size={16} /> Add to Home Screen
          </button>
        </>
      ) : isIOS ? (
        <ol className="text-[13px] text-[#1a1a2e] m-0 pl-5 flex flex-col gap-1">
          <li>Tap the <b>Share</b> button in your browser.</li>
          <li>Choose <b>Add to Home Screen</b>.</li>
          <li>Tap <b>Add</b>.</li>
        </ol>
      ) : (
        <p className="text-[12px] text-[#6b6b8a] m-0">
          Open your browser's menu and choose <b>Install app</b> or <b>Add to Home screen</b>.
        </p>
      )}
    </Card>
  )
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [inviteError, setInviteError] = useState("")
  const [newInvite, setNewInvite] = useState<Share | null>(null)
  const qc = useQueryClient()
  const sharesQuery = useMyShares()
  const sharedWithMeQuery = useSharedWithMe()
  const shares = sharesQuery.data ?? []
  const sharedWithMe = sharedWithMeQuery.data ?? []
  const [actionError, setActionError] = useState(false)
  const loadError = actionError || sharesQuery.isError || sharedWithMeQuery.isError

  // An invite or revoke changes both lists (a partner can remove a share too), so refresh both.
  const load = () => Promise.all([
    qc.invalidateQueries({ queryKey: keys.shares }),
    qc.invalidateQueries({ queryKey: keys.sharedWithMe }),
  ])

  async function sendInvite() {
    setInviteError("")
    setNewInvite(null)
    if (!email.trim()) {
      setInviteError("Enter your partner's email")
      return
    }
    setSending(true)
    try {
      setNewInvite(await invitePartner(email.trim()))
      setEmail("")
      await load()
    } catch (err) {
      setInviteError(errorMessage(err, "Couldn't create the invite"))
    } finally {
      setSending(false)
    }
  }

  async function revoke(id: string, message: string) {
    if (!window.confirm(message)) return
    setActionError(false)
    try {
      await revokeShare(id)
      setNewInvite(null)
      await load()
    } catch {
      setActionError(true)
    }
  }

  const initial = (user?.display_name ?? user?.email ?? "?").charAt(0).toUpperCase()

  return (
    <div className="pb-4">
      <div className="bg-white px-5 pt-6 pb-3">
        <h1 className="text-[20px] font-bold text-[#1a1a2e] m-0">Profile</h1>
      </div>

      <div className="px-6 pt-4 flex flex-col gap-4">
        {loadError && <Alert severity="error">Something went wrong. Please try again.</Alert>}

        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#fce8ec] text-[#e85d75] text-[18px] font-bold flex items-center justify-center">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#1a1a2e] m-0 truncate">{user?.display_name ?? "Your account"}</p>
              <p className="text-[12px] text-[#6b6b8a] m-0 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            className="h-11 rounded-[12px] border border-[#e8e8f0] text-[14px] font-semibold text-[#1a1a2e]"
            onClick={() => {
              logout()
              navigate("/login")
            }}
          >
            Log out
          </button>
        </Card>

        <InstallCard />

        <Card title="Partner sharing">
          <p className="text-[12px] text-[#6b6b8a] m-0">Share a read-only view of your calendar and predictions.</p>
          <InputField
            type="email"
            icon={<Mail size={16} />}
            placeholder="Partner's email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          {inviteError && <p className="input-error m-0">{inviteError}</p>}
          <button type="button" className="btn-primary mt-0" onClick={sendInvite} disabled={sending}>
            {sending ? "Creating invite..." : "Send invite"}
          </button>

          {newInvite && (
            <div className="rounded-[12px] bg-[#fdf2f4] p-3 flex flex-col gap-1">
              <p className="text-[12px] font-semibold text-[#1a1a2e] m-0">Invite created for {newInvite.partner_email}</p>
              <p className="text-[11px] text-[#6b6b8a] m-0 break-all">{inviteLink(newInvite.invite_token)}</p>
              <CopyButton text={inviteLink(newInvite.invite_token)} />
              <p className="text-[11px] text-[#6b6b8a] m-0">
                Send this link to your partner. They need a Bloom account with this email.
              </p>
            </div>
          )}

          {shares.length > 0 && (
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {shares.map(share => (
                <li key={share.id} className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-[13px] text-[#1a1a2e] truncate">{share.partner_email}</span>
                  <span
                    className="text-[10px] font-semibold rounded-full px-2 py-0.5"
                    style={share.accepted ? { background: "#d1fae5", color: "#047857" } : { background: "#f9a8bf", color: "#1a1a2e" }}
                  >
                    {share.accepted ? "Active" : "Pending"}
                  </span>
                  {!share.accepted && <CopyButton text={inviteLink(share.invite_token)} />}
                  <button
                    type="button"
                    className="text-[12px] text-[#6b6b8a]"
                    onClick={() => revoke(share.id, `Stop sharing with ${share.partner_email}?`)}
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {sharedWithMe.length > 0 && (
          <Card title="Shared with me">
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {sharedWithMe.map(item => (
                <li key={item.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-[#1a1a2e] m-0 truncate">{item.owner_display_name ?? item.owner_email}</p>
                    {item.owner_display_name && <p className="text-[11px] text-[#6b6b8a] m-0 truncate">{item.owner_email}</p>}
                  </div>
                  <Link to={`/partner/${item.owner_id}`} className="text-[12px] font-semibold text-[#e85d75] no-underline">View</Link>
                  <button
                    type="button"
                    className="text-[12px] text-[#6b6b8a]"
                    onClick={() => revoke(item.id, `Stop viewing ${item.owner_display_name ?? item.owner_email}'s calendar?`)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  )
}
