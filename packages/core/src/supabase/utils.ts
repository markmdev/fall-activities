import type { TypedSupabaseClient } from './client'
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
 * Get activity by ID
 *
 * @param client - Supabase client
 * @param activityId - Activity ID
 * @returns Activity or null if not found
 */
export async function getActivity(
  client: TypedSupabaseClient,
  activityId: string
): Promise<Tables<'activities'> | null> {
  const { data, error } = await client
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .single()

  if (error) {
    console.error('[Supabase] Failed to fetch activity:', error)
    return null
  }

  return data
}

/**
 * Get primary source photo for a user
 *
 * @param client - Supabase client
 * @param userId - User ID
 * @returns Source photo URL or null if not found
 */
export async function getPrimarySourcePhoto(
  client: TypedSupabaseClient,
  userId: string
): Promise<string | null> {
  const { data, error } = await client
    .from('source_photos')
    .select('url')
    .eq('profile_id', userId)
    .eq('is_primary', true)
    .single()

  if (error) {
    console.error('[Supabase] Failed to fetch primary source photo:', error)
    return null
  }

  return data?.url || null
}

/**
 * Create a generation request record
 *
 * @param client - Supabase client
 * @param params - Generation request parameters
 * @returns Created generation request or null on error
 */
export async function createGenerationRequest(
  client: TypedSupabaseClient,
  params: {
    creatorId: string
    activityId: string
    status: 'pending' | 'processing' | 'completed' | 'failed'
    jobId?: string
  }
): Promise<Tables<'generated_images'> | null> {
  const { data, error } = await client
    .from('generated_images')
    .insert({
      creator_id: params.creatorId,
      activity_id: params.activityId,
      image_url: '', // Will be updated when generation completes
      prompt: '', // Will be updated when generation completes
      generation_type: 'manual',
      is_public: true,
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
 * Update generated image record with result
 *
 * @param client - Supabase client
 * @param imageId - Generated image ID
 * @param updates - Fields to update
 * @returns Updated image record or null on error
 */
export async function updateGeneratedImage(
  client: TypedSupabaseClient,
  imageId: string,
  updates: {
    imageUrl?: string
    prompt?: string
    status?: string
  }
): Promise<Tables<'generated_images'> | null> {
  const updateData: Partial<Tables<'generated_images'>> = {}

  if (updates.imageUrl) updateData.image_url = updates.imageUrl
  if (updates.prompt) updateData.prompt = updates.prompt

  const { data, error } = await client
    .from('generated_images')
    .update(updateData)
    .eq('id', imageId)
    .select()
    .single()

  if (error) {
    console.error('[Supabase] Failed to update generated image:', error)
    return null
  }

  return data
}

/**
 * Link participants to a generated image
 *
 * @param client - Supabase client
 * @param imageId - Generated image ID
 * @param participantIds - Array of participant user IDs
 * @returns Success boolean
 */
export async function linkImageParticipants(
  client: TypedSupabaseClient,
  imageId: string,
  participantIds: string[]
): Promise<boolean> {
  if (participantIds.length === 0) {
    return true
  }

  const participantRecords = participantIds.map((profileId) => ({
    image_id: imageId,
    profile_id: profileId,
  }))

  const { error } = await client
    .from('image_participants')
    .insert(participantRecords)

  if (error) {
    console.error('[Supabase] Failed to link image participants:', error)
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
 * @returns Public URL of uploaded image
 */
export async function uploadGeneratedImage(
  client: TypedSupabaseClient,
  imageBase64: string,
  fileName: string
): Promise<string> {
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

  return publicUrlData.publicUrl
}
