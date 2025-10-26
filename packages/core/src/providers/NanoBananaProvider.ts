import { GoogleGenAI } from '@google/genai'
import type { Tables } from '@fall-activities/types'
import type { ImageGenerationProvider } from './ImageGenerationProvider.js'
import type {
  SingleGenerationParams,
  CompositeGenerationParams,
  GenerationJob,
  GenerationStatus,
  JobStatusType,
} from '../jobs/types.js'
import { JobStatus } from '../jobs/types.js'
import {
  createServiceClient,
  getProfiles,
  getPrimarySourcePhoto,
  createGenerationRequest,
  createGenerationAsset,
  updateGenerationRequestStatus,
  linkGenerationParticipants,
  urlToBase64,
  uploadGeneratedImage,
} from '../supabase/index.js'

/**
 * NanoBananaProvider implements ImageGenerationProvider using Google's Gemini
 * Nano Banana (gemini-2.5-flash-image) model for image generation.
 *
 * This provider supports both:
 * - Single-stage generation: Direct compositing of user photos into generated scenes
 * - Two-stage generation: Compositing users into pre-generated scene images
 */
export class NanoBananaProvider implements ImageGenerationProvider {
  readonly name = 'nano-banana'

  private client: GoogleGenAI
  private jobStore: Map<string, GenerationStatus> = new Map()

  constructor(apiKey?: string) {
    const key = apiKey || process.env.GOOGLE_GENAI_API_KEY

    if (!key) {
      throw new Error(
        'Missing Google GenAI API key. Set GOOGLE_GENAI_API_KEY environment variable.'
      )
    }

    this.client = new GoogleGenAI({ apiKey: key })
  }

  /**
   * Generate a single image with participants doing an activity
   */
  async generateSingle(params: SingleGenerationParams): Promise<GenerationJob> {
    const jobId = this.generateJobId()
    const startTime = Date.now()
    const supabase = createServiceClient()
    let generationRequest: Tables<'generation_requests'> | null = null

    console.log(`[${this.name}] Starting single-stage generation:`, {
      jobId,
      activityId: params.activityId,
      participantCount: params.participantIds.length,
    })

    // Initialize job status
    this.updateJobStatus(jobId, JobStatus.PROCESSING)

    try {

      // Fetch participant profiles
      const participants = await getProfiles(supabase, params.participantIds)
      if (participants.length === 0) {
        throw new Error('No participants found')
      }

      // Fetch creator's primary source photo storage path
      const creatorPhotoPath = await getPrimarySourcePhoto(
        supabase,
        params.creatorId
      )
      if (!creatorPhotoPath) {
        throw new Error(
          'No source photo found. Please capture a photo using your camera.'
        )
      }

      // Generate signed URL for creator's photo
      // TODO: Use @fall-activities/storage service once TASK-014 merges
      const creatorUrlResponse = await supabase.storage
        .from('profile-photos')
        .createSignedUrl(creatorPhotoPath, 3600)

      if (!creatorUrlResponse.data?.signedUrl) {
        throw new Error('Failed to generate signed URL for creator photo')
      }

      const creatorUrlData = creatorUrlResponse.data

      // Build photo URLs: creator uses fresh selfie, friends use avatars
      const chosenSourceUrls: string[] = []
      for (const p of participants) {
        if (p.id === params.creatorId) {
          chosenSourceUrls.push(creatorUrlData.signedUrl)
        } else if (p.avatar_url) {
          chosenSourceUrls.push(p.avatar_url)
        }
      }

      if (chosenSourceUrls.length === 0) {
        throw new Error('No photos available for generation')
      }

      // Convert URLs to base64
      const base64Photos = await Promise.all(
        chosenSourceUrls.map((url) => urlToBase64(url))
      )

      // Build prompt (use activityName from params or default)
      const activityName = params.activityName || 'enjoying a fall activity'
      const participantNames = participants.map((p) => p.display_name).join(', ')
      const peopleCount = participants.length
      const peopleWord = peopleCount === 1 ? 'person' : `${peopleCount} friends`

      const prompt = `Create a photorealistic image of ${peopleWord} ${activityName}. ${
        peopleCount > 1 ? 'Ensure all faces are clearly visible and recognizable. ' : ''
      }The scene should have a cozy fall atmosphere with warm lighting. Make it look natural and authentic. Square composition (1:1 aspect ratio).`

      // Prepare content parts for Gemini
      const contentParts = [
        ...base64Photos.map((base64) => ({
          inlineData: {
            mimeType: 'image/png' as const,
            data: base64,
          },
        })),
        { text: prompt },
      ]

      // Generate image with Gemini
      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: contentParts,
        config: {
          imageConfig: {
            aspectRatio: '4:3',
          },
        },
      })

