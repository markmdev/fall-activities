/**
 * Two-Stage Generation Orchestration Service
 *
 * Coordinates the complete two-stage image generation workflow:
 * Stage 1: Imagen generates photorealistic scene
 * Stage 2: Nano Banana composites users into the scene
 *
 * This produces more realistic, natural-looking images compared to single-stage generation.
 */

import { createServiceClient } from '@/lib/supabase/service'
import { generateScene } from './imagen.service'
import { generateImageWithScene } from './nano-banana.service'
import { urlToBase64 } from './storage.service'
import type { Tables } from '@/types/database.types'

/**
 * Options for two-stage image generation
 */
export interface TwoStageGenerationOptions {
  activityId: string
  participantIds: string[]
  creatorId: string
  generationType: 'manual' | 'suggested'
  sceneReferenceId?: number // Optional: force specific scene (1-30)
}

/**
 * Result from two-stage generation
 */
export interface TwoStageGenerationResult {
  imageId: string
  imageUrl: string
  sceneImageUrl: string
  sceneLocation: string
  sceneReferenceId: number
  prompt: string
  participants: Tables<'profiles'>[]
  activity: Tables<'activities'>
}

/**
 * Uploads a scene image to storage
 *
 * @param sceneBase64 - Base64-encoded scene image
 * @param sceneId - Reference scene ID (1-30)
 * @returns Public URL of uploaded scene
 */
async function uploadSceneToStorage(sceneBase64: string, sceneId: number): Promise<string> {
  const supabase = createServiceClient()

  // Convert base64 to buffer
  const buffer = Buffer.from(sceneBase64, 'base64')

  // Create unique filename with timestamp
  const timestamp = Date.now()
  const filePath = `scenes/scene-${sceneId}-${timestamp}.png`

  console.log(`📤 [Two-Stage] Uploading scene to storage: ${filePath}`)

  // Upload to Supabase Storage
  const { data, error } = await supabase.storage
    .from('generated-images')
    .upload(filePath, buffer, {
      contentType: 'image/png',
      cacheControl: '3600',
    })

  if (error) {
    throw new Error(`Failed to upload scene image: ${error.message}`)
  }

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('generated-images')
    .getPublicUrl(data.path)

  console.log(`✅ [Two-Stage] Scene uploaded: ${publicUrl}`)
  return publicUrl
}

/**
 * Uploads final composited image to storage
 *
 * @param imageBase64 - Base64-encoded final image
 * @param activityName - Activity name for filename
 * @returns Public URL of uploaded image
 */
async function uploadFinalImageToStorage(imageBase64: string, activityName: string): Promise<string> {
  const supabase = createServiceClient()

  // Convert base64 to buffer
  const buffer = Buffer.from(imageBase64, 'base64')

  // Create unique filename with timestamp
  const timestamp = Date.now()
  const activitySlug = activityName.toLowerCase().replace(/\s+/g, '-')
  const filePath = `final/${activitySlug}-${timestamp}.png`

  console.log(`📤 [Two-Stage] Uploading final image to storage: ${filePath}`)

  // Upload to Supabase Storage
  const { data, error } = await supabase.storage
    .from('generated-images')
    .upload(filePath, buffer, {
      contentType: 'image/png',
      cacheControl: '3600',
    })

  if (error) {
    throw new Error(`Failed to upload final image: ${error.message}`)
  }

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('generated-images')
    .getPublicUrl(data.path)

  console.log(`✅ [Two-Stage] Final image uploaded: ${publicUrl}`)
  return publicUrl
}

/**
 * Main two-stage generation orchestration function
 *
 * Coordinates:
 * 1. Scene generation (Imagen)
 * 2. Scene upload to storage
 * 3. User avatar fetching
 * 4. User compositing (Nano Banana)
 * 5. Final image upload
 * 6. Database record creation
 *
 * @param options - Generation options
 * @returns Complete generation result with all metadata
 */
