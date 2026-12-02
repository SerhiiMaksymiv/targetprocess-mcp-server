import type { TpClient } from '../tp.js'

export async function handleDeleteTask(tp: TpClient, params: { id: string }) {
  const result = await tp.deleteCard({ id: params.id, type: "Task" })

  if (!result.ok) {
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to delete Task id: ${params.id}\n` +
          `HTTP status: ${result.status}\n` +
          `Response body: ${result.body}`
      }],
    }
  }

  return {
    content: [{
      type: 'text' as const,
      text: JSON.stringify({ deleted: true, id: Number(params.id), type: "Task", card: result.data })
    }],
  }
}
