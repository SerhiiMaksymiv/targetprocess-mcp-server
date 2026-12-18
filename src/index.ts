#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { JSDOM } from "jsdom";
import { htmlNodeToMarkdown } from "./html.js";
import { createRequire } from "module";

import { TpClient, SEARCH_ENTITY_TYPES } from "./tp.js";
import * as TP from "./types.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { config } from "./config.js";
import { handleGetProjects } from "./handlers/get_projects.js";
import { handleGetUserById } from "./handlers/get_user_by_id.js";
import { handleGetCurrentReleases } from "./handlers/get_current_releases.js";
import { handleGetBugContent } from "./handlers/get_bug_content.js";
import { handleGetLoggedInUser } from "./handlers/get_logged_in_user.js";
import { handleGetUserStoryContent } from "./handlers/get_user_story_content.js";
import { handleGetCommitMessage } from "./handlers/get_commit_message.js";
import { handleGetRequests } from "./handlers/get_requests.js";
import { handleGetRequestContent } from "./handlers/get_request_content.js";
import { handleGetRequestComments } from "./handlers/get_request_comments.js";
import { handleCreateRequest } from "./handlers/create_request.js";
import { handleUpdateRequest } from "./handlers/update_request.js";
import { handleGetReleaseUserStories } from "./handlers/get_release_user_stories.js";
import { handleGetReleaseBugs } from "./handlers/get_release_bugs.js";
import { handleGetReleaseFeatures } from "./handlers/get_release_features.js";
import { handleGetReleaseOpenBugs } from "./handlers/get_release_open_bugs.js";
import { handleGetReleaseOpenUserStories } from "./handlers/get_release_open_user_stories.js";
import { handleGetUsers } from "./handlers/get_users.js";
import { handleGetTeams, handleGetTeamsAndTeamAssignments } from "./handlers/get_teams.js";
import { handleGetTeamIterations } from "./handlers/get_team_iterations.js";
import { handleAddComment } from "./handlers/add_comment.js";
import { handleUpdateComment } from "./handlers/update_comment.js";
import { handleDeleteComment } from "./handlers/delete_comment.js";
import { handleAddAttachment } from "./handlers/add_attachment.js";
import { handleGetUserStoryComments } from "./handlers/get_user_story_comments.js";
import { handleGetBugComments } from "./handlers/get_bug_comments.js";
import { handleCreateBug } from "./handlers/create_bug.js";
import { handleCreateBugBasedOnCard } from "./handlers/create_bug_based_on_card.js";
import { handleCreateUserStory } from "./handlers/create_user_story.js";
import { handleCreateFormattedUserStory } from "./handlers/create_formatted_user_story.js";
import { handleCreateFormattedFeature } from "./handlers/create_formatted_feature.js";
import { handleUpdateFeature } from "./handlers/update_feature.js";
import { handleCreateFeature } from "./handlers/create_feature.js";
import { handleCreateEpic } from "./handlers/create_epic.js";
import { handleGetEpicContent } from "./handlers/get_epic_content.js";
import { handleUpdateEpic } from "./handlers/update_epic.js";
import { handleGetEpicFeatures } from "./handlers/get_epic_features.js";
import { handleCreateTask } from "./handlers/create_task.js";
import { handleUpdateTask } from "./handlers/update_task.js";
import { handleDeleteTask } from "./handlers/delete_task.js";
import { handleUpdateBug } from "./handlers/update_bug.js";
import { handleGetInProgressTasksAndBugs } from "./handlers/get_in_progress_tasks_and_bugs.js";
import { handleListMyUserStories } from "./handlers/list_my_user_stories.js";
import { handleListMyBugs } from "./handlers/list_my_bugs.js";
import { handleLogTime } from "./handlers/log_time.js";
import { handleGetMyTimeLogs } from "./handlers/get_my_time_logs.js";
import { handleGetFeatureUserStories } from "./handlers/get_feature_user_stories.js";
import { handleGetFeatureContent } from "./handlers/get_feature_content.js";
import { handleGetFeatureComments } from "./handlers/get_feature_comments.js";
import { handleGetUserStoryBugs } from "./handlers/get_user_story_bugs.js";
import { handleGetCardCurrentStatus } from "./handlers/get_card_current_status.js";
import { handleUpdateUserStorySubState } from "./handlers/update_user_story_sub_state.js";
import { handleGetCardRelations } from "./handlers/get_card_relations.js";
import { handleCreateCardRelation } from "./handlers/create_card_relation.js";
import { handleDeleteCardRelation } from "./handlers/delete_card_relation.js";
import { handleDeleteCard } from "./handlers/delete_card.js";
import { handleGetTestPlanById } from "./handlers/get_test_plan_by_id.js";
import { handleGetTestPlanTestCasesById } from "./handlers/get_test_plan_test_cases_by_id.js";
import { handleGetTestRunResults } from "./handlers/get_test_run_results.js";
import { handleGetTestPlanTestCasesWithStepsById } from "./handlers/get_test_plan_test_cases_with_steps_by_id.js";
import { handleGetTestCaseById } from "./handlers/get_test_case_by_id.js";
import { handleUpdateTestCaseById } from "./handlers/update_test_case_by_id.js";
import { handleAddTestCaseStepById } from "./handlers/add_test_case_step_by_id.js";
import { handleUpdateTestCaseStepById } from "./handlers/update_test_case_step_by_id.js";
import { handleDeleteTestCaseStepById } from "./handlers/delete_test_case_step_by_id.js";
import { handleGetProcessWorkflows } from "./handlers/get_process_workflows.js";
import { handleGetProcesses } from "./handlers/get_processes.js";
import { handleGetBugWorkflows } from "./handlers/get_bug_workflows.js";
import { handleGetTaskWorkflows } from "./handlers/get_task_workflows.js";
import { handleGetUserStoryWorkflows } from "./handlers/get_user_story_workflows.js";
import { handleGetRelationTypes } from "./handlers/get_relation_types.js";
import { handleGetVersion } from "./handlers/get_version.js";

const server = new McpServer(
  {
    name: "tp",
    version: "1.0.0"
  },
  {
    capabilities: {
      "tools": {
        "listChanged": true
      },
      "prompts": {
        "listChanged": true
      },
      "resources": {
        "subscribe": true,
        "listChanged": true
      }
    }
  }
)

const tp = new TpClient()

server.registerTool(
  'get_user_story_content',
  {
    title: 'Get TP user story content',
    description: 'Get tp card (user story) content by specified id, e.g. 145789',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP (or tp) ID (e.g. 145789)')
    },
  },
  async ({ id }) => handleGetUserStoryContent(tp, id)
);

server.registerTool(
  'get_current_releases',
  {
    title: 'Get current releases',
    description: 'Get current releases',
  },
  async () => handleGetCurrentReleases(tp)
);

server.registerTool(
  'get_requests',
  {
    title: 'Get TP requests',
    description: 'List Targetprocess Requests, newest first. Optionally filter by exact title (name), by state (e.g. New, Closed) and/or by creation date (createdFrom, inclusive, YYYY-MM-DD). Read-only.',
    inputSchema: {
      name: z.string()
        .min(1)
        .max(250)
        .optional()
        .describe('Exact Request title, e.g. "Example request title". Omit to match any title'),
      createdFrom: z.string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
        .optional()
        .describe('Only Requests created on or after this date (YYYY-MM-DD, inclusive). Omit for no date limit'),
      state: z.string()
        .min(1)
        .max(100)
        .optional()
        .describe('Exact state name, e.g. "New" or "Closed". State names depend on the process; omit to match any state'),
      withDescription: z.boolean()
        .optional()
        .default(false)
        .describe('Include each Request description (can be long)'),
      maxResults: z.number()
        .int()
        .min(1)
        .max(1000)
        .optional()
        .default(200)
        .describe('Maximum number of Requests to return (default 200)'),
    },
    annotations: { readOnlyHint: true },
  },
  async ({ name, createdFrom, state, withDescription, maxResults }) =>
    handleGetRequests(tp, { name, createdFrom, state, withDescription, maxResults })
);

server.registerTool(
  'get_request_content',
  {
    title: 'Get TP request content',
    description: 'Get a Targetprocess Request by id, e.g. 12345: title, description (Markdown), state, project, creation date and requesters. Read-only.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Request ID (e.g. 12345)')
    },
    annotations: { readOnlyHint: true },
  },
  async ({ id }) => handleGetRequestContent(tp, id)
);

server.registerTool(
  'get_request_comments',
  {
    title: 'Get TP request comments',
    description: 'Get the comments of a Targetprocess Request by id (description as Markdown, author, date, isPrivate). Read-only.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Request ID (e.g. 12345)'),
      results: z.number()
        .int()
        .min(1)
        .max(100)
        .optional()
        .describe('Maximum number of comments to return (default 25)'),
    },
    annotations: { readOnlyHint: true },
  },
  async ({ id, results }) => handleGetRequestComments(tp, id, results)
);

server.registerTool(
  'create_request',
  {
    title: 'Create TP request',
    description: `Create a Targetprocess Request. The request starts in the initial state of the project's process.`,
    inputSchema: {
      title: z.string()
        .min(1)
        .max(250)
        .describe('Request title'),
      description: z.string()
        .optional()
        .describe('Optional description (when provided, format as HTML)'),
      projectId: z.string()
        .trim()
        .regex(/^[1-9]\d*$/, 'Project ID must be a positive integer')
        .optional()
        .describe('Project ID. Defaults to TP_PROJECT_ID'),
    },
  },
  async ({ title, description, projectId }) =>
    handleCreateRequest(tp, { title, description, projectId })
);

server.registerTool(
  'update_request',
  {
    title: 'Update TP request',
    description: `Update a Targetprocess Request; pass only the fields to change.`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Request ID (e.g. 12345)'),
      title: z.string()
        .min(1)
        .max(250)
        .optional()
        .describe('New title'),
      description: z.string()
        .optional()
        .describe('New description (replaces the old one; format as HTML)'),
      projectId: z.string()
        .trim()
        .regex(/^[1-9]\d*$/, 'Project ID must be a positive integer')
        .optional()
        .describe('Move the request to this project'),
    },
  },
  async ({ id, title, description, projectId }) =>
    handleUpdateRequest(tp, { id, title, description, projectId })
);

