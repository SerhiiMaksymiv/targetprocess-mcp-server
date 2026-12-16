import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'

export async function handleGetTaskWorkflows(tp: TpClient, selector?: TP.ProcessSelector) {
  const response = await tp.getTaskWorkflows<TP.TpResponseV2<TP.WorkflowV2>>(selector)

  if (response instanceof Error) {
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to get task entity statuses, Error: ${response.message}`
      }],
    }
  }

  const items = response.items || []
  if (items.length === 0) {
    return {
      content: [{
        type: 'text' as const,
        text: `No status data found for workflows`
      }],
    }
  }

  const workflows = items.map((w) => ({
    id: w.id,
    name: w.name,
    processId: w.process,
    entityType: w.entityType,
    entityStates: w.entityStates.map((es) => ({
      id: es.id,
      name: es.name,
    })),
  }))

  return {
    content: [{ type: 'text' as const, text: JSON.stringify(workflows) }],
  }
}
