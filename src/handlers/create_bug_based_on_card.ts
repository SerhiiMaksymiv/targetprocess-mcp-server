import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpErrorText } from './tp_error.js'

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

  if (!result.ok) {
    return {
      isError: true,
      content: [{
        type: 'text' as const,
        text: `Failed to create bug "${params.title}" — Targetprocess said ${tpErrorText(result.status, result.body)}`
      }],
    }
  }

  return {
    content: [{ type: 'text' as const, text: JSON.stringify(result.data) }],
  }
}
