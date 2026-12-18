import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleAddComment } from '../src/handlers/add_comment.js'
import { handleUpdateComment } from '../src/handlers/update_comment.js'
import { handleDeleteComment } from '../src/handlers/delete_comment.js'
import { handleGetUserStoryComments } from '../src/handlers/get_user_story_comments.js'
import { handleGetBugComments } from '../src/handlers/get_bug_comments.js'
import type { TpClient } from '../src/tp.js'

const mockTp = {
  addComment: vi.fn(),
  updateComment: vi.fn(),
  deleteComment: vi.fn(),
  getUserStoryComments: vi.fn(),
  getBugComments: vi.fn(),
  fetchImageAsBase64: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('handleAddComment', () => {
  it('returns comment response on success', async () => {
    const mockComment = { Id: 1, Description: 'Test comment', Owner: { FullName: 'Jane Doe' } }
    vi.mocked(mockTp.addComment).mockResolvedValue(mockComment as any)

    const result = await handleAddComment(mockTp, '145789', 'Test comment')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(1)
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.addComment).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleAddComment(mockTp, '145789', 'Test comment')

    expect(result.content[0].text).toContain('Failed to add comment')
    expect(result.content[0].text).toContain('145789')
  })

  it('calls addComment with the provided id and comment', async () => {
    vi.mocked(mockTp.addComment).mockResolvedValue({ Id: 1 } as any)

    await handleAddComment(mockTp, '145789', 'my comment')

    expect(mockTp.addComment).toHaveBeenCalledWith('145789', 'my comment')
  })
})

describe('handleGetUserStoryComments', () => {
  it('returns comments with stripped HTML', async () => {
    vi.mocked(mockTp.getUserStoryComments).mockResolvedValue({
      Next: '',
      Items: [{
        Id: 5,
        Description: '<p>Good point</p>',
        CreateDate: '2024-01-01',
        Owner: { FullName: 'Jane Doe' },
      }] as any,
    })

    const result = await handleGetUserStoryComments(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].id).toBe(5)
    expect(parsed[0].description).toContain('Good point')
    expect(parsed[0].description).not.toContain('<p>')
    expect(parsed[0].owner).toBe('Jane Doe')
  })

  it('returns failure when null', async () => {
    vi.mocked(mockTp.getUserStoryComments).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleGetUserStoryComments(mockTp, '145789')

    expect(result.content[0].text).toContain('Failed to get comments for user story id: 145789')
  })

  it('returns not found when empty', async () => {
    vi.mocked(mockTp.getUserStoryComments).mockResolvedValue({ Next: '', Items: [] })

    const result = await handleGetUserStoryComments(mockTp, '145789')

    expect(result.content[0].text).toContain('No comments found for user story id: 145789')
  })

  it('returns comment images as image content blocks', async () => {
    vi.mocked(mockTp.getUserStoryComments).mockResolvedValue({
      Next: '',
      Items: [{
        Id: 5,
        Description: '<p>See screenshot</p><img src="/Attachments.ashx?AttachmentID=1">',
        CreateDate: '2024-01-01',
        Owner: { FullName: 'Jane Doe' },
      }] as any,
    })
    vi.mocked(mockTp.fetchImageAsBase64).mockResolvedValue({ data: 'base64data', mimeType: 'image/png' })

    const result = await handleGetUserStoryComments(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].imagesFound).toBe(1)
    expect(result.content[1]).toEqual({ type: 'image', data: 'base64data', mimeType: 'image/png' })
  })
})

describe('handleGetBugComments', () => {
  it('returns comments with stripped HTML', async () => {
    vi.mocked(mockTp.getBugComments).mockResolvedValue({
      Next: '',
      Items: [{
        Id: 7,
        Description: '<b>Reproduced on v2</b>',
        CreateDate: '2024-02-01',
        Owner: { FullName: 'John Smith' },
      }] as any,
    })

    const result = await handleGetBugComments(mockTp, '100001')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].id).toBe(7)
    expect(parsed[0].description).toContain('Reproduced on v2')
    expect(parsed[0].description).not.toContain('<b>')
    expect(parsed[0].owner).toBe('John Smith')
  })

  it('returns failure when null', async () => {
    vi.mocked(mockTp.getBugComments).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleGetBugComments(mockTp, '100001')

    expect(result.content[0].text).toContain('Failed to get comments for bug id: 100001')
  })

  it('returns not found when empty', async () => {
    vi.mocked(mockTp.getBugComments).mockResolvedValue({ Next: '', Items: [] })

    const result = await handleGetBugComments(mockTp, '100001')

    expect(result.content[0].text).toContain('No comments found for bug id: 100001')
  })

  it('returns comment images as image content blocks', async () => {
    vi.mocked(mockTp.getBugComments).mockResolvedValue({
      Next: '',
      Items: [{
        Id: 7,
        Description: '<p>See screenshot</p><img src="/Attachments.ashx?AttachmentID=1">',
        CreateDate: '2024-02-01',
        Owner: { FullName: 'John Smith' },
      }] as any,
    })
    vi.mocked(mockTp.fetchImageAsBase64).mockResolvedValue({ data: 'base64data', mimeType: 'image/png' })

    const result = await handleGetBugComments(mockTp, '100001')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].imagesFound).toBe(1)
    expect(result.content[1]).toEqual({ type: 'image', data: 'base64data', mimeType: 'image/png' })
  })
})

describe('handleUpdateComment', () => {
  it('sends only the given fields and returns the updated comment', async () => {
    vi.mocked(mockTp.updateComment).mockResolvedValue({
      ok: true,
      data: { Id: 42, Description: 'Edited', IsPrivate: true, General: { Id: 145789 } },
    } as any)

    const result = await handleUpdateComment(mockTp, { id: '42', comment: 'Edited', isPrivate: true })
    const parsed = JSON.parse(result.content[0].text)

    expect(mockTp.updateComment).toHaveBeenCalledWith({ id: '42', comment: 'Edited', isPrivate: true })
    expect(parsed).toEqual({ id: 42, cardId: 145789, description: 'Edited', isPrivate: true })
  })

  it('refuses when there is nothing to update', async () => {
    const result = await handleUpdateComment(mockTp, { id: '42' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('Nothing to update')
    expect(mockTp.updateComment).not.toHaveBeenCalled()
  })

  it('surfaces the Targetprocess error', async () => {
    vi.mocked(mockTp.updateComment).mockResolvedValue({
      ok: false, status: 403, body: '{"Status":"Forbidden","Message":"Access denied"}',
    } as any)

    const result = await handleUpdateComment(mockTp, { id: '42', comment: 'x' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('HTTP 403: Access denied')
  })
})

describe('handleDeleteComment', () => {
  it('returns deleted: true on success', async () => {
    vi.mocked(mockTp.deleteComment).mockResolvedValue({ ok: true, data: null } as any)

    const result = await handleDeleteComment(mockTp, { id: '42' })

    expect(mockTp.deleteComment).toHaveBeenCalledWith('42')
    expect(JSON.parse(result.content[0].text)).toEqual({ deleted: true, id: 42 })
  })

  it('surfaces the Targetprocess error', async () => {
    vi.mocked(mockTp.deleteComment).mockResolvedValue({ ok: false, status: 404, body: 'Not found' } as any)

    const result = await handleDeleteComment(mockTp, { id: '42' })

    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain('HTTP 404: Not found')
  })
})
