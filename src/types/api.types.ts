import type { Tables } from './database.types'

/**
 * Request body for POST /api/generate-image
 */
export interface GenerateImageRequest {
  activityId: string
  participantIds: string[] // Profile IDs to include in the image
  generationType: 'manual' | 'suggested'
}

/**
 * Response from POST /api/generate-image
 */
export interface GenerateImageResponse {
  imageId: string
  imageUrl: string
  prompt: string
  participants: Participant[]
  activity: Activity
}

/**
 * Simplified participant info for responses
 */
export interface Participant {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
}

/**
 * Simplified activity info for responses
 */
export interface Activity {
  id: string
  name: string
  emoji: string
  description?: string
}

/**
 * Response from GET /api/activities
 */
export interface ActivitiesResponse {
  activities: Tables<'activities'>[]
}

/**
 * Standard error response format
 */
export interface ErrorResponse {
  error: string
  message: string
  details?: unknown
}
