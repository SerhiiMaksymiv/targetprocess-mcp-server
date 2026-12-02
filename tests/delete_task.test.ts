import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleDeleteTask } from '../src/handlers/delete_task.js'
import type { TpClient } from '../src/tp.js'

const mockTp = {
  deleteCard: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('handleDeleteTask', () => {
  it('returns deleted confirmation on success', async () => {
    vi.mocked(mockTp.deleteCard).mockResolvedValue({
      ok: true,
      data: { Id: 155230 },
    } as any)

    const result = await handleDeleteTask(mockTp, { id: '155230' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.deleted).toBe(true)
    expect(parsed.id).toBe(155230)
    expect(parsed.type).toBe('Task')
    expect(mockTp.deleteCard).toHaveBeenCalledWith({ id: '155230', type: 'Task' })
  })

  it('surfaces HTTP status and response body on failure', async () => {
    vi.mocked(mockTp.deleteCard).mockResolvedValue({
      ok: false,
      status: 404,
      body: '{"Status":"NotFound","Message":"Task 999 not found"}',
    } as any)

    const result = await handleDeleteTask(mockTp, { id: '999' })

    expect(result.content[0].text).toContain('Failed to delete Task id: 999')
    expect(result.content[0].text).toContain('HTTP status: 404')
    expect(result.content[0].text).toContain('Task 999 not found')
  })
})
