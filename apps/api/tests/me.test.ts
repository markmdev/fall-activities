import { describe, it, expect, beforeEach, vi, afterEach } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../src/middleware/auth.js"
import { registerMeRoutes } from "../src/routes/v1/me.js"
import type { SupabaseClient } from "@supabase/supabase-js"

// Mock the Supabase client
vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

// Mock Clerk JWT verification
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

describe("GET /v1/me", () => {
  let app: OpenAPIHono
  let mockSupabaseClient: {
    from: ReturnType<typeof vi.fn>
  }

  beforeEach(async () => {
    // Create app with middleware and routes
    app = new OpenAPIHono()
    app.use("*", clerkAuth())
    registerMeRoutes(app)

    // Setup mock Supabase client
    mockSupabaseClient = {
      from: vi.fn(),
    }

    const { createSupabaseClient } = vi.mocked(
      await import("../src/lib/supabase.js")
    )
    createSupabaseClient.mockReturnValue(
      mockSupabaseClient as unknown as SupabaseClient
    )

    // Set required env var
    process.env.CLERK_SECRET_KEY = "test_secret_key"
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should return 401 when no Authorization header is provided", async () => {
    const res = await app.request("/me")

    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toBe("Unauthorized")
    expect(data.message).toContain("Authorization")
  })

  it("should return 401 when invalid token is provided", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockRejectedValueOnce(new Error("Invalid token"))

    const res = await app.request("/me", {
      headers: {
        Authorization: "Bearer invalid_token",
      },
    })

    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toBe("Unauthorized")
    expect(data.message).toContain("Invalid or expired token")
  })

  it("should return 404 when profile does not exist for authenticated user", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockResolvedValueOnce({
      sub: "user_123",
      sid: "sess_456",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })

    // Mock Supabase query chain
    const mockSelect = vi.fn().mockReturnThis()
    const mockEq = vi.fn().mockReturnThis()
    const mockSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows returned" },
    })

    mockSupabaseClient.from.mockReturnValue({
      select: mockSelect,
    })
    mockSelect.mockReturnValue({
      eq: mockEq,
    })
    mockEq.mockReturnValue({
      single: mockSingle,
    })

    const res = await app.request("/me", {
      headers: {
        Authorization: "Bearer valid_token",
      },
    })

    expect(res.status).toBe(404)
    const data = await res.json()
    expect(data.error).toBe("NotFound")
    expect(data.message).toContain("Profile not found")
  })

  it("should return 200 with profile data when authenticated user has a profile", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockResolvedValueOnce({
      sub: "user_123",
      sid: "sess_456",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })

    const mockProfile = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      clerk_user_id: "user_123",
      username: "testuser",
      display_name: "Test User",
      avatar_url: "https://example.com/avatar.jpg",
      bio: "Test bio",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    }

    // Mock Supabase query chain
    const mockSelect = vi.fn().mockReturnThis()
    const mockEq = vi.fn().mockReturnThis()
    const mockSingle = vi.fn().mockResolvedValue({
      data: mockProfile,
      error: null,
    })

    mockSupabaseClient.from.mockReturnValue({
      select: mockSelect,
    })
    mockSelect.mockReturnValue({
      eq: mockEq,
    })
    mockEq.mockReturnValue({
      single: mockSingle,
    })

    const res = await app.request("/me", {
      headers: {
        Authorization: "Bearer valid_token",
      },
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data).toEqual(mockProfile)
    expect(data.id).toBe(mockProfile.id)
    expect(data.username).toBe("testuser")
    expect(data.clerk_user_id).toBe("user_123")
  })

  it("should handle database errors gracefully", async () => {
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockResolvedValueOnce({
      sub: "user_123",
      sid: "sess_456",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })

    // Mock Supabase query chain with database error
    const mockSelect = vi.fn().mockReturnThis()
    const mockEq = vi.fn().mockReturnThis()
    const mockSingle = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "PGXXX", message: "Database connection failed" },
    })

    mockSupabaseClient.from.mockReturnValue({
      select: mockSelect,
    })
    mockSelect.mockReturnValue({
      eq: mockEq,
    })
    mockEq.mockReturnValue({
      single: mockSingle,
    })

    const res = await app.request("/me", {
      headers: {
        Authorization: "Bearer valid_token",
      },
    })

    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.error).toBe("InternalServerError")
  })
})
