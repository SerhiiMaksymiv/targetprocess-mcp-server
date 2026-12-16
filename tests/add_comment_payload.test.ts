import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { handleAddComment } from '../src/handlers/add_comment.js'
import { TpClient } from '../src/tp.js'
import { config } from '../src/config.js'

function clientWithPost() {
  const client = new TpClient() as any
  client.post = vi.fn().mockResolvedValue({ Id: 1 })
  return client as TpClient & { post: ReturnType<typeof vi.fn> }
}

const originalOwnerId = config.tp.ownerId

afterEach(() => {
  config.tp.ownerId = originalOwnerId
})

describe('TpClient.addComment payload', () => {
  it('posts to the card without an owner when TP_OWNER_ID is not set', async () => {
    config.tp.ownerId = ''
    const client = clientWithPost()

    await client.addComment('12345', 'Hello')
    const [params, body] = client.post.mock.calls[0]

    expect(params.pathParam).toEqual(['comments'])
    expect(body).toEqual({ description: 'Hello', general: { id: '12345' } })
  })

  it('sets the owner when TP_OWNER_ID is configured', async () => {
    config.tp.ownerId = '1234'
    const client = clientWithPost()

    await client.addComment('12345', 'Hello')

    expect(client.post.mock.calls[0][1]).toEqual({
      description: 'Hello',
      general: { id: '12345' },
      owner: { id: '1234' },
    })
  })

  it('sends isPrivate only when it is given', async () => {
    config.tp.ownerId = ''
    const client = clientWithPost()

    await client.addComment('12345', 'a')
    await client.addComment('12345', 'b', true)
    await client.addComment('12345', 'c', false)

    expect(client.post.mock.calls[0][1]).not.toHaveProperty('isPrivate')
    expect(client.post.mock.calls[1][1].isPrivate).toBe(true)
    expect(client.post.mock.calls[2][1].isPrivate).toBe(false)
  })
})

describe('handleAddComment isPrivate', () => {
  const mockTp = { addComment: vi.fn() } as unknown as TpClient

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(mockTp.addComment).mockResolvedValue({ Id: 1 } as any)
  })

  it('passes isPrivate through when given', async () => {
    await handleAddComment(mockTp, '12345', 'text', true)

    expect(mockTp.addComment).toHaveBeenCalledWith('12345', 'text', true)
  })

  it('does not pass isPrivate when it is omitted', async () => {
    await handleAddComment(mockTp, '12345', 'text')

    expect(mockTp.addComment).toHaveBeenCalledWith('12345', 'text')
  })
})
