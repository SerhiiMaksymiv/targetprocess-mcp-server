import type { TpClient } from '../tp.js'
import { createFailure, createSuccess } from './tp_error.js'

export async function handleCreateEpic(
  tp: TpClient,
  params: {
    title: string
    description?: string
    releaseId?: string
    projectId?: string
  },
) {
  const result = await tp.createEpic(params)

  if (!result.ok) return createFailure('epic', params.title, result)

  return createSuccess('epic', result.data, result.recovered)
}