      // Extract generated image
      let generatedImageBase64: string | null = null

      if (
        response.candidates?.[0]?.content?.parts
      ) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData?.data) {
            generatedImageBase64 = part.inlineData.data
            break
          }
        }
      }

      if (!generatedImageBase64) {
        throw new Error('No image generated by Gemini API')
      }

      // Upload to storage
      const fileName = `${activityName.toLowerCase().replace(/\s+/g, '-')}-${participantNames
        .toLowerCase()
        .replace(/\s+/g, '-')}`
      const uploadResult = await uploadGeneratedImage(
        supabase,
        generatedImageBase64,
        fileName
      )

      // Create generation request record
      generationRequest = await createGenerationRequest(supabase, {
        creatorId: params.creatorId,
        customPrompt: prompt,
      })

      if (!generationRequest) {
        throw new Error('Failed to create generation request record')
      }

      // Create generation asset record
      const asset = await createGenerationAsset(supabase, {
        requestId: generationRequest.id,
        storagePath: uploadResult.storagePath,
        publicUrl: uploadResult.publicUrl,
        sceneSnapshot: {
          activityName,
          participantNames,
          modelId: 'gemini-2.5-flash-image',
        },
        visibility: 'shared',
      })

      if (!asset) {
        throw new Error('Failed to create generation asset record')
      }

      // Update request status to completed
      await updateGenerationRequestStatus(
        supabase,
        generationRequest.id,
        'completed'
      )

      // Link participants
      await linkGenerationParticipants(
        supabase,
        generationRequest.id,
        params.participantIds,
        params.creatorId
      )

      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)
      console.log(`[${this.name}] Single-stage generation completed in ${elapsedTime}s`)

      this.updateJobStatus(jobId, JobStatus.COMPLETED, uploadResult.publicUrl)

      return {
        jobId,
        status: JobStatus.COMPLETED,
        imageUrl: uploadResult.publicUrl,
        metadata: {
          prompt,
          modelId: 'gemini-2.5-flash-image',
          generatedAt: new Date().toISOString(),
        },
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error)

      console.error(`[${this.name}] Single-stage generation failed:`, errorMessage)

      this.updateJobStatus(jobId, JobStatus.FAILED, undefined, errorMessage)

      // Update database record if it was created
      if (generationRequest?.id) {
        await updateGenerationRequestStatus(
          supabase,
          generationRequest.id,
          'failed',
          errorMessage
        )
      }

      return {
        jobId,
        status: JobStatus.FAILED,
        error: errorMessage,
      }
    }
  }

  /**
   * Generate composite image from pre-generated scene and user avatars
   */
  async generateComposite(
    params: CompositeGenerationParams
  ): Promise<GenerationJob> {
    const jobId = this.generateJobId()
    const startTime = Date.now()
    const supabase = createServiceClient()
    let generationRequest: Tables<'generation_requests'> | null = null

    console.log(`[${this.name}] Starting composite generation:`, {
      jobId,
      activityName: params.activityName,
      participantCount: params.participantCount,
    })

    this.updateJobStatus(jobId, JobStatus.PROCESSING)

    try {

      // Load multi-user insertion prompt (TODO: make this configurable)
      const multiUserPrompt = `Composite these people into the scene naturally. Preserve their facial features and ensure they look like they're actually in the environment. The lighting should match the scene. Make it photorealistic.`

      // Prepare content parts: scene + avatars + prompt
      const contentParts = [
        {
          inlineData: {
            mimeType: 'image/png' as const,
            data: params.sceneImageBase64,
          },
        },
        ...params.participantAvatarBase64.map((base64) => ({
          inlineData: {
            mimeType: 'image/png' as const,
            data: base64,
          },
        })),
        { text: multiUserPrompt },
      ]

      // Generate composite with Gemini
      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: contentParts,
        config: {
          imageConfig: {
            aspectRatio: '4:3',
          },
        },
      })

      // Extract generated image
      let generatedImageBase64: string | null = null

      if (
        response.candidates?.[0]?.content?.parts
      ) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData?.data) {
            generatedImageBase64 = part.inlineData.data
            break
          }
        }
      }

      if (!generatedImageBase64) {
        throw new Error('No image generated by Nano Banana (Gemini) API')
      }

      // Upload to storage
      const fileName = `composite-${params.activityName.toLowerCase().replace(/\s+/g, '-')}`
      const uploadResult = await uploadGeneratedImage(
        supabase,
        generatedImageBase64,
        fileName
      )

      // Create generation request record
      generationRequest = await createGenerationRequest(supabase, {
        creatorId: params.creatorId,
        customPrompt: multiUserPrompt,
      })

      if (!generationRequest) {
        throw new Error('Failed to create generation request record')
      }

      // Create generation asset record
      const asset = await createGenerationAsset(supabase, {
        requestId: generationRequest.id,
        storagePath: uploadResult.storagePath,
        publicUrl: uploadResult.publicUrl,
        sceneSnapshot: {
          activityName: params.activityName,
          participantCount: params.participantCount,
          modelId: 'gemini-2.5-flash-image',
          compositeType: 'multi-user',
        },
        visibility: 'shared',
      })

      if (!asset) {
        throw new Error('Failed to create generation asset record')
      }

      // Update request status to completed
      await updateGenerationRequestStatus(
        supabase,
        generationRequest.id,
        'completed'
      )

      // Link participants
      await linkGenerationParticipants(
        supabase,
        generationRequest.id,
        params.participantIds,
        params.creatorId
      )

      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)
      console.log(`[${this.name}] Composite generation completed in ${elapsedTime}s`)

      this.updateJobStatus(jobId, JobStatus.COMPLETED, uploadResult.publicUrl)

      return {
        jobId,
        status: JobStatus.COMPLETED,
        imageUrl: uploadResult.publicUrl,
        metadata: {
          prompt: multiUserPrompt,
          modelId: 'gemini-2.5-flash-image',
          generatedAt: new Date().toISOString(),
        },
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error)

      console.error(`[${this.name}] Composite generation failed:`, errorMessage)

      this.updateJobStatus(jobId, JobStatus.FAILED, undefined, errorMessage)

      // Update database record if it was created
      if (generationRequest?.id) {
        await updateGenerationRequestStatus(
          supabase,
          generationRequest.id,
          'failed',
          errorMessage
        )
      }

      return {
        jobId,
        status: JobStatus.FAILED,
        error: errorMessage,
      }
    }
  }

  /**
   * Get the current status of a generation job
   */
  async getStatus(jobId: string): Promise<GenerationStatus> {
    const status = this.jobStore.get(jobId)

    if (!status) {
      // Return not found status
      return {
        jobId,
        status: JobStatus.FAILED,
        error: 'Job not found',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    }

    return status
  }

  /**
   * Generate unique job ID
   */
  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Update job status in memory store
   */
  private updateJobStatus(
    jobId: string,
    status: JobStatusType,
    imageUrl?: string,
    error?: string
  ): void {
    const now = new Date().toISOString()
    const existing = this.jobStore.get(jobId)

    const statusRecord: GenerationStatus = {
      jobId,
      status,
      imageUrl,
      error,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    }

    this.jobStore.set(jobId, statusRecord)
  }
}
