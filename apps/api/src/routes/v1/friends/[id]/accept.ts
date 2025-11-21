import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../../../middleware/auth.js"
import { createSupabaseClient } from "../../../../lib/supabase.js"
import {
  FriendEdgeIdSchema,
  type AcceptFriendResponse,
  type ErrorResponse,
} from "../../../../schemas/friend.js"

/**
 * PUT /v1/friends/:edgeId/accept
 *
 * Accept a friend request
 * - Verifies current user is the recipient (friend_id), not the initiator (owner_id)
 * - Updates BOTH bidirectional edges to status=accepted
 * - Sets accepted_at timestamp on both edges
 * - Returns 403 if user is not the recipient
 * - Returns 404 if edge not found or already accepted
 *
 * CRITICAL: Only the recipient can accept. The initiator must wait.
 */

const app = new OpenAPIHono()

/**
 * Helper function to get profile.id from clerk_user_id
 */
async function getProfileId(clerkUserId: string): Promise<string | null> {
  const supabase = createSupabaseClient()
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("clerk_user_id", clerkUserId)
    .single()

  if (error || !profile) {
    return null
  }

  return profile.id
}

app.put("/:edgeId/accept", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    const { edgeId } = c.req.param()

    // Validate edge ID format
    const validation = FriendEdgeIdSchema.safeParse({ edgeId })
    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid edge ID format",
      }
      return c.json(response, 400)
    }

    // Get current user's profile ID
    const userId = await getProfileId(auth.userId)
    if (!userId) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "User profile not found",
      }
      return c.json(response, 404)
    }

    // Fetch the edge to verify it exists and check authorization
    const { data: edge, error: edgeError } = await supabase
      .from("friend_edges")
      .select("id, owner_id, friend_id, status")
      .eq("id", edgeId)
      .single()

    if (edgeError || !edge) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Friend request not found",
      }
      return c.json(response, 404)
    }

    // Verify current user is the RECIPIENT (friend_id), not the initiator (owner_id)
    if (edge.friend_id !== userId) {
      const response: ErrorResponse = {
        error: "Forbidden",
        message: "Only the recipient can accept a friend request",
      }
      return c.json(response, 403)
    }

    // Check if already accepted
    if (edge.status === "accepted") {
      const response: ErrorResponse = {
        error: "Conflict",
        message: "Friend request already accepted",
      }
      return c.json(response, 409)
    }

    const acceptedAt = new Date().toISOString()

    // Update edge 1: owner → friend (the edge we received)
    const { error: update1Error } = await supabase
      .from("friend_edges")
      .update({
        status: "accepted",
        accepted_at: acceptedAt,
      })
      .eq("id", edgeId)

    if (update1Error) {
      console.error("Failed to update recipient edge:", update1Error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to accept friend request",
      }
      return c.json(response, 500)
    }

    // Update edge 2: friend → owner (the reciprocal edge)
    const { error: update2Error } = await supabase
      .from("friend_edges")
      .update({
        status: "accepted",
        accepted_at: acceptedAt,
      })
      .eq("owner_id", edge.friend_id)
      .eq("friend_id", edge.owner_id)

    if (update2Error) {
      console.error("Failed to update reciprocal edge:", update2Error)
      // Rollback: revert first edge to pending
      await supabase
        .from("friend_edges")
        .update({
          status: "pending",
          accepted_at: null,
        })
        .eq("id", edgeId)

      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to update bidirectional friendship",
      }
      return c.json(response, 500)
    }

    // Fetch friend profile data for response
    const { data: friendProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .eq("id", edge.owner_id)
      .single()

    if (profileError || !friendProfile) {
      console.error("Failed to fetch friend profile:", profileError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to fetch friend profile",
      }
      return c.json(response, 500)
    }

    // Return success response
    const response: AcceptFriendResponse = {
      edgeId: edge.id,
      status: "accepted",
      friend: {
        id: friendProfile.id,
        username: friendProfile.username,
        display_name: friendProfile.display_name,
        avatar_url: friendProfile.avatar_url,
      },
      acceptedAt,
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in PUT /v1/friends/:edgeId/accept:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as acceptFriendRouter }
