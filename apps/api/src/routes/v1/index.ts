import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../../middleware/auth.js"
import { registerMeRoutes } from "./me.js"
import { generationsRouter } from "./generations.js"
import { friendsRouter } from "./friends.js"
import { acceptFriendRouter } from "./friends/[id]/accept.js"
import { rejectFriendRouter } from "./friends/[id]/reject.js"
import { deleteFriendRouter } from "./friends/[id]/index.js"
import { imageRouter } from "./images/[id]/index.js"
import { participantsRouter } from "./images/[id]/participants.js"
import { profileRouter } from "./profile.js"

/**
 * API v1 routes
 * All routes under /api/v1 require authentication
 *
 * Current routes:
 * - /api/v1/me - Get authenticated user profile
 * - /api/v1/profile - User profile management
 * - /api/v1/generations - Image generation operations
 * - /api/v1/friends - Friend management
 *
 * Future routes:
 * - /api/v1/assets - Asset management
 * - /api/v1/images - Image retrieval with signed URLs
 *
 * Future routes:
 */
export function registerV1Routes(app: OpenAPIHono) {
  // Create v1 router with auth middleware
  const v1 = new OpenAPIHono()

  // Apply authentication to all v1 routes
  v1.use("*", clerkAuth())

  // Register /me endpoint
  registerMeRoutes(v1)

  // Register /profile endpoints
  v1.route("/profile", profileRouter)

  // Register /generations endpoints
  v1.route("/generations", generationsRouter)

  // Register /friends endpoints
  v1.route("/friends", friendsRouter)
  v1.route("/friends", acceptFriendRouter)
  v1.route("/friends", rejectFriendRouter)
  v1.route("/friends", deleteFriendRouter)
  // Register /images endpoints
  v1.route("/images", imageRouter)
  v1.route("/images", participantsRouter)

  // Mount v1 routes under /api/v1 prefix
  app.route("/api/v1", v1)
}
