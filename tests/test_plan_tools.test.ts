import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleGetTestPlanById } from '../src/handlers/get_test_plan_by_id.js'
import { handleGetTestPlanTestCasesById } from '../src/handlers/get_test_plan_test_cases_by_id.js'
import { handleGetTestPlanTestCasesWithStepsById } from '../src/handlers/get_test_plan_test_cases_with_steps_by_id.js'
import { handleGetTestRunResults } from '../src/handlers/get_test_run_results.js'
import type { TpClient } from '../src/tp.js'

const mockTp = {
  getTestPlan: vi.fn(),
  getIndirectTestPlanTestCases: vi.fn(),
  getTestPlanTestCases: vi.fn(),
  getTestCaseSteps: vi.fn(),
  getAttachments: vi.fn().mockResolvedValue({ Items: [] }),
  fetchImageAsBase64: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('handleGetTestPlanById', () => {
  it('returns test plan details with stripped description', async () => {
    vi.mocked(mockTp.getTestPlan).mockResolvedValue({
      Id: 145789,
      Name: 'Login Test Plan',
      Description: '<p>Covers <b>login</b> flows</p>',
      EntityState: { Name: 'Open' },
      Project: { Name: 'Project A' },
      LinkedUserStory: { Name: 'US Login' },
      LinkedAssignable: { Name: 'US Login' },
      CreateDate: '2026-01-01',
      ModifyDate: '2026-01-02',
    } as any)

    const result = await handleGetTestPlanById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.id).toBe(145789)
    expect(parsed.name).toBe('Login Test Plan')
    expect(parsed.description).toBe('Covers **login** flows')
    expect(parsed.entityState).toBe('Open')
    expect(parsed.linkedUserStory).toBe('US Login')
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.getTestPlan).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleGetTestPlanById(mockTp, '145789')

    expect(result.content[0].text).toContain('Failed to get test plan id: 145789')
  })

  it('returns description images as image content blocks', async () => {
    vi.mocked(mockTp.getTestPlan).mockResolvedValue({
      Id: 145789,
      Name: 'Login Test Plan',
      Description: '<img src="/a.png">',
    } as any)
    vi.mocked(mockTp.fetchImageAsBase64).mockResolvedValue({ data: 'base64data', mimeType: 'image/png' })

    const result = await handleGetTestPlanById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.imagesFound).toBe(1)
    expect(result.content[1]).toEqual({ type: 'image', data: 'base64data', mimeType: 'image/png' })
  })
})

describe('handleGetTestPlanTestCasesById', () => {
  it('returns mapped test cases with stripped descriptions', async () => {
    vi.mocked(mockTp.getIndirectTestPlanTestCases).mockResolvedValue({
      Items: [
        { Id: 1, Name: 'TC1', Description: '<p>Step text</p>', TestPlanId: 145789, TestPlanName: 'Login Test Plan' },
      ],
    } as any)

    const result = await handleGetTestPlanTestCasesById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed).toHaveLength(1)
    expect(parsed[0].description).toBe('Step text')
    expect(parsed[0].testPlanName).toBe('Login Test Plan')
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.getIndirectTestPlanTestCases).mockResolvedValue(null as any)

    const result = await handleGetTestPlanTestCasesById(mockTp, '145789')

    expect(result.content[0].text).toContain('Failed to get test cases for test plan id: 145789')
  })

  it('returns not found message when empty', async () => {
    vi.mocked(mockTp.getIndirectTestPlanTestCases).mockResolvedValue({ Items: [] } as any)

    const result = await handleGetTestPlanTestCasesById(mockTp, '145789')

    expect(result.content[0].text).toContain('No test cases found for test plan id: 145789')
  })

  it('returns test case images as image content blocks', async () => {
    vi.mocked(mockTp.getIndirectTestPlanTestCases).mockResolvedValue({
      Items: [
        { Id: 1, Name: 'TC1', Description: '<img src="/a.png">', TestPlanId: 145789, TestPlanName: 'Login Test Plan' },
      ],
    } as any)
    vi.mocked(mockTp.fetchImageAsBase64).mockResolvedValue({ data: 'base64data', mimeType: 'image/png' })

    const result = await handleGetTestPlanTestCasesById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].imagesFound).toBe(1)
    expect(result.content[1]).toEqual({ type: 'image', data: 'base64data', mimeType: 'image/png' })
  })
})

