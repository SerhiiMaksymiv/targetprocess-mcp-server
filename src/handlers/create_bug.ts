import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { createFailure, createSuccess } from './tp_error.js'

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

  if (!result.ok) return createFailure('bug', params.title, result)

  return createSuccess('bug', result.data, result.recovered)
}
