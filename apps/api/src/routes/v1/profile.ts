import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { createSupabaseClient } from "../../lib/supabase.js"
import {
  UpdateProfileSchema,
  ProfileResponseSchema,
  ErrorResponseSchema,
  type ProfileResponse,
  type ErrorResponse,
} from "../../schemas/profile.js"
import type { AuthContext } from "../../types/index.js"

/**
 * Profile API routes
 *
 * LAYER 2 - API ORCHESTRATION
 *
 * Responsibilities:
 * - Return authenticated user's profile data
 * - Update user profile fields (username, display_name, avatar_url)
 * - Validate inputs and enforce business rules
 * - Handle username uniqueness constraints
 *
 * NOT responsible for:
 * - Managing Clerk user accounts (Clerk handles auth)
 * - Direct database schema modifications
 */

/**
 * GET /v1/profile route definition
 */
const getProfileRoute = createRoute({
  method: "get",
  path: "/",
  summary: "Get user profile",
  description: "Returns the authenticated user's profile data",
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Successfully retrieved user profile",
      content: {
        "application/json": {
          schema: ProfileResponseSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - invalid or missing token",
      content: {
        "application/json": {
          schema: z.object({
            error: z.string(),
            message: z.string(),
          }),
        },
      },
    },
    404: {
      description: "Profile not found",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
    500: {
      description: "Internal server error",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
})

/**
 * PUT /v1/profile route definition
 */
const updateProfileRoute = createRoute({
  method: "put",
  path: "/",
  summary: "Update user profile",
  description: "Updates the authenticated user's profile fields (username, display_name, avatar_url)",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: UpdateProfileSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Successfully updated profile",
      content: {
        "application/json": {
          schema: ProfileResponseSchema,
        },
      },
    },
    400: {
      description: "Validation error - invalid request data",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - invalid or missing token",
      content: {
        "application/json": {
          schema: z.object({
            error: z.string(),
            message: z.string(),
          }),
        },
      },
    },
    409: {
      description: "Conflict - username already taken",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
    500: {
      description: "Internal server error",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
})

const app = new OpenAPIHono({
  defaultHook: (result, c) => {
    if (!result.success) {
      const response: ErrorResponse = {
        error: "ValidationError",
        message: "Invalid request data",
        details: result.error.flatten(),
      }
      return c.json(response, 400)
    }
  },
})

/**
 * GET /v1/profile
 *
 * Returns the authenticated user's profile
 * - Extracts userId from Clerk session
 * - Queries profiles table by user_id
 * - Returns 404 if profile not found
 */
app.openapi(getProfileRoute, async (c) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = (c as any).get("auth") as AuthContext
  const supabase = createSupabaseClient()

  try {
    // Query profile by clerk_user_id
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, clerk_user_id, username, display_name, avatar_url, created_at, updated_at")
      .eq("clerk_user_id", auth.userId)
      .single()

    if (profileError || !profile) {
      const response: ErrorResponse = {
        error: "NotFound",
        message: "Profile not found",
      }
      return c.json(response, 404)
    }

    const response: ProfileResponse = {
      id: profile.id,
      user_id: profile.clerk_user_id,
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      created_at: profile.created_at,
      updated_at: profile.updated_at,
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in GET /v1/profile:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

/**
 * PUT /v1/profile
 *
 * Updates the authenticated user's profile
 * - Validates request body with Zod
 * - Checks username uniqueness if username is being updated
 * - Updates profile fields
 * - Returns updated profile
 */
app.openapi(updateProfileRoute, async (c) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auth = (c as any).get("auth") as AuthContext
  const supabase = createSupabaseClient()

  try {
    // Get validated data from request (validated by OpenAPI middleware)
    const validatedData = c.req.valid("json")

    // Sanitize display_name to prevent XSS
    if (validatedData.display_name) {
      validatedData.display_name = validatedData.display_name
        .trim()
        .replace(/[<>]/g, "") // Remove potential HTML tags
    }

    // Check if username is being updated and verify uniqueness
    if (validatedData.username) {
      const { data: existingProfile, error: checkError } = await supabase
        .from("profiles")
        .select("id, clerk_user_id")
        .eq("username", validatedData.username)
        .single()

      if (checkError && checkError.code !== "PGRST116") {
        // PGRST116 = no rows returned (username available)
        console.error("Failed to check username uniqueness:", checkError)
        const response: ErrorResponse = {
          error: "InternalServerError",
          message: "Failed to validate username",
        }
        return c.json(response, 500)
      }

      // If profile exists and it's not the current user's profile
      if (existingProfile && existingProfile.clerk_user_id !== auth.userId) {
        const response: ErrorResponse = {
          error: "Conflict",
          message: "Username is already taken",
        }
        return c.json(response, 409)
      }
    }

    // Build update object with only provided fields
    const updateData: Record<string, string> = {}
    if (validatedData.username !== undefined) {
      updateData.username = validatedData.username
    }
    if (validatedData.display_name !== undefined) {
      updateData.display_name = validatedData.display_name
    }
    if (validatedData.avatar_url !== undefined) {
      updateData.avatar_url = validatedData.avatar_url
    }

    // Update profile
    const { data: updatedProfile, error: updateError } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("clerk_user_id", auth.userId)
      .select("id, clerk_user_id, username, display_name, avatar_url, created_at, updated_at")
      .single()

    if (updateError || !updatedProfile) {
      console.error("Failed to update profile:", updateError)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "Failed to update profile",
      }
      return c.json(response, 500)
    }

    const response: ProfileResponse = {
      id: updatedProfile.id,
      user_id: updatedProfile.clerk_user_id,
      username: updatedProfile.username,
      display_name: updatedProfile.display_name,
      avatar_url: updatedProfile.avatar_url,
      created_at: updatedProfile.created_at,
      updated_at: updatedProfile.updated_at,
    }

    return c.json(response, 200)
  } catch (error) {
    console.error("Unexpected error in PUT /v1/profile:", error)
    const response: ErrorResponse = {
      error: "InternalServerError",
      message: "An unexpected error occurred",
    }
    return c.json(response, 500)
  }
})

export { app as profileRouter }
