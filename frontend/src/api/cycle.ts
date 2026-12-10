import client from "./client"
import type { Insights, Prediction } from "../types"

export async function getPrediction(today: string, ownerId?: string): Promise<Prediction> {
  const response = await client.get<Prediction>("/cycle/prediction", {
    params: { today, ...(ownerId ? { owner_id: ownerId } : {}) },
  })
  return response.data
}

export async function getInsights(today: string, ownerId?: string): Promise<Insights> {
  const response = await client.get<Insights>("/cycle/insights", {
    params: { today, ...(ownerId ? { owner_id: ownerId } : {}) },
  })
  return response.data
}
