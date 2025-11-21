import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../../../middleware/auth.js"
import { createSupabaseClient } from "../../../../lib/supabase.js"
import { StorageService } from "@fall-activities/core"
import { StorageBucket } from "@fall-activities/core"
import {
  ImageIdSchema,
  type ImageResponse,
  type ErrorResponse,
} from "../../../../schemas/image.js"

/**
 * Image retrieval endpoint
 *
 * GET /v1/images/:assetId
 * - Fetches generation_asset by ID
 * - Verifies user has access (is creator OR participant)
 * - Generates signed URL (1 hour expiry)
 * - Returns asset data with imageUrl signed URL
 */

const app = new OpenAPIHono()

/**
 * Helper: Check if user has access to image asset
 *
 * User can access if:
 * 1. They are the creator of the generation_request OR
 * 2. They exist in generation_participants for this request
 *
 * @param userId - Authenticated user ID
 * @param assetId - Asset ID to check access for
 * @returns boolean indicating access permission
 */
async function checkImageAccess(
  userId: string,
  assetId: string
): Promise<boolean> {
  const supabase = createSupabaseClient()

  // Fetch asset with related generation_request
  const { data: asset, error: assetError } = await supabase
    .from("generation_assets")
    .select(
      `
      id,
      request_id,
      request:generation_requests!inner (
        id,
        creator_id
      )
    `
    )
    .eq("id", assetId)
    .single()

  if (assetError || !asset) {
    return false
  }

  // Check if user is creator
  const request = Array.isArray(asset.request)
    ? asset.request[0]
    : asset.request
  if (request?.creator_id === userId) {
    return true
  }

  // Check if user is participant
  const { data: participant, error: participantError } = await supabase
    .from("generation_participants")
    .select("id")
    .eq("request_id", asset.request_id)
    .eq("profile_id", userId)
    .single()

  if (participantError || !participant) {
    return false
  }

  return true
}

/**
 * GET /v1/images/:id
 *
 * Fetch generation asset with signed URL
 * - Requires authentication
 * - Verifies user is creator or participant
 * - Returns 403 if unauthorized
 * - Returns 404 if asset not found
 */
app.get("/:id", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    const { id } = c.req.param()

    // Validate ID format
    const validation = ImageIdSchema.safeParse({ id })
    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid asset ID format",
      }
      return c.json(response, 400)
    }

    // Fetch asset with request info
    const { data: asset, error: assetError } = await supabase
      .from("generation_assets")
      .select(
        `
        id,
        request_id,
        storage_path,
        created_at
      `
      )
      .eq("id", id)
      .single()

    if (assetError || !asset) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Image asset not found",
      }
      return c.json(response, 404)
    }

    // Check access permission
    const hasAccess = await checkImageAccess(auth.userId, id)
    if (!hasAccess) {
      const response: ErrorResponse = {
        error: "Forbidden",
        message: "Access denied to this image",
      }
      return c.json(response, 403)
    }

    // Generate signed URL
    const storageService = new StorageService(supabase)

    let signedUrlResult
    try {
      signedUrlResult = await storageService.getSignedUrl({
        bucket: StorageBucket.GENERATED_IMAGES,
        path: asset.storage_path,
        expiresIn: 3600, // 1 hour
      })
    } catch (error) {
      console.error("Failed to generate signed URL:", error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to generate signed URL for image",
      }
      return c.json(response, 500)
    }

    // Return asset with signed URL
    const response: ImageResponse = {
      id: asset.id,
      requestId: asset.request_id,
      imageUrl: signedUrlResult.signedUrl,
      assetType: "generated-image",
      createdAt: asset.created_at || new Date().toISOString(),
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in GET /v1/images/:id:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as imageRouter }
export { checkImageAccess }
