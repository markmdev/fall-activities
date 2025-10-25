import { OpenAPIHono } from "@hono/zod-openapi";
import { clerkAuth } from "../../middleware/auth.js";
/**
 * API v1 routes
 * All routes under /api/v1 require authentication
 *
 * Future routes will be added here:
 * - /api/v1/friends - Friend management
 * - /api/v1/generations - Image generation operations
 * - /api/v1/assets - Asset management
 */
export function registerV1Routes(app) {
    // Create v1 router with auth middleware
    const v1 = new OpenAPIHono();
    // Apply authentication to all v1 routes
    v1.use("*", clerkAuth());
    // TODO: Add specific v1 routes here
    // Example: v1.route('/friends', friendsRouter)
    // Mount v1 routes under /api/v1 prefix
    app.route("/api/v1", v1);
}
//# sourceMappingURL=index.js.map