import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../../../middleware/auth.js"
import { createSupabaseClient } from "../../../../lib/supabase.js"
import {
  FriendEdgeIdSchema,
  type ErrorResponse,
} from "../../../../schemas/friend.js"

/**
 * DELETE /v1/friends/:edgeId
 *
 * Remove a friendship or cancel pending request
 * - Allows BOTH owner and friend to delete (unlike reject which is recipient-only)
 * - Deletes BOTH bidirectional edges
 * - Works for any status (pending, accepted, blocked)
 * - Returns 404 if edge not found
 * - Returns 403 if user is not involved in the friendship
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

app.delete("/:edgeId", clerkAuth(), async (c) => {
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
        message: "Friend relationship not found",
      }
      return c.json(response, 404)
    }

    // Verify current user is involved in the friendship (either owner or friend)
    if (edge.owner_id !== userId && edge.friend_id !== userId) {
      const response: ErrorResponse = {
        error: "Forbidden",
        message: "You are not authorized to delete this friendship",
      }
      return c.json(response, 403)
    }

    // Determine which edges to delete based on which one was provided
    // If user owns the edge (owner_id), delete both owner→friend and friend→owner
    // If user is the friend (friend_id), the edge is owner→friend, still delete both

    // Delete edge 1: The provided edge
    const { error: delete1Error } = await supabase
      .from("friend_edges")
      .delete()
      .eq("id", edgeId)

    if (delete1Error) {
      console.error("Failed to delete provided edge:", delete1Error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to remove friendship",
      }
      return c.json(response, 500)
    }

    // Delete edge 2: The reciprocal edge
    const { error: delete2Error } = await supabase
      .from("friend_edges")
      .delete()
      .eq("owner_id", edge.friend_id)
      .eq("friend_id", edge.owner_id)

    if (delete2Error) {
      console.error("Failed to delete reciprocal edge:", delete2Error)
      // Note: We don't rollback here as the relationship is already broken
      // This is acceptable as one edge without a reciprocal is effectively orphaned
    }

    // Return 204 No Content on successful deletion
    return c.body(null, 204)
  } catch (error) {
    console.error("Unexpected error in DELETE /v1/friends/:edgeId:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as deleteFriendRouter }