server.registerTool(
  'get_release_user_stories',
  {
    title: 'Get release user stories',
    description: 'Get release user stories',
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      results: z.number()
        .default(50)
        .optional()
        .describe('Number of results to return, default is 50'),
    },
  },
  async ({ name, results }) => handleGetReleaseUserStories(tp, name, results)
);

server.registerTool(
  'get_release_bugs',
  {
    title: 'Get release bugs',
    description: 'Get release bugs',
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      results: z.number()
        .default(300)
        .optional()
        .describe('Number of results to return, default is 100'),
      withDescription: z.boolean()
        .describe('Include description in the response'),
    },
  },
  async ({ name, results, withDescription }) => handleGetReleaseBugs(tp, name, results, withDescription)
);

server.registerTool(
  'get_release_features',
  {
    title: 'Get release features',
    description: 'Get release features',
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      results: z.number()
        .default(50)
        .optional()
        .describe('Number of results to return, default is 100'),
    },
  },
  async ({ name, results }) => handleGetReleaseFeatures(tp, name, results)
);

server.registerTool(
  'get_release_user_stories_with_description',
  {
    title: 'Get release user stories with description',
    description: `Get release user stories with description in the response.
      Note: this is slower than "get_release_user_stories_names" tool,
      but if user wants to get descriptions, then this tool is the way to go.
    `,
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      withDescription: z.boolean()
        .describe('Include description in the response'),
    },
  },
  async ({ name, withDescription }) => handleGetReleaseUserStories(tp, name, undefined, withDescription)
);

server.registerTool(
  'get_release_open_bugs',
  {
    title: 'Get release active bugs',
    description: `Get release active bugs (bugs that are not closed, done, passed, ready to deploy)`,
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      results: z.number()
        .default(200)
        .optional()
        .describe('Number of results to return, default is 50'),
      withDescription: z.boolean()
        .describe('Include description in the response'),
    },
  },
  async ({ name, results, withDescription }) => handleGetReleaseOpenBugs(tp, name, results, withDescription)
);

server.registerTool(
  'get_release_open_user_stories',
  {
    title: 'Get release active user stories',
    description: `Get release active user stories (user stories that are not closed, done, passed, ready to deploy)`,
    inputSchema: {
      name: z.string()
        .describe('Release name'),
      results: z.number()
        .default(100)
        .optional()
        .describe('Number of results to return, default is 50'),
      withDescription: z.boolean()
        .describe('Include description in the response'),
    },
  },
  async ({ name, results, withDescription }) => handleGetReleaseOpenUserStories(tp, name, results, withDescription)
);

server.registerTool('search_tp_cards', {
  title: 'Search TP cards by keyword or phrase in name or description',
  description: `Searches TP cards (UserStories, Bugs, Features, Epics, Requests or Generals) by keyword or phrase or partial keyphrase in Card Name or Description e.g. "Text Element", "Font field"
    NOTE: after results are returned, try analyze and filter results by most relevant to what user is looking for in the description text
    FALLBACK: if no results are found, try spliting phrase by spaces and searching for each word and with "Generals" entity type (searches all card types)`,
  inputSchema: {
    keyword: z.string()
      .describe('Keyword or partial name or keyphrase to search for in name or description'),
    entityType: z.enum(SEARCH_ENTITY_TYPES)
      .default("UserStories")
      .optional()
      .describe('Type of TP entity to search — UserStories, Bugs, Features, Epics, Requests or Generals (all card types). Default: UserStories'),
  },
},
  async ({ keyword, entityType = "UserStories" }) => {
    const responses = await Promise.all([
      tp.searchContainsNameText<TP.TpResponse<TP.General>>({ text: keyword, entityType }),
      tp.searchContainsDescriptionText<TP.TpResponse<TP.General>>({ text: keyword, entityType })
    ])

    // TpClient.get() returns the Error object instead of throwing on failure,
    // so check each response shape before reading Items.
    const errors: string[] = []
    const items: TP.General[] = []
    const seen = new Set<number>()
    responses.forEach((res, i) => {
      const label = i === 0 ? 'name' : 'description'
      if (!res || !Array.isArray(res.Items)) {
        const message = res instanceof Error ? res.message : JSON.stringify(res)
        errors.push(`${label} search failed: ${message}`)
        return
      }
      for (const item of res.Items) {
        if (!item || seen.has(item.Id)) continue
        seen.add(item.Id)
        items.push(item)
      }
    })

    if (items.length == 0) {
      const reason = errors.length
        ? `Search failed for keyword: "${keyword}" (${entityType})\n${errors.join('\n')}`
        : `No ${entityType} found by keyword: "${keyword}"`
      return {
        content: [{ type: 'text', text: reason }],
        isError: errors.length === responses.length,
      }
    }

    const parsedItems = items.map((item) => {
      const dom = new JSDOM(`<html><body><div id="content">${item.Description ?? ''}</div></body></html>`)
      const descriptionText = htmlNodeToMarkdown(dom.window.document.getElementById('content'))
      return {
        title: item.Name,
        id: item.Id,
        description: descriptionText,
        url: `${config.tp.url}/entity/${item.Id}`,
      }
    })

    const text = errors.length
      ? JSON.stringify({ results: parsedItems, warnings: errors })
      : JSON.stringify(parsedItems)

    return {
      content: [{ type: 'text', text }],
    };
  }
)

server.registerTool(
  'get_bug_content',
  {
    title: 'Get TP bug content',
    description: 'Get tp card (bug) content by specified id, e.g. 145789',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Bug card ID (e.g. 145789)')
    },
  },
  async ({ id }) => handleGetBugContent(tp, id)
);

server.registerTool(
  'get_user_by_id',
  {
    title: 'Get user by id',
    description: 'Get user by id',
    inputSchema: {
      id: z.string()
        .describe('User email'),
    },
  },
  async ({ id }) => handleGetUserById(tp, id)
);

server.registerTool(
  'get_users',
  {
    title: 'Get users',
    description: 'Get all users',
  },
  async () => handleGetUsers(tp)
);

server.registerTool(
  'add_comment_with_user',
  {
    title: 'Adds provided content to TP card (user story) as a comment',
    description: `Adds provided content as a comment to the specified tp card by id, e.g. 145789 and mentions the user in the comment
    CRITICAL WORKFLOW:
      1) call 'get_users' to get list of available users
      2) find the user by email, first name, or last name in the users list
      `,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP card id, usually user story or bug ID (e.g. 145789)'),
      comment: z.string()
        .describe('Comment content to add'),
      user: z.object({
        Email: z.string()
          .describe('User email'),
        FirstName: z.string()
          .describe('User first name'),
        LastName: z.string()
          .describe('User last name'),
        IsActive: z.boolean()
          .describe('User is active'),
      })
        .describe('User to add to the comment, from "get_users" tool'),
    },
  },
  async ({ id, comment, user }) => {
    try {
      const addCommentResponse = await tp.addCommentWithUser<TP.Comment>(id, comment, (user as TP.LoggedUser));
      if (addCommentResponse instanceof Error) {
        return {
          content: [{
            type: 'text',
            text: `Failed to add comment to user story id: ${id}`
          }]
        };
      }
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(addCommentResponse)
        }],
      };
    } catch (error) {
      console.error("Error adding comment to user story:", error);
      return {
        content: [{
          type: 'text',
          text: `Failed to add comment to user story id: ${id}`
        }]
      };
    }
  }
)

server.registerTool(
  'add_comment',
  {
    title: 'Adds provided content to a TP card as a comment',
    description: `Adds provided content as a comment to the specified tp card by id, e.g. 145789. Works for any card type (user story, bug, feature, epic, request). The comment is posted as the owner of the access token (or TP_OWNER_ID when set)`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP card id of a user story, bug, feature, request, etc. (e.g. 145789)'),
      comment: z.string()
        .describe('Comment content to add'),
      isPrivate: z.boolean()
        .optional()
        .describe('Set true to create a private comment, false for a public one. Omit to keep the Targetprocess default'),
    },
  },
  async ({ id, comment, isPrivate }) => handleAddComment(tp, id, comment, isPrivate)
)

server.registerTool(
  'update_comment',
  {
    title: 'Edit a comment',
    description: 'Edit an existing Targetprocess comment by its comment ID (not the card ID): replace its text, change whether it is private, or both. Comment IDs are returned by add_comment and the get_*_comments tools. Targetprocess may refuse to edit a comment owned by another user.',
    inputSchema: {
      id: z.string()
        .min(1)
        .max(9)
        .describe('The comment ID to edit (e.g. 1234), as returned by add_comment or get_*_comments'),
      comment: z.string()
        .optional()
        .describe('New comment content; replaces the whole text. Omit to keep the current text'),
      isPrivate: z.boolean()
        .optional()
        .describe('Set true to make the comment private, false to make it public. Omit to keep the current visibility'),
    },
  },
  async ({ id, comment, isPrivate }) => handleUpdateComment(tp, { id, comment, isPrivate })
)

server.registerTool(
  'delete_comment',
  {
    title: 'Delete a comment',
    description: 'Delete a Targetprocess comment by its comment ID (not the card ID). Comment IDs are returned by add_comment and the get_*_comments tools. Targetprocess may refuse to delete a comment owned by another user.',
    inputSchema: {
      id: z.string()
        .min(1)
        .max(9)
        .describe('The comment ID to delete (e.g. 1234), as returned by add_comment or get_*_comments'),
    },
  },
  async ({ id }) => handleDeleteComment(tp, { id })
)

server.registerTool(
  'add_attachment',
  {
    title: 'Add attachment to TP card',
    description: 'Upload a file (e.g. a screenshot or mockup) as an attachment on a Targetprocess card (bug, user story, feature, etc.) by its ID. filePath is read from THIS MCP SERVER\'S OWN filesystem, not the calling assistant\'s — it only works for a file already on this machine. For an image attached/pasted/uploaded directly in the chat, read its bytes yourself and pass fileContent (base64) + fileName instead; passing that attachment\'s sandboxed path as filePath will fail with "file not found".',
    inputSchema: {
      cardId: z.string()
        .min(5)
        .max(9)
        .describe('TP card ID to attach the file to, e.g. 145789'),
      filePath: z.string()
        .optional()
        .describe('Absolute path to a file on this MCP server\'s own filesystem. Do not use this for a file that only exists in the calling assistant\'s sandbox (e.g. a chat-attached image) — use fileContent instead.'),
      fileContent: z.string()
        .optional()
        .describe('Base64-encoded file content; use together with fileName. This is the reliable option for an image that came from a chat attachment/upload rather than a path already on this machine.'),
      fileName: z.string()
        .optional()
        .describe('File name to use when uploading via fileContent, e.g. screenshot.png'),
    },
  },
  async ({ cardId, filePath, fileContent, fileName }) => handleAddAttachment(tp, { cardId, filePath, fileContent, fileName })
)

