import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { createFailure, createSuccess } from './tp_error.js'

export async function handleCreateTask(
  tp: TpClient,
  params: {
    title: string
    userStoryId: string
    description?: string
  },
) {
  const result = await tp.createTask<TP.Task>(params)

  if (!result.ok) return createFailure('task', params.title, result)

  return createSuccess('task', result.data, result.recovered)
}
