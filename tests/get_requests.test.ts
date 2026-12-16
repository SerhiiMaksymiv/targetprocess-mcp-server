import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleGetRequests, tpDateToIso } from '../src/handlers/get_requests.js'
import { TpClient } from '../src/tp.js'

const mockTp = {
  getRequests: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('tpDateToIso', () => {
  it('converts a TP date to ISO (UTC)', () => {
    expect(tpDateToIso('/Date(1797404571000+0100)/')).toBe('2026-12-16T07:02:51.000Z')
  })

  it('returns the input when it is not a TP date', () => {
    expect(tpDateToIso('2026-12-16')).toBe('2026-12-16')
  })
})

describe('handleGetRequests', () => {
  it('returns requests with ISO dates and the count', async () => {
    vi.mocked(mockTp.getRequests).mockResolvedValue([
      { Id: 12345, Name: 'Example request title', CreateDate: '/Date(1797365097000+0100)/', EntityState: { Name: 'New' }, Project: { Name: 'P1' } },
      { Id: 12344, Name: 'Example request title', CreateDate: '/Date(1797364797000+0100)/', EntityState: { Name: 'New' }, Project: { Name: 'P1' } },
    ])

    const result = await handleGetRequests(mockTp, { name: 'Example request title', createdFrom: '2026-11-15' })
    const parsed = JSON.parse(result.content[0].text)

    expect(mockTp.getRequests).toHaveBeenCalledWith({ name: 'Example request title', createdFrom: '2026-11-15' })
    expect(parsed.count).toBe(2)
    expect(parsed.requests[0]).toMatchObject({ id: 12345, state: 'New', project: 'P1' })
    expect(parsed.requests[0].createdAt).toMatch(/^2026-12-/)
    expect(parsed.requests[0]).not.toHaveProperty('description')
  })

  it('includes the description when it was requested', async () => {
    vi.mocked(mockTp.getRequests).mockResolvedValue([
      { Id: 1, Name: 'A', Description: '<p>Body</p>', CreateDate: '/Date(0+0000)/' },
    ])

    const result = await handleGetRequests(mockTp, { withDescription: true })

    expect(JSON.parse(result.content[0].text).requests[0].description).toBe('<p>Body</p>')
  })

  it('returns a failure message when the request fails', async () => {
    vi.mocked(mockTp.getRequests).mockResolvedValue(new Error('Simulated failure'))

    const result = await handleGetRequests(mockTp, {})

    expect(result.content[0].text).toContain('Failed to get requests')
    expect(result.content[0].text).toContain('Simulated failure')
  })

  it('returns a not found message when there are no requests', async () => {
    vi.mocked(mockTp.getRequests).mockResolvedValue([])

    const result = await handleGetRequests(mockTp, {})

    expect(result.content[0].text).toBe('No requests found')
  })
})

describe('TpClient.getRequests', () => {
  function clientWithPages(pages: Array<{ Items: any[] } | Error>) {
    const client = new TpClient() as any
    const get = vi.fn()
    pages.forEach(p => get.mockResolvedValueOnce(p))
    client.get = get
    return { client: client as TpClient, get }
  }

  it('builds an escaped where clause with name and date', async () => {
    const { client, get } = clientWithPages([{ Items: [] }])

    await client.getRequests({ name: "Bob's \\ request", createdFrom: '2026-11-15' })

    const param = get.mock.calls[0][0].param
    expect(get.mock.calls[0][0].pathParam).toEqual(['Requests'])
    expect(param.where).toBe("CreateDate gte '2026-11-15' and Name eq 'Bob\\'s \\\\ request'")
    expect(param.orderByDesc).toBe('CreateDate')
  })

  it('filters by state name', async () => {
    const { client, get } = clientWithPages([{ Items: [] }])

    await client.getRequests({ state: "Won't fix", name: 'A' })

    expect(get.mock.calls[0][0].param.where).toBe("Name eq 'A' and EntityState.Name eq 'Won\\'t fix'")
  })

  it('sends no where clause without filters', async () => {
    const { client, get } = clientWithPages([{ Items: [] }])

    await client.getRequests({})

    expect(get.mock.calls[0][0].param).not.toHaveProperty('where')
  })

  it('pages until a short page and respects maxResults', async () => {
    const full = Array.from({ length: 100 }, (_, i) => ({ Id: i, Name: 'x', CreateDate: '' }))
    const { client, get } = clientWithPages([{ Items: full }, { Items: full.slice(0, 20) }])

    const result = await client.getRequests({ maxResults: 500 })

    expect(result).toHaveLength(120)
    expect(get).toHaveBeenCalledTimes(2)
    expect(get.mock.calls[1][0].param.skip).toBe(100)
  })

  it('returns the error when a page fails', async () => {
    const { client } = clientWithPages([new Error('HTTP error! status: 500')])

    const result = await client.getRequests({})

    expect(result).toBeInstanceOf(Error)
  })
})
