import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { createFailure, createSuccess } from './tp_error.js'
import { validateFeatureIfGiven, withFeatureReminder } from './feature_check.js'

export async function handleCreateUserStory(
  tp: TpClient,
  params: {
    title: string
    description?: string
    featureId?: string
    releaseId?: string
    projectId?: string
    teamId?: string
    tags?: string
    teamIterationId?: string
  },
) {
  const featureError = await validateFeatureIfGiven(tp, params.featureId)
  if (featureError) return featureError

  const result = await tp.createUserStory<TP.UserStory>(params)

  if (!result.ok) return createFailure('user story', params.title, result)

  return withFeatureReminder(params.featureId, createSuccess('user story', result.data, result.recovered))
}
