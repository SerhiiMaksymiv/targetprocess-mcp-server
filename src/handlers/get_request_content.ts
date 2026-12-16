import { JSDOM } from 'jsdom'
import { htmlNodeToMarkdown } from '../html.js'
import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpDateToIso } from './get_requests.js'

export async function handleGetRequestContent(tp: TpClient, id: string) {
  const request = await tp.getRequest<TP.TpRequest>(id)

  if (request instanceof Error) {
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to get request, id: ${id}\n Error: ${request.message}`
      }],
    }
  }

  let description = ''
  try {
    const dom = new JSDOM(`<html><body><div id="content">${request.Description ?? ''}</div></body></html>`)
    description = htmlNodeToMarkdown(dom.window.document.getElementById('content')) || ''
  } catch (error) {
    console.error('Error parsing request description:', error)
  }

  const result = {
    id: request.Id,
    name: request.Name,
    description,
    createdAt: tpDateToIso(request.CreateDate),
    state: request.EntityState?.Name,
    project: request.Project?.Name,
    requesters: (request.Requesters?.Items ?? []).map((r) => ({
      name: [r.FirstName, r.LastName].filter(Boolean).join(' '),
      email: r.Email,
    })),
  }

  return {
    content: [{ type: 'text' as const, text: JSON.stringify(result) }],
  }
}
