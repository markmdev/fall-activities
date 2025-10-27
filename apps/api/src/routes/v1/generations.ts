import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../middleware/auth.js"
import { createSupabaseClient } from "../../lib/supabase.js"
import { publishGenerationJob } from "../../lib/qstash.js"
import {
  CreateGenerationSchema,
  GenerationIdSchema,
  ListGenerationsSchema,
  type CreateGenerationResponse,
  type GenerationStatusResponse,
  type ListGenerationsResponse,
  type ErrorResponse,
} from "../../schemas/generation.js"

/**
 * Generation API routes
 *
 * LAYER 2 - API ORCHESTRATION
 *
 * Responsibilities:
 * - Accept generation requests
 * - Validate inputs (auth, theme existence, friend relationships)
 * - Create generation_request records (status=queued)
 * - Upload selfie to storage
 * - Enqueue background job via QStash
 * - Return 202 Accepted with jobId
 * - Provide status polling endpoints
 *
 * NOT responsible for:
 * - Calling NanoBananaProvider (worker does this)
 * - Processing images or calling AI models
 * - Uploading generated images (worker does this)
 */

const app = new OpenAPIHono()

/**
 * POST /v1/generations
 *
 * Create a new generation request
 * - Accepts multipart/form-data with selfie image
 * - Validates theme and participants
 * - Creates generation_request record
 * - Enqueues QStash job
 * - Returns 202 Accepted
 */
