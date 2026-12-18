import type { TpClient } from '../tp.js'
import { tpErrorText } from './tp_error.js'

export async function handleDeleteComment(tp: TpClient, params: { id: string }) {
  const result = await tp.deleteComment(params.id)

  if (!result.ok) {
    return {
      isError: true,
      content: [{
        type: 'text' as const,
        text: `Failed to delete comment id: ${params.id} — Targetprocess said ${tpErrorText(result.status, result.body)}`
      }],
    }
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({ deleted: true, id: Number(params.id) })
    }],
  }
}