server.registerTool(
  'get_user_story_comments',
  {
    title: 'Get user story comments',
    description: 'Get comments for a TP user story by its ID',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP user story ID (e.g. 145789)'),
      results: z.number()
        .default(25)
        .optional()
        .describe('Number of comments to return, default is 25'),
    },
  },
  async ({ id, results }) => handleGetUserStoryComments(tp, id, results)
)

server.registerTool(
  'get_bug_comments',
  {
    title: 'Get bug comments',
    description: 'Get comments for a TP bug by its ID',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP bug ID (e.g. 145789)'),
      results: z.number()
        .default(25)
        .optional()
        .describe('Number of comments to return, default is 25'),
    },
  },
  async ({ id, results }) => handleGetBugComments(tp, id, results)
)

server.registerTool(
  'create_bug_based_on_card',
  {
    title: 'Create a new bug card based on provided card id',
    description: `Create a new bug card based on provided card id that summarizes the problem in concise, descriptive manner answering questions What? Where? When?, and content explaining what happened in detail. 
      NOTE: this tool requires a user story, bug, or feature card as a reference (i.e. card ID).
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF you already have user story, bug, or feature card content, proceed to step 3 skipping step 2;
        2) ELSE call "get_user_story_content" tool, "get_bug_content" tool, or fetch the feature to get card content;
        3) format the new bug inside html <div> tags with Environment (describes where bug was found, dev, feature, review or uat Environment), Issue Description, Steps to Reproduce, Expected Behavior, Actual Behavior and Attachments sections (note: section titles should be wrapped in <h3> tags, e.g. <h3>Issue Description</h3>);
        4) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        5) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        6) IF the user specified a release by name (not ID), call "get_current_releases" to find the matching release and use its ID as releaseId;
        7) add a comment to the card with created bug Id and its Title`,
    inputSchema: {
      title: z.string()
        .describe('Bug card title that summarizes the problem in concise, descriptive, and actionable manner, enabling a developer to understand the issue without opening the report'),
      card: z.object({
        id: z.string()
          .min(5)
          .max(9)
          .describe(`Usually user story id, bug ID, or feature ID (e.g. 145789)`),
        type: z.enum(["UserStory", "Bug", "Feature"])
      }),
      bugContent: z.string()
        .describe(`Comment content to add, explain what happened in detail.
                  Include expected behaviour and what actually occurred.
                  Be specific and avoid assumptions.
                  Clearly outline the actions needed to trigger the bug.
                  Number each step so anyone can follow them easily`),
      origin: z.enum([
        "Production - Customer",
        "Production - Internal",
        "Pre-Release - Customer",
        "Pre-Release - Internal",
        "Regression - Dev01",
        "Regression - Team Env",
        "Manual QA",
        "Developer Raised",
        "Operations",
      ])
        .optional()
        .describe('Where the bug was found, defaults to "Manual QA" if no origin was specified'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to assign this bug to — if user gave a release name, resolve it via "get_current_releases" first'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — if user gave a project name, resolve it via "get_projects" first; defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — if user gave a team name, resolve it via "get_teams" first; defaults to TP_TEAM_ID from config'),
    },
  },
  async ({ title, card, bugContent, origin, releaseId, projectId, teamId }) =>
    handleCreateBugBasedOnCard(tp, { title, card, bugContent, origin, releaseId, projectId, teamId })
)

server.registerTool(
  'update_bug',
  {
    title: 'Update a bug card',
    description: `Update a bug card with data proded from user input.
      NOTE: pass only the fields that user wants to update.
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        2) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        3) IF the user specified a state by name (not ID), call "get_bug_workflows" to find the matching state and use its ID as entityStateId;
        4) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId;
        5) IF the user specified a release by name (not ID), call "get_current_releases" to find the matching release and use its ID as releaseId;`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Bug card ID (e.g. 145789)'),
      title: z.string()
        .optional()
        .describe('Bug card title that summarizes the problem in concise, descriptive, and actionable manner, enabling a developer to understand the issue without opening the report'),
      bugContent: z.string()
        .optional()
        .describe(`Bug description content, explain what happened in detail. Include expected behaviour and what actually occurred. Be specific and avoid assumptions. Clearly outline the actions needed to trigger the bug. Number each step so anyone can follow them easily`),
      origin: z.enum([
        "Production - Customer",
        "Production - Internal",
        "Pre-Release - Customer",
        "Pre-Release - Internal",
        "Regression - Dev01",
        "Regression - Team Env",
        "Manual QA",
        "Developer Raised",
        "Operations",
      ])
        .optional()
        .describe('Where the bug was found, defaults to "Manual QA"'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to assign this bug to — if user gave a release name, resolve it via "get_current_releases" first'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — if user gave a project name, resolve it via "get_projects" first; defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — if user gave a team name, resolve it via "get_teams" first; defaults to TP_TEAM_ID from config'),
      entityStateId: z.string()
        .optional()
        .describe('Optional Entity State ID — if user gave a state name, resolve it via "get_bug_workflows" first; defaults to "Backlog"'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
      priorityId: z.string()
        .optional()
        .describe('Optional Priority ID (shown as Business Value in the TP UI) — call "get_priorities" and use an ID whose EntityType is Bug'),
      severityId: z.string()
        .optional()
        .describe('Optional Severity ID (e.g. Blocking, Critical, Normal, Small, Enhancement) — IDs are instance-specific'),
    },
  },
  async ({ id, title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId, priorityId, severityId }) =>
    handleUpdateBug(tp, { id, title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId, priorityId, severityId })
)

server.registerTool(
  'update_user_story_state',
  {
    title: 'Update a user story card sub state',
    description: `Update a user story card sub state with data provided from user input.
    CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
      1) call "get_user_story_content" to find the matching team, assigned (responsible) team and their IDs
      1) call "get_user_story_workflows" to find matching state and use its ID in entityStateId`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('User story card ID (e.g. 145789)'),
      entityStateId: z.string()
        .optional()
        .describe('Entity state ID, resolve it via "get_user_story_workflows" first'),
      teamId: z.string()
        .optional()
        .describe('Team ID, resolve it via "get_teams" first'),
      teamAssignmentId: z.string()
        .optional()
        .describe('Team Assignment ID, resolve it via "get_user_story_content" first'),
    },
  }, async ({ id, teamId, teamAssignmentId, entityStateId }) => handleUpdateUserStorySubState(tp, { id, teamId, teamAssignmentId, entityStateId }))

server.registerTool(
  'set_business_value',
  {
    title: 'Set Business Value on a TP card',
    description: `Set the Business Value (Priority) on a Targetprocess User Story, Feature, or Epic.
      Business Value in the TP UI maps to the Priority field in the API.
      CRITICAL WORKFLOW: Call "get_priorities" first to retrieve the list of valid priority IDs and their names for this instance before calling this tool — do not guess priority IDs.`,
    inputSchema: {
      id: z.string()
        .describe('ID of the card to update (e.g. "151282")'),
      entityType: z.enum(['UserStories', 'Features', 'Epics'])
        .describe('Entity type of the card'),
      priorityId: z.string()
        .describe('Priority ID — resolve via "get_priorities" first'),
    },
  },
  async ({ id, entityType, priorityId }) => {
    if (entityType === 'UserStories') {
      const story = await tp.getUserStory<any>(id)
      const featureId = story?.Feature?.Id
      if (featureId) {
        const siblings = await tp.getUserStoriesInFeatureWithPriority<any>(String(featureId))
        const conflict = (siblings?.Items ?? []).find(
          (s: any) => String(s.Id) !== String(id) && s.Priority?.Id === parseInt(priorityId)
        )
        if (conflict) {
          return {
            content: [{
              type: 'text' as const,
              text: `Cannot set Business Value: story "${conflict.Name}" (${conflict.Id}) in the same feature already has this priority. Choose a different value.`,
            }],
          }
        }
      }
    }
    const response = await tp.setBusinessValue<any>({ id, entityType, priorityId })
    if (response instanceof Error) {
      return { content: [{ type: 'text' as const, text: `Failed to set business value on ${entityType} ${id}` }] }
    }
    return { content: [{ type: 'text' as const, text: JSON.stringify(response) }] }
  }
)

server.registerTool(
  'get_priorities',
  {
    title: 'Get available Business Value / Priority options',
    description: `Returns the list of Priority options available in this Targetprocess instance. Use this before calling "set_business_value" to resolve a priority name (e.g. "Must Have", "Normal", "10") to its ID.`,
    inputSchema: {},
  },
  async () => {
    const response = await tp.getPriorities<any>()
    return { content: [{ type: 'text' as const, text: JSON.stringify(response) }] }
  }
)

server.registerTool(
  'update_user_story',
  {
    title: 'Update a user story card',
    description: `Update a user story card with data provided from user input.
      NOTE: pass only the fields that user wants to update.
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        2) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        3) IF the user specified a state by name (not ID), call "get_user_story_workflows" to find the matching state and use its ID as entityStateId;
        4) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId;`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('User story card ID (e.g. 145789)'),
      title: z.string()
        .optional()
        .describe('Updated user story title'),
      description: z.string()
        .optional()
        .describe('Updated user story description (format as HTML)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — if user gave a project name, resolve it via "get_projects" first'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — if user gave a team name, resolve it via "get_teams" first'),
      entityStateId: z.string()
        .optional()
        .describe('Optional Entity State ID — if user gave a state name, resolve it via "get_user_story_workflows" first'),
      featureId: z.string()
        .optional()
        .describe('Optional Feature ID — moves this user story to the specified feature'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
    },
  },
  async ({ id, title, description, projectId, teamId, entityStateId, featureId, tags, teamIterationId }) => {
    const response = await tp.updateUserStory<any>({ id, title, description, projectId, teamId, entityStateId, featureId, tags, teamIterationId });

    if (response instanceof Error) {
      return {
        content: [{
          type: 'text',
          text: `Failed to update user story id: ${id}\n JSON: ${JSON.stringify(response, null, 2)}`
        }]
      };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(response)
      }],
    };
  }
)

