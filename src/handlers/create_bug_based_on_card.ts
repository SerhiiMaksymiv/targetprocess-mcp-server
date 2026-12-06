import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { createFailure, createSuccess } from './tp_error.js'

export async function handleCreateBugBasedOnCard(
  tp: TpClient,
  params: {
    title: string
    card: { id: string, type: "UserStory" | "Bug" | "Feature" }
    bugContent: string
    origin?: string
    releaseId?: string
    projectId?: string
    teamId?: string
  },
) {
  const result = await tp.createBug<TP.Bug>(params)

  if (!result.ok) return createFailure('bug', params.title, result)

  return createSuccess('bug', result.data, result.recovered)
}
