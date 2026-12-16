import type { TpClient } from '../tp.js'

// TP returns dates as "/Date(1797404571000+0100)/" (epoch ms, UTC; the offset is display only).
export function tpDateToIso(value: string): string {
  const match = /\/Date\((-?\d+)(?:[+-]\d{4})?\)\//.exec(value ?? '')
  return match ? new Date(Number(match[1])).toISOString() : value
}

export async function handleGetRequests(
  tp: TpClient,
  params: { name?: string; createdFrom?: string; state?: string; withDescription?: boolean; maxResults?: number },
) {
  const requests = await tp.getRequests(params)

  if (requests instanceof Error) {
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to get requests, Error: ${requests.message}`
      }],
    }
  }

  if (requests.length === 0) {
    return {
      content: [{ type: 'text' as const, text: 'No requests found' }],
    }
  }

  const items = requests.map(r => ({
    id: r.Id,
    name: r.Name,
    createdAt: tpDateToIso(r.CreateDate),
    state: r.EntityState?.Name,
    project: r.Project?.Name,
    ...(r.Description !== undefined ? { description: r.Description } : {}),
  }))

  return {
    content: [{ type: 'text' as const, text: JSON.stringify({ count: items.length, requests: items }) }],
  }
}
