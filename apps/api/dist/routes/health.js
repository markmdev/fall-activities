import { createRoute, z } from "@hono/zod-openapi";
// Response schema for health check
const HealthSchema = z.object({
    status: z.literal("ok"),
    timestamp: z.string(),
    uptime: z.number(),
});
// OpenAPI route definition
const healthRoute = createRoute({
    method: "get",
    path: "/health",
    tags: ["System"],
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: HealthSchema,
                },
            },
            description: "Service is healthy",
        },
    },
});
/**
 * Health check endpoint
 * Returns service status, timestamp, and uptime
 * Does not require authentication
 */
export function registerHealthRoutes(app) {
    app.openapi(healthRoute, (c) => {
        return c.json({
            status: "ok",
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
        });
    });
}
//# sourceMappingURL=health.js.map