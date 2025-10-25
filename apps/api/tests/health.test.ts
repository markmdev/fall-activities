import { describe, it, expect } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { registerHealthRoutes } from "../src/routes/health.js"

describe("Health Endpoint", () => {
  const app = new OpenAPIHono()
  registerHealthRoutes(app)

  it("should return 200 status with health data", async () => {
    const res = await app.request("/health")

    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data).toHaveProperty("status", "ok")
    expect(data).toHaveProperty("timestamp")
    expect(data).toHaveProperty("uptime")
    expect(typeof data.uptime).toBe("number")
  })

  it("should return valid ISO timestamp", async () => {
    const res = await app.request("/health")
    const data = await res.json()

    // Verify timestamp is valid ISO string
    const timestamp = new Date(data.timestamp)
    expect(timestamp).toBeInstanceOf(Date)
    expect(timestamp.toISOString()).toBe(data.timestamp)
  })
})
