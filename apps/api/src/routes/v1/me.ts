import type { OpenAPIHono } from "@hono/zod-openapi"
import { createRoute, z } from "@hono/zod-openapi"
import { createSupabaseClient } from "../../lib/supabase.js"
import type { ErrorResponse, AuthContext } from "../../types/index.js"

/**
 * Profile response schema matching Supabase profiles table
 */
const ProfileSchema = z.object({
  id: z.string().uuid(),
  clerk_user_id: z.string(),
  username: z.string(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  bio: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
})

/**
 * GET /v1/me route definition
 * Returns the authenticated user's profile from Supabase
 */
const getMeRoute = createRoute({
  method: "get",
  path: "/me",
  summary: "Get current user profile",
  description: "Returns the authenticated user's profile data from Supabase",
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Successfully retrieved user profile",
      content: {
        "application/json": {
          schema: ProfileSchema,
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
            status: z.number(),
          }),
        },
      },
    },
    404: {
      description: "Profile not found for authenticated user",
      content: {
        "application/json": {
          schema: z.object({
            error: z.string(),
            message: z.string(),
            status: z.number(),
          }),
        },
      },
    },
    500: {
      description: "Internal server error",
      content: {
        "application/json": {
          schema: z.object({
            error: z.string(),
            message: z.string(),
            status: z.number(),
          }),
        },
      },
    },
  },
})

/**
 * Create and configure the /me endpoint router
 */
export function registerMeRoutes(app: OpenAPIHono) {
  app.openapi(getMeRoute, async (c) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const auth = (c as any).get("auth") as AuthContext
    const supabase = createSupabaseClient()

    try {
      // Query profile by clerk_user_id (from JWT)
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("clerk_user_id", auth.userId)
        .single()

      if (error) {
        if (error.code === "PGRST116") {
          // No rows returned
          const response: ErrorResponse = {
            error: "NotFound",
            message: "Profile not found for authenticated user",
            status: 404,
          }
          return c.json(response, 404)
        }

        // Other database errors
        console.error("Database error fetching profile:", error)
        const response: ErrorResponse = {
          error: "InternalServerError",
          message: "Failed to fetch profile",
          status: 500,
        }
        return c.json(response, 500)
      }

      return c.json(profile, 200)
    } catch (error) {
      console.error("Unexpected error in /v1/me:", error)
      const response: ErrorResponse = {
        error: "InternalServerError",
        message: "An unexpected error occurred",
        status: 500,
      }
      return c.json(response, 500)
    }
  })
}
