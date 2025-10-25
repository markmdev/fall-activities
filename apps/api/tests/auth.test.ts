import { describe, it, expect, beforeEach, vi } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../src/middleware/auth.js"

// Mock the @clerk/backend module
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

describe("Auth Middleware", () => {
  let app: OpenAPIHono

  beforeEach(() => {
    app = new OpenAPIHono()
    app.use("*", clerkAuth())
    app.get("/protected", (c) => {
      const auth = c.get("auth")
      return c.json({ userId: auth.userId })
    })
  })

  it("should reject requests without Authorization header", async () => {
    const res = await app.request("/protected")

    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.message).toContain("Authorization")
  })

  it("should reject requests with invalid Authorization format", async () => {
    const res = await app.request("/protected", {
      headers: {
        Authorization: "InvalidFormat token",
      },
    })

    expect(res.status).toBe(401)
  })

  it("should reject requests with Bearer prefix only", async () => {
    const res = await app.request("/protected", {
      headers: {
        Authorization: "Bearer ",
      },
    })

    expect(res.status).toBe(401)
  })

  it("should accept valid JWT tokens (with mocked verification)", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")

    // Mock successful verification
    vi.mocked(verifyJwt).mockResolvedValueOnce({
      sub: "user_123",
      sid: "sess_456",
      org_id: "org_789",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })

    // Set required env var for test
    process.env.CLERK_SECRET_KEY = "test_secret_key"

    const res = await app.request("/protected", {
      headers: {
        Authorization: "Bearer valid_token",
      },
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.userId).toBe("user_123")
  })

  it("should handle JWT verification failures", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")

    // Mock verification failure
    vi.mocked(verifyJwt).mockRejectedValueOnce(new Error("Invalid token"))

    process.env.CLERK_SECRET_KEY = "test_secret_key"

    const res = await app.request("/protected", {
      headers: {
        Authorization: "Bearer invalid_token",
      },
    })

    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.message).toContain("Invalid or expired token")
  })
})
