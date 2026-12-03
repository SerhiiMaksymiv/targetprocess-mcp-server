import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { createFailure, createSuccess } from './tp_error.js'

export async function handleCreateFeature(
  tp: TpClient,
  params: {
    title: string
    description?: string
    epicId?: string
    releaseId?: string
    projectId?: string
    teamId?: string
  },
) {
  const result = await tp.createFeature<TP.Feature>(params)

  if (!result.ok) return createFailure('feature', params.title, result)

  return createSuccess('feature', result.data, result.recovered)
}
