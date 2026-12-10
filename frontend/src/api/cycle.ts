import client from "./client"
import type { Prediction } from "../types"

export async function getPrediction(today: string, ownerId?: string): Promise<Prediction> {
  const response = await client.get<Prediction>("/cycle/prediction", {
    params: { today, ...(ownerId ? { owner_id: ownerId } : {}) },
  })
  return response.data
}
