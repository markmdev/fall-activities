import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../../../middleware/auth.js"
import { createSupabaseClient } from "../../../../lib/supabase.js"
import { checkImageAccess } from "./index.js"
import {
  ImageIdSchema,
  type ParticipantsResponse,
  type ErrorResponse,
} from "../../../../schemas/image.js"

/**
 * Image participants endpoint
 *
 * GET /v1/images/:assetId/participants
 * - Fetches generation_participants for the request
 * - Includes profile data for each participant
 * - Returns array with creator marked as role=creator
 * - Other participants marked as role=participant
 */

const app = new OpenAPIHono()

/**
 * GET /v1/images/:id/participants
 *
 * Fetch participants for a generation request
 * - Requires authentication
 * - Verifies user has access to the asset
 * - Returns creator + participants with roles
 */
app.get("/:id/participants", clerkAuth(), async (c) => {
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

    // Check access permission first
    const hasAccess = await checkImageAccess(auth.userId, id)
    if (!hasAccess) {
      const response: ErrorResponse = {
        error: "Forbidden",
        message: "Access denied to this image",
      }
      return c.json(response, 403)
    }

    // Fetch asset to get request_id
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
      .eq("id", id)
      .single()

    if (assetError || !asset) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Image asset not found",
      }
      return c.json(response, 404)
    }

    const request = Array.isArray(asset.request)
      ? asset.request[0]
      : asset.request
    const creatorId = request?.creator_id

    if (!creatorId) {
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Asset has invalid creator reference",
      }
      return c.json(response, 500)
    }

    // Fetch creator profile
    const { data: creatorProfile, error: creatorError } = await supabase
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .eq("id", creatorId)
      .single()

    if (creatorError || !creatorProfile) {
      console.error("Failed to fetch creator profile:", creatorError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to fetch creator profile",
      }
      return c.json(response, 500)
    }

    // Fetch participants with profiles
    const { data: participants, error: participantsError } = await supabase
      .from("generation_participants")
      .select(
        `
        profile_id,
        profile:profiles!inner (
          id,
          display_name,
          username,
          avatar_url
        )
      `
      )
      .eq("request_id", asset.request_id)

    if (participantsError) {
      console.error("Failed to fetch participants:", participantsError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to fetch participants",
      }
      return c.json(response, 500)
    }

    // Build response with creator first, then participants
    const response: ParticipantsResponse = [
      {
        profile: {
          id: creatorProfile.id,
          displayName: creatorProfile.display_name,
          username: creatorProfile.username,
          avatarUrl: creatorProfile.avatar_url,
        },
        role: "creator",
      },
      ...(participants || []).map((p) => {
        const profile = Array.isArray(p.profile) ? p.profile[0] : p.profile
        return {
          profile: {
            id: profile.id,
            displayName: profile.display_name,
            username: profile.username,
            avatarUrl: profile.avatar_url,
          },
          role: "participant" as const,
        }
      }),
    ]

    return c.json(response, 200)
  } catch (error) {
    console.error(
      "Unexpected error in GET /v1/images/:id/participants:",
      error
    )
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as participantsRouter }
