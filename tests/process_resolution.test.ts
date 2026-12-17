import { describe, it, expect, vi, afterEach } from 'vitest'
import { TpClient } from '../src/tp.js'
import { config } from '../src/config.js'
import { handleGetBugWorkflows } from '../src/handlers/get_bug_workflows.js'

const originalProcessId = config.tp.processId

afterEach(() => {
  config.tp.processId = originalProcessId
})

function client(get: ReturnType<typeof vi.fn>) {
  return Object.assign(new TpClient() as any, { get }) as TpClient & { get: ReturnType<typeof vi.fn> }
}

describe('TpClient.resolveProcessId', () => {
  it('has no built-in default process', () => {
    expect(config.tp.processId).not.toBe('89')
  })

  it('uses an explicit processId without any lookup', async () => {
    const c = client(vi.fn())

    expect(await c.resolveProcessId({ processId: '13', cardId: '1', projectId: '2' })).toEqual({ ok: true, id: '13' })
    expect(c.get).not.toHaveBeenCalled()
  })

  it('takes the process of the card\'s project', async () => {
    const c = client(vi.fn().mockResolvedValue({ Project: { Process: { Id: 8 } } }))

    expect(await c.resolveProcessId({ cardId: '12345', projectId: '2' })).toEqual({ ok: true, id: '8' })
    expect(c.get.mock.calls[0][0].pathParam).toEqual(['Generals', '12345'])
    expect(c.get.mock.calls[0][0].param.include).toBe('[Project[Process[Id]]]')
  })

  it('takes the process of a project', async () => {
    const c = client(vi.fn().mockResolvedValue({ Process: { Id: 5 } }))

    expect(await c.resolveProcessId({ projectId: '12' })).toEqual({ ok: true, id: '5' })
    expect(c.get.mock.calls[0][0].pathParam).toEqual(['Projects', '12'])
  })

  it('falls back to TP_PROCESS_ID when nothing else is given', async () => {
    config.tp.processId = '7'
    const c = client(vi.fn())

    expect(await c.resolveProcessId()).toEqual({ ok: true, id: '7' })
    expect(c.get).not.toHaveBeenCalled()
  })

  it('asks for a selector instead of guessing when nothing is configured', async () => {
    config.tp.processId = ''
    const c = client(vi.fn())

    const result = await c.resolveProcessId()

    expect(result.ok).toBe(false)
    expect((result as any).error).toContain('processId, projectId or cardId')
  })

  it('fails cleanly when the lookup errors or finds no process', async () => {
    config.tp.processId = ''

    const failing = await client(vi.fn().mockResolvedValue(new Error('HTTP error! status: 404'))).resolveProcessId({ cardId: '1' })
    const empty = await client(vi.fn().mockResolvedValue({ Project: {} })).resolveProcessId({ cardId: '1' })
    const nothing = await client(vi.fn().mockResolvedValue(null)).resolveProcessId({ projectId: '1' })

    expect(failing.ok).toBe(false)
    expect((failing as any).error).toContain('404')
    expect(empty.ok).toBe(false)
    expect(nothing.ok).toBe(false)
  })
})

describe('workflow lookups use the resolved process', () => {
  it('queries the bug workflow of the card\'s own process', async () => {
    const get = vi.fn()
      .mockResolvedValueOnce({ Project: { Process: { Id: 8 } } })
      .mockResolvedValueOnce({ items: [] })
    const c = client(get)

    await c.getBugWorkflows({ cardId: '12345' })

    expect(get.mock.calls[1][0].param.where).toBe('(process.id=8 and entityType.name="bug" and parentWorkflow=null)')
  })

  it('queries task and user story workflows of the given process', async () => {
    const get = vi.fn().mockResolvedValue({ items: [] })
    const c = client(get)

    await c.getTaskWorkflows({ processId: '3' })
    await c.getUserStoryWorkflows({ processId: '3' })
    await c.getUserStoryWorkflowsWithSubStates({ processId: '3' })

    expect(get.mock.calls[0][0].param.where).toContain('process.id=3 and entityType.name="task"')
    expect(get.mock.calls[1][0].param.where).toContain('process.id=3 and entityType.name="userStory"')
    expect(get.mock.calls[2][0].param.where).toContain('workflow.process.id in [3]')
  })

  it('returns the error instead of querying when no process can be determined', async () => {
    config.tp.processId = ''
    const get = vi.fn()
    const c = client(get)

    const result = await c.getBugWorkflows()

    expect(result).toBeInstanceOf(Error)
    expect(get).not.toHaveBeenCalled()
  })

  it('shows the reason through the handler', async () => {
    config.tp.processId = ''
    const c = client(vi.fn())

    const result = await handleGetBugWorkflows(c)

    expect(result.content[0].text).toContain('Failed to get bug entity statuses')
    expect(result.content[0].text).toContain('processId, projectId or cardId')
  })
})