server.registerTool(
  'create_bug',
  {
    title: 'Create a new bug card',
    description: `Create a new bug card that summarizes the problem in concise, descriptive manner answering questions "What? Where? When?" and content explaining what happened in detail.
      NOTE: this tool does not require a user story or bug card reference.
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) format the new bug inside html <div> tags with Environment(describes where bug was found, dev, feature, review or uat Environment), Issue Description, Steps to Reproduce, Expected Behavior, Actual Behavior and Attachments sections (note: section titles should be wrapped in <h3> tags, e.g. <h3>Issue Description</h3>, step to reproduce should be wrapped in <ol>);
        2) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        3) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        4) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId;
        5) IF the user specified a release by name (not ID), call "get_current_releases" to find the matching release and use its ID as releaseId;`,
    inputSchema: {
      title: z.string()
        .describe('Bug card title that summarizes the problem in concise, descriptive, and actionable manner, enabling a developer to understand the issue without opening the report'),
      bugContent: z.string()
        .describe(`Bug description content, explain what happened in detail. Include expected behaviour and what actually occurred. Be specific and avoid assumptions. Clearly outline the actions needed to trigger the bug. Number each step so anyone can follow them easily`),
      origin: z.enum([
        "Production - Customer",
        "Production - Internal",
        "Pre-Release - Customer",
        "Pre-Release - Internal",
        "Regression - Dev01",
        "Regression - Team Env",
        "Manual QA",
        "Developer Raised",
        "Operations",
      ])
        .optional()
        .describe('Where the bug was found, defaults to "Manual QA" if no origin was specified'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to assign this bug to — if user gave a release name, resolve it via "get_current_releases" first'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — if user gave a project name, resolve it via "get_projects" first; defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — if user gave a team name, resolve it via "get_teams" first; defaults to TP_TEAM_ID from config'),
      entityStateId: z.string()
        .optional()
        .describe('Optional Entity State ID — if user gave a state name, resolve it via "get_bug_workflows" first; defaults to "Backlog" or "To Do"'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
    },
  },
  async ({ title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId }) =>
    handleCreateBug(tp, { title, bugContent, origin, releaseId, projectId, teamId, entityStateId, tags, teamIterationId })
)

server.registerTool(
  'create_user_story',
  {
    title: 'Create a new user story',
    description: `Create a new user story in Targetprocess. Every user story should be assigned to a parent Feature ("featureId"). If a featureId is given it must be an existing Feature, or the tool fails and creates nothing. If it is omitted, the story is still created, but the response includes a reminder that you MUST pass on to the user.
      CRITICAL WORKFLOW: Before calling this tool:
        1) IF the user named the parent feature rather than giving its ID, resolve the ID first via "search_tp_cards" (entityType "Generals") or "get_epic_features"; IF no feature was given at all, ask the user which feature the story belongs to before creating it (if they have none yet, create it without one and remind them to assign it later with "update_user_story" featureId);
        2) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId.`,
    inputSchema: {
      title: z.string()
        .describe('User story title'),
      description: z.string()
        .optional()
        .describe('Optional user story description (when provided, format as HTML)'),
      featureId: z.string()
        .trim()
        .regex(/^[1-9]\d*$/, 'Feature ID must be a positive integer (e.g. 153044)')
        .optional()
        .describe('Parent Feature ID (positive integer, e.g. 153044) — every user story should sit under a Feature. If given, it must be an existing Feature or nothing is created. If omitted, the story is created without a feature and the response reminds you to assign one. If the user named the feature rather than giving its ID, resolve it first via "search_tp_cards" (entityType "Generals") or "get_epic_features"'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this user story to (e.g. 145200)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — defaults to TP_TEAM_ID from config'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
    },
  },
  async ({ title, description, featureId, releaseId, projectId, teamId, tags, teamIterationId }) =>
    handleCreateUserStory(tp, { title, description, featureId, releaseId, projectId, teamId, tags, teamIterationId })
)

server.registerTool(
  'create_formatted_user_story',
  {
    title: 'Create a formatted user story',
    description: `Create a new user story in Targetprocess with a structured, template-driven description, assembled from discrete sections and stored as HTML.
      Fill in each field to this quality bar:
        1) Header — "asA" and "iWant" must be filled in, and "soThat" MUST be a real business outcome, not a restatement of "iWant";
        2) Definitions — check for jargon, feature flags, module names, and acronyms; if none apply, OMIT the "definitions" field entirely (do not send an empty section);
        3) Scenarios (write these BEFORE acceptanceCriteria) — at least one Gherkin scenario per distinct behavior; each scenario has exactly ONE "Then" outcome (split it into two scenarios if it needs two); avoid vague verbs like "system validates input" — spell out exactly what "validates" means in the "Then" step;
        4) Examples Table — if any behavior is described as "supports various formats/roles/states", convert it into a Scenario Outline (one of the "scenarios" entries) plus a matching "examplesTable" with real values; if no parameterized behavior exists, OMIT "examplesTable";
        5) Edge Cases — MANDATORY (include at least one error-state scenario and one boundary-condition scenario in "edgeCases") if the story touches validation/input handling, permissions/roles, or external data/integrations; otherwise OMIT "edgeCases";
        6) Acceptance Criteria — every bullet MUST be traceable to a specific scenario or edge case above; if a bullet isn't backed by a scenario, it isn't a criterion yet — put it in "notes" as a flagged gap instead;
        7) References — put mockup/spec links here, not inline in prose;
        8) Notes — capture open questions or known constraints here; don't let them hide inside acceptanceCriteria;
      Every user story should be assigned to a parent Feature ("featureId"). If a featureId is given it must be an existing Feature, or the tool fails and creates nothing. If it is omitted, the story is still created, but the response includes a reminder that you MUST pass on to the user.
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF the user named the parent feature rather than giving its ID, resolve the ID first via "search_tp_cards" (entityType "Generals") or "get_epic_features"; IF no feature was given at all, ask the user which feature the story belongs to before creating it (if they have none yet, create it without one and remind them to assign it later with "update_user_story" featureId);
        2) IF the user specified a release by name (not ID), call "get_current_releases" to resolve the release ID;
        3) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        4) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        5) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId;`,
    inputSchema: {
      title: z.string()
        .describe('User story title'),
      header: z.object({
        storyId: z.string()
          .optional()
          .describe('Story ID if already known (e.g. US-12345), omit for new stories'),
        asA: z.string()
          .describe('Role or persona — the "As a ..." part'),
        iWant: z.string()
          .describe('Goal — the "I want ..." part'),
        soThat: z.string()
          .describe('Benefit — the "so that ..." part. MUST be a real business outcome, not a restatement of "iWant"'),
      })
        .describe('Story header following the As a / I want / so that format'),
      definitions: z.array(z.object({
        term: z.string()
          .describe('The term, module name, or feature flag being defined'),
        description: z.string()
          .describe('Explanation of the term'),
      }))
        .optional()
        .describe('Jargon, feature flags, module names, or acronyms that need defining. Omit entirely if none apply — do not send an empty section'),
      scenarios: z.array(z.object({
        name: z.string()
          .describe('Scenario name'),
        steps: z.array(z.string())
          .min(1)
          .describe('Gherkin steps — each string is a full step line, e.g. "Given I am on the login page". Exactly one "Then" step per scenario; split into another scenario if a second outcome is needed. Avoid vague verbs ("validates") — spell out what happens'),
      }))
        .min(1)
        .describe('Gherkin scenario blocks, one per distinct behavior. Write these before acceptanceCriteria'),
      examplesTable: z.string()
        .optional()
        .describe('Examples: table with real values backing a Scenario Outline for parameterized/matrix behavior (e.g. "supports various formats/roles/states"). Omit if no parameterized behavior exists'),
      edgeCases: z.array(z.object({
        name: z.string()
          .describe('Edge case scenario name'),
        steps: z.array(z.string())
          .min(1)
          .describe('Gherkin steps for this edge case'),
      }))
        .optional()
        .describe('Explicit edge case or boundary condition scenarios. MANDATORY — at least one error-state and one boundary-condition scenario — if the story touches validation/input handling, permissions/roles, or external data/integrations; omit otherwise'),
      acceptanceCriteria: z.array(z.string())
        .min(1)
        .describe('Bullet checklist items for quick review sign-off — each string is one criterion. Every bullet MUST be traceable to a specific scenario or edge case above'),
      references: z.string()
        .optional()
        .describe('Links to Axure mockups or other external references (not inline in prose)'),
      notes: z.string()
        .optional()
        .describe('Open questions or known constraints that do not fit other sections — do not let these hide inside acceptanceCriteria'),
      featureId: z.string()
        .trim()
        .regex(/^[1-9]\d*$/, 'Feature ID must be a positive integer (e.g. 153044)')
        .optional()
        .describe('Parent Feature ID (positive integer, e.g. 153044) — every user story should sit under a Feature. If given, it must be an existing Feature or nothing is created. If omitted, the story is created without a feature and the response reminds you to assign one. If the user named the feature rather than giving its ID, resolve it first via "search_tp_cards" (entityType "Generals") or "get_epic_features"'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this user story to (e.g. 145200)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — defaults to TP_TEAM_ID from config'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
    },
  },
  async ({ title, header, definitions, scenarios, examplesTable, edgeCases, acceptanceCriteria, references, notes, featureId, releaseId, projectId, teamId, tags, teamIterationId }) =>
    handleCreateFormattedUserStory(tp, { title, header, definitions, scenarios, examplesTable, edgeCases, acceptanceCriteria, references, notes, featureId, releaseId, projectId, teamId, tags, teamIterationId })
)

server.registerTool(
  'create_formatted_feature',
  {
    title: 'Create a formatted feature',
    description: `Create a new Feature in Targetprocess with a structured, template-driven description (feature-level TDRE), assembled from discrete sections and stored as HTML.
      Features sit above user stories — this template isn't about writing Gherkin for individual behaviors (that belongs on child stories); it's about tracking cross-cutting constraints, risks, and open questions to a testable/decided state before they get lost across many separate stories.
      Fill in each field to this quality bar:
        1) Header — "businessBackground" is a 1-2 sentence value statement: who benefits and why;
        2) Definitions — cross-cutting terms used across multiple child stories, so they aren't redefined at every story level; if none apply, OMIT "definitions" entirely (do not send an empty section);
        3) Scope & Boundaries — what this feature explicitly includes/excludes, to stop child stories drifting into adjacent features; omit if genuinely trivial;
        4) Non-Functional Requirements ("nonFunctionalRequirements") — this is the core of the template and doubles as ISO 27001:2022 audit evidence that NFRs (including information security, per Annex A Control 5.8) are considered at design time, not bolted on after. EVERY feature MUST include these four fixed rows, worded exactly as below (do not reword the questions — consistency in the questions is what makes them auditable), each answered SPECIFICALLY for this feature in "storyOrOwner" — a real, checkable answer (e.g. which systems/data/roles are involved), never a generic "considered" placeholder:
           - area "System performance" / requirement "What does this feature add or change in terms of load, queries, polling, rendering etc., and what's the expected impact, if any?";
           - area "Information security (ISO 27001:2022 Annex A 5.8)" / requirement "What personal or sensitive data does this feature touch, and what protects its privacy, confidentiality, integrity and availability?";
           - area "Quality control" / requirement "How will this feature's behaviour and failures be measured or tested, and what happens when it fails?";
           - area "Service logging" / requirement "What events or states should be logged so product support can diagnose an issue without reproducing it manually?";
           For each row, set status to "Covered" (storyOrOwner holds the specific answer, or the child story/scenario that proves it), "Gap" (no answer/story yet — storyOrOwner names who should follow up), or "Decision needed" (genuinely open, not answerable yet). If any of the four is unclear, follow-up owner in rather than guessing — he's the named escalation contact, not a mandatory sign-off gate. Additional NFR categories beyond these four (Compliance, Billing, Operational, etc.) can still be added as extra rows when relevant, using the same Covered/Gap/Decision-needed treatment;
        5) Cross-Cutting Scenarios — ONLY for behavior spanning multiple child stories that wouldn't naturally sit in any one of them (e.g. tenant isolation across all stories); do not duplicate per-story Gherkin here; omit if none apply;
        6) Child Stories ("childStories") — pull this from "get_feature_user_stories" / "get_not_covered_user_stories_in_feature" rather than retyping it; keep it as a live pointer, not a duplicate spec; normally empty when first creating the feature;
        7) Open Questions / Risks ("openQuestions") — anything raised at feature conception that hasn't been resolved into either a Covered NFR row or a child story; this is the section most likely to get silently dropped — treat it as the running "not done yet" list until each line is promoted to a Covered NFR row;
        8) References — mockup/spec links here, not inline in prose;
        9) Notes — anything else that helps understand context but doesn't fit other sections;
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF the user specified an epic by name (not ID), resolve the epic ID first;
        2) IF the user specified a release by name (not ID), call "get_current_releases" to resolve the release ID;
        3) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        4) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        5) IF this feature already has child stories, call "get_feature_user_stories" and "get_not_covered_user_stories_in_feature" to build "childStories" instead of guessing coverage;`,
    inputSchema: {
      title: z.string()
        .describe('Feature title'),
      header: z.object({
        featureId: z.string()
          .optional()
          .describe('Feature ID if already known (e.g. TP-145636), omit for new features'),
        businessBackground: z.string()
          .describe('1-2 sentence value statement — who benefits and why'),
      })
        .describe('Feature header'),
      definitions: z.array(z.object({
        term: z.string()
          .describe('The term, module name, or feature flag being defined'),
        description: z.string()
          .describe('Explanation of the term'),
      }))
        .optional()
        .describe('Cross-cutting terms used across multiple child stories, avoiding re-defining the same term at every story level. Omit entirely if none apply'),
      scope: z.object({
        includes: z.array(z.string())
          .optional()
          .describe('What this feature explicitly includes'),
        excludes: z.array(z.string())
          .optional()
          .describe('What this feature explicitly excludes — prevents child stories drifting into adjacent features'),
      })
        .optional()
        .describe('Scope & Boundaries. Omit if genuinely trivial'),
      nonFunctionalRequirements: z.array(z.object({
        area: z.string()
          .describe('NFR category, e.g. Security, Compliance, Billing, Operational'),
        requirement: z.string()
          .describe('The requirement, stated so it can be judged Covered/Gap/Decision needed'),
        status: z.enum(["Covered", "Gap", "Decision needed"])
          .describe('Covered = a child story/scenario proves it; Gap = no story covers it yet; Decision needed = still open — not testable until resolved'),
        storyOrOwner: z.string()
          .describe('If Covered, the child story ID/scenario that proves it; if Gap or Decision needed, who owns the follow-up (e.g. "Needs legal/BA follow-up")'),
      }))
        .min(1)
        .describe('Every NFR category converted from prose into a testable/decided row — the core of this template. MUST include the four fixed rows required for ISO 27001:2022 audit evidence: "System performance", "Information security (ISO 27001:2022 Annex A 5.8)", "Quality control", and "Service logging" — worded exactly, each answered specifically for this feature (escalate unclear items to story owner). Additional categories may be added beyond these four. Do not leave requirements as untested prose'),
      crossCuttingScenarios: z.array(z.object({
        name: z.string()
          .describe('Scenario name'),
        steps: z.array(z.string())
          .min(1)
          .describe('Gherkin steps — each string is a full step line'),
      }))
        .optional()
        .describe('Only for behavior spanning multiple child stories that would not naturally sit in any single one of them. Do not duplicate per-story Gherkin here; omit if none apply'),
      childStories: z.array(z.object({
        id: z.string()
          .describe('Child story ID (e.g. 145789)'),
        name: z.string()
          .describe('Child story title'),
        covered: z.boolean()
          .describe('Whether this story is covered by tests'),
      }))
        .optional()
        .describe('Pull this from "get_feature_user_stories" / "get_not_covered_user_stories_in_feature" rather than retyping it — a live pointer, not a duplicate spec. Normally empty when first creating the feature'),
      openQuestions: z.array(z.string())
        .optional()
        .describe('Anything raised at feature conception not yet resolved into a Covered NFR row or a child story — the running "not done yet" list'),
      references: z.string()
        .optional()
        .describe('Links to specs/mockups (not inline in prose)'),
      notes: z.string()
        .optional()
        .describe('Anything else that helps understand context but does not fit other sections'),
      epicId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Epic ID to link this feature to (e.g. 145636)'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this feature to (e.g. 145200)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — defaults to TP_TEAM_ID from config'),
    },
  },
  async ({ title, header, definitions, scope, nonFunctionalRequirements, crossCuttingScenarios, childStories, openQuestions, references, notes, epicId, releaseId, projectId, teamId }) =>
    handleCreateFormattedFeature(tp, { title, header, definitions, scope, nonFunctionalRequirements, crossCuttingScenarios, childStories, openQuestions, references, notes, epicId, releaseId, projectId, teamId })
)

server.registerTool(
  'create_feature',
  {
    title: 'Create a new feature',
    description: `DEPRECATED — use "create_formatted_feature" instead for all new features. Only call this tool when you have a fully pre-written HTML description and the user has explicitly opted out of the structured template.`,
    inputSchema: {
      title: z.string()
        .describe('Feature title'),
      description: z.string()
        .optional()
        .describe('Optional feature description (when provided, format as HTML)'),
      epicId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Epic ID to link this feature to (e.g. 145636)'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this feature to (e.g. 145200)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — defaults to TP_PROJECT_ID from config'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — defaults to TP_TEAM_ID from config'),
    },
  },
  async ({ title, description, epicId, releaseId, projectId, teamId }) =>
    handleCreateFeature(tp, { title, description, epicId, releaseId, projectId, teamId })
)

server.registerTool(
  'update_feature',
  {
    title: 'Update a feature card',
    description: `Update a feature card with data provided from user input.
      NOTE: pass only the fields that user wants to update.
      CRITICAL WORKFLOW: Before calling this tool, you MUST follow these steps:
        1) IF the user specified an epic by name (not ID), resolve the epic ID first;
        2) IF the user specified a release by name (not ID), call "get_current_releases" to resolve the release ID;
        3) IF the user specified a team by name (not ID), call "get_teams" to find the matching team and use its ID as teamId;
        4) IF the user specified a project by name (not ID), call "get_projects" to find the matching project and use its ID as projectId;
        5) IF the user specified a sprint/iteration by name, call "get_team_iterations" to find the matching iteration and use its ID as teamIterationId;`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Feature card ID (e.g. 145636)'),
      title: z.string()
        .optional()
        .describe('Updated feature title'),
      description: z.string()
        .optional()
        .describe('Updated feature description (format as HTML)'),
      epicId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Epic ID — moves this feature to the specified epic'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this feature to'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID — if user gave a project name, resolve it via "get_projects" first'),
      teamId: z.string()
        .optional()
        .describe('Optional Team ID — if user gave a team name, resolve it via "get_teams" first'),
      entityStateId: z.string()
        .optional()
        .describe('Optional Entity State ID — ask the user for the exact ID if given a state name; no dedicated feature-workflow lookup tool exists yet'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "regression, mobile"'),
      teamIterationId: z.string()
        .optional()
        .describe('Optional Team Iteration (sprint) ID — resolve it via "get_team_iterations" first'),
    },
  },
  async ({ id, title, description, epicId, releaseId, projectId, teamId, entityStateId, tags, teamIterationId }) =>
    handleUpdateFeature(tp, { id, title, description, epicId, releaseId, projectId, teamId, entityStateId, tags, teamIterationId })
)

server.registerTool(
  'create_epic',
  {
    title: 'Create a new epic',
    description: `Create a new Epic in Targetprocess.`,
    inputSchema: {
      title: z.string()
        .describe('Epic title'),
      description: z.string()
        .optional()
        .describe('Optional epic description (when provided, format as HTML)'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this epic to (e.g. 145200)'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID -- defaults to TP_PROJECT_ID from config'),
    },
  },
  async ({ title, description, releaseId, projectId }) =>
    handleCreateEpic(tp, { title, description, releaseId, projectId })
)

server.registerTool(
  'get_epic_content',
  {
    title: 'Get epic content',
    description: 'Get a Targetprocess Epic by ID, including its description, state, and progress.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Epic ID (e.g. 148813)'),
    },
  },
  async ({ id }) => handleGetEpicContent(tp, id)
)

