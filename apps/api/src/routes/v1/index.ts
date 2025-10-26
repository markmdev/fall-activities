import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../middleware/auth.js"
import { registerMeRoutes } from "./me.js"

/**
 * API v1 routes
 * All routes under /api/v1 require authentication
 *
 * Current routes:
 * - /api/v1/me - Get authenticated user profile
 *
 * Future routes:
 * - /api/v1/friends - Friend management
 * - /api/v1/generations - Image generation operations
 * - /api/v1/assets - Asset management
 */
export function registerV1Routes(app: OpenAPIHono) {
  // Create v1 router with auth middleware
  const v1 = new OpenAPIHono()

  // Apply authentication to all v1 routes
  v1.use("*", clerkAuth())

  // Register /me endpoint
  registerMeRoutes(v1)

  // Mount v1 routes under /api/v1 prefix
  app.route("/api/v1", v1)
}
