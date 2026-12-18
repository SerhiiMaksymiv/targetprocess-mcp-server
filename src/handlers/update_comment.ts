import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpErrorText } from './tp_error.js'

export async function handleUpdateComment(
  tp: TpClient,
  params: { id: string; comment?: string; isPrivate?: boolean },
) {
  const { id, comment, isPrivate } = params
  if (comment === undefined && isPrivate === undefined) {
    return {
      isError: true,
      content: [{ type: 'text' as const, text: 'Nothing to update: pass comment, isPrivate, or both.' }],
    }
  }

  const result = await tp.updateComment<TP.Comment>({ id, comment, isPrivate })

  if (!result.ok) {
    return {
      isError: true,
      content: [{
        type: 'text' as const,
        text: `Failed to update comment id: ${id} — Targetprocess said ${tpErrorText(result.status, result.body)}`
      }],
    }
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({
        id: result.data?.Id,
        cardId: result.data?.General?.Id,
        description: result.data?.Description,
        isPrivate: result.data?.IsPrivate,
      }),
    }],
  }
}
