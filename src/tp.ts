import { readFileSync } from "fs";
import { basename } from "path";
import { config } from "./config.js";
import { guessMimeType } from "./mime.js";
import {
  TpClientParameters,
  TpResponse,
  TpResult,
  Relation,
  BugInputSchema,
  Bug,
  Task,
  LoggedUser,
  RoleAssignment,
  TestPlan,
  TestCase,
  TestPlanRun,
  TestCaseRun,
  TpRequest,
  ProcessSelector
} from "./types.js";

export const SEARCH_ENTITY_TYPES = ["UserStories", "Bugs", "Features", "Epics", "Requests", "Generals"] as const
export type SearchEntityType = typeof SEARCH_ENTITY_TYPES[number]

// Escape a value for a single-quoted string literal in a TP v1 `where` clause.
// TP uses backslash escapes; an unescaped apostrophe silently ends the literal
// (e.g. "don't" would search for "don").
export function escapeWhereValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")
}

type TestPlanNode = {
  id: string
  numericId: number
  name?: string
}

// Skip images bigger than this rather than ballooning the tool response.
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export class TpClient {

  private baseUrl: string = config.tp.url
  private token: string = config.tp.token
  private headers: HeadersInit
  private readonly v1 = '/api/v1'
  private readonly v2 = '/api/v2'

  constructor() {
    this.headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
    }
  }

  private params(params: TpClientParameters): string {
    let _url = this.baseUrl + (params.apiVersion || this.v1)
    for (const segment of params.pathParam) {
      _url += `/${segment}`
    }

    let _urlParams = []
    for (const [key, value] of Object.entries(params.param)) {
      _urlParams.push(`${key}=${encodeURIComponent(value)}`)
    }
    return _url + "/?" + _urlParams.join("&")
  }

  // Strips the access_token value out of a URL before it's logged, so the
  // live TP credential never ends up in stderr/log files. Matches on the
  // parameter name, not the token value: params() percent-encodes the token.
  private redact(url: string): string {
    return url.replace(/([?&]access_token=)[^&]*/gi, "$1***")
  }

  // @ts-ignore
  private async getAll<T>(params: TpClientParameters): Promise<T[]> {
    const allItems: T[] = []
    let skip = 0
    const take = 100

    while (true) {
      params.param["take"] = take
      params.param["skip"] = skip
      const page = await this.get<TpResponse<T>>(params)
      if (!page?.Items?.length) break
      allItems.push(...page.Items)
      if (!page.Next) break
      skip += take
    }

    return allItems
  }

  private async get<T>(params: TpClientParameters): Promise<T | null> {
    params.param["access_token"] = this.token
    let _url = this.params(params)
    console.error(JSON.stringify({ "TP_GET_URL": this.redact(_url) }))
    try {
      const response = await fetch(_url, {
        method: "GET",
        headers: this.headers
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return (await response.json()) as T
    } catch (error: any) {
      console.error("Error making TP request:", error);
      console.error("Request URL:", this.redact(_url));
      return error
    }
  }

  private async post<T, U>(params: TpClientParameters, data: T): Promise<U | null> {
    params.param["access_token"] = this.token
    let _url = this.params(params)
    console.error(JSON.stringify({ "TP_POST_URL": this.redact(_url) }))
    console.error(JSON.stringify({ "TP_POST_BODY": data }))
    try {
      const response = await fetch(_url, {
        method: "POST",
        headers: this.headers,
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return (await response.json()) as U
    } catch (error: any) {
      console.error("Error making TP request:", error);
      return error
    }
  }

  // Like post(), but on failure returns the HTTP status and raw response body
  // instead of null, so callers can surface TP's error detail to the user.
  private async postRaw<T, U>(params: TpClientParameters, data: T): Promise<TpResult<U>> {
    params.param["access_token"] = this.token
    let _url = this.params(params)
    console.error(JSON.stringify({ "TP_POST_URL": this.redact(_url) }))
    console.error(JSON.stringify({ "TP_POST_BODY": data }))
    try {
      const response = await fetch(_url, {
        method: "POST",
        headers: this.headers,
        body: JSON.stringify(data),
      });
      const text = await response.text()
      if (!response.ok) {
        console.error(JSON.stringify({ "TP_POST_ERROR_STATUS": response.status, "TP_POST_ERROR_BODY": text }))
        return { ok: false, status: response.status, body: text }
      }
      return { ok: true, data: (text ? JSON.parse(text) : null) as U }
    } catch (error) {
      console.error("Error making TP request:", error);
      return { ok: false, status: 0, body: String(error) }
    }
  }

  // DELETE request that, like postRaw(), surfaces the HTTP status and raw
  // response body on failure so callers can report TP's error detail.
  private async del<U>(params: TpClientParameters): Promise<TpResult<U>> {
    params.param["access_token"] = this.token
    let _url = this.params(params)
    console.error(JSON.stringify({ "TP_DELETE_URL": this.redact(_url) }))
    try {
      const response = await fetch(_url, {
        method: "DELETE",
        headers: this.headers,
      });
      const text = await response.text()
      if (!response.ok) {
        console.error(JSON.stringify({ "TP_DELETE_ERROR_STATUS": response.status, "TP_DELETE_ERROR_BODY": text }))
        return { ok: false, status: response.status, body: text }
      }
      return { ok: true, data: (text ? JSON.parse(text) : null) as U }
    } catch (error) {
      console.error("Error making TP request:", error);
      return { ok: false, status: 0, body: String(error) }
    }
  }

  private async getAllOrNull<T>(params: TpClientParameters): Promise<T[] | null> {
    const allItems: T[] = []
    let skip = 0
    const take = 100

    while (true) {
      const page = await this.get<TpResponse<T>>({
        ...params,
        param: {
          ...params.param,
          take,
          skip,
        },
      })
      if (page instanceof Error) return null
      if (!page?.Items?.length) break
      allItems.push(...page.Items)
      if (!page.Next) break
      skip += take
    }

    return allItems
  }

  /**
   * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *
   * TP
   * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *
   */
  async getUserStory<T>(userStoryId: string): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["userStories", userStoryId],
      param: { "format": "json" },
    }) as T

    return response
  }

  async getBug<T>(bugId: string): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["bugs", bugId],
      param: { "format": "json" }
    }) as T

    return response
  }

  async getFeature<T>(featureId: string): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["features", featureId],
      param: { "format": "json" }
    }) as T

    return response
  }

  async createBug<T>({ title, card, bugContent, origin, releaseId, projectId, teamId }: { title: string, card: { id: string, type: "UserStory" | "Bug" | "Feature" }, bugContent: string, origin?: string, releaseId?: string, projectId?: string, teamId?: string }): Promise<TpResult<T>> {
    const bug = {
      "Name": title,
      "Project": {
        "Id": projectId || config.tp.projectId
      },
      "assignedTeams": [{
        "team": {
          "id": teamId || config.tp.teamId
        }
      }],
      "Description": bugContent,
    } as any

    if (origin) {
      bug["customFields"] = [{
        "name": "Origin",
        "type": "DropDown",
        "value": origin
      }]
    }

    if (releaseId) bug["Release"] = { "Id": releaseId }

    if (card.type === "UserStory") {
      bug["UserStory"] = { "Id": card.id }
    } else if (card.type === "Feature") {
      bug["Feature"] = { "Id": card.id }
    }

    return this.postRaw<any, T>({
      pathParam: ["bugs"],
      param: { "format": "json" },
    }, bug)
  }

  async updateUserStorySubState<T>({
    id,
    teamId,
    teamAssignmentId,
    entityStateId
  }: { id: string, teamId?: string, teamAssignmentId?: string, entityStateId?: string }): Promise<T> {
    const userStory: Record<string, any> = { "id": id }

    if (entityStateId) userStory["assignedTeams"] = [{
      "id": teamAssignmentId,
      "team": {
        "id": teamId
      },
      "entityState": {
        "id": entityStateId
      }
    }]

    return this.post<any, T>({
      pathParam: ["UserStories", id],
      param: { "format": "json" },
    }, userStory) as T
  }

  async updateUserStory<T>({
    id,
    title,
    description,
    projectId,
    teamId,
    entityStateId,
    featureId,
    tags,
    teamIterationId
  }: { id: string, title?: string, description?: string, projectId?: string, teamId?: string, teamAssignmentId?: string, entityStateId?: string, featureId?: string, tags?: string, teamIterationId?: string }): Promise<T> {
    const userStory: Record<string, any> = { "Id": id }

    if (title) userStory["Name"] = title
    if (description) userStory["Description"] = description
    if (projectId) userStory["Project"] = { "Id": projectId }
    if (teamId) userStory["assignedTeams"] = [{ "team": { "id": teamId } }]
    if (entityStateId) userStory["EntityState"] = { "Id": entityStateId }
    if (featureId) userStory["Feature"] = { "Id": featureId }
    if (tags) userStory["Tags"] = tags
    if (teamIterationId) userStory["TeamIteration"] = { "Id": teamIterationId }

    return this.post<any, T>({
      pathParam: ["UserStories"],
      param: { "format": "json" },
    }, userStory) as T
  }

  async setBusinessValue<T>({ id, entityType, priorityId }: { id: string, entityType: string, priorityId: string }): Promise<T> {
    const entity: Record<string, any> = { "Id": id, "Priority": { "Id": priorityId } }
    return this.post<any, T>({
      pathParam: [entityType, id],
      param: { "format": "json" },
    }, entity) as T
  }

  async getUserStoriesInFeatureWithPriority<T>(featureId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["UserStories"],
      param: {
        "format": "json",
        "where": `(Feature.Id eq ${featureId})`,
        "select": "Id,Name,Priority",
        "take": "200",
      },
    }) as T
  }

  async updateBug<T>({ id, title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId, priorityId, severityId }: { id: string, title?: string, bugContent?: string, origin?: string, releaseId?: string, projectId?: string, teamId?: string, entityStateId?: string, tags?: string, teamIterationId?: string, priorityId?: string, severityId?: string }): Promise<T> {
    const bug: Record<string, any> = { "Id": id }

    if (title) bug["Name"] = title
    if (bugContent) bug["Description"] = bugContent
    if (origin) bug["customFields"] = [{
      "name": "Origin",
      "type": "DropDown",
      "value": origin
    }]
    if (releaseId) bug["Release"] = { "Id": releaseId }
    if (projectId) bug["Project"] = { "Id": projectId }
    if (teamId) {
      bug["assignedTeams"] = [{
        "team": {
          "id": teamId || config.tp.teamId
        }
      }]
    }
    if (entityStateId) bug["entityState"] = { "Id": entityStateId }
    if (tags) bug["Tags"] = tags
    if (teamIterationId) bug["TeamIteration"] = { "Id": teamIterationId }
    if (priorityId) bug["Priority"] = { "Id": priorityId }
    if (severityId) bug["Severity"] = { "Id": severityId }

    return this.post<any, T>({
      pathParam: ["bugs"],
      param: { "format": "json" },
    }, bug) as T
  }

  async createBugOnly<T>({ title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId }: BugInputSchema): Promise<TpResult<T>> {
    const bug: Record<string, any> = {
      "Name": title,
      "Project": {
        "Id": projectId || config.tp.projectId
      },
      "assignedTeams": [{
        "team": {
          "id": teamId || config.tp.teamId
        }
      }],
      "Description": bugContent,
    }

    if (origin) {
      bug["customFields"] = [{
        "name": "Origin",
        "type": "DropDown",
        "value": origin
      }]
    }

    if (releaseId) bug["Release"] = { "Id": releaseId }
    if (entityStateId) bug["EntityState"] = { "Id": entityStateId }
    if (tags) bug["Tags"] = tags
    if (teamIterationId) bug["TeamIteration"] = { "Id": teamIterationId }

    return this.postRaw<any, T>({
      pathParam: ["bugs"],
      param: { "format": "json" },
    }, bug)
  }

  async createUserStory<T>({ title, description, featureId, releaseId, projectId, teamId, tags, teamIterationId }: { title: string, description?: string, featureId?: string, releaseId?: string, projectId?: string, teamId?: string, tags?: string, teamIterationId?: string }): Promise<TpResult<T>> {
    const userStory: Record<string, any> = {
      "Name": title,
      "Project": { "Id": projectId || config.tp.projectId },
      "assignedTeams": [{ "team": { "id": teamId || config.tp.teamId } }],
    }

    if (description) userStory["Description"] = description
    if (featureId) userStory["Feature"] = { "Id": featureId.trim() }
    if (releaseId) userStory["Release"] = { "Id": releaseId }
    if (tags) userStory["Tags"] = tags
    if (teamIterationId) userStory["TeamIteration"] = { "Id": teamIterationId }

    return this.postRaw<any, T>({
      pathParam: ["UserStories"],
      param: { "format": "json" },
    }, userStory)
  }

  async getTeamIterations<T>({ teamId }: { teamId?: string } = {}): Promise<T> {
    return this.get<T>({
      pathParam: ["TeamIterations"],
      param: {
        "format": "json",
        ...(teamId ? { "where": `Team.Id eq ${teamId}` } : {}),
        "include": "[Id,Name,StartDate,EndDate,Team[Id,Name]]",
      },
    }) as T
  }


  async getEpic<T>(epicId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["Epics", epicId],
      param: { "format": "json" },
    }) as T
  }

  async updateEpic<T>({ id, title, description, releaseId, projectId }: { id: string, title?: string, description?: string, releaseId?: string, projectId?: string }): Promise<T> {
    const epic: Record<string, any> = { "Id": id }
    if (title) epic["Name"] = title
    if (description) epic["Description"] = description
    if (projectId) epic["Project"] = { "Id": projectId }
    if (releaseId) epic["Release"] = { "Id": releaseId }

    return this.post<any, T>({
      pathParam: ["Epics"],
      param: { "format": "json" },
    }, epic) as T
  }

  async getEpicFeatures<T>(epicId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["Features"],
      param: {
        "format": "json",
        "where": `Epic.Id eq ${epicId}`,
        "include": "[Id,Name,Description,EntityState[Name],Team[Name],Release[Name],Progress,Effort]",
        "take": 100,
      },
    }) as T
  }

  async createEpic<T>({ title, description, releaseId, projectId }: { title: string, description?: string, releaseId?: string, projectId?: string }): Promise<T | null> {
    const epic: Record<string, any> = {
      "Name": title,
      "Project": { "Id": projectId || config.tp.projectId },
    }

    if (description) epic["Description"] = description
    if (releaseId) epic["Release"] = { "Id": releaseId }

    return this.post<any, T>({
      pathParam: ["Epics"],
      param: { "format": "json" },
    }, epic)
  }

  async createFeature<T>({ title, description, epicId, releaseId, projectId, teamId }: { title: string, description?: string, epicId?: string, releaseId?: string, projectId?: string, teamId?: string }): Promise<T> {
    const feature: Record<string, any> = {
      "Name": title,
      "Project": { "Id": projectId || config.tp.projectId },
      "assignedTeams": [{ "team": { "id": teamId || config.tp.teamId } }],
    }

    if (description) feature["Description"] = description
    if (epicId) feature["Epic"] = { "Id": epicId }
    if (releaseId) feature["Release"] = { "Id": releaseId }

    return this.post<any, T>({
      pathParam: ["Features"],
      param: { "format": "json" },
    }, feature) as T
  }

  async updateFeature<T>({
    id,
    title,
    description,
    epicId,
    releaseId,
    projectId,
    teamId,
    entityStateId,
    tags,
    teamIterationId
  }: { id: string, title?: string, description?: string, epicId?: string, releaseId?: string, projectId?: string, teamId?: string, entityStateId?: string, tags?: string, teamIterationId?: string }): Promise<T> {
    const feature: Record<string, any> = { "Id": id }

    if (title) feature["Name"] = title
    if (description) feature["Description"] = description
    if (epicId) feature["Epic"] = { "Id": epicId }
    if (releaseId) feature["Release"] = { "Id": releaseId }
    if (projectId) feature["Project"] = { "Id": projectId }
    if (teamId) feature["assignedTeams"] = [{ "team": { "id": teamId } }]
    if (entityStateId) feature["EntityState"] = { "Id": entityStateId }
    if (tags) feature["Tags"] = tags
    if (teamIterationId) feature["TeamIteration"] = { "Id": teamIterationId }

    return this.post<any, T>({
      pathParam: ["Features"],
      param: { "format": "json" },
    }, feature) as T
  }

  async createBugBasedOnUserStory<T>(title: string, userStoryId: string, bugContent: string): Promise<T> {
    const bug = {
      "Name": title,
      "Project": { "Id": config.tp.projectId },
      "UserStory": { "Id": userStoryId },
      "assignedTeams": [{
        "team": {
          "id": config.tp.teamId
        }
      }],
      "Description": bugContent,
    }

    return this.post<any, T>({
      pathParam: ["bugs"],
      param: { "format": "json" },
    }, bug) as T
  }

  async createTestCase<T>(name: string, description: string, testPlanId: string): Promise<T> {
    const testCase = {
      "Name": name,
      "Project": { "Id": config.tp.projectId },
      "Description": description,
      "TestPlans": [{
        "Id": testPlanId
      }],
    }

    return this.post<any, T>({
      pathParam: ["testCases"],
      param: { "format": "json" },
    }, testCase) as T
  }

  async createTestPlan<T>(title: string, resourceId: string, resourceType: 'UserStory' | 'Bug' | 'Feature' = 'UserStory', options?: { description?: string; startDate?: string; endDate?: string }): Promise<T> {
    const testPlan: Record<string, any> = {
      "Name": `Test Plan: ${title}`,
      "Project": {
        "Id": config.tp.projectId
      },
      "LinkedGeneral": {
        "ResourceType": "General",
        "Id": resourceId,
        "Name": title,
      },
      "LinkedAssignable": {
        "ResourceType": "Assignable",
        "Id": resourceId,
        "Name": title,
      },
    }

    if (resourceType === 'UserStory') {
      testPlan["LinkedUserStory"] = { "ResourceType": "UserStory", "Id": resourceId, "Name": title }
    } else if (resourceType === 'Bug') {
      testPlan["LinkedBug"] = { "ResourceType": "Bug", "Id": resourceId, "Name": title }
    } else if (resourceType === 'Feature') {
      testPlan["LinkedFeature"] = { "ResourceType": "Feature", "Id": resourceId, "Name": title }
    }

    if (options?.description) testPlan["Description"] = options.description
    if (options?.startDate) testPlan["StartDate"] = options.startDate
    if (options?.endDate) testPlan["EndDate"] = options.endDate

    return this.post<any, T>({
      pathParam: ["testPlans"],
      param: { "format": "json" },
    }, testPlan) as T
  }

  async getUser<T>(userId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["Users", userId],
      param: { "format": "json" },
    }) as T
  }

  async getUsers<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Users"],
      param: { "format": "json" },
    }) as T
  }

  async addCommentWithUser<T>(userStoryId: string, comment: string, user: LoggedUser): Promise<T> {
    const userAt = user ? `cc - <div>@user:${user.Email}[${user.FirstName} ${user.LastName}]&nbsp;</div>` : ''
    const commentContent = `${comment}\nn${userAt}`
    const commentData = {
      description: commentContent,
      owner: {
        id: config.tp.ownerId
      },
      general: {
        id: userStoryId,
      },
    }

    return this.post<any, T>({
      pathParam: ["comments"],
      param: { "format": "json" },
    }, commentData) as T
  }

  // Works for any card type (user story, bug, feature, epic, request, ...), since a comment only needs the card id.
  // Without TP_OWNER_ID the comment is posted as the user that owns the access token.
  // isPrivate is only sent when given, so omitting it keeps the Targetprocess default.
  async addComment<T>(cardId: string, comment: string, isPrivate?: boolean): Promise<T> {
    const commentData: Record<string, any> = {
      description: comment,
      general: {
        id: cardId,
      },
    }
    if (config.tp.ownerId) commentData["owner"] = { id: config.tp.ownerId }
    if (isPrivate !== undefined) commentData["isPrivate"] = isPrivate

    return this.post<any, T>({
      pathParam: ["comments"],
      param: { "format": "json" },
    }, commentData) as T
  }

  // Edits an existing comment. Only the fields given are sent, so omitting
  // isPrivate keeps the comment's current visibility.
  async updateComment<T>({ id, comment, isPrivate }: { id: string, comment?: string, isPrivate?: boolean }): Promise<TpResult<T>> {
    const commentData: Record<string, any> = { id }
    if (comment !== undefined) commentData["description"] = comment
    if (isPrivate !== undefined) commentData["isPrivate"] = isPrivate

    return this.postRaw<any, T>({
      pathParam: ["comments"],
      param: { "format": "json" },
    }, commentData)
  }

  async deleteComment<T>(id: string): Promise<TpResult<T>> {
    return this.del<T>({
      pathParam: ["comments", id],
      param: { "format": "json" },
    })
  }

  async addTestStep<T>(testCaseId: string, testStep: { description: string, result: string }): Promise<T> {
    const testStepData = {
      "Description": testStep.description,
      "Result": testStep.result,
      "TestCase": { "Id": testCaseId },
    }

    return this.post<any, T>({
      pathParam: ["testSteps"],
      param: { "format": "json" },
    }, testStepData) as T
  }

  async getBugComments<T>(bugId: string, results: number = 25): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["Bugs", bugId, "Comments"],
      param: {
        "format": "json",
        "take": results,
      }
    }) as T

    return response
  }

  async getUserStoryComments<T>(userStoryId: string, results: number = 25): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["UserStories", userStoryId, "Comments"],
      param: {
        "format": "json",
        "take": results,
      }
    }) as T

    return response
  }

  async getFeatureComments<T>(featureId: string, results: number = 25): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["Features", featureId, "Comments"],
      param: {
        "format": "json",
        "take": results,
      }
    }) as T

    return response
  }

  async searchContainsNameText<T>({ text, entityType }: { text: string, entityType: SearchEntityType }): Promise<T> {
    return this.get<T>({
      pathParam: [entityType],
      param: {
        "format": "json",
        "take": "25",
        "where": `Name contains '${escapeWhereValue(text)}'`,
        "include": "[Name, Description, Id]"
      },
    }) as T
  }

  async searchContainsDescriptionText<T>({ text, entityType }: { text: string, entityType: SearchEntityType }): Promise<T> {
    return this.get<T>({
      pathParam: [entityType],
      param: {
        // No EntityState filter: Generals have no EntityState (TP answers 400),
        // and limiting to 'Done' hid every open card found by description.
        "where": `Description contains '${escapeWhereValue(text)}'`,
        "format": "json",
        "take": "100",
        "include": "[Name, Description, Id]"
      },
    }) as T
  }

  async getCurrentReleases<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Releases"],
      param: {
        "format": "json",
        "where": `IsCurrent eq 'true'`,
      },
    }) as T
  }

  // Lists Requests (newest first), optionally restricted to an exact title and/or a creation date.
  // Pages through the results (TP returns at most 100 per call) up to maxResults.
  async getRequests({ name, createdFrom, state, withDescription = false, maxResults = 200 }: {
    name?: string
    createdFrom?: string
    state?: string
    withDescription?: boolean
    maxResults?: number
  }): Promise<TpRequest[] | Error> {
    const whereParts: string[] = []
    if (createdFrom) whereParts.push(`CreateDate gte '${escapeWhereValue(createdFrom)}'`)
    if (name) whereParts.push(`Name eq '${escapeWhereValue(name)}'`)
    if (state) whereParts.push(`EntityState.Name eq '${escapeWhereValue(state)}'`)

    const include = withDescription
      ? "[Id,Name,Description,CreateDate,EntityState[Name],Project[Name]]"
      : "[Id,Name,CreateDate,EntityState[Name],Project[Name]]"
    const pageSize = 100
    const items: TpRequest[] = []

    for (let skip = 0; skip < maxResults; skip += pageSize) {
      const param: { [key: string]: string | number } = {
        "format": "json",
        "include": include,
        "orderByDesc": "CreateDate",
        "take": Math.min(pageSize, maxResults - skip),
        "skip": skip,
      }
      if (whereParts.length > 0) param["where"] = whereParts.join(" and ")

      const page = await this.get<TpResponse<TpRequest>>({ pathParam: ["Requests"], param })
      if (page === null) return new Error("No response from Targetprocess")
      if (page instanceof Error) return page

      const batch = page.Items ?? []
      items.push(...batch)
      if (batch.length < pageSize) break
    }

    return items
  }

  async getRequest<T>(requestId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["Requests", requestId],
      param: {
        "format": "json",
        "include": "[Id,Name,Description,CreateDate,EntityState[Name],Project[Name],Requesters[FirstName,LastName,Email]]",
      }
    }) as T
  }

  async getRequestComments<T>(requestId: string, results: number = 25): Promise<T> {
    return this.get<T>({
      pathParam: ["Requests", requestId, "Comments"],
      param: {
        "format": "json",
        "take": results,
        "include": "[Id,Description,CreateDate,IsPrivate,Owner[FullName,Login]]",
      }
    }) as T
  }

  async createRequest<T>({ title, description, projectId }: { title: string, description?: string, projectId?: string }): Promise<TpResult<T>> {
    const request: Record<string, any> = {
      "Name": title,
      "Project": { "Id": projectId || config.tp.projectId },
    }
    if (description) request["Description"] = description

    return this.postRaw<any, T>({
      pathParam: ["Requests"],
      param: { "format": "json" },
    }, request)
  }

  async updateRequest<T>({ id, title, description, projectId }: { id: string, title?: string, description?: string, projectId?: string }): Promise<TpResult<T>> {
    const request: Record<string, any> = { "Id": id }
    if (title) request["Name"] = title
    if (description) request["Description"] = description
    if (projectId) request["Project"] = { "Id": projectId }

    return this.postRaw<any, T>({
      pathParam: ["Requests"],
      param: { "format": "json" },
    }, request)
  }

  async getReleaseUserStories<T>({ name, results = 100, withDescription = false }: { name: string, results?: number, withDescription?: boolean }): Promise<T> {
    const includeFilter = withDescription ? "[Name, Description, Id]" : "[Name, Id]"
    return this.get<T>({
      pathParam: ["UserStories"],
      param: {
        "format": "json",
        "take": results,
        "where": `Release.Name eq '${escapeWhereValue(name)}'`,
        "include": includeFilter,
      }
    }) as T
  }

  async getReleaseOpenUserStories<T>({ name, results = 300, withDescription = false }: { name: string, results?: number, withDescription?: boolean }): Promise<T> {
    const includeFilter = withDescription ? "[Name, Description, Id]" : "[Name, Id]"
    return this.get<T>({
      pathParam: ["UserStories"],
      param: {
        "format": "json",
        "take": results,
        "where": `Release.Name eq '${escapeWhereValue(name)}' and EntityState.Name ne 'Closed' and EntityState.Name ne 'Done' and EntityState.Name ne 'Passed Dev01  QA' and EntityState.Name ne 'Ready to Deploy to prod'`,
        "include": includeFilter,
      }
    }) as T
  }

  async getReleaseOpenBugs<T>({ name, results = 300, withDescription = false }: { name: string, results?: number, withDescription?: boolean }): Promise<T> {
    const includeFilter = withDescription ? "[Name, Description, Id]" : "[Name, Id]"
    return this.get<T>({
      pathParam: ["Bugs"],
      param: {
        "format": "json",
        "take": results,
        "where": `Release.Name eq '${escapeWhereValue(name)}' and EntityState.Name ne 'Closed' and EntityState.Name ne 'Done' and EntityState.Name ne 'Passed Dev01  QA' and EntityState.Name ne 'Ready to Deploy to prod'`,
        "include": includeFilter,
      }
    }) as T
  }

  async getReleaseBugs<T>({ name, results = 500, withDescription = false }: { name: string, results?: number, withDescription?: boolean }): Promise<T> {
    const includeFilter = withDescription ? "[Name, Description, Id, Creator, Owner, Team]" : "[Name, Id]"
    return this.get<T>({
      pathParam: ["Bugs"],
      param: {
        "format": "json",
        "take": results,
        "where": `Release.Name eq '${escapeWhereValue(name)}'`,
        "include": includeFilter,
      }
    }) as T
  }

  async getReleaseFeatures<T>({ name, results = 100, withDescription = false }: { name: string, results?: number, withDescription?: boolean }): Promise<T> {
    const includeFilter = withDescription ? "[Name, Description, Id]" : "[Name, Id]"
    return this.get<T>({
      pathParam: ["Features"],
      param: {
        "format": "json",
        "take": results,
        "where": `Release.Name eq '${escapeWhereValue(name)}'`,
        "include": includeFilter,
      }
    }) as T
  }

  async getFeatureUserStories<T>(featureId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["features"],
      param: {
        "format": "json",
        "where": `(id==${featureId})`,
        "select": `{userStories}`,
      },
      apiVersion: this.v2
    }) as T
  }

  async getUserStoryBugs<T>(userStoryId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["userstories"],
      param: {
        "format": "json",
        "where": `(id==${userStoryId})`,
        "select": `{bugs}`,
      },
      apiVersion: this.v2
    }) as T
  }

  async getUserStoriesIdsByFeatureId<T>(featureId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["userstories"],
      param: {
        "format": "json",
        "where": `(Feature.Id==${featureId})`,
        "select": `{id}`,
      },
      apiVersion: this.v2
    }) as T
  }

  async getUserStoryTestPlan<T>(userStoryId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["userStories", userStoryId],
      param: {
        "format": "json",
        "select": `{id,storyName:name,linkedtestplan}`,
      },
      apiVersion: this.v2
    }) as T
  }

  async getCardTestPlan<T>(cardId: string, resourceType: 'UserStory' | 'Bug' | 'Feature' = 'UserStory'): Promise<T> {
    const pathMap = { UserStory: "userStories", Bug: "bugs", Feature: "features" }
    return this.get<T>({
      pathParam: [pathMap[resourceType], cardId],
      param: {
        "format": "json",
        "select": `{id,linkedtestplan}`,
      },
    }) as T
  }


  private toTestPlanNode(testPlan: Partial<TestPlan> | null, fallbackId?: string): TestPlanNode | null {
    const id = testPlan?.Id ?? fallbackId
    if (id === undefined || id === null) return null

    const numericId = Number(id)

    return {
      id: String(id),
      numericId: Number.isNaN(numericId) ? 0 : numericId,
      name: testPlan?.Name,
    }
  }

  private async getDirectTestPlanTestCaseItems(testPlan: TestPlanNode): Promise<TestCase[] | null> {
    const items = await this.getAllOrNull<TestCase>({
      pathParam: ["testPlans", testPlan.id, "testcases"],
      param: { "format": "json" },
    })

    if (!items) return null

    return items.map((item) => ({
      ...item,
      TestPlanId: testPlan.numericId,
      TestPlanName: testPlan.name || item.LinkedTestPlan?.Name,
    }))
  }

  private async getChildTestPlanNodes(testPlanId: string): Promise<TestPlanNode[] | null> {
    const items = await this.getAllOrNull<Partial<TestPlan>>({
      pathParam: ["testPlans"],
      param: {
        "format": "json",
        "where": `ParentTestPlans.Id eq ${testPlanId}`,
        "include": "[Id,Name,ParentTestPlans[Id,Name]]",
      },
    })

    if (!items) return null

    return items
      .map((item) => this.toTestPlanNode(item))
      .filter((item): item is TestPlanNode => Boolean(item))
  }

  async getIndirectTestPlanTestCases<T>(testPlanId: string): Promise<T> {
    const rootTestPlan = await this.getTestPlan<TestPlan>(testPlanId)
    const rootTestPlanNode = this.toTestPlanNode(rootTestPlan, testPlanId)
    if (!rootTestPlanNode) return null as T

    const queue: TestPlanNode[] = [rootTestPlanNode]
    const visitedPlanIds = new Set<string>()
    const seenTestCaseIds = new Set<string>()
    const testCases: TestCase[] = []

    while (queue.length > 0) {
      const testPlan = queue.shift()!
      if (visitedPlanIds.has(testPlan.id)) continue
      visitedPlanIds.add(testPlan.id)

      const directTestCases = await this.getDirectTestPlanTestCaseItems(testPlan)
      if (!directTestCases) return null as T

      for (const testCase of directTestCases) {
        const testCaseId = String(testCase.Id)
        if (seenTestCaseIds.has(testCaseId)) continue
        seenTestCaseIds.add(testCaseId)
        testCases.push(testCase)
      }

      const childTestPlans = await this.getChildTestPlanNodes(testPlan.id)
      if (!childTestPlans) return null as T

      for (const childTestPlan of childTestPlans) {
        if (!visitedPlanIds.has(childTestPlan.id)) queue.push(childTestPlan)
      }
    }

    return { Next: "", Items: testCases } as T
  }


  async getTestPlanTestCases<T>(testPlanId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testPlans", testPlanId, "testcases"],
      param: { "format": "json" },
    }) as T
  }

  // Runs of a test plan, newest first. Returns null when the request fails.
  async getTestPlanRuns(testPlanId: string): Promise<TestPlanRun[] | null> {
    return this.getAllOrNull<TestPlanRun>({
      pathParam: ["testPlanRuns"],
      param: {
        "format": "json",
        "where": `TestPlan.Id eq ${testPlanId}`,
        "orderByDesc": "Id",
      },
    })
  }

  async getTestPlanRun<T>(testPlanRunId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testPlanRuns", testPlanRunId],
      param: { "format": "json" },
    }) as T
  }

  // Test case results of a run, including those in nested child runs
  // (filtered on RootTestPlanRun). Returns null when the request fails.
  async getTestCaseRuns(testPlanRunId: string): Promise<TestCaseRun[] | null> {
    return this.getAllOrNull<TestCaseRun>({
      pathParam: ["testCaseRuns"],
      param: {
        "format": "json",
        "where": `RootTestPlanRun.Id eq ${testPlanRunId}`,
      },
    })
  }

  async getTestCaseSteps<T>(testCaseId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testCases", testCaseId, "teststeps"],
      param: { "format": "json" },
    }) as T
  }

  async getTestCase<T>(testCaseId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testCases", testCaseId],
      param: { "format": "json" },
    }) as T
  }

  async updateTestCase<T>({ id, name, description }: { id: string, name?: string, description?: string }): Promise<T> {
    const testCase: Record<string, any> = { "Id": id }

    if (name !== undefined) testCase["Name"] = name
    if (description !== undefined) testCase["Description"] = description

    return this.post<any, T>({
      pathParam: ["testCases"],
      param: { "format": "json" },
    }, testCase) as T
  }

  async getTestStep<T>(testStepId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testSteps", testStepId],
      param: { "format": "json" },
    }) as T
  }

  async updateTestStep<T>({ id, description, result }: { id: string, description?: string, result?: string }): Promise<T> {
    const testStep: Record<string, any> = { "Id": id }

    if (description !== undefined) testStep["Description"] = description
    if (result !== undefined) testStep["Result"] = result

    return this.post<any, T>({
      pathParam: ["testSteps"],
      param: { "format": "json" },
    }, testStep) as T
  }

  async deleteTestStep<T>(testStepId: string): Promise<TpResult<T>> {
    return this.del<T>({
      pathParam: ["testSteps", testStepId],
      param: { "format": "json" },
    })
  }

  async deleteCard<T>({ id, type }: { id: string, type: "Bug" | "UserStory" | "Feature" | "Epic" | "Task" }): Promise<TpResult<T>> {
    const pathSegment: Record<typeof type, string> = {
      "Bug": "bugs",
      "UserStory": "userStories",
      "Feature": "features",
      "Epic": "Epics",
      "Task": "Tasks",
    }

    return this.del<T>({
      pathParam: [pathSegment[type], id],
      param: { "format": "json" },
    })
  }

  async getProjects<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Projects"],
      param: { "format": "json" },
    }) as T
  }

  async getPriorities<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Priorities"],
      param: { "format": "json", "take": "200" },
    }) as T
  }

  async getProcessWorkflows<T>({ processId }: { processId?: string }): Promise<T> {
    return this.get<T>({
      pathParam: ["Process"],
      param: {
        "format": "json",
        "where": `id=(${processId})`,
        "select": `{Workflows}`
      },
      apiVersion: this.v2
    }) as T
  }

  async getUserStories<T>({ take = 100 }: { take?: number }): Promise<T> {
    return this.get<T>({
      pathParam: ["userStories"],
      param: {
        "format": "json",
        "take": take,
      },
      apiVersion: this.v2
    }) as T
  }

  async getProcesses<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Processes"],
      param: { "format": "json" },
    }) as T
  }

  async getTeamAssignments<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["TeamAssignments"],
      param: { "format": "json" },
    }) as T
  }

  async getTeams<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Teams"],
      param: { "format": "json" },
    }) as T
  }

  // States belong to a process, and every project uses one process. Which process applies is resolved in this order:
  //   1. processId   - given explicitly
  //   2. cardId      - the process of the project that card (user story, bug, task, request, ...) belongs to
  //   3. projectId   - the process of that project
  //   4. TP_PROCESS_ID from the environment (optional, there is no built-in default)
  async resolveProcessId({ processId, projectId, cardId }: ProcessSelector = {}): Promise<{ ok: true, id: string } | { ok: false, error: string }> {
    if (processId) return { ok: true, id: String(processId) }

    if (cardId || projectId) {
      const lookup = cardId
        ? await this.get<{ Project?: { Process?: { Id: number } } }>({
          pathParam: ["Generals", cardId],
          param: { "format": "json", "include": "[Project[Process[Id]]]" },
        })
        : await this.get<{ Process?: { Id: number } }>({
          pathParam: ["Projects", projectId as string],
          param: { "format": "json", "include": "[Process[Id]]" },
        })

      if (lookup === null || lookup instanceof Error) {
        return { ok: false, error: `Could not look up the process of ${cardId ? `card ${cardId}` : `project ${projectId}`}${lookup instanceof Error ? `: ${lookup.message}` : ''}` }
      }
      const id = cardId
        ? (lookup as { Project?: { Process?: { Id: number } } }).Project?.Process?.Id
        : (lookup as { Process?: { Id: number } }).Process?.Id
      if (!id) return { ok: false, error: `Could not determine the process of ${cardId ? `card ${cardId}` : `project ${projectId}`}` }
      return { ok: true, id: String(id) }
    }

    if (config.tp.processId) return { ok: true, id: config.tp.processId }

    return { ok: false, error: 'Cannot tell which process to use. Pass processId, projectId or cardId, or set TP_PROCESS_ID (see get_processes)' }
  }

  async getUserStoryWorkflows<T>(selector?: ProcessSelector): Promise<T> {
    const process = await this.resolveProcessId(selector)
    if (!process.ok) return new Error(process.error) as T
    return this.get<T>({
      pathParam: ["workflow"],
      param: {
        "format": "json",
        "select": `{Id,Name,Process,EntityType,EntityStates.Select({Id,Name}) as EntityStates}`,
        "where": `(process.id=${Number(process.id)} and entityType.name="userStory" and parentWorkflow=null)`,
        "take": "1",
      },
      apiVersion: this.v2
    }) as T
  }

  async getUserStoryWorkflowsWithSubStates<T>(selector?: ProcessSelector): Promise<T> {
    const process = await this.resolveProcessId(selector)
    if (!process.ok) return new Error(process.error) as T
    return this.get<T>({
      pathParam: ["EntityState"],
      param: {
        "format": "json",
        "select": `{id,name,isInitial,isFinal,isDefaultFinal,isPlanned,workflow:{workflow.id,process:{workflow.process.id}},entityType:{entityType.name},subEntityStates:subEntityStates.Select({id,name,entityType:{entityType.name},isInitial,isFinal,isDefaultFinal,isPlanned})}`,
        "where": `(parentEntityState==null and workflow.process.id in [${Number(process.id)}])`,
        "take": "1000",
      },
      apiVersion: this.v2
    }) as T
  }

  async getBugWorkflows<T>(selector?: ProcessSelector): Promise<T> {
    const process = await this.resolveProcessId(selector)
    if (!process.ok) return new Error(process.error) as T
    return this.get<T>({
      pathParam: ["workflow"],
      param: {
        "format": "json",
        "select": `{Id,Name,Process,EntityType,EntityStates.Select({Id,Name}) as EntityStates}`,
        "where": `(process.id=${Number(process.id)} and entityType.name="bug" and parentWorkflow=null)`,
        "take": "1",
      },
      apiVersion: this.v2
    }) as T
  }

  async getTaskWorkflows<T>(selector?: ProcessSelector): Promise<T> {
    const process = await this.resolveProcessId(selector)
    if (!process.ok) return new Error(process.error) as T
    return this.get<T>({
      pathParam: ["workflow"],
      param: {
        "format": "json",
        "select": `{Id,Name,Process,EntityType,EntityStates.Select({Id,Name}) as EntityStates}`,
        "where": `(process.id=${Number(process.id)} and entityType.name="task" and parentWorkflow=null)`,
        "take": "1",
      },
      apiVersion: this.v2
    }) as T
  }

  async getCardStatus<T>(cardId: string, resourceType: 'UserStory' | 'Bug' | 'Feature' | 'Request' = 'UserStory'): Promise<T> {
    const pathMap = { UserStory: 'userStory', Bug: 'bug', Feature: 'feature', Request: 'request' }
    // Requests have no team assignments, so only project and entity state are selected for them.
    const select = resourceType === 'Request'
      ? `{Project:{Project.Id},EntityState:{EntityState.Id,EntityState.Name,EntityState.NextStates,EntityState.Workflow.Id as WorkflowId}}`
      : `{Project:{Project.Id},EntityState:{EntityState.Id,EntityState.Name,EntityState.NextStates,EntityState.Workflow.Id as WorkflowId},TeamState:{ResponsibleTeam.Id,Team:{ResponsibleTeam.Team.Id,ResponsibleTeam.Team.Name},EntityState:{ResponsibleTeam.EntityState.Id,ResponsibleTeam.EntityState.Name,ResponsibleTeam.EntityState.Workflow.Id as WorkflowId}},AssignedTeams.Select({TeamAssignmentId:Id,Id:Team.Id,Name:Team.Name}) as Teams}`
    return this.get<T>({
      pathParam: [pathMap[resourceType]],
      param: {
        "select": select,
        "where": `(id=${cardId})`,
        "take": "1",
      },
      apiVersion: this.v2
    }) as T
  }

  async getContext<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["Context"],
      param: { "format": "json" }
    }) as T
  }

  async getInProgressTasksAndBugs(userId: string): Promise<{ tasks: Task[], bugs: Bug[] }> {
    const where = `(EntityState.Name eq 'In Progress') and (AssignedUser.Id eq ${userId})`
    const include = "[Id,Name,EntityState[Name],UserStory[Id,Name,Feature[Id,Name]]]"
    const param = { "format": "json", "where": where, "include": include, "orderByDesc": "ModifyDate" }

    const [tasks, bugs] = await Promise.all([
      this.get<TpResponse<Task>>({ pathParam: ["Tasks"], param }),
      this.get<TpResponse<Bug>>({ pathParam: ["Bugs"], param }),
    ])

    return {
      tasks: tasks?.Items ?? [],
      bugs: bugs?.Items ?? [],
    }
  }

  async getTask<T>(taskId: string): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["Tasks", taskId],
      param: {
        "format": "json",
        "include": "[Id,Name,UserStory[Id,Name,Feature[Id,Name]]]",
      }
    }) as T

    return response
  }

  async getBugWithRelations<T>(bugId: string): Promise<T> {
    const response = await this.get<T>({
      pathParam: ["Bugs", bugId],
      param: {
        "format": "json",
        "include": "[Id,Name,UserStory[Id,Name,Feature[Id,Name]]]",
      }
    }) as T

    return response
  }

  async createTask<T>({ title, description, userStoryId }: { title: string, description?: string, userStoryId: string }): Promise<T> {
    const task: Record<string, any> = {
      "Name": title,
      "Project": {
        "Id": config.tp.projectId
      },
      "UserStory": {
        "Id": userStoryId
      },
    }

    if (description) {
      task["Description"] = description
    }

    return this.post<any, T>({
      pathParam: ["Tasks"],
      param: { "format": "json" },
    }, task) as T
  }

  async updateTask<T>({ id, title, description, userStoryId, entityStateId, tags }: { id: string, title?: string, description?: string, userStoryId?: string, entityStateId?: string, tags?: string }): Promise<T> {
    const task: Record<string, any> = { "Id": id }

    if (title) task["Name"] = title
    if (description) task["Description"] = description
    if (userStoryId) task["UserStory"] = { "Id": userStoryId }
    if (entityStateId) task["EntityState"] = { "Id": entityStateId }
    if (tags) task["Tags"] = tags

    return this.post<any, T>({
      pathParam: ["Tasks"],
      param: { "format": "json" },
    }, task) as T
  }

  async logTime<T>({
    entityId,
    entityType,
    hours,
    description,
    date,
  }: {
    entityId: string
    entityType: 'Task' | 'UserStory' | 'Bug'
    hours: number
    description?: string
    date?: string
  }): Promise<T> {
    const timestamp = date ? new Date(date).getTime() : Date.now()
    const body: Record<string, any> = {
      Spent: hours,
      Date: `/Date(${timestamp})/`,
      User: { Id: config.tp.ownerId },
      Assignable: { Id: entityId, ResourceType: entityType },
    }
    if (description) body["Description"] = description

    return this.post<any, T>({
      pathParam: ["Times"],
      param: { "format": "json" },
    }, body) as T
  }

  async assignRole(cardId: string, userId: string, roleId: string): Promise<RoleAssignment | null> {
    return this.post<any, RoleAssignment>({
      pathParam: ["Assignments"],
      param: { "format": "json" },
    }, {
      Assignable: { Id: parseInt(cardId) },
      GeneralUser: { Id: parseInt(userId) },
      Role: { Id: parseInt(roleId) },
    })
  }

  async assignRoleToAllStoriesInFeature(featureId: string, userId: string, roleId: string): Promise<{ succeeded: RoleAssignment[]; failed: number[] }> {
    const storiesResponse = await this.getFeatureUserStories<{ items: { userStories: { items: { id: number; name: string }[] } }[] }>(featureId)
    const storyItems = storiesResponse?.items?.[0]?.userStories?.items ?? []
    const succeeded: RoleAssignment[] = []
    const failed: number[] = []
    await Promise.all(storyItems.map(async (story) => {
      const result = await this.assignRole(String(story.id), userId, roleId)
      if (result && !(result instanceof Error)) {
        succeeded.push(result)
      } else {
        failed.push(story.id)
      }
    }))
    return { succeeded, failed }
  }

  async getAssignmentRoles<T>(): Promise<T | null> {
    return this.get<T>({
      pathParam: ["Roles"],
      param: { "format": "json" },
    })
  }

  async getMyTimeLogs<T>(take: number = 25): Promise<T> {
    return this.get<T>({
      pathParam: ["Times"],
      param: {
        "format": "json",
        "where": `User.Id eq ${config.tp.ownerId}`,
        "include": "[Id,Spent,Date,Description,Assignable[Id,Name,ResourceType]]",
        "orderByDesc": "Date",
        "take": take,
      },
    }) as T
  }

  async getMyUserStories<T>({ state, take = 25, skip = 0 }: { state?: string, take?: number, skip?: number }): Promise<T> {
    const whereParts = [`AssignedUser.Id eq ${config.tp.ownerId}`]
    if (state) whereParts.push(`EntityState.Name contains '${escapeWhereValue(state)}'`)

    return this.get<T>({
      pathParam: ["UserStories"],
      param: {
        "format": "json",
        "where": whereParts.join(' and '),
        "include": "[Id,Name,EntityState[Name],Effort,Project[Name],Feature[Id,Name],CreateDate,ModifyDate]",
        "orderByDesc": "ModifyDate",
        "take": take,
        "skip": skip,
      },
    }) as T
  }

  async getMyBugs<T>({ state, take = 25, skip = 0 }: { state?: string, take?: number, skip?: number }): Promise<T> {
    const whereParts = [`AssignedUser.Id eq ${config.tp.ownerId}`]
    if (state) whereParts.push(`EntityState.Name contains '${escapeWhereValue(state)}'`)

    return this.get<T>({
      pathParam: ["Bugs"],
      param: {
        "format": "json",
        "where": whereParts.join(' and '),
        "include": "[Id,Name,EntityState[Name],Severity[Name],Priority[Name],Project[Name],UserStory[Id,Name],CreateDate,ModifyDate]",
        "orderByDesc": "ModifyDate",
        "take": take,
        "skip": skip,
      },
    }) as T
  }

  // TP's Relations endpoint silently returns nothing for an OR across
  // Master.Id/Slave.Id, so we query each side separately and merge the results.
  async getCardRelations(cardId: string): Promise<TpResponse<Relation>> {
    const include = "[Id,RelationType[Name],Master[Id,Name,EntityType],Slave[Id,Name,EntityType]]"
    const query = (side: "Master" | "Slave") => this.get<TpResponse<Relation>>({
      pathParam: ["Relations"],
      param: {
        "format": "json",
        "where": `${side}.Id eq ${cardId}`,
        "include": include,
        "take": 100,
      },
    })

    const [asMaster, asSlave] = await Promise.all([query("Master"), query("Slave")])
    const items = [...(asMaster?.Items ?? []), ...(asSlave?.Items ?? [])]

    return { Next: "", Items: items }
  }

  async getRelationTypes<T>(): Promise<T> {
    return this.get<T>({
      pathParam: ["RelationTypes"],
      param: {
        "format": "json",
        "include": "[Id,Name]",
        "take": 100,
      },
    }) as T
  }

  // RelationType must be referenced by Id — passing it by Name makes TP try to
  // create a new RelationType resource, which returns 405 Method Not Allowed.
  async createRelation<T>({ masterId, slaveId, relationTypeId }: { masterId: string, slaveId: string, relationTypeId: string }): Promise<TpResult<T>> {
    const relation = {
      "Master": { "Id": masterId },
      "Slave": { "Id": slaveId },
      "RelationType": { "Id": relationTypeId },
    }

    return this.postRaw<any, T>({
      pathParam: ["Relations"],
      param: { "format": "json" },
    }, relation)
  }

  async deleteRelation<T>(relationId: string): Promise<TpResult<T>> {
    return this.del<T>({
      pathParam: ["Relations", relationId],
      param: { "format": "json" },
    })
  }

  async getTestPlan<T>(testPlanId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["testPlans", testPlanId],
      param: { "format": "json" },
    }) as T
  }


  // filePath must be readable from this process's own filesystem — it is not
  // the caller's filesystem. A chat-attached image usually only exists in the
  // calling assistant's own sandbox, so readFileSync throws ENOENT for it;
  // that read happens inside the try block (unlike a prior version of this
  // method) so the failure comes back as a result instead of an unhandled
  // rejection all the way up through the MCP tool call.
  //
  // Returns a TpResult rather than string|null (unlike before) so a failure
  // carries TP's actual HTTP status and response body — e.g. a size-limit
  // rejection on a large file — instead of a bare null that hides why.
  async addAttachedFile(generalId: string, source: { filePath: string } | { fileContent: string; fileName: string }): Promise<TpResult<string>> {
    try {
      let blob: Blob
      let fileName: string

      // TP otherwise sniffs the Content-Type itself and sometimes gets it
      // wrong (e.g. a .webp screenshot persisted as audio/x-wav), so set it
      // from the file name rather than leaving it unspecified.
      if ("filePath" in source) {
        fileName = basename(source.filePath)
        blob = new Blob([readFileSync(source.filePath)], { type: guessMimeType(fileName) })
      } else {
        fileName = source.fileName
        blob = new Blob([Buffer.from(source.fileContent, "base64")], { type: guessMimeType(fileName) })
      }

      const formData = new FormData()
      formData.append("generalId", generalId)
      formData.append("file", blob, fileName)

      const url = `${this.baseUrl}/UploadFile.ashx?access_token=${this.token}`
      console.error(JSON.stringify({ "UPLOAD_URL": this.redact(url), "UPLOAD_SIZE_BYTES": blob.size }, null, 2))

      const response = await fetch(url, {
        method: "POST",
        body: formData,
      })
      const text = await response.text()
      if (!response.ok) {
        console.error(JSON.stringify({ "UPLOAD_ERROR_STATUS": response.status, "UPLOAD_ERROR_BODY": text }))
        return { ok: false, status: response.status, body: text }
      }
      return { ok: true, data: text }
    } catch (error) {
      console.error("Error uploading file:", error)
      return { ok: false, status: 0, body: String(error) }
    }
  }

  async getAttachments<T>(generalId: string): Promise<T> {
    return this.get<T>({
      pathParam: ["Attachments"],
      param: {
        "format": "json",
        "where": `General.Id eq ${generalId}`,
        "include": "[Id,Name,Uri,MimeType]",
        "take": 25,
      },
    }) as T
  }

  // Fetches an image referenced by an inline <img src> or an Attachment's Uri.
  // TP-hosted URLs need the access token appended; third-party/CDN URLs don't.
  async fetchImageAsBase64(url: string): Promise<{ data: string; mimeType: string } | null> {
    const absoluteUrl = /^https?:\/\//i.test(url)
      ? url
      : `${this.baseUrl}${url.startsWith("/") ? "" : "/"}${url}`

    let sameOrigin = false
    try {
      sameOrigin = new URL(absoluteUrl).origin === new URL(this.baseUrl).origin
    } catch {
      sameOrigin = false
    }

    const fetchUrl = sameOrigin
      ? `${absoluteUrl}${absoluteUrl.includes("?") ? "&" : "?"}access_token=${this.token}`
      : absoluteUrl

    try {
      const response = await fetch(fetchUrl)
      if (!response.ok) return null

      const contentType = response.headers.get("content-type") || ""
      if (!contentType.startsWith("image/")) return null

      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.byteLength > MAX_IMAGE_BYTES) return null

      return { data: buffer.toString("base64"), mimeType: contentType.split(";")[0].trim() }
    } catch (error) {
      console.error("Error fetching TP image:", error)
      console.error("Request URL:", this.redact(fetchUrl))
      return null
    }
  }
}
