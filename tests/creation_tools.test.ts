import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleCreateBug } from '../src/handlers/create_bug.js'
import { handleCreateBugBasedOnCard } from '../src/handlers/create_bug_based_on_card.js'
import { handleCreateUserStory } from '../src/handlers/create_user_story.js'
import { handleCreateFeature } from '../src/handlers/create_feature.js'
import { handleCreateTask } from '../src/handlers/create_task.js'
import { handleUpdateTask } from '../src/handlers/update_task.js'
import { handleUpdateBug } from '../src/handlers/update_bug.js'
import { handleUpdateUserStorySubState } from '../src/handlers/update_user_story_sub_state.js'
import type { TpClient } from '../src/tp.js'

const mockTp = {
  createBugOnly: vi.fn(),
  createBug: vi.fn(),
  createUserStory: vi.fn(),
  createFeature: vi.fn(),
  createTask: vi.fn(),
  updateBug: vi.fn(),
  updateTask: vi.fn(),
  updateUserStorySubState: vi.fn(),
} as unknown as TpClient

beforeEach(() => {
  vi.clearAllMocks()
})

describe('handleCreateBug', () => {
  it('returns created bug on success', async () => {
    vi.mocked(mockTp.createBugOnly).mockResolvedValue({ ok: true, data: { Id: 500, Name: 'Login fails' } } as any)

    const result = await handleCreateBug(mockTp, { title: 'Login fails', bugContent: '<div>Steps...</div>' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(500)
    expect(parsed.Name).toBe('Login fails')
  })

  it('surfaces the Targetprocess error message on failure', async () => {
    vi.mocked(mockTp.createBugOnly).mockResolvedValue({ ok: false, status: 400, body: '{"Status":"BadRequest","Message":"There\'s no Origin custom field in this Project."}' } as any)

    const result = await handleCreateBug(mockTp, { title: 'Login fails', bugContent: '<div>Steps</div>' })

    expect(result.content[0].text).toContain('Failed to create bug "Login fails"')
    expect(result.content[0].text).toContain("HTTP 400: There's no Origin custom field in this Project.")
    expect(result.isError).toBe(true)
  })

  it('calls createBugOnly with all params', async () => {
    vi.mocked(mockTp.createBugOnly).mockResolvedValue({ ok: true, data: { Id: 1 } } as any)

    await handleCreateBug(mockTp, {
      title: 'Bug', bugContent: 'content', origin: 'Manual QA', projectId: '10', teamId: '20',
    })

    expect(mockTp.createBugOnly).toHaveBeenCalledWith({
      title: 'Bug', bugContent: 'content', origin: 'Manual QA', projectId: '10', teamId: '20',
    })
  })

  it('passes releaseId to createBugOnly', async () => {
    vi.mocked(mockTp.createBugOnly).mockResolvedValue({ ok: true, data: { Id: 1 } } as any)

    await handleCreateBug(mockTp, {
      title: 'Bug', bugContent: 'content', releaseId: '145636',
    })

    expect(mockTp.createBugOnly).toHaveBeenCalledWith({
      title: 'Bug', bugContent: 'content', releaseId: '145636',
    })
  })

  it('passes tags and teamIterationId to createBugOnly', async () => {
    vi.mocked(mockTp.createBugOnly).mockResolvedValue({ ok: true, data: { Id: 1 } } as any)

    await handleCreateBug(mockTp, {
      title: 'Bug', bugContent: 'content', tags: 'regression, mobile', teamIterationId: '789',
    })

    expect(mockTp.createBugOnly).toHaveBeenCalledWith({
      title: 'Bug', bugContent: 'content', tags: 'regression, mobile', teamIterationId: '789',
    })
  })
})

describe('handleCreateBugBasedOnCard', () => {
  const card = { id: '145789', type: 'UserStory' as const }

  it('returns created bug on success', async () => {
    vi.mocked(mockTp.createBug).mockResolvedValue({ ok: true, data: { Id: 500, Name: 'Login fails' } } as any)

    const result = await handleCreateBugBasedOnCard(mockTp, {
      title: 'Login fails', card, bugContent: '<div>Steps...</div>',
    })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(500)
    expect(parsed.Name).toBe('Login fails')
  })

  it('surfaces the Targetprocess error message on failure', async () => {
    vi.mocked(mockTp.createBug).mockResolvedValue({ ok: false, status: 400, body: '{"Status":"BadRequest","Message":"There\'s no Origin custom field in this Project."}' } as any)

    const result = await handleCreateBugBasedOnCard(mockTp, {
      title: 'Login fails', card, bugContent: '<div>Steps</div>',
    })

    expect(result.content[0].text).toContain('Failed to create bug "Login fails"')
    expect(result.content[0].text).toContain("HTTP 400: There's no Origin custom field in this Project.")
    expect(result.isError).toBe(true)
  })

  it('calls createBug with all params', async () => {
    vi.mocked(mockTp.createBug).mockResolvedValue({ ok: true, data: { Id: 1 } } as any)

    await handleCreateBugBasedOnCard(mockTp, {
      title: 'Bug', card, bugContent: 'content', origin: 'Manual QA', projectId: '10', teamId: '20',
    })

    expect(mockTp.createBug).toHaveBeenCalledWith({
      title: 'Bug', card, bugContent: 'content', origin: 'Manual QA', projectId: '10', teamId: '20',
    })
  })

  it('passes releaseId to createBug', async () => {
    vi.mocked(mockTp.createBug).mockResolvedValue({ ok: true, data: { Id: 1 } } as any)

    await handleCreateBugBasedOnCard(mockTp, {
      title: 'Bug', card, bugContent: 'content', releaseId: '145636',
    })

    expect(mockTp.createBug).toHaveBeenCalledWith({
      title: 'Bug', card, bugContent: 'content', releaseId: '145636',
    })
  })
})

describe('handleCreateUserStory', () => {
  it('returns created user story on success', async () => {
    vi.mocked(mockTp.createUserStory).mockResolvedValue({ Id: 600, Name: 'User can register' } as any)

    const result = await handleCreateUserStory(mockTp, { title: 'User can register' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(600)
    expect(parsed.Name).toBe('User can register')
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.createUserStory).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleCreateUserStory(mockTp, { title: 'Some story' })

    expect(result.content[0].text).toContain('Failed to create user story "Some story"')
  })

  it('passes optional fields to client', async () => {
    vi.mocked(mockTp.createUserStory).mockResolvedValue({ Id: 1 } as any)

    await handleCreateUserStory(mockTp, { title: 'Story', featureId: '123', releaseId: '456' })

    expect(mockTp.createUserStory).toHaveBeenCalledWith({
      title: 'Story', featureId: '123', releaseId: '456',
    })
  })

  it('passes tags and teamIterationId to createUserStory', async () => {
    vi.mocked(mockTp.createUserStory).mockResolvedValue({ Id: 1 } as any)

    await handleCreateUserStory(mockTp, { title: 'Story', tags: 'regression, mobile', teamIterationId: '789' })

    expect(mockTp.createUserStory).toHaveBeenCalledWith({
      title: 'Story', tags: 'regression, mobile', teamIterationId: '789',
    })
  })
})

describe('handleCreateFeature', () => {
  it('returns created feature on success', async () => {
    vi.mocked(mockTp.createFeature).mockResolvedValue({ Id: 700, Name: 'Auth Module' } as any)

    const result = await handleCreateFeature(mockTp, { title: 'Auth Module' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(700)
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.createFeature).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleCreateFeature(mockTp, { title: 'Auth Module' })

    expect(result.content[0].text).toContain('Failed to create feature "Auth Module"')
  })
})

describe('handleCreateTask', () => {
  it('returns created task on success', async () => {
    vi.mocked(mockTp.createTask).mockResolvedValue({ Id: 800, Name: 'Write tests' } as any)

    const result = await handleCreateTask(mockTp, { title: 'Write tests', userStoryId: '145789' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(800)
    expect(parsed.Name).toBe('Write tests')
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.createTask).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleCreateTask(mockTp, { title: 'Write tests', userStoryId: '145789' })

    expect(result.content[0].text).toContain('Failed to create task "Write tests"')
  })

  it('calls createTask with title and userStoryId', async () => {
    vi.mocked(mockTp.createTask).mockResolvedValue({ Id: 1 } as any)

    await handleCreateTask(mockTp, { title: 'Do work', userStoryId: '145789', description: 'desc' })

    expect(mockTp.createTask).toHaveBeenCalledWith({ title: 'Do work', userStoryId: '145789', description: 'desc' })
  })
})

describe('handleUpdateTask', () => {
  it('returns updated task on success', async () => {
    vi.mocked(mockTp.updateTask).mockResolvedValue({ Id: 800, Name: 'Renamed task' } as any)

    const result = await handleUpdateTask(mockTp, { id: '145800', title: 'Renamed task' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(800)
    expect(parsed.Name).toBe('Renamed task')
  })

  it('returns failure message on error', async () => {
    vi.mocked(mockTp.updateTask).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleUpdateTask(mockTp, { id: '145800', title: 'Renamed task' })

    expect(result.content[0].text).toContain('Failed to update task id: 145800')
    expect(result.content[0].text).toContain('Simulated failure')
  })

  it('passes all update fields to client', async () => {
    vi.mocked(mockTp.updateTask).mockResolvedValue({ Id: 1 } as any)

    const params = { id: '145800', title: 't', description: '<p>d</p>', userStoryId: '145789', entityStateId: '42', tags: 'api' }
    await handleUpdateTask(mockTp, params)

    expect(mockTp.updateTask).toHaveBeenCalledWith(params)
  })
})

describe('handleUpdateBug', () => {
  it('returns updated bug on success', async () => {
    vi.mocked(mockTp.updateBug).mockResolvedValue({ Id: 100, Name: 'Fixed title' } as any)

    const result = await handleUpdateBug(mockTp, { id: '100', title: 'Fixed title' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(100)
  })

  it('returns failure message when null', async () => {
    vi.mocked(mockTp.updateBug).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleUpdateBug(mockTp, { id: '100', title: 'Fixed title' })

    expect(result.content[0].text).toContain('Failed to update bug')
  })

  it('passes all update fields to client', async () => {
    vi.mocked(mockTp.updateBug).mockResolvedValue({ Id: 1 } as any)

    await handleUpdateBug(mockTp, { id: '100', title: 'T', bugContent: 'B', entityStateId: '5' })

    expect(mockTp.updateBug).toHaveBeenCalledWith({ id: '100', title: 'T', bugContent: 'B', entityStateId: '5' })
  })

  it('passes tags and teamIterationId to updateBug', async () => {
    vi.mocked(mockTp.updateBug).mockResolvedValue({ Id: 1 } as any)

    await handleUpdateBug(mockTp, { id: '100', tags: 'regression, mobile', teamIterationId: '789' })

    expect(mockTp.updateBug).toHaveBeenCalledWith({ id: '100', tags: 'regression, mobile', teamIterationId: '789' })
  })

  it('passes releaseId to updateBug', async () => {
    vi.mocked(mockTp.updateBug).mockResolvedValue({ Id: 1 } as any)

    await handleUpdateBug(mockTp, { id: '100', releaseId: '145636' })

    expect(mockTp.updateBug).toHaveBeenCalledWith({ id: '100', releaseId: '145636' })
  })
})

describe('handleUpdateUserStorySubState', () => {
  it('returns updated user story on success', async () => {
    vi.mocked(mockTp.updateUserStorySubState).mockResolvedValue({ Id: 145789, Name: 'My Story' } as any)

    const result = await handleUpdateUserStorySubState(mockTp, { id: '145789', entityStateId: '42' })
    const parsed = JSON.parse(result.content[0].text)

    expect(parsed.Id).toBe(145789)
    expect(parsed.Name).toBe('My Story')
  })

  it('returns failure message when response is null', async () => {
    vi.mocked(mockTp.updateUserStorySubState).mockResolvedValue(new Error('Simulated failure') as any)

    const result = await handleUpdateUserStorySubState(mockTp, { id: '145789' })

    expect(result.content[0].text).toContain('Failed to update user story sub state id: 145789')
  })

  it('calls updateUserStorySubState with all provided params', async () => {
    vi.mocked(mockTp.updateUserStorySubState).mockResolvedValue({ Id: 1 } as any)

    await handleUpdateUserStorySubState(mockTp, {
      id: '145789',
      teamId: '10',
      teamAssignmentId: '99',
      entityStateId: '42',
    })

    expect(mockTp.updateUserStorySubState).toHaveBeenCalledWith({
      id: '145789',
      teamId: '10',
      teamAssignmentId: '99',
      entityStateId: '42',
    })
  })
})
