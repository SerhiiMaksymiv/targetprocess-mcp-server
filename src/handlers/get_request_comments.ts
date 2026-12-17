import { JSDOM } from 'jsdom'
import { htmlNodeToMarkdown } from '../html.js'
import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpDateToIso } from './get_requests.js'

export async function handleGetRequestComments(tp: TpClient, id: string, results?: number) {
  const response = await tp.getRequestComments<TP.TpResponse<TP.Comment>>(id, results)

  if (response instanceof Error) {
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to get comments for request id: ${id}`
      }],
    }
  }

  const items = response.Items || []
  if (items.length === 0) {
    return {
      content: [{
        type: 'text' as const,
        text: `No comments found for request id: ${id}`,
      }],
    }
  }

  try {
    const comments = items.map((item) => {
      const dom = new JSDOM(`<html><body><div id="content">${item.Description ?? ''}</div></body></html>`)
      return {
        id: item.Id,
        description: htmlNodeToMarkdown(dom.window.document.getElementById('content')),
        createdAt: tpDateToIso(item.CreateDate),
        owner: item.Owner?.FullName,
        isPrivate: item.IsPrivate,
      }
    })

    return {
      content: [{ type: 'text' as const, text: JSON.stringify(comments) }],
    }
  } catch (error) {
    console.error('Error parsing request comments:', error)
    return {
      content: [{
        type: 'text' as const,
        text: `Failed to parse request comments for request id: ${id}`,
      }],
    }
  }
}
