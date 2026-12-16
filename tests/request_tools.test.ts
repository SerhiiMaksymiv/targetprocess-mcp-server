import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleGetRequestContent } from '../src/handlers/get_request_content.js'
import { handleGetRequestComments } from '../src/handlers/get_request_comments.js'
import { handleGetCardCurrentStatus } from '../src/handlers/get_card_current_status.js'
import { SEARCH_ENTITY_TYPES, TpClient } from '../src/tp.js'

const mockTp = {
  getRequest: vi.fn(),
  getRequestComments: vi.fn(),
  getCardStatus: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('handleGetRequestContent', () => {
  it('returns the request with a Markdown description and requesters', async () => {
    vi.mocked(mockTp.getRequest).mockResolvedValue({
      Id: 12345,
      Name: 'Example request title',
      Description: '<h1>Pricing</h1><p><strong>User:</strong> Jane Doe</p>',
      CreateDate: '/Date(1797365097000+0100)/',
      EntityState: { Name: 'New' },
      Project: { Name: 'P1' },
      Requesters: { Items: [{ FirstName: 'Jane', LastName: 'Doe', Email: 'jane@example.com' }, { FirstName: null, LastName: null, Email: 'bot@example.com' }] },
    } as any)

    const result = await handleGetRequestContent(mockTp, '12345')
    const parsed = JSON.parse(result.content[0].text)

    expect(mockTp.getRequest).toHaveBeenCalledWith('12345')
    expect(parsed.id).toBe(12345)
    expect(parsed.description).toContain('Jane Doe')
    expect(parsed.description).not.toContain('<p>')
    expect(parsed.state).toBe('New')
    expect(parsed.project).toBe('P1')
    expect(parsed.createdAt).toMatch(/^2026-12-/)
    expect(parsed.requesters).toEqual([
      { name: 'Jane Doe', email: 'jane@example.com' },
      { name: '', email: 'bot@example.com' },
    ])
  })

  it('handles a request without description or requesters', async () => {
    vi.mocked(mockTp.getRequest).mockResolvedValue({ Id: 1, Name: 'X', CreateDate: '/Date(0+0000)/' } as any)

    const result = await handleGetRequestContent(mockTp, '10001')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.description).toBe('')
    expect(parsed.requesters).toEqual([])
  })

  it('returns a failure message when the request fails', async () => {
    vi.mocked(mockTp.getRequest).mockResolvedValue(new Error('HTTP error! status: 404') as any)

    const result = await handleGetRequestContent(mockTp, '99999')

    expect(result.content[0].text).toContain('Failed to get request')
    expect(result.content[0].text).toContain('99999')
  })
})

describe('handleGetRequestComments', () => {
  it('returns comments as Markdown with owner, date and privacy flag', async () => {
    vi.mocked(mockTp.getRequestComments).mockResolvedValue({
      Next: '',
      Items: [{
        Id: 1001,
        Description: '<p>Claude says Hello</p>',
        CreateDate: '/Date(1797442730000+0100)/',
        IsPrivate: true,
        Owner: { FullName: 'Jane Doe' },
      }] as any,
    })

    const result = await handleGetRequestComments(mockTp, '12345', 10)
    const parsed = JSON.parse(result.content[0].text)

    expect(mockTp.getRequestComments).toHaveBeenCalledWith('12345', 10)
    expect(parsed[0]).toMatchObject({ id: 1001, owner: 'Jane Doe', isPrivate: true })
    expect(parsed[0].description).toContain('Claude says Hello')
    expect(parsed[0].description).not.toContain('<p>')
    expect(parsed[0].createdAt).toMatch(/^2026-12-/)
  })

  it('returns a not found message when there are no comments', async () => {
    vi.mocked(mockTp.getRequestComments).mockResolvedValue({ Next: '', Items: [] })

    const result = await handleGetRequestComments(mockTp, '12345')

    expect(result.content[0].text).toBe('No comments found for request id: 12345')
  })

  it('returns a failure message when the request fails', async () => {
    vi.mocked(mockTp.getRequestComments).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleGetRequestComments(mockTp, '12345')

    expect(result.content[0].text).toContain('Failed to get comments for request id: 12345')
  })
})

describe('Request support in shared tools', () => {
  it('lists Requests as a searchable entity type', () => {
    expect(SEARCH_ENTITY_TYPES).toContain('Requests')
  })

  it('passes the Request type through to getCardStatus', async () => {
    vi.mocked(mockTp.getCardStatus).mockResolvedValue({ next: '', items: [{ EntityState: { Name: 'New' } }] } as any)

    const result = await handleGetCardCurrentStatus(mockTp, '12345', 'Request')

    expect(mockTp.getCardStatus).toHaveBeenCalledWith('12345', 'Request')
    expect(JSON.parse(result.content[0].text).EntityState.Name).toBe('New')
  })

  it('selects no team data for Requests', async () => {
    const client = new TpClient() as any
    client.get = vi.fn().mockResolvedValue({ items: [] })

    await client.getCardStatus('12345', 'Request')
    const args = client.get.mock.calls[0][0]

    expect(args.pathParam).toEqual(['request'])
    expect(args.param.select).toContain('EntityState')
    expect(args.param.select).not.toContain('TeamState')
  })
})

describe('TpClient request methods', () => {
  it('gets one request by id with the fields the handler needs', async () => {
    const client = new TpClient() as any
    client.get = vi.fn().mockResolvedValue({})

    await client.getRequest('12345')
    const args = client.get.mock.calls[0][0]

    expect(args.pathParam).toEqual(['Requests', '12345'])
    expect(args.param.include).toContain('Requesters')
  })

  it('gets comments of a request', async () => {
    const client = new TpClient() as any
    client.get = vi.fn().mockResolvedValue({})

    await client.getRequestComments('12345', 5)
    const args = client.get.mock.calls[0][0]

    expect(args.pathParam).toEqual(['Requests', '12345', 'Comments'])
    expect(args.param.take).toBe(5)
  })
})