server.registerTool(
  'update_epic',
  {
    title: 'Update an epic',
    description: 'Update a Targetprocess Epic. Pass only the fields to change.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Epic ID (e.g. 148813)'),
      title: z.string()
        .optional()
        .describe('Updated epic title'),
      description: z.string()
        .optional()
        .describe('Updated epic description (format as HTML)'),
      releaseId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional Release ID to link this epic to'),
      projectId: z.string()
        .optional()
        .describe('Optional Project ID'),
    },
  },
  async ({ id, title, description, releaseId, projectId }) =>
    handleUpdateEpic(tp, { id, title, description, releaseId, projectId })
)

server.registerTool(
  'get_epic_features',
  {
    title: 'Get features in an epic',
    description: 'Get all Features belonging to a Targetprocess Epic.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Epic ID (e.g. 148813)'),
    },
  },
  async ({ id }) => handleGetEpicFeatures(tp, id)
)

server.registerTool(
  'create_test_plan',
  {
    title: 'Create a new test plan linked to a TP card',
    description: `Create a new test plan linked to a UserStory, Bug, or Feature. Name and Project are required by the API; Description, StartDate, and EndDate are optional.`,
    inputSchema: {
      title: z.string()
        .describe('Test plan title — use the linked card name'),
      resourceId: z.string()
        .min(5)
        .max(9)
        .describe('ID of the card to link this test plan to (e.g. 145789)'),
      resourceType: z.enum(['UserStory', 'Bug', 'Feature'])
        .default('UserStory')
        .optional()
        .describe('Type of the linked card — UserStory, Bug, or Feature (default: UserStory)'),
      description: z.string()
        .optional()
        .describe('Optional description of the test plan scope or goals')
    },
  },
  async ({ title, resourceId, resourceType, description }) => {
    const testPlanResponse = await tp.createTestPlan<TP.TestPlan>(title, resourceId, resourceType, { description });

    if (testPlanResponse instanceof Error) {
      return {
        content: [{
          type: 'text',
          text: `Failed to create test plan "${title}" for ${resourceType} id: ${resourceId}`
        }]
      };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(testPlanResponse)
      }],
    };
  }
)

