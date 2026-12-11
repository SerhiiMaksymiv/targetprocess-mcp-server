import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpErrorText } from './tp_error.js'

export async function handleCreateBug(
  tp: TpClient,
  params: {
    title: string
    bugContent: string
    origin?: string
    releaseId?: string
    projectId?: string
    teamId?: string
    entityStateId?: string
    tags?: string
    teamIterationId?: string
  },
) {
  const result = await tp.createBugOnly<TP.Bug>(params)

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
