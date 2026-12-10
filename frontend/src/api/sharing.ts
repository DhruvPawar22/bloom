import client from "./client"
import type { Share, SharedWithMe } from "../types"

export async function invitePartner(email: string): Promise<Share> {
  const response = await client.post<Share>("/sharing/invite", { partner_email: email })
  return response.data
}

export async function acceptInvite(token: string): Promise<SharedWithMe> {
  const response = await client.post<SharedWithMe>(`/sharing/accept/${token}`)
  return response.data
}

export async function getMyShares(): Promise<Share[]> {
  const response = await client.get<Share[]>("/sharing/my-shares")
  return response.data
}

export async function getSharedWithMe(): Promise<SharedWithMe[]> {
  const response = await client.get<SharedWithMe[]>("/sharing/shared-with-me")
  return response.data
}

export async function revokeShare(id: string): Promise<void> {
  await client.delete(`/sharing/${id}`)
}
