import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../../../middleware/auth.js"
import { createSupabaseClient } from "../../../../lib/supabase.js"
import {
  FriendEdgeIdSchema,
  type ErrorResponse,
} from "../../../../schemas/friend.js"

/**
 * PUT /v1/friends/:edgeId/reject
 *
 * Reject a friend request
 * - Verifies current user is the recipient (friend_id), not the initiator (owner_id)
 * - Deletes BOTH bidirectional edges (owner→friend and friend→owner)
 * - Returns 403 if user is not the recipient
 * - Returns 404 if edge not found
 *
 * CRITICAL: Only the recipient can reject. This is different from DELETE where both can remove.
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

app.put("/:edgeId/reject", clerkAuth(), async (c) => {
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
        message: "Only the recipient can reject a friend request",
      }
      return c.json(response, 403)
    }

    // Delete edge 1: owner → friend (the edge we received)
    const { error: delete1Error } = await supabase
      .from("friend_edges")
      .delete()
      .eq("id", edgeId)

    if (delete1Error) {
      console.error("Failed to delete recipient edge:", delete1Error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to reject friend request",
      }
      return c.json(response, 500)
    }

    // Delete edge 2: friend → owner (the reciprocal edge)
    const { error: delete2Error } = await supabase
      .from("friend_edges")
      .delete()
      .eq("owner_id", edge.friend_id)
      .eq("friend_id", edge.owner_id)

    if (delete2Error) {
      console.error("Failed to delete reciprocal edge:", delete2Error)
      // Note: We don't rollback here as the relationship is already broken
      // This is acceptable as the initiator's edge without a reciprocal is effectively orphaned
    }

    // Return 204 No Content on successful rejection
    return c.body(null, 204)
  } catch (error) {
    console.error("Unexpected error in PUT /v1/friends/:edgeId/reject:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as rejectFriendRouter }
