import { config } from '../config.js'
import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpErrorText } from './tp_error.js'

export async function handleCreateRequest(
  tp: TpClient,
  params: {
    title: string
    description?: string
    projectId?: string
  },
) {
  const projectId = params.projectId || config.tp.projectId
  if (!projectId) {
    return {
      isError: true,
      content: [{ type: 'text' as const, text: 'projectId is required: pass it or set TP_PROJECT_ID. Nothing was created.' }],
    }
  }

  const result = await tp.createRequest<TP.TpRequest>({
    title: params.title,
    description: params.description,
    projectId,
  })

  if (!result.ok) {
    return {
      isError: true,
      content: [{
        type: 'text' as const,
        text: `Failed to create request "${params.title}" — Targetprocess said ${tpErrorText(result.status, result.body)}`
      }],
    }
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        id: result.data.Id,
        name: result.data.Name,
        state: result.data.EntityState?.Name,
        project: result.data.Project?.Name,
      }),
    }],
  }
}