app.post("/", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    // Parse multipart/form-data
    const formData = await c.req.formData()
    const selfieFile = formData.get("selfie") as File | null
    const themeId = formData.get("themeId") as string | null
    const participantIdsRaw = formData.get("participantIds") as string | null
    const customPrompt = formData.get("customPrompt") as string | null

    // Validate required fields
    if (!selfieFile) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Missing required field: selfie",
      }
      return c.json(response, 400)
    }

    if (!themeId) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Missing required field: themeId",
      }
      return c.json(response, 400)
    }

    // Parse participantIds
    let participantIds: string[] = []
    if (participantIdsRaw) {
      try {
        participantIds = JSON.parse(participantIdsRaw)
        if (!Array.isArray(participantIds)) {
          throw new Error("participantIds must be an array")
        }
      } catch {
        const response: ErrorResponse = {
          error: "ValidationError",
          message: "Invalid participantIds format (must be JSON array)",
        }
        return c.json(response, 400)
      }
    }

    // Validate with Zod schema
    const validation = CreateGenerationSchema.safeParse({
      themeId,
      participantIds,
      customPrompt: customPrompt || undefined,
    })

    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid request data",
        details: validation.error.flatten(),
      }
      return c.json(response, 400)
    }

    const validatedData = validation.data

    // Validate selfie image
    if (selfieFile.size > 10 * 1024 * 1024) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Image size must be 10MB or less",
      }
      return c.json(response, 400)
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(selfieFile.type)
    ) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Image must be JPEG, PNG, or WebP format",
      }
      return c.json(response, 400)
    }

    // Verify theme exists and is active
    const { data: theme, error: themeError } = await supabase
      .from("themes")
      .select("id, name, slug, prompt_template")
      .eq("id", validatedData.themeId)
      .eq("is_active", true)
      .single()

    if (themeError || !theme) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Theme not found or inactive",
      }
      return c.json(response, 404)
    }

    // Verify participants exist and are friends with creator
    if (validatedData.participantIds.length > 0) {
      // Check all participants exist
      const { data: participants, error: participantsError } = await supabase
        .from("profiles")
        .select("id")
        .in("id", validatedData.participantIds)

      if (
        participantsError ||
        !participants ||
        participants.length !== validatedData.participantIds.length
      ) {
        const response: ErrorResponse = {
          error: "NotFound",
          message: "One or more participant profiles not found",
        }
        return c.json(response, 404)
      }

      // Verify friendship with each participant
      for (const participantId of validatedData.participantIds) {
        const { data: friendship, error: friendshipError } = await supabase
          .from("friend_edges")
          .select("id")
          .eq("owner_id", auth.userId)
          .eq("friend_id", participantId)
          .eq("status", "accepted")
          .single()

        if (friendshipError || !friendship) {
          const response: ErrorResponse = {
            error: "Forbidden",
            message: `Participant ${participantId} is not an accepted friend`,
          }
          return c.json(response, 403)
        }
      }
    }

    // Upload selfie to storage
    const selfieBuffer = await selfieFile.arrayBuffer()
    const selfieExtension = selfieFile.name.split(".").pop() || "jpg"
    const selfieFilename = `${auth.userId}/${Date.now()}.${selfieExtension}`

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("selfies")
      .upload(selfieFilename, selfieBuffer, {
        contentType: selfieFile.type,
        upsert: false,
      })

    if (uploadError) {
      console.error("Failed to upload selfie:", uploadError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to upload selfie image",
      }
      return c.json(response, 500)
    }

    // Create selfie record
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30) // 30 days from now

    const { data: selfieRecord, error: selfieError } = await supabase
      .from("selfies")
      .insert({
        profile_id: auth.userId,
        storage_path: uploadData.path,
        status: "active",
        expires_at: expiresAt.toISOString(),
      })
      .select("id")
      .single()

    if (selfieError || !selfieRecord) {
      console.error("Failed to create selfie record:", selfieError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to create selfie record",
      }
      return c.json(response, 500)
    }

    // Create generation_request record
    const { data: generationRequest, error: requestError } = await supabase
      .from("generation_requests")
      .insert({
        creator_id: auth.userId,
        creator_selfie_id: selfieRecord.id,
        theme_id: validatedData.themeId,
        custom_prompt: validatedData.customPrompt || null,
        status: "queued",
      })
      .select("id")
      .single()

    if (requestError || !generationRequest) {
      console.error("Failed to create generation request:", requestError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to create generation request",
      }
      return c.json(response, 500)
    }

    // Link participants
    if (validatedData.participantIds.length > 0) {
      const participantRecords = validatedData.participantIds.map(
        (participantId) => ({
          request_id: generationRequest.id,
          profile_id: participantId,
          role: "friend" as const,
        })
      )

      const { error: participantsError } = await supabase
        .from("generation_participants")
        .insert(participantRecords)

      if (participantsError) {
        console.error("Failed to link participants:", participantsError)
        // Non-fatal - generation can proceed without participants linked
      }
    }

    // Enqueue QStash job
    try {
      await publishGenerationJob(generationRequest.id)
    } catch (error) {
      console.error("Failed to publish QStash job:", error)
      // Update request status to failed
      await supabase
        .from("generation_requests")
        .update({
          status: "failed",
          failure_reason: "Failed to enqueue background job",
        })
        .eq("id", generationRequest.id)

      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to enqueue generation job",
      }
      return c.json(response, 500)
    }

    // Return 202 Accepted
    const response: CreateGenerationResponse = {
      jobId: generationRequest.id,
      status: "queued",
      statusUrl: `/v1/generations/${generationRequest.id}`,
    }

    return c.json(response, 202)
  } catch (error) {
    console.error("Unexpected error in POST /v1/generations:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

/**
 * GET /v1/generations/:id
 *
 * Get status and details of a specific generation request
 */
app.get("/:id", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    const { id } = c.req.param()

    // Validate ID format
    const validation = GenerationIdSchema.safeParse({ id })
    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid generation ID format",
      }
      return c.json(response, 400)
    }

    // Fetch generation request with related data
    const { data: request, error: requestError } = await supabase
      .from("generation_requests")
      .select(
        `
        id,
        status,
        requested_at,
        completed_at,
        failure_reason,
        creator_id,
        theme:themes (
          id,
          name,
          slug,
          description
        )
      `
      )
      .eq("id", id)
      .single()

    if (requestError || !request) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Generation request not found",
      }
      return c.json(response, 404)
    }

    // Verify ownership
    if (request.creator_id !== auth.userId) {
      const response: ErrorResponse = {
        error: "Forbidden",
        message: "Access denied to this generation request",
      }
      return c.json(response, 403)
    }

    // Validate theme is not null
    if (!request.theme) {
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Generation request has invalid theme reference",
      }
      return c.json(response, 500)
    }

    // Fetch generated assets if completed
    let assets: Array<{ id: string; url: string; createdAt: string }> = []
    if (request.status === "completed") {
      const { data: assetData, error: assetError } = await supabase
        .from("generation_assets")
        .select("id, storage_path, created_at")
        .eq("request_id", id)

      if (!assetError && assetData) {
        // Generate signed URLs for assets
        const assetPromises = assetData.map(async (asset) => {
          const { data: signedUrl } = await supabase.storage
            .from("generated-images")
            .createSignedUrl(asset.storage_path, 3600) // 1 hour expiry

          return {
            id: asset.id,
            url: signedUrl?.signedUrl || "",
            createdAt: asset.created_at || new Date().toISOString(),
          }
        })

        assets = await Promise.all(assetPromises)
      }
    }

    const response: GenerationStatusResponse = {
      id: request.id,
      status: request.status || "queued",
      createdAt: request.requested_at || new Date().toISOString(),
      completedAt: request.completed_at,
      failureReason: request.failure_reason,
      theme: {
        id: request.theme.id,
        name: request.theme.name,
        slug: request.theme.slug,
        description: request.theme.description,
      },
      assets: assets.length > 0 ? assets : undefined,
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in GET /v1/generations/:id:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

/**
 * GET /v1/generations
 *
 * List user's generation requests with pagination
 */
app.get("/", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    // Parse and validate query parameters
    const query = c.req.query()
    const validation = ListGenerationsSchema.safeParse(query)

    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid query parameters",
        details: validation.error.flatten(),
      }
      return c.json(response, 400)
    }

    const { limit, offset, status } = validation.data

    // Build query
    let queryBuilder = supabase
      .from("generation_requests")
      .select(
        `
        id,
        status,
        requested_at,
        theme:themes (
          id,
          name,
          slug
        )
      `,
        { count: "exact" }
      )
      .eq("creator_id", auth.userId)
      .order("requested_at", { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply status filter if provided
    if (status) {
      queryBuilder = queryBuilder.eq("status", status)
    }

    const { data: requests, error: requestError, count } = await queryBuilder

    if (requestError) {
      console.error("Failed to fetch generation requests:", requestError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to fetch generation requests",
      }
      return c.json(response, 500)
    }

    const response: ListGenerationsResponse = {
      data: (requests || [])
        .filter((request) => request.theme !== null) // Filter out any with null theme
        .map((request) => ({
          id: request.id,
          status: request.status || "queued",
          createdAt: request.requested_at || new Date().toISOString(),
          theme: {
            id: request.theme!.id,
            name: request.theme!.name,
            slug: request.theme!.slug,
          },
        })),
      pagination: {
        limit,
        offset,
        total: count || 0,
      },
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in GET /v1/generations:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as generationsRouter }
