import { JSDOM } from 'jsdom';
import { htmlNodeToMarkdown } from '../html.js'
import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { tpDateToIso } from './get_requests.js'

function text(message: string) {
  return { content: [{ type: 'text' as const, text: message }] }
}

function toMarkdown(html: string | null): string {
  if (!html) return ''
  try {
    const dom = new JSDOM(`<html><body><div id="content">${html}</div></body></html>`);
    return htmlNodeToMarkdown(dom.window.document.getElementById('content')) || ''
  } catch (error) {
    console.error('Error parsing test case run comment:', error);
    return html
  }
}

function isoOrNull(value: string | null | undefined): string | null {
  return value ? tpDateToIso(value) : null
}

function runSummary(run: TP.TestPlanRun) {
  return {
    id: run.Id,
    name: run.Name,
    state: run.EntityState?.Name ?? null,
    startDate: isoOrNull(run.StartDate),
    endDate: isoOrNull(run.EndDate),
    build: run.Build?.Name ?? null,
    isLastStarted: run.IsLastStarted,
    counts: {
      passed: run.PassedCount,
      failed: run.FailedCount,
      blocked: run.BlockedCount,
      onHold: run.OnHoldCount,
      notRun: run.NotRunCount,
    },
  }
}

/**
 * Results of a test plan run: the run's totals and the status of every test case
 * in it (nested child runs included). Without runId, the plan's most recently
 * started run is used and the plan's other runs are listed as summaries.
 */
export async function handleGetTestRunResults(tp: TpClient, params: { id: string; runId?: string }) {
  const { id, runId } = params

  let run: TP.TestPlanRun
  let otherRuns: TP.TestPlanRun[] = []

  if (runId) {
    const fetched = await tp.getTestPlanRun<TP.TestPlanRun>(runId)
    if (!fetched || fetched instanceof Error) {
      return text(`Failed to get test plan run id: ${runId}${fetched instanceof Error ? `\n Error: ${fetched.message}` : ''}`)
    }
    if (fetched.TestPlan && String(fetched.TestPlan.Id) !== String(id)) {
      return text(`Test plan run ${runId} belongs to test plan ${fetched.TestPlan.Id}, not ${id}.`)
    }
    run = fetched
  } else {
    const runs = await tp.getTestPlanRuns(id)
    if (!runs) return text(`Failed to get test plan runs for test plan id: ${id}`)
    if (runs.length === 0) {
      return text(`Test plan ${id} has no runs yet, so there are no test results to report.`)
    }
    run = runs.find((r) => r.IsLastStarted) ?? runs[0]
    otherRuns = runs.filter((r) => r.Id !== run.Id)
  }

  const caseRuns = await tp.getTestCaseRuns(String(run.Id))
  if (!caseRuns) return text(`Failed to get test case results for test plan run id: ${run.Id}`)

  const statusCounts: Record<string, number> = {}
  const results = caseRuns.map((cr) => {
    const status = cr.Status || 'NotRun'
    statusCounts[status] = (statusCounts[status] ?? 0) + 1
    return {
      testCaseRunId: cr.Id,
      testCaseId: cr.TestCase?.Id ?? null,
      testCaseName: cr.TestCase?.Name ?? null,
      status,
      comment: toMarkdown(cr.Comment),
      executedBy: cr.Executed ? (cr.LastExecutor?.FullName ?? null) : null,
      runDate: isoOrNull(cr.EndRunDate ?? cr.StartRunDate),
      testPlanRunId: cr.TestPlanRun?.Id ?? null,
    }
  })

  return text(JSON.stringify({
    testPlanId: Number(id),
    run: runSummary(run),
    statusCounts,
    results,
    otherRuns: otherRuns.map(runSummary),
  }))
}