export async function generateTwoStageImage(
  options: TwoStageGenerationOptions
): Promise<TwoStageGenerationResult> {
  console.log('🎬 [Two-Stage] Starting two-stage generation workflow...')
  const totalStartTime = Date.now()

  const supabase = createServiceClient()
  let sceneUrl: string | null = null

  try {
    const { activityId, participantIds, creatorId, generationType, sceneReferenceId } = options

    // ===== STAGE 1: GENERATE SCENE WITH IMAGEN =====
    console.log('🎬 [Stage 1] Generating scene with Imagen...')
    const stage1Start = Date.now()

    const sceneResult = await generateScene({
      specificSceneId: sceneReferenceId
    })

    const stage1Time = ((Date.now() - stage1Start) / 1000).toFixed(2)
    console.log(`✅ [Stage 1] Scene generated in ${stage1Time}s`)
    console.log(`📍 [Stage 1] Location: ${sceneResult.location}`)
    console.log(`🔖 [Stage 1] Reference Scene #${sceneResult.referenceId}`)

    // Upload scene to storage
    sceneUrl = await uploadSceneToStorage(sceneResult.sceneImageBase64, sceneResult.referenceId)

    // ===== FETCH ACTIVITY AND PARTICIPANTS =====
    console.log('🔍 [Two-Stage] Fetching activity and participant details...')

    // Fetch activity details
    const { data: activity, error: activityError } = await supabase
      .from('activities')
      .select('*')
      .eq('id', activityId)
      .single()

    if (activityError || !activity) {
      throw new Error(`Activity not found: ${activityError?.message}`)
    }

    // Fetch participant profiles
    const { data: participants, error: participantsError } = await supabase
      .from('profiles')
      .select('*')
      .in('id', participantIds)

    if (participantsError || !participants || participants.length === 0) {
      throw new Error(`Participants not found: ${participantsError?.message}`)
    }

    // Validate all participants have avatars
    const participantsWithAvatars = participants.filter((p) => p.avatar_url)

    if (participantsWithAvatars.length === 0) {
      throw new Error('All participants must have avatars uploaded. Please upload avatars first.')
    }

    if (participantsWithAvatars.length < participants.length) {
      console.warn(`⚠️ [Two-Stage] Only ${participantsWithAvatars.length} of ${participants.length} participants have avatars`)
    }

    // ===== FETCH USER AVATARS =====
    console.log(`🖼️  [Two-Stage] Fetching ${participantsWithAvatars.length} user avatars...`)

    const avatarUrls = participantsWithAvatars.map((p) => p.avatar_url!)
    const avatarBase64Array = await Promise.all(
      avatarUrls.map((url) => urlToBase64(url))
    )

    console.log(`✅ [Two-Stage] Fetched ${avatarBase64Array.length} avatars`)

    // ===== STAGE 2: COMPOSITE USERS WITH NANO BANANA =====
    console.log('🎬 [Stage 2] Compositing users into scene with Nano Banana...')
    const stage2Start = Date.now()

    const compositeResult = await generateImageWithScene({
      sceneImageBase64: sceneResult.sceneImageBase64,
      participantAvatarBase64: avatarBase64Array,
      activityName: activity.name,
      participantCount: participantsWithAvatars.length
    })

    const stage2Time = ((Date.now() - stage2Start) / 1000).toFixed(2)
    console.log(`✅ [Stage 2] User compositing completed in ${stage2Time}s`)

    // Upload final composited image to storage
    const finalImageUrl = await uploadFinalImageToStorage(compositeResult.imageBase64, activity.name)

    // ===== SAVE TO DATABASE =====
    console.log('💾 [Two-Stage] Saving to database...')

    const { data: generatedImage, error: insertError } = await supabase
      .from('generated_images')
      .insert({
        creator_id: creatorId,
        activity_id: activityId,
        image_url: finalImageUrl,
        scene_image_url: sceneUrl,
        scene_reference_id: sceneResult.referenceId,
        scene_location: sceneResult.location,
        scene_description: sceneResult.sceneDescription,
        prompt: compositeResult.prompt,
        generation_type: generationType,
        generation_method: 'two-stage',
        is_public: true,
      })
      .select()
      .single()

    if (insertError || !generatedImage) {
      throw new Error(`Failed to save generated image: ${insertError?.message}`)
    }

    // Insert image participants
    const participantRecords = participantIds.map((profileId) => ({
      image_id: generatedImage.id,
      profile_id: profileId,
    }))

    const { error: participantsInsertError } = await supabase
      .from('image_participants')
      .insert(participantRecords)

    if (participantsInsertError) {
      console.error('⚠️ [Two-Stage] Failed to insert image participants:', participantsInsertError)
    }

    // ===== COMPLETE =====
    const totalTime = ((Date.now() - totalStartTime) / 1000).toFixed(2)
    console.log(`🎉 [Two-Stage] Generation complete!`)
    console.log(`⏱️  [Two-Stage] Total time: ${totalTime}s (Stage 1: ${stage1Time}s, Stage 2: ${stage2Time}s)`)

    return {
      imageId: generatedImage.id,
      imageUrl: finalImageUrl,
      sceneImageUrl: sceneUrl,
      sceneLocation: sceneResult.location,
      sceneReferenceId: sceneResult.referenceId,
      prompt: compositeResult.prompt,
      participants: participantsWithAvatars,
      activity,
    }
  } catch (error) {
    console.error('❌ [Two-Stage] Generation failed:', error)

    // Cleanup: Try to delete scene image if it was uploaded
    if (sceneUrl) {
      try {
        const supabase = createServiceClient()
        const pathMatch = sceneUrl.match(/\/generated-images\/(.+)$/)
        if (pathMatch) {
          await supabase.storage.from('generated-images').remove([pathMatch[1]])
          console.log(`🗑️  [Two-Stage] Cleaned up scene image: ${pathMatch[1]}`)
        }
      } catch (cleanupError) {
        console.error('⚠️ [Two-Stage] Failed to cleanup scene image:', cleanupError)
      }
    }

    throw new Error(`Two-stage generation failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}