describe('handleGetTestPlanTestCasesWithStepsById', () => {
  it('returns test cases with their steps', async () => {
    vi.mocked(mockTp.getTestPlanTestCases).mockResolvedValue({
      Items: [{ Id: 1, Name: 'TC1', Description: '<p>Desc</p>', TestPlanId: 145789, TestPlanName: 'Plan A' }],
    } as any)
    vi.mocked(mockTp.getTestCaseSteps).mockResolvedValue({
      Items: [{ Description: 'Click login', Result: 'User is logged in', RunOrder: 1 }],
    } as any)

    const result = await handleGetTestPlanTestCasesWithStepsById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed).toHaveLength(1)
    expect(parsed[0].testCaseDescription).toBe('Desc')
    expect(parsed[0].testCaseSteps).toEqual([{ description: 'Click login', result: 'User is logged in', runOrder: 1 }])
    expect(mockTp.getTestCaseSteps).toHaveBeenCalledWith('1')
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.getTestPlanTestCases).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleGetTestPlanTestCasesWithStepsById(mockTp, '145789')

    expect(result.content[0].text).toContain('Failed to get test cases for test plan id: 145789')
  })

  it('returns not found message when empty', async () => {
    vi.mocked(mockTp.getTestPlanTestCases).mockResolvedValue({ Items: [] } as any)

    const result = await handleGetTestPlanTestCasesWithStepsById(mockTp, '145789')

    expect(result.content[0].text).toContain('No test cases found for test plan id: 145789')
  })

  it('returns test case and step images as image content blocks', async () => {
    vi.mocked(mockTp.getTestPlanTestCases).mockResolvedValue({
      Items: [{ Id: 1, Name: 'TC1', Description: '<img src="/a.png">', TestPlanId: 145789, TestPlanName: 'Plan A' }],
    } as any)
    vi.mocked(mockTp.getTestCaseSteps).mockResolvedValue({
      Items: [{ Description: 'Click login <img src="/b.png">', Result: 'User is logged in', RunOrder: 1 }],
    } as any)
    vi.mocked(mockTp.fetchImageAsBase64).mockResolvedValue({ data: 'base64data', mimeType: 'image/png' })

    const result = await handleGetTestPlanTestCasesWithStepsById(mockTp, '145789')
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed[0].imagesFound).toBe(2)
    expect(result.content).toHaveLength(3)
  })
})

describe('handleGetTestRunResults', () => {
  const runTp = {
    getTestPlanRuns: vi.fn(),
    getTestPlanRun: vi.fn(),
    getTestCaseRuns: vi.fn(),
  } as unknown as TpClient

  const run = (over: any = {}) => ({
    Id: 156155, Name: 'Run 2', EntityState: { Name: 'Open' },
    StartDate: '/Date(1797517996000+0100)/', EndDate: null, Build: null,
    IsLastStarted: true, PassedCount: 1, FailedCount: 1, BlockedCount: 0, OnHoldCount: 0, NotRunCount: 1,
    TestPlan: { Id: 156126, Name: 'Plan' }, ...over,
  })

  const caseRuns = [
    { Id: 1, Status: 'Passed', Executed: true, Comment: null, EndRunDate: '/Date(1797517998000+0100)/', TestCase: { Id: 10, Name: 'A' }, TestPlanRun: { Id: 156155 }, LastExecutor: { FullName: 'QA User' } },
    { Id: 2, Status: 'Failed', Executed: true, Comment: '<p>Broken <b>here</b></p>', EndRunDate: null, StartRunDate: null, TestCase: { Id: 11, Name: 'B' }, TestPlanRun: { Id: 156155 }, LastExecutor: { FullName: 'QA User' } },
    { Id: 3, Status: 'NotRun', Executed: false, Comment: null, TestCase: { Id: 12, Name: 'C' }, TestPlanRun: { Id: 156160 }, LastExecutor: null },
  ]

  it('uses the last started run and returns per-case results', async () => {
    vi.mocked(runTp.getTestPlanRuns).mockResolvedValue([run({ Id: 156200, Name: 'Run 3', IsLastStarted: false }), run()] as any)
    vi.mocked(runTp.getTestCaseRuns).mockResolvedValue(caseRuns as any)

    const result = await handleGetTestRunResults(runTp, { id: '156126' })
    const parsed = JSON.parse(result.content[0].text)

    expect(runTp.getTestCaseRuns).toHaveBeenCalledWith('156155')
    expect(parsed.run.id).toBe(156155)
    expect(parsed.run.counts).toEqual({ passed: 1, failed: 1, blocked: 0, onHold: 0, notRun: 1 })
    expect(parsed.statusCounts).toEqual({ Passed: 1, Failed: 1, NotRun: 1 })
    expect(parsed.results[1]).toMatchObject({ testCaseId: 11, status: 'Failed', comment: 'Broken **here**', executedBy: 'QA User' })
    expect(parsed.results[2]).toMatchObject({ status: 'NotRun', executedBy: null, testPlanRunId: 156160 })
    expect(parsed.otherRuns.map((r: any) => r.id)).toEqual([156200])
  })

  it('says so when the plan has no runs', async () => {
    vi.mocked(runTp.getTestPlanRuns).mockResolvedValue([])

    const result = await handleGetTestRunResults(runTp, { id: '156126' })

    expect(result.content[0].text).toContain('has no runs yet')
    expect(runTp.getTestCaseRuns).not.toHaveBeenCalled()
  })

  it('uses the given runId and rejects a run from another plan', async () => {
    vi.mocked(runTp.getTestPlanRun).mockResolvedValue(run({ TestPlan: { Id: 999999 } }) as any)

    const result = await handleGetTestRunResults(runTp, { id: '156126', runId: '156155' })

    expect(result.content[0].text).toContain('belongs to test plan 999999')
  })

  it('reports a failed runs request', async () => {
    vi.mocked(runTp.getTestPlanRuns).mockResolvedValue(null)

    const result = await handleGetTestRunResults(runTp, { id: '156126' })

    expect(result.content[0].text).toContain('Failed to get test plan runs for test plan id: 156126')
  })
})
