import { Hono } from "hono"
import { verifyQStashSignature } from "../../middleware/qstash-verify.js"
import { createSupabaseClient } from "../../lib/supabase.js"
import { NanoBananaProvider } from "@fall-activities/core"
import { WorkerJobSchema, type ErrorResponse } from "../../schemas/generation.js"

/**
 * Worker endpoint for processing generation requests
 *
 * LAYER 3 - BACKGROUND WORKER
 *
 * Responsibilities:
 * - Verify QStash signature (security)
 * - Fetch generation_request and related data
 * - Download selfie and participant avatars from storage
 * - Convert images to base64
 * - Call NanoBananaProvider.generate() (Layer 1)
 * - Upload generated image to storage
 * - Create generation_assets record
 * - Update generation_request status to completed
 * - Handle errors and retry logic
 *
 * This is the orchestration layer that glues together:
 * - Database operations (fetch request, save assets)
 * - Storage operations (download/upload images)
 * - Business logic (NanoBananaProvider.generate())
 */

const app = new Hono()

/**
 * POST /worker/process-generation
 *
 * Process a queued generation request
 * - Called by QStash queue worker
 * - Signature verification required
 */
app.post("/", verifyQStashSignature, async (c) => {
  const supabase = createSupabaseClient()

  try {
    // Get validated request body from middleware
    const body = c.get("requestBody")

    // Validate payload
    const validation = WorkerJobSchema.safeParse(body)
    if (!validation.success) {
      console.error("Invalid worker job payload:", validation.error)
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid job payload",
      }
      return c.json(response, 400)
    }

    const { requestId } = validation.data

    console.log(`[Worker] Processing generation request: ${requestId}`)

    // Fetch generation request with related data
    const { data: request, error: requestError } = await supabase
      .from("generation_requests")
      .select(
        `
        id,
        creator_id,
        creator_selfie_id,
        theme_id,
        custom_prompt,
        status,
        theme:themes (
          id,
          name,
          slug,
          prompt_template
        ),
        selfie:selfies!creator_selfie_id (
          id,
          storage_path
        ),
        participants:generation_participants (
          profile_id,
          profile:profiles (
            id,
            avatar_url
          )
        )
      `
      )
      .eq("id", requestId)
      .single()

    if (requestError || !request) {
      console.error(`[Worker] Generation request not found: ${requestId}`)
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Generation request not found",
      }
      return c.json(response, 404)
    }

    // Validate required data is present
    if (!request.selfie) {
      throw new Error("Generation request missing selfie reference")
    }

    if (!request.theme) {
      throw new Error("Generation request missing theme reference")
    }

    // Skip if already processing or completed
    const currentStatus = request.status || "queued"
    if (["processing", "completed"].includes(currentStatus)) {
      console.log(
        `[Worker] Request ${requestId} already ${currentStatus}, skipping`
      )
      return c.json({ message: "Already processed" }, 200)
    }

    // Update status to processing
    const { data: updatedRequests, error: statusUpdateError } = await supabase
      .from("generation_requests")
      .update({ status: "processing" })
      .eq("id", requestId)
      .eq("status", "queued")
      .select("id")

    if (statusUpdateError) {
      throw new Error(
        `Failed to transition request to processing: ${statusUpdateError.message}`
      )
    }

    if (!updatedRequests || updatedRequests.length === 0) {
      console.log(
        `[Worker] Request ${requestId} no longer queued, skipping processing`
      )
      return c.json({ message: "Already processed" }, 200)
    }

    console.log(`[Worker] Updated request ${requestId} to processing`)

    // Download creator selfie from storage
    const { data: selfieBlob, error: selfieError} = await supabase.storage
      .from("selfies")
      .download(request.selfie.storage_path)

    if (selfieError || !selfieBlob) {
      throw new Error(`Failed to download selfie: ${selfieError?.message}`)
    }

    // Convert selfie to base64
    const selfieBuffer = await selfieBlob.arrayBuffer()
    const creatorPhotoBase64 = Buffer.from(selfieBuffer).toString("base64")

    console.log(`[Worker] Downloaded creator selfie`)

    // Download participant avatars
    const participantPhotosBase64: string[] = []

    for (const participant of request.participants) {
      if (!participant.profile.avatar_url) {
        console.warn(
          `[Worker] Participant ${participant.profile_id} has no avatar, skipping`
        )
        continue
      }

      try {
        // Extract storage path from avatar URL
        // Format: https://<project>.supabase.co/storage/v1/object/public/avatars/<path>
        const url = new URL(participant.profile.avatar_url)
        const pathParts = url.pathname.split("/")
        const bucketIndex = pathParts.indexOf("avatars")
        if (bucketIndex === -1) {
          console.warn(
            `[Worker] Invalid avatar URL format for participant ${participant.profile_id}`
          )
          continue
        }
        const avatarPath = pathParts.slice(bucketIndex + 1).join("/")

        // Download avatar
        const { data: avatarBlob, error: avatarError } = await supabase.storage
          .from("avatars")
          .download(avatarPath)

        if (avatarError || !avatarBlob) {
          console.warn(
            `[Worker] Failed to download avatar for participant ${participant.profile_id}`
          )
          continue
        }

        // Convert to base64
        const avatarBuffer = await avatarBlob.arrayBuffer()
        const avatarBase64 = Buffer.from(avatarBuffer).toString("base64")
        participantPhotosBase64.push(avatarBase64)

        console.log(
          `[Worker] Downloaded avatar for participant ${participant.profile_id}`
        )
      } catch (error) {
        console.error(
          `[Worker] Error processing avatar for participant ${participant.profile_id}:`,
          error
        )
        // Continue with remaining participants
      }
    }

    // Call NanoBananaProvider to generate image
    console.log(`[Worker] Calling NanoBananaProvider.generate()`)

    const provider = new NanoBananaProvider()
    const result = await provider.generate({
      themeName: request.theme.name,
      creatorPhotoBase64,
      participantPhotosBase64,
      customPrompt: request.custom_prompt ?? undefined,
    })

    console.log(
      `[Worker] Generation completed in ${result.metadata?.elapsedSeconds}s`
    )

    // Upload generated image to storage
    const imageBuffer = Buffer.from(result.imageBase64, "base64")
    const imagePath = `${request.creator_id}/${requestId}.png`

    const { error: uploadError } = await supabase.storage
      .from("generated-images")
      .upload(imagePath, imageBuffer, {
        contentType: "image/png",
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Failed to upload generated image: ${uploadError.message}`)
    }

    console.log(`[Worker] Uploaded generated image to ${imagePath}`)

    // Get public URL for the generated image
    const { data: publicUrlData } = supabase.storage
      .from("generated-images")
      .getPublicUrl(imagePath)

    // Create generation_assets record
    const { error: assetError } = await supabase
      .from("generation_assets")
      .insert({
        request_id: requestId,
        storage_path: imagePath,
        public_url: publicUrlData.publicUrl,
        visibility: "private",
        scene_snapshot: {
          prompt: result.prompt,
          modelId: result.modelId,
          metadata: result.metadata || {},
        } as unknown as ReturnType<typeof JSON.parse>,
      })

    if (assetError) {
      throw new Error(`Failed to create generation asset: ${assetError.message}`)
    }

    console.log(`[Worker] Created generation_assets record`)

    // Update generation_request to completed
    const { error: updateError } = await supabase
      .from("generation_requests")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", requestId)

    if (updateError) {
      throw new Error(`Failed to update request status: ${updateError.message}`)
    }

    console.log(`[Worker] Request ${requestId} completed successfully`)

    return c.json(
      {
        success: true,
        requestId,
        imageUrl: publicUrlData.publicUrl,
      },
      200
    )
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error(`[Worker] Generation failed:`, errorMessage)

    // Update request status to failed
    try {
      const body = c.get("requestBody") as { requestId?: string }
      const requestId = body?.requestId

      if (requestId) {
        await supabase
          .from("generation_requests")
          .update({
            status: "failed",
            failure_reason: errorMessage,
          })
          .eq("id", requestId)

        console.log(`[Worker] Marked request ${requestId} as failed`)
      }
    } catch (updateError) {
      console.error("[Worker] Failed to update request status:", updateError)
    }

    // Return 500 to trigger QStash retry
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "Generation processing failed",
    }
    return c.json(response, 500)
  }
})

export { app as processGenerationRouter }
