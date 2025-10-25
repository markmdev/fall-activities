import type { Tables } from '@fall-activities/types'

/**
 * Request body for POST /api/generate-image
 */
export interface GenerateImageRequest {
  activityId: string
  participantIds: string[] // Profile IDs to include in the image
  generationType: 'manual' | 'suggested'
  generationMethod?: 'single-stage' | 'two-stage' // Default: 'single-stage'
  sceneReferenceId?: number // Optional: Force specific scene (1-30), two-stage only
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
  // Two-stage generation metadata (only present for two-stage)
  sceneImageUrl?: string
  sceneLocation?: string
  sceneReferenceId?: number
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

export interface GeneratedImagesFilters {
  activityId?: string
  generationType?: 'manual' | 'suggested'
  search?: string
  sortBy?: 'created_at' | 'likes_count' | 'comments_count'
  sortOrder?: 'asc' | 'desc'
}

export interface GeneratedImageWithRelations {
  id: string
  image_url: string
  prompt: string
  generation_type: 'manual' | 'suggested'
  is_public: boolean
  created_at: string
  creator: {
    id: string
    username: string | null
    display_name: string | null
    avatar_url: string | null
  }
  activity: {
    id: string
    name: string
    emoji: string
  }
  likes_count: number
  comments_count: number
  participants: Array<{
    id: string
    username: string | null
    display_name: string | null
    avatar_url: string | null
  }>
  user_has_liked: boolean
}

/**
 * Standard error response format
 */
export interface ErrorResponse {
  error: string
  message: string
  details?: unknown
}
