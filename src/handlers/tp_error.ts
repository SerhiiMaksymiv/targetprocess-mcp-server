/**
 * Turns a failed TP write (status + raw response body) into a readable message.
 * TP usually answers with JSON such as {"Status":"BadRequest","Message":"..."};
 * prefer its Message, otherwise fall back to the raw body.
 */
export function tpErrorText(status: number, body: string): string {
  let message = body
  try {
    const parsed = JSON.parse(body)
    if (parsed && typeof parsed.Message === 'string' && parsed.Message.trim()) message = parsed.Message
  } catch {
    // body was not JSON; keep it as-is
  }
  const where = status ? `HTTP ${status}` : 'request failed'
  return `${where}: ${message || '(no response body)'}`
}

/**
 * Tool result for a failed create. When the outcome is unknown (the request may
 * have reached Targetprocess but its response was lost, and the follow-up
 * lookup found nothing yet), say so plainly: retrying blindly can create a
 * duplicate, because TP's API has no idempotency key.
 */
export function createFailure(
  kind: string,
  title: string,
  result: { status: number; body: string; outcomeUnknown?: boolean },
) {
  const text = result.outcomeUnknown
    ? `Outcome unknown for ${kind} "${title}": the request may have reached Targetprocess, but no response came back (${result.body}). ` +
      `A lookup for a ${kind} with this exact name created just now found nothing, but the server may still have been processing it. ` +
      `Do NOT retry yet: search Targetprocess for "${title}" first (e.g. with search_tp_cards) and only create it again if it is not there.`
    : result.status === 0
      ? `Failed to create ${kind} "${title}": could not reach Targetprocess (${result.body}). The request was never sent, so nothing was created; it is safe to retry.`
      : `Failed to create ${kind} "${title}" — Targetprocess said ${tpErrorText(result.status, result.body)}`
  return { isError: true, content: [{ type: 'text' as const, text }] }
}

/**
 * Tool result for a successful create. If the entity was found by lookup after
 * its response was lost, prefix a note so the caller knows not to retry.
 */
export function createSuccess(kind: string, data: unknown, recovered?: boolean) {
  const note = recovered
    ? `Note: the response to this create was lost, but the ${kind} was found in Targetprocess afterwards; it was created exactly once. Do not retry.\n`
    : ''
  return { content: [{ type: 'text' as const, text: note + JSON.stringify(data) }] }
}
