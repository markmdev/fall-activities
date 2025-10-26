import type { TypedSupabaseClient } from './client.js'
import type { Tables } from '@fall-activities/types'

/**
 * Get user profile by ID
 *
 * @param client - Supabase client
 * @param userId - User ID
 * @returns User profile or null if not found
 */
export async function getProfile(
  client: TypedSupabaseClient,
  userId: string
): Promise<Tables<'profiles'> | null> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) {
    console.error('[Supabase] Failed to fetch profile:', error)
    return null
  }

  return data
}

/**
 * Get multiple profiles by IDs
 *
 * @param client - Supabase client
 * @param userIds - Array of user IDs
 * @returns Array of user profiles
 */
export async function getProfiles(
  client: TypedSupabaseClient,
  userIds: string[]
): Promise<Tables<'profiles'>[]> {
  if (userIds.length === 0) {
    return []
  }

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .in('id', userIds)

  if (error) {
    console.error('[Supabase] Failed to fetch profiles:', error)
    return []
  }

  return data || []
}

/**
 * Get primary profile photo for a user
 *
 * @param client - Supabase client
 * @param userId - User ID
 * @returns Profile photo storage path or null if not found
 */
export async function getPrimarySourcePhoto(
  client: TypedSupabaseClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await client
    .from('profile_photos')
    .select('storage_path')
    .eq('profile_id', userId)
    .eq('is_primary', true)
    .eq('status', 'active')
    .single()

  if (error) {
    console.error('[Supabase] Failed to fetch primary profile photo:', error)
    return null
  }

  return data?.storage_path || null
}

/**
 * Create a generation request record (async job tracking)
 *
 * @param client - Supabase client
 * @param params - Generation request parameters
 * @returns Created generation request or null on error
 */
export async function createGenerationRequest(
  client: TypedSupabaseClient,
  params: {
    creatorId: string
    primaryPhotoId?: string
    customPrompt?: string
    modelVariantId?: string
  }
): Promise<Tables<'generation_requests'> | null> {
  const { data, error } = await client
    .from('generation_requests')
    .insert({
      creator_id: params.creatorId,
      primary_photo_id: params.primaryPhotoId || null,
      custom_prompt: params.customPrompt || null,
      model_variant_id: params.modelVariantId || null,
      status: 'queued',
      requested_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to create generation request:', error)
    return null
  }

  return data
}

/**
 * Create a generation asset (output artifact)
 *
 * @param client - Supabase client
 * @param params - Generation asset parameters
 * @returns Created generation asset or null on error
 */
export async function createGenerationAsset(
  client: TypedSupabaseClient,
  params: {
    requestId: string
    storagePath: string
    publicUrl: string
    sceneSnapshot?: Record<string, unknown> | null
    visibility?: 'private' | 'shared'
  }
): Promise<Tables<'generation_assets'> | null> {
  const { data, error } = await client
    .from('generation_assets')
    .insert({
      request_id: params.requestId,
      storage_path: params.storagePath,
      public_url: params.publicUrl,
      scene_snapshot: params.sceneSnapshot ? JSON.parse(JSON.stringify(params.sceneSnapshot)) : null,
      visibility: params.visibility || 'private',
    })
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to create generation asset:', error)
    return null
  }

  return data
}

/**
 * Update generation request status
 *
 * @param client - Supabase client
 * @param requestId - Generation request ID
 * @param status - New status
 * @param failureReason - Optional failure reason
 * @returns Updated request record or null on error
 */
export async function updateGenerationRequestStatus(
  client: TypedSupabaseClient,
  requestId: string,
  status: 'queued' | 'processing' | 'failed' | 'completed',
  failureReason?: string
): Promise<Tables<'generation_requests'> | null> {
  const updates: Partial<Tables<'generation_requests'>> = {
    status,
  }

  if (status === 'completed' || status === 'failed') {
    updates.completed_at = new Date().toISOString()
  }

  if (failureReason) {
    updates.failure_reason = failureReason
  }

  const { data, error } = await client
    .from('generation_requests')
    .update(updates)
    .eq('id', requestId)
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to update generation request:', error)
    return null
  }

  return data
}

/**
 * Link participants to a generation request
 *
 * @param client - Supabase client
 * @param requestId - Generation request ID
 * @param participantIds - Array of participant user IDs
 * @param ownerId - Owner user ID (to distinguish owner from friends)
 * @returns Success boolean
 */
export async function linkGenerationParticipants(
  client: TypedSupabaseClient,
  requestId: string,
  participantIds: string[],
  ownerId: string
): Promise<boolean> {
  if (participantIds.length === 0) {
    return true
  }

  const participantRecords = participantIds.map((profileId) => ({
    request_id: requestId,
    profile_id: profileId,
    role: profileId === ownerId ? ('owner' as const) : ('friend' as const),
  }))

  const { error } = await client
    .from('generation_participants')
    .insert(participantRecords)

  if (error) {
    console.error('[Supabase] Failed to link generation participants:', error)
    return false
  }

  return true
}

/**
 * Convert image URL to base64 string
 *
 * @param url - Image URL
 * @returns Base64 encoded image
 */
export async function urlToBase64(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch image from URL: ${url}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  return buffer.toString('base64')
}

/**
 * Upload generated image to Supabase Storage
 *
 * @param client - Supabase client
 * @param imageBase64 - Base64 encoded image
 * @param fileName - File name (without extension)
 * @returns Object containing public URL and storage path of uploaded image
 */
export async function uploadGeneratedImage(
  client: TypedSupabaseClient,
  imageBase64: string,
  fileName: string
): Promise<{ publicUrl: string; storagePath: string }> {
  // Convert base64 to buffer
  const buffer = Buffer.from(imageBase64, 'base64')

  // Generate unique filename with timestamp
  const timestamp = Date.now()
  const uniqueFileName = `${fileName}-${timestamp}.png`
  const filePath = `generated/${uniqueFileName}`

  // Upload to Supabase Storage
  const { data, error } = await client.storage
    .from('images')
    .upload(filePath, buffer, {
      contentType: 'image/png',
      upsert: false,
    })

  if (error) {
    throw new Error(`Failed to upload image to storage: ${error.message}`)
  }

  // Get public URL
  const { data: publicUrlData } = client.storage
    .from('images')
    .getPublicUrl(data.path)

  return {
    publicUrl: publicUrlData.publicUrl,
    storagePath: data.path,
  }
}
