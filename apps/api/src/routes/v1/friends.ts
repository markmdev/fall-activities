import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../middleware/auth.js"
import { createSupabaseClient } from "../../lib/supabase.js"
import {
  CreateFriendRequestSchema,
  ListFriendsSchema,
  type CreateFriendRequestResponse,
  type ListFriendsResponse,
  type ErrorResponse,
} from "../../schemas/friend.js"

/**
 * Friend management API routes
 *
 * Implements bidirectional edge pattern for friend relationships:
 * - Every friendship creates TWO rows in friend_edges (user→friend AND friend→user)
 * - Both edges must be updated/deleted together in transactions
 * - Only recipient (friend_id) can accept/reject requests
 * - Both parties can delete friendships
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

/**
 * POST /v1/friends
 *
 * Create a new friend request
 * - Creates bidirectional edge pair (user→friend and friend→user)
 * - Both edges start with status=pending
 * - Returns 409 if friendship already exists (any status)
 * - Validates friend exists and is not self
 */
app.post("/", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    // Parse and validate request body
    const body = await c.req.json()
    const validation = CreateFriendRequestSchema.safeParse(body)

    if (!validation.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid request data",
        details: validation.error.flatten(),
      }
      return c.json(response, 400)
    }

    const { friendUserId } = validation.data

    // Get current user's profile ID
    const userId = await getProfileId(auth.userId)
    if (!userId) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "User profile not found",
      }
      return c.json(response, 404)
    }

    // Prevent self-friending
    if (friendUserId === userId) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Cannot send friend request to yourself",
      }
      return c.json(response, 400)
    }

    // Verify friend profile exists
    const { data: friendProfile, error: friendError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .eq("id", friendUserId)
      .single()

    if (friendError || !friendProfile) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Friend profile not found",
      }
      return c.json(response, 404)
    }

    // Check if friendship already exists (any direction, any status)
    const { data: existingEdge, error: edgeCheckError } = await supabase
      .from("friend_edges")
      .select("id")
      .or(`owner_id.eq.${userId},owner_id.eq.${friendUserId}`)
      .or(`friend_id.eq.${userId},friend_id.eq.${friendUserId}`)
      .limit(1)
      .single()

    if (existingEdge && !edgeCheckError) {
      const response: ErrorResponse = {
        error: "Conflict",
        message: "Friend request already exists",
      }
      return c.json(response, 409)
    }

    // Create bidirectional edges in transaction
    const now = new Date().toISOString()

    // Edge 1: user → friend
    const { data: userToFriendEdge, error: edge1Error } = await supabase
      .from("friend_edges")
      .insert({
        owner_id: userId,
        friend_id: friendUserId,
        status: "pending",
        created_at: now,
      })
      .select("id")
      .single()

    if (edge1Error || !userToFriendEdge) {
      console.error("Failed to create user→friend edge:", edge1Error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to create friend request",
      }
      return c.json(response, 500)
    }

    // Edge 2: friend → user
    const { error: edge2Error } = await supabase
      .from("friend_edges")
      .insert({
        owner_id: friendUserId,
        friend_id: userId,
        status: "pending",
        created_at: now,
      })

    if (edge2Error) {
      console.error("Failed to create friend→user edge:", edge2Error)
      // Rollback: delete first edge
      await supabase
        .from("friend_edges")
        .delete()
        .eq("id", userToFriendEdge.id)

      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to create bidirectional friend request",
      }
      return c.json(response, 500)
    }

    // Return success response
    const response: CreateFriendRequestResponse = {
      edgeId: userToFriendEdge.id,
      status: "pending",
      friend: {
        id: friendProfile.id,
        username: friendProfile.username,
        display_name: friendProfile.display_name,
        avatar_url: friendProfile.avatar_url,
      },
      createdAt: now,
    }

    return c.json(response, 201)
  } catch (error) {
    console.error("Unexpected error in POST /v1/friends:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

/**
 * GET /v1/friends
 *
 * List user's friend relationships
 * - Queries friend_edges where owner_id=userId
 * - Supports optional status filter (pending/accepted/blocked)
 * - Includes friend profile data via join
 * - Supports pagination with limit/offset
 * - Returns array of friend relationships
 */
app.get("/", clerkAuth(), async (c) => {
  const auth = c.get("auth")
  const supabase = createSupabaseClient()

  try {
    // Get current user's profile ID
    const userId = await getProfileId(auth.userId)
    if (!userId) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "User profile not found",
      }
      return c.json(response, 404)
    }

    // Parse and validate query parameters
    const query = c.req.query()
    const validation = ListFriendsSchema.safeParse(query)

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
      .from("friend_edges")
      .select(
        `
        id,
        status,
        created_at,
        friend:profiles!friend_edges_friend_id_fkey (
          id,
          username,
          display_name,
          avatar_url
        )
      `,
        { count: "exact" }
      )
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply status filter if provided
    if (status) {
      queryBuilder = queryBuilder.eq("status", status)
    }

    const { data: edges, error: edgesError, count } = await queryBuilder

    if (edgesError) {
      console.error("Failed to fetch friend edges:", edgesError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to fetch friend relationships",
      }
      return c.json(response, 500)
    }

    const response: ListFriendsResponse = {
      data: (edges || [])
        .filter((edge) => edge.friend !== null)
        .map((edge) => ({
          id: edge.id,
          status: edge.status || "pending",
          friend: {
            id: edge.friend!.id,
            username: edge.friend!.username,
            display_name: edge.friend!.display_name,
            avatar_url: edge.friend!.avatar_url,
          },
          createdAt: edge.created_at || new Date().toISOString(),
        })),
      pagination: {
        limit,
        offset,
        total: count || 0,
      },
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in GET /v1/friends:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as friendsRouter }
