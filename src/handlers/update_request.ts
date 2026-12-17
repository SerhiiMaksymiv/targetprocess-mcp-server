import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpErrorText } from './tp_error.js'

export async function handleUpdateRequest(
  tp: TpClient,
  params: {
    id: string
    title?: string
    description?: string
    projectId?: string
  },
) {
  const { id, title, description, projectId } = params
  if (!title && !description && !projectId) {
    return {
      isError: true,
      content: [{ type: 'text' as const, text: `Nothing to update for request id: ${id}. Pass at least one of title, description or projectId.` }],
    }
  }

  const result = await tp.updateRequest<TP.TpRequest>({ id, title, description, projectId })

  if (!result.ok) {
    return {
      isError: true,
      content: [{
        type: 'text' as const,
        text: `Failed to update request id: ${id} — Targetprocess said ${tpErrorText(result.status, result.body)}`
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
