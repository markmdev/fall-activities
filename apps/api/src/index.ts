import { serve } from "@hono/node-server"
import { OpenAPIHono } from "@hono/zod-openapi"
import { logger } from "hono/logger"
import { cors } from "hono/cors"
import { requestId } from "hono/request-id"
import { secureHeaders } from "hono/secure-headers"
import { swaggerUI } from "@hono/swagger-ui"
import { errorHandler } from "./middleware/error-handler.js"
import { registerHealthRoutes } from "./routes/health.js"
import { registerV1Routes } from "./routes/v1/index.js"
import { registerWorkerRoutes } from "./routes/worker/index.js"

// Create the main Hono app with OpenAPI support
const app = new OpenAPIHono()

// Apply middleware stack
app.use("*", logger()) // Request logging
app.use("*", requestId()) // Add unique request ID to each request
app.use("*", secureHeaders()) // Add security headers
app.use(
  "*",
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? [process.env.WEB_URL || "https://fall-activities.com"]
        : ["http://localhost:3000"],
    credentials: true,
  })
) // CORS configuration

// Register routes
registerHealthRoutes(app)
registerV1Routes(app)
registerWorkerRoutes(app)

// Serve OpenAPI documentation at /doc
app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "Fall Activities API",
    description: "Backend API for Fall Activities application",
  },
})

// Serve Swagger UI at /
app.get("/", swaggerUI({ url: "/doc" }))

// Apply error handler (must be last)
app.onError(errorHandler)

// Start the server
const port = parseInt(process.env.PORT || "3001", 10)

console.log(`Starting Fall Activities API on port ${port}`)

serve({
  fetch: app.fetch,
  port,
})

console.log(`Server running at http://localhost:${port}`)
console.log(`API documentation available at http://localhost:${port}/doc`)
