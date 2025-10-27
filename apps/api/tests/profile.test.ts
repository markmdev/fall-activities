import { describe, it, expect, beforeEach, vi } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { profileRouter } from "../src/routes/v1/profile.js"
import { clerkAuth } from "../src/middleware/auth.js"

// Mock dependencies
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

describe("Profile API", () => {
  let mockSupabase: ReturnType<typeof vi.fn>
  let app: OpenAPIHono

  beforeEach(async () => {
    vi.clearAllMocks()

    // Set required env var
    process.env.CLERK_SECRET_KEY = "test_secret_key"

    // Configure default JWT mock BEFORE creating app
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockResolvedValue({
      sub: "user_123",
      sid: "sess_456",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })

    // Create test app (AFTER configuring default mock)
    // Note: Auth middleware is NOT applied here because profileRouter
    // relies on auth being set by parent router (v1/index.ts)
    // For tests, we need to manually set auth context
    app = new OpenAPIHono()

    // Mock auth middleware - sets auth context directly
    app.use("*", async (c, next) => {
      c.set("auth", { userId: "user_123", sessionId: "sess_456" })
      await next()
    })

    app.route("/v1/profile", profileRouter)

    // Setup mock Supabase client with default behavior
    mockSupabase = {
      from: vi.fn((_table: string) => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => ({ data: null, error: null })),
          })),
        })),
        update: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              single: vi.fn(() => ({ data: null, error: null })),
            })),
          })),
        })),
      })),
    }

    const { createSupabaseClient } = await import("../src/lib/supabase.js")
    vi.mocked(createSupabaseClient).mockReturnValue(mockSupabase)
  })

  describe("GET /v1/profile", () => {
    it("should return user profile when found", async () => {
      // Mock profile lookup
      const mockProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "testuser",
        display_name: "Test User",
        avatar_url: "https://example.com/avatar.jpg",
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-01T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: mockProfile,
                  error: null,
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        headers: { Authorization: "Bearer mock-token" },
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toEqual({
        id: mockProfile.id,
        user_id: mockProfile.clerk_user_id,
        username: mockProfile.username,
        display_name: mockProfile.display_name,
        avatar_url: mockProfile.avatar_url,
        created_at: mockProfile.created_at,
        updated_at: mockProfile.updated_at,
      })
    })

    it("should return 404 when profile not found", async () => {
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: null,
                  error: { code: "PGRST116", message: "No rows found" },
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        headers: { Authorization: "Bearer mock-token" },
      })

      expect(res.status).toBe(404)
      const json = await res.json()
      expect(json).toEqual({
        error: "NotFound",
        message: "Profile not found",
      })
    })

  })

  describe("PUT /v1/profile", () => {
    it("should update username successfully", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "newusername",
        display_name: "Test User",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: null,
                  error: { code: "PGRST116" }, // Username available
                })),
              })),
            })),
            update: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: updatedProfile,
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "newusername" }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.username).toBe("newusername")
    })

    it("should update display_name successfully", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "testuser",
        display_name: "New Display Name",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            update: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: updatedProfile,
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ display_name: "New Display Name" }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.display_name).toBe("New Display Name")
    })

    it("should update avatar_url successfully", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "testuser",
        display_name: "Test User",
        avatar_url: "https://example.com/new-avatar.jpg",
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            update: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: updatedProfile,
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ avatar_url: "https://example.com/new-avatar.jpg" }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.avatar_url).toBe("https://example.com/new-avatar.jpg")
    })

    it("should update multiple fields at once", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "newusername",
        display_name: "New Display",
        avatar_url: "https://example.com/avatar.jpg",
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: null,
                  error: { code: "PGRST116" }, // Username available
                })),
              })),
            })),
            update: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: updatedProfile,
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "newusername",
          display_name: "New Display",
          avatar_url: "https://example.com/avatar.jpg",
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.username).toBe("newusername")
      expect(json.display_name).toBe("New Display")
      expect(json.avatar_url).toBe("https://example.com/avatar.jpg")
    })

    it("should return 400 when username is too short", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "ab" }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when username is too long", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "a".repeat(21) }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when username has invalid characters", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "test-user" }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when display_name is empty", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ display_name: "" }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when display_name is too long", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ display_name: "a".repeat(51) }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when avatar_url is not a valid URL", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ avatar_url: "not-a-url" }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when avatar_url is too long", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ avatar_url: `https://example.com/${"a".repeat(500)}` }),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 400 when no fields provided", async () => {
      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })

      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.error).toBe("ValidationError")
    })

    it("should return 409 when username is already taken", async () => {
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "different-user-id",
                    clerk_user_id: "user_456", // Different user
                    username: "existinguser",
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: "existinguser" }),
      })

      expect(res.status).toBe(409)
      const json = await res.json()
      expect(json.error).toBe("Conflict")
      expect(json.message).toBe("Username is already taken")
    })

    it("should allow user to keep their own username", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "testuser",
        display_name: "Updated Display",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440000",
                    clerk_user_id: "user_123", // Same user
                    username: "testuser",
                  },
                  error: null,
                })),
              })),
            })),
            update: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: updatedProfile,
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "testuser",
          display_name: "Updated Display",
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.username).toBe("testuser")
    })

    it("should sanitize display_name to prevent XSS", async () => {
      const updatedProfile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        clerk_user_id: "user_123",
        username: "testuser",
        display_name: "Test User",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      }

      let capturedUpdateData: Record<string, unknown> = {}
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "profiles") {
          return {
            update: vi.fn((data: Record<string, unknown>) => {
              capturedUpdateData = data
              return {
                eq: vi.fn(() => ({
                  select: vi.fn(() => ({
                    single: vi.fn(() => ({
                      data: updatedProfile,
                      error: null,
                    })),
                  })),
                })),
              }
            }),
          }
        }
        return {}
      })

      const res = await app.request("/v1/profile", {
        method: "PUT",
        headers: {
          Authorization: "Bearer mock-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ display_name: "Test <script>alert('xss')</script> User" }),
      })

      expect(res.status).toBe(200)
      // Verify that < and > are stripped
      expect(capturedUpdateData.display_name).not.toContain("<")
      expect(capturedUpdateData.display_name).not.toContain(">")
    })
  })
})