server.registerTool(
  'get_not_covered_user_stories_in_feature',
  {
    title: 'Get not covered user stories in feature',
    description: 'Get user stories for a TP feature by its ID that are not covered by any tests',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP feature ID (e.g. 145636)'),
    },
  },
  async ({ id }) => {
    const response = await tp.getUserStoriesIdsByFeatureId<TP.TpResponseItemsV2<{ id: string }>>(id)

    if (response instanceof Error) {
      return {
        content: [{
          type: 'text',
          text: `Failed to get user stories for feature id: ${id}`
        }],
      }
    }

    const userStoriesIds = response.items || []
    if (userStoriesIds.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No user stories found in outer items for feature id: ${id}`,
        }],
      }
    }

    const userStoriesPromise = userStoriesIds.map((item: { id: string }) => tp.getUserStory<TP.UserStory>(item.id))
    let userStoriesResults = []
    try {
      const results = await Promise.all(userStoriesPromise)
      userStoriesResults = results.map((item: TP.UserStory) => item).flat()
    } catch (error) {
      console.error("Error getting user stories:", error);
      return {
        content: [{
          type: 'text',
          text: `Failed to get user stories for feature id: ${id}. Error: ${error}.`
        }],
      }
    }

    if (userStoriesResults.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No user stories promise found for feature id: ${id}`,
        }],
      }
    }

    let userStories: {
      id: number
      name: string
      description: string
      featureId?: number
      featureName?: string
      covered: boolean
    }[] = []

    try {
      for (const userStory of userStoriesResults) {
        const covered = userStory?.CustomFields.find((field: any) => field.Name === "Test Automation")?.Value === "Done"

        userStories.push({
          id: userStory.Id,
          name: userStory.Name,
          description: userStory.Description,
          featureId: userStory.Feature.Id,
          featureName: userStory.Feature.Name,
          covered,
        })
      }
    } catch (error) {
      console.error("Error getting user stories:", error);
      return {
        content: [{
          type: 'text',
          text: `Failed to get user stories array for feature id: ${id}: Error: ${error}.`
        }],
      }
    }

    if (userStories.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No user stories unable to convert to TP card found for feature id: ${id}`,
        }],
      }
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(userStories)
      }],
    }
  }
)

server.registerTool(
  'get_feature_user_stories',
  {
    title: 'Get feature user stories',
    description: 'Get user stories for a TP feature by its ID',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP feature ID (e.g. 145636)'),
    },
  },
  async ({ id }) => handleGetFeatureUserStories(tp, id)
);

server.registerTool(
  'get_feature_content',
  {
    title: 'Get TP feature content',
    description: 'Get a Targetprocess Feature by ID, including description, state, and progress',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP feature ID (e.g. 145636)'),
    },
  },
  async ({ id }) => handleGetFeatureContent(tp, id)
);

server.registerTool(
  'get_feature_comments',
  {
    title: 'Get feature comments',
    description: 'Get comments for a TP feature by its ID',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP feature ID (e.g. 145636)'),
      results: z.number()
        .default(25)
        .optional()
        .describe('Number of comments to return, default is 25'),
    },
  },
  async ({ id, results }) => handleGetFeatureComments(tp, id, results)
);

server.registerTool(
  'get_assignment_roles',
  {
    title: 'Get assignment roles',
    description: 'Returns all available assignment roles (e.g. Business Analyst, Developer) with their IDs.',
    inputSchema: {},
  },
  async () => {
    const result = await tp.getAssignmentRoles<{ items: { id: number; name: string }[] }>()
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
    }
  }
)

server.registerTool(
  'assign_role',
  {
    title: 'Assign a role to a user on a card',
    description: 'Assigns a user to a specific role on a single TP card (User Story, Bug, etc.).',
    inputSchema: {
      cardId: z.string().describe('TP card ID (e.g. 149350)'),
      userId: z.string().describe('TP user ID'),
      roleId: z.string().describe('TP role ID — use get_assignment_roles to find the right ID'),
    },
  },
  async ({ cardId, userId, roleId }) => {
    const result = await tp.assignRole(cardId, userId, roleId)
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
    }
  }
)

server.registerTool(
  'assign_role_to_feature',
  {
    title: 'Assign a role to a user on all user stories in a feature',
    description: 'Assigns a user to a specific role on every user story within a given feature.',
    inputSchema: {
      featureId: z.string().describe('TP feature ID (e.g. 149341)'),
      userId: z.string().describe('TP user ID'),
      roleId: z.string().describe('TP role ID — use get_assignment_roles to find the right ID'),
    },
  },
  async ({ featureId, userId, roleId }) => {
    const result = await tp.assignRoleToAllStoriesInFeature(featureId, userId, roleId)
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
    }
  }
)

server.registerTool(
  'get_user_story_bugs',
  {
    title: 'Get user story bugs',
    description: 'Get bugs linked to a TP user story by its ID',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP user story ID (e.g. 145789)'),
    },
  },
  async ({ id }) => handleGetUserStoryBugs(tp, id)
);

server.registerTool(
  'get_projects',
  {
    title: 'Get projects',
    description: 'Get all Targetprocess projects',
  },
  async () => handleGetProjects(tp)
);

server.registerTool('get_teams_and_team_assignments', {
  title: 'Get teams and team assignments',
  description: 'Get all Targetprocess teams and team assignments',
}, async () => handleGetTeamsAndTeamAssignments(tp))

server.registerTool(
  'get_teams',
  {
    title: 'Get teams',
    description: 'Get all Targetprocess teams',
  },
  async () => handleGetTeams(tp)
);

server.registerTool(
  'get_team_iterations',
  {
    title: 'Get team iterations',
    description: `Get Targetprocess team iterations (sprints), optionally filtered by team. Use this to resolve a sprint/iteration name to an ID before calling create_user_story, create_bug, update_user_story, or update_bug with teamIterationId.
      CRITICAL WORKFLOW: IF the user specified a team by name (not ID), call "get_teams" first to find the matching team and use its ID as teamId.`,
    inputSchema: {
      teamId: z.string()
        .optional()
        .describe('Optional Team ID to filter iterations by — resolve it via "get_teams" first'),
    },
  },
  async ({ teamId }) => handleGetTeamIterations(tp, { teamId })
);

server.registerTool(
  'get_logged_in_user',
  {
    title: 'Get logged in user',
    description: 'Get logged in user',
  },
  async () => handleGetLoggedInUser(tp)
);

server.registerTool(
  'get_user_story_test_cases',
  {
    title: 'Get test cases for TP UserStory card',
    description: `Fetches a TP UserStory Linked Test Plan and fetches its Test Cases by provided card ID.`,
    inputSchema: {
      resourceId: z.string()
        .min(5)
        .max(9)
        .describe('TP UserStory ID (e.g. 145789)')
    },
  },
  async ({ resourceId }) => {
    const userStoryResponse = await tp.getUserStoryTestPlan<TP.TpResponseV2<Record<"linkedTestPlan", TP.TpResultItemV2>>>(resourceId)

    if (userStoryResponse instanceof Error) {
      return {
        content: [{
          type: 'text',
          text: `Failed to get test user story, JSON: ${JSON.stringify(userStoryResponse, null, 2)}`
        }],
      }
    }

    const items = userStoryResponse.items
    if (items.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No items in ${resourceId} user story response`,
        }],
      };
    }

    const testPlan = items[0].linkedTestPlan
    if (!testPlan) {
      return {
        content: [{
          type: 'text',
          text: `No linked test plan found for user story id: ${resourceId}`,
        }],
      };
    }

    const testCases = await tp.getTestPlanTestCases<TP.TpResponse<TP.TestCase>>(String(testPlan.id))
    if (testCases.Items.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No test cases found in test plan id: ${testPlan.id}`,
        }],
      };
    }

    const testCaseItems = testCases.Items
    if (!testCaseItems || testCaseItems.length === 0) {
      return {
        content: [{
          type: 'text',
          text: `No test case items found in test plan id: ${testPlan.id}`,
        }],
      };
    }

    const testCasesData = await Promise.all(testCaseItems.map(async (item) => {
      const testCaseSteps = await tp.getTestCaseSteps<TP.TpResponse<TP.TestStep>>(String(item.Id))
      return {
        testCaseId: item.Id,
        testCaseName: item.Name,
        testCaseDescription: item.Description,
        testCaseSteps: testCaseSteps.Items.map((step) => ({
          description: step.Description,
          result: step.Result,
          runOrder: step.RunOrder,
        }))
      }
    }))

    return {
      content: [{
        type: 'text',
        text: JSON.stringify(testCasesData)
      }],
    };
  }
)

server.registerTool(
  'write_test_cases',
  {
    title: 'Write test cases for a TP card (UserStory, Bug, or Feature)',
    description: `Fetches a TP card (UserStory, Bug, or Feature) content by ID.
      CRITICAL WORKFLOW — after receiving the card content, you MUST:
        1) Thoroughly analyze the card name and description to understand the feature or issue being tested
        2) Write detailed test cases covering: happy path, edge cases, boundary conditions, and error scenarios
        3) For each test case produce:
            - name: concise action-oriented title
            - description: HTML <div> with Preconditions and Test Type sections only (no steps here)
            - steps: ordered array of { description: "<step action>", result: "<expected result>" }
        4) Call "create_test_plan" tool passing: resourceId (the card id), resourceType, testPlanTitle (use the card name/title), NOTE: IF test plan already exists - skip this step and proceed to step 5.
        5) Call "add_test_cases_to_test_plan" tool passing: testPlanId (the test plan id), and the testCases array with name, description, and steps`,
    inputSchema: {
      resourceId: z.string()
        .min(5)
        .max(9)
        .describe('TP card ID (e.g. 145789)'),
      resourceType: z.enum(['UserStory', 'Bug', 'Feature'])
        .default('UserStory')
        .optional()
        .describe('Type of the TP card — UserStory, Bug, or Feature (default: UserStory)'),
    },
  },
  async ({ resourceId, resourceType = 'UserStory' }) => {
    let card: TP.UserStory | TP.Bug | TP.Feature | null = null

    if (resourceType === 'Bug') {
      card = await tp.getBug<TP.Bug>(resourceId)
    } else if (resourceType === 'Feature') {
      card = await tp.getFeature<TP.Feature>(resourceId)
    } else {
      card = await tp.getUserStory<TP.UserStory>(resourceId)
    }

    if (card instanceof Error) {
      return {
        content: [{
          type: 'text',
          text: `Failed to get ${resourceType} with id: ${resourceId}`
        }],
      }
    }

    let description = ''
    try {
      const dom = new JSDOM(`<html><body><div id="content">${card.Description}</div></body></html>`)
      description = htmlNodeToMarkdown(dom.window.document.getElementById('content')) || ''
    } catch (error) {
      console.error("Error parsing card description:", error)
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          id: card.Id,
          name: card.Name,
          resourceType,
          description,
          customFields: card.CustomFields,
        })
      }],
    }
  }
)

server.registerTool(
  'add_test_cases_to_test_plan',
  {
    title: 'Adds generated test cases to a test plan linked to a TP card (UserStory, Bug, or Feature).',
    description: `Adds generated test cases to a test plan linked to a TP card (UserStory, Bug, or Feature).`,
    inputSchema: {
      testPlanId: z.string()
        .min(5)
        .max(9)
        .describe('Test plan ID to add test cases to (e.g. 145789)'),
      testCases: z.array(z.object({
        name: z.string()
          .describe('Test case title (concise, action-oriented)'),
        description: z.string()
          .describe('Test case context formatted as HTML — include Preconditions and Test Type sections, but NOT test steps (those go in the steps field)'),
        steps: z.array(z.object({
          description: z.string()
            .describe('Step action text'),
          result: z.string()
            .describe('Expected result for this step'),
        }))
          .min(1)
          .describe('Ordered list of test steps with their expected results'),
      }))
        .min(1)
        .describe('Array of test cases to create in the test plan'),
    },
  },
  async ({ testPlanId, testCases }) => {
    const created: { id: number; name: string; stepsAdded: number; stepsFailed: number }[] = []
    const failed: string[] = []

    for (const tc of testCases) {
      const testCase = await tp.createTestCase<TP.TestCase>(tc.name, tc.description, String(testPlanId))
      if (testCase instanceof Error) {
        failed.push(tc.name)
        continue
      }

      let stepsAdded = 0
      let stepsFailed = 0
      for (const step of tc.steps) {
        const stepResult = await tp.addTestStep<TP.TestStep>(String(testCase.Id), step)
        if (stepResult instanceof Error) {
          stepsFailed++
        } else {
          stepsAdded++
        }
      }

      created.push({ id: testCase.Id, name: testCase.Name, stepsAdded, stepsFailed })
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ created, failed })
      }]
    }
  }
)

server.registerTool(
  'get_process_workflows',
  {
    title: 'Get process workflows',
    description: 'Get all Targetprocess process workflows',
    inputSchema: {
      processId: z.string()
        .describe('Process ID (e.g. 145636)'),
    },
  },
  async ({ processId }) => handleGetProcessWorkflows(tp, processId)
)

server.registerTool(
  'get_processes',
  {
    title: 'Get processes',
    description: 'Get all Targetprocess processes',
  },
  async () => handleGetProcesses(tp)
)

// States belong to a process and every project uses one process, so the state ids differ per project.
// Give the item (cardId) or its project (projectId) to get the states that apply there; processId or TP_PROCESS_ID also work.
const processSelectorSchema = {
  cardId: z.string()
    .trim()
    .regex(/^[1-9]\d*$/, 'Card ID must be a positive integer')
    .optional()
    .describe('ID of the card (user story, bug, task, ...) whose states you need. Its project decides the process. Preferred when you are about to change that card'),
  projectId: z.string()
    .trim()
    .regex(/^[1-9]\d*$/, 'Project ID must be a positive integer')
    .optional()
    .describe('Project ID; its process decides the states (use when creating a card in that project)'),
  processId: z.string()
    .trim()
    .regex(/^[1-9]\d*$/, 'Process ID must be a positive integer')
    .optional()
    .describe('Process ID (see get_processes). Overrides cardId and projectId. If none of the three is given, TP_PROCESS_ID is used when set'),
}

server.registerTool(
  'get_bug_workflows',
  {
    title: 'Get bug workflows',
    description: 'Get the Targetprocess bug workflow (states and ids) of one process. Pass cardId, projectId or processId; states differ per process',
    inputSchema: processSelectorSchema,
  },
  async ({ cardId, projectId, processId }) => handleGetBugWorkflows(tp, { cardId, projectId, processId }))

server.registerTool(
  'get_task_workflows',
  {
    title: 'Get task workflows',
    description: 'Get the Targetprocess task workflow (states and ids) of one process. Pass cardId, projectId or processId; states differ per process',
    inputSchema: processSelectorSchema,
  },
  async ({ cardId, projectId, processId }) => handleGetTaskWorkflows(tp, { cardId, projectId, processId }))

server.registerTool(
  'get_user_story_workflows',
  {
    title: 'Get User Story workflows',
    description: 'Get the Targetprocess user story workflow (states with sub-states, and ids) of one process. Pass cardId, projectId or processId; states differ per process',
    inputSchema: processSelectorSchema,
  },
  async ({ cardId, projectId, processId }) => handleGetUserStoryWorkflows(tp, { cardId, projectId, processId })
)

server.registerTool(
  'get_card_current_status',
  {
    title: 'Get card status',
    description: 'Get the EntityState, TeamState, and assigned teams for a TP card (UserStory, Bug, Feature or Request) by ID. Requests have no team data',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP card ID (e.g. 146055)'),
      resourceType: z.enum(['UserStory', 'Bug', 'Feature', 'Request'])
        .default('UserStory')
        .optional()
        .describe('Type of the TP card — UserStory, Bug, Feature or Request (default: UserStory)'),
    },
  },
  async ({ id, resourceType = 'UserStory' }) => handleGetCardCurrentStatus(tp, id, resourceType)
)

server.registerTool(
  'get_card_relations',
  {
    title: 'Get card relations',
    description: `Get all relations (Dependency, Blocker, Relation, Link, Duplicate) for a TP card (UserStory, Bug, Feature, etc.) by its ID.
      Each relation shows the related card and the direction:
      - "outbound" — this card is the Master (e.g. for Dependency, the related card depends on this card)
      - "inbound" — this card is the Slave (e.g. for Dependency, this card depends on the related card)`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('TP card ID (e.g. 145789)'),
    },
  },
  async ({ id }) => handleGetCardRelations(tp, id)
)

server.registerTool(
  'get_relation_types',
  {
    title: 'Get relation types',
    description: 'Get all relation types available in this Targetprocess instance (id + name). Use this to find the correct relationType name for "create_card_relation".',
  },
  async () => handleGetRelationTypes(tp)
)

server.registerTool(
  'create_card_relation',
  {
    title: 'Create a relation between two cards',
    description: `Create a relation between two TP cards (UserStory, Bug, Feature, etc.).
      The Master is the source of the relation and the Slave is the target — e.g. for a "Depends on" relation, the Slave depends on the Master (Master must be done first).
      NOTE: relationType is matched by name against this instance's relation types. If unsure of the exact name, call "get_relation_types" first. The handler resolves the name to its ID before creating the relation.`,
    inputSchema: {
      masterId: z.string()
        .min(5)
        .max(9)
        .describe('Master card ID — the source of the relation (e.g. 145789)'),
      slaveId: z.string()
        .min(5)
        .max(9)
        .describe('Slave card ID — the target of the relation (e.g. 145790)'),
      relationType: z.string()
        .optional()
        .describe('Relation type name as defined in this instance (e.g. "Depends on", "Relate to"). Resolve exact names via "get_relation_types". Defaults to "Depends on".'),
    },
  },
  async ({ masterId, slaveId, relationType }) => handleCreateCardRelation(tp, { masterId, slaveId, relationType })
)

