import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { handleCreateRequest } from '../src/handlers/create_request.js'
import { handleUpdateRequest } from '../src/handlers/update_request.js'
import { TpClient } from '../src/tp.js'
import { config } from '../src/config.js'

const mockTp = {
  createRequest: vi.fn(),
  updateRequest: vi.fn(),
} as unknown as TpClient

const originalProjectId = config.tp.projectId

beforeEach(() => {
  vi.clearAllMocks()
  config.tp.projectId = ''
})

afterEach(() => {
  config.tp.projectId = originalProjectId
})

describe('handleCreateRequest', () => {
  it('refuses to create without a project', async () => {
    const result = await handleCreateRequest(mockTp, { title: 'T' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('projectId is required')
    expect(mockTp.createRequest).not.toHaveBeenCalled()
  })

  it('uses TP_PROJECT_ID as the default project', async () => {
    config.tp.projectId = '777'
    vi.mocked(mockTp.createRequest).mockResolvedValue({ ok: true, data: { Id: 1, Name: 'T' } as any })

    await handleCreateRequest(mockTp, { title: 'T' })

    expect(mockTp.createRequest).toHaveBeenCalledWith({ title: 'T', description: undefined, projectId: '777' })
  })

  it('creates the request and returns a summary', async () => {
    vi.mocked(mockTp.createRequest).mockResolvedValue({
      ok: true,
      data: { Id: 55555, Name: 'T', EntityState: { Name: 'New' }, Project: { Name: 'P1' } } as any,
    })

    const result = await handleCreateRequest(mockTp, { title: 'T', description: '<p>d</p>', projectId: '12' })

    expect(mockTp.createRequest).toHaveBeenCalledWith({ title: 'T', description: '<p>d</p>', projectId: '12' })
    expect(JSON.parse(result.content[0].text)).toEqual({ id: 55555, name: 'T', state: 'New', project: 'P1' })
  })

  it('reports the Targetprocess error', async () => {
    vi.mocked(mockTp.createRequest).mockResolvedValue({ ok: false, status: 400, body: '{"Message":"Project is required"}' })

    const result = await handleCreateRequest(mockTp, { title: 'T', projectId: '12' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('HTTP 400: Project is required')
  })
})

describe('handleUpdateRequest', () => {
  it('refuses an update without any field', async () => {
    const result = await handleUpdateRequest(mockTp, { id: '12345' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('Nothing to update')
    expect(mockTp.updateRequest).not.toHaveBeenCalled()
  })

  it('updates the given fields and returns a summary', async () => {
    vi.mocked(mockTp.updateRequest).mockResolvedValue({
      ok: true,
      data: { Id: 12345, Name: 'New title', EntityState: { Name: 'New' }, Project: { Name: 'P1' } } as any,
    })

    const result = await handleUpdateRequest(mockTp, { id: '12345', title: 'New title' })

    expect(mockTp.updateRequest).toHaveBeenCalledWith({ id: '12345', title: 'New title', description: undefined, projectId: undefined })
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 12345, name: 'New title' })
  })

  it('reports the Targetprocess error', async () => {
    vi.mocked(mockTp.updateRequest).mockResolvedValue({ ok: false, status: 403, body: 'Forbidden' })

    const result = await handleUpdateRequest(mockTp, { id: '12345', title: 'New' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('HTTP 403: Forbidden')
  })
})

describe('TpClient request write methods', () => {
  it('builds the create and update bodies', async () => {
    const postRaw = vi.fn().mockResolvedValue({ ok: true, data: {} })
    const c = Object.assign(new TpClient() as any, { postRaw })

    await c.createRequest({ title: 'T', description: 'D', projectId: '12' })
    await c.updateRequest({ id: '12345', title: 'N', projectId: '13' })
    await c.updateRequest({ id: '12345' })

    expect(postRaw.mock.calls[0][0].pathParam).toEqual(['Requests'])
    expect(postRaw.mock.calls[0][1]).toEqual({ Name: 'T', Project: { Id: '12' }, Description: 'D' })
    expect(postRaw.mock.calls[1][1]).toEqual({ Id: '12345', Name: 'N', Project: { Id: '13' } })
    expect(postRaw.mock.calls[2][1]).toEqual({ Id: '12345' })
  })
})
