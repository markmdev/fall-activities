import type { OpenAPIHono } from "@hono/zod-openapi"
import { processGenerationRouter } from "./process-generation.js"

/**
 * Worker routes
 * Internal endpoints for background job processing
 *
 * These routes use QStash signature verification instead of Clerk auth
 */
export function registerWorkerRoutes(app: OpenAPIHono) {
  // Mount worker routes under /worker prefix
  app.route("/worker/process-generation", processGenerationRouter)
}