server.registerTool(
  'delete_card_relation',
  {
    title: 'Delete a relation between two cards',
    description: `Delete (remove) a relation between two TP cards by the relation's own ID — not the card IDs.
      To find the relationId, call "get_card_relations" for one of the cards; each entry includes a "relationId" field.`,
    inputSchema: {
      relationId: z.string()
        .describe('The relation ID to delete (the "relationId" field from "get_card_relations", e.g. 20748)'),
    },
  },
  async ({ relationId }) => handleDeleteCardRelation(tp, relationId)
)

server.registerTool(
  'delete_card',
  {
    title: 'Delete a card (Bug, User Story, Feature, or Epic)',
    description: `Delete (remove) a Targetprocess card by its ID. Works on Bugs, User Stories, Features, and Epics.
      IF the type is uncertain, resolve it first via "search_tp_cards" or by fetching the card.`,
    inputSchema: {
      id: z.string()
        .describe('The card ID to delete (e.g. 148980)'),
      type: z.enum(["Bug", "UserStory", "Feature", "Epic"])
        .describe('The entity type of the card being deleted'),
    },
  },
  async ({ id, type }) => handleDeleteCard(tp, { id, type })
)

server.registerTool(
  'get_in_progress_tasks_and_bugs',
  {
    title: 'Get in-progress tasks and bugs for a user',
    description: 'Get all Tasks and Bugs currently in "In Progress" state assigned to a given user ID',
    inputSchema: {
      userId: z.string()
        .describe('Targetprocess user ID (e.g. 123)'),
    },
  },
  async ({ userId }) => handleGetInProgressTasksAndBugs(tp, userId)
);

server.registerTool(
  'create_task',
  {
    title: 'Create a new task',
    description: 'Create a new task linked to a user story.',
    inputSchema: {
      title: z.string()
        .describe('Task title'),
      userStoryId: z.string()
        .min(5)
        .max(9)
        .describe('User story ID to link the task to (e.g. 145789)'),
      description: z.string()
        .optional()
        .describe('Task description (optional)'),
    },
  },
  async ({ title, userStoryId, description }) =>
    handleCreateTask(tp, { title, userStoryId, description })
)

server.registerTool(
  'update_task',
  {
    title: 'Update a task',
    description: `Update an existing task's content with data provided from user input.
      NOTE: pass only the fields that user wants to update.
      CRITICAL WORKFLOW: IF the user specified a state by name (not ID), resolve it to an ID via "get_task_workflows" first and pass it as entityStateId.`,
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Task ID (e.g. 145789)'),
      title: z.string()
        .optional()
        .describe('Updated task title'),
      description: z.string()
        .optional()
        .describe('Updated task description (format as HTML)'),
      userStoryId: z.string()
        .min(5)
        .max(9)
        .optional()
        .describe('Optional User Story ID — moves the task to the specified user story'),
      entityStateId: z.string()
        .optional()
        .describe('Optional Entity State ID — if user gave a state name, resolve it via "get_task_workflows" first'),
      tags: z.string()
        .optional()
        .describe('Optional comma-separated tags to apply, e.g. "backend, api"'),
    },
  },
  async ({ id, title, description, userStoryId, entityStateId, tags }) =>
    handleUpdateTask(tp, { id, title, description, userStoryId, entityStateId, tags })
)

server.registerTool(
  'delete_task',
  {
    title: 'Delete a task',
    description: 'Delete (remove) a Targetprocess task by its ID.',
    inputSchema: {
      id: z.string()
        .describe('The task ID to delete (e.g. 148980)'),
    },
  },
  async ({ id }) => handleDeleteTask(tp, { id })
)

server.registerTool(
  'get_commit_message',
  {
    title: 'Get commit message for a task or bug',
    description: `Returns the formatted commit message string for a given task or bug ID.
Formats:
- Task on a user story: "F#<featureId> US#<userStoryId> T#<taskId> <title>"
- Bug on a user story: "F#<featureId> US#<userStoryId> B#<bugId> <title>"
- Standalone bug (no user story): "B#<bugId> <title>"`,
    inputSchema: {
      id: z.string()
        .describe('The task or bug ID (e.g. 145789)'),
      type: z.enum(['task', 'bug'])
        .describe('Whether the ID refers to a task or a bug'),
    },
  },
  async ({ id, type }) => handleGetCommitMessage(tp, id, type)
)

server.registerTool(
  'list_my_user_stories',
  {
    title: 'List my user stories',
    description: 'List User Stories assigned to me. Use this to get an overview of current work. Optionally filter by state.',
    inputSchema: {
      state: z.string()
        .optional()
        .describe('Filter by state name (e.g. "Open", "In Progress", "Done")'),
      take: z.number()
        .default(25)
        .optional()
        .describe('Number of results to return, default is 25'),
      skip: z.number()
        .default(0)
        .optional()
        .describe('Pagination offset, default is 0'),
    },
  },
  async ({ state, take, skip }) => handleListMyUserStories(tp, { state, take, skip })
)

server.registerTool(
  'list_my_bugs',
  {
    title: 'List my bugs',
    description: 'List Bugs assigned to me. Optionally filter by state.',
    inputSchema: {
      state: z.string()
        .optional()
        .describe('Filter by state name (e.g. "Open", "In Progress", "Fixed")'),
      take: z.number()
        .default(25)
        .optional()
        .describe('Number of results to return, default is 25'),
      skip: z.number()
        .default(0)
        .optional()
        .describe('Pagination offset, default is 0'),
    },
  },
  async ({ state, take, skip }) => handleListMyBugs(tp, { state, take, skip }))

server.registerTool(
  'log_time',
  {
    title: 'Log time on a Task, User Story, or Bug',
    description: 'Log time spent working on a Task, User Story, or Bug. Call this after completing a task or at the end of a work session.',
    inputSchema: {
      entityId: z.string()
        .min(1)
        .describe('ID of the Task, User Story, or Bug to log time against (e.g. 145789)'),
      entityType: z.enum(['Task', 'UserStory', 'Bug'])
        .describe('Type of the entity'),
      hours: z.number()
        .positive()
        .describe('Hours spent (can be decimal e.g. 1.5)'),
      description: z.string()
        .optional()
        .describe('What was done — brief summary of the work'),
      date: z.string()
        .optional()
        .describe('ISO date string, defaults to today (e.g. "2024-05-21")'),
    },
  },
  async ({ entityId, entityType, hours, description, date }) => handleLogTime(tp, { entityId, entityType, hours, description, date }))

server.registerTool(
  'get_my_time_logs',
  {
    title: 'Get my recent time log entries',
    description: 'Get recent time log entries submitted by me.',
    inputSchema: {
      take: z.number()
        .default(25)
        .optional()
        .describe('Number of entries to return, default is 25'),
    },
  },
  async ({ take }) => handleGetMyTimeLogs(tp, take)
)

const require = createRequire(import.meta.url);
const { version } = require("../package.json");

server.registerTool(
  'get_version',
  {
    title: 'Get server version',
    description: 'Returns the current version of the MCP server from package.json.',
    inputSchema: {},
  },
  async () => handleGetVersion(version)
)

server.registerTool(
  'get_test_plan_by_id',
  {
    title: 'Get test plan by ID',
    description: 'Get a Targetprocess Test Plan by its ID, including name, plain-text description, state, and linked card.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Test plan ID (e.g. 145789)'),
    },
  }, async ({ id }) => handleGetTestPlanById(tp, id));

server.registerTool(
  'get_test_plan_test_cases_by_id',
  {
    title: 'Get test plan test cases by ID',
    description: 'Get test cases belonging to a Targetprocess Test Plan by plan ID, including cases in nested child test plans/containers. Returns id, name, plain-text description, and containing test plan metadata (no steps).',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Test plan ID (e.g. 145789)'),
    },
  }, async ({ id }) => handleGetTestPlanTestCasesById(tp, id));

server.registerTool(
  'get_test_run_results',
  {
    title: 'Get test run results',
    description: 'Get the run results of a Targetprocess Test Plan: the totals of a test plan run (passed, failed, blocked, on hold, not run) and the status, comment, executor and run date of every test case in it, nested child runs included. Uses the most recently started run unless runId is given, and lists the plan\'s other runs. Says so when the plan has never been run.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Test plan ID (e.g. 145789)'),
      runId: z.string()
        .min(1)
        .max(9)
        .optional()
        .describe('Optional test plan run ID; defaults to the most recently started run of the plan'),
    },
  }, async ({ id, runId }) => handleGetTestRunResults(tp, { id, runId }));

server.registerTool(
  'get_test_plan_test_cases_with_steps_by_id',
  {
    title: 'Get test plan test cases with steps by ID',
    description: 'Get test cases belonging to a Targetprocess Test Plan by plan ID, including nested child test plans/containers and each test case steps.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Test plan ID (e.g. 145789)'),
    },
  },
  async ({ id }) => handleGetTestPlanTestCasesWithStepsById(tp, id)
);

server.registerTool(
  'get_test_case_by_id',
  {
    title: 'Get test case by ID',
    description: 'Get a single Targetprocess Test Case by its ID, including plain-text description and its steps.',
    inputSchema: {
      id: z.string()
        .min(5)
        .max(9)
        .describe('Test case ID (e.g. 145789)'),
    },
  },
  async ({ id }) => handleGetTestCaseById(tp, id));


server.registerTool('update_test_case_by_id', {
  title: 'Update test case by ID',
  description: 'Update a Targetprocess Test Case by its ID. Supports name and description only.',
  inputSchema: {
    id: z.string()
      .min(5)
      .max(9)
      .describe('Test case ID (e.g. 145789)'),
    name: z.string()
      .optional()
      .describe('Updated test case name'),
    description: z.string()
      .optional()
      .describe('Updated test case description (format as HTML or plain text)'),
  },
}, async ({ id, name, description }) => handleUpdateTestCaseById(tp, { id, name, description }));

server.registerTool('add_test_case_step_by_id', {
  title: 'Add test case step by test case ID',
  description: 'Add a new step to a Targetprocess Test Case. Despite tool name consistency, this takes testCaseId, not a step ID.',
  inputSchema: {
    testCaseId: z.string()
      .min(5)
      .max(9)
      .describe('Test case ID to append the step to (e.g. 145789)'),
    description: z.string()
      .describe('Step action text'),
    result: z.string()
      .describe('Expected result for this step'),
  },
}, async ({ testCaseId, description, result }) => handleAddTestCaseStepById(tp, { testCaseId, description, result }));


server.registerTool('update_test_case_step_by_id', {
  title: 'Update test case step by ID',
  description: 'Update a Targetprocess Test Step by its ID. Supports description and result only.',
  inputSchema: {
    id: z.string()
      .min(5)
      .max(9)
      .describe('Test step ID (e.g. 145789)'),
    description: z.string()
      .optional()
      .describe('Updated step action text'),
    result: z.string()
      .optional()
      .describe('Updated expected result for this step'),
  },
}, async ({ id, description, result }) => handleUpdateTestCaseStepById(tp, { id, description, result }));

server.registerTool('delete_test_case_step_by_id', {
  title: 'Delete test case step by ID',
  description: 'Delete a Targetprocess Test Step by its ID.',
  inputSchema: {
    id: z.string()
      .min(5)
      .max(9)
      .describe('Test step ID (e.g. 145789)'),
  },
}, async ({ id }) => handleDeleteTestCaseStepById(tp, id));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Weather MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
