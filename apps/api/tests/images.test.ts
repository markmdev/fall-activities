import { describe, it, expect, beforeEach, vi } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../src/middleware/auth.js"
import { imageRouter } from "../src/routes/v1/images/[id]/index.js"
import { participantsRouter } from "../src/routes/v1/images/[id]/participants.js"

// Mock dependencies
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

// Mock StorageService
vi.mock("@fall-activities/core", () => ({
  StorageService: vi.fn().mockImplementation(() => ({
    getSignedUrl: vi.fn().mockResolvedValue({
      signedUrl: "https://example.com/signed-url",
      path: "test-path",
      expiresAt: new Date(Date.now() + 3600000),
    }),
  })),
  StorageBucket: {
    SELFIES: "selfies",
    GENERATED_IMAGES: "generated-images",
  },
}))

describe("Images API", () => {
  let mockSupabase: ReturnType<typeof vi.fn>
  let app: OpenAPIHono

  beforeEach(async () => {
    vi.clearAllMocks()

    // Set required env var
    process.env.CLERK_SECRET_KEY = "test_secret_key"

    // Configure default JWT mock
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

    // Create test app
    app = new OpenAPIHono()
    app.use("*", clerkAuth())
    app.route("/v1/images", imageRouter)
    app.route("/v1/images", participantsRouter)

    // Setup mock Supabase client
    mockSupabase = {
      from: vi.fn((_table: string) => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({ data: null, error: null })),
            })),
            single: vi.fn(() => ({ data: null, error: null })),
          })),
          single: vi.fn(() => ({ data: null, error: null })),
        })),
      })),
      storage: {
        from: vi.fn((_bucket: string) => ({
          createSignedUrl: vi.fn(() => ({
            data: { signedUrl: "https://example.com/signed-url" },
            error: null,
          })),
        })),
      },
    }

    const { createSupabaseClient } = await import("../src/lib/supabase.js")
    vi.mocked(createSupabaseClient).mockReturnValue(mockSupabase)
  })

  describe("GET /v1/images/:id", () => {
    it("should return asset with signed URL for creator", async () => {
      // Mock JWT verification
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

      // Mock asset lookup
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    request_id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "test/path.jpg",
                    created_at: "2025-10-26T00:00:00Z",
                    request: {
                      id: "550e8400-e29b-41d4-a716-446655440002",
                      creator_id: "user_123",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data).toMatchObject({
        id: "550e8400-e29b-41d4-a716-446655440001",
        requestId: "550e8400-e29b-41d4-a716-446655440002",
        imageUrl: "https://example.com/signed-url",
        assetType: "generated-image",
      })
    })

    it("should return asset with signed URL for participant", async () => {
      // Mock JWT verification
      const { verifyJwt } = await import("@clerk/backend/jwt")
      vi.mocked(verifyJwt).mockResolvedValueOnce({
        sub: "user_456",
        sid: "sess_789",
        iss: "https://clerk.test",
        aud: "test",
        exp: Date.now() / 1000 + 3600,
        iat: Date.now() / 1000,
        nbf: Date.now() / 1000,
      })

      // Mock asset lookup and participant check
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    request_id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "test/path.jpg",
                    created_at: "2025-10-26T00:00:00Z",
                    request: {
                      id: "550e8400-e29b-41d4-a716-446655440002",
                      creator_id: "user_123",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_participants") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: { id: "participant_123" },
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data).toMatchObject({
        id: "550e8400-e29b-41d4-a716-446655440001",
        imageUrl: "https://example.com/signed-url",
      })
    })

    it("should return 403 for non-participant user", async () => {
      // Mock JWT verification
      const { verifyJwt } = await import("@clerk/backend/jwt")
      vi.mocked(verifyJwt).mockResolvedValueOnce({
        sub: "user_unauthorized",
        sid: "sess_789",
        iss: "https://clerk.test",
        aud: "test",
        exp: Date.now() / 1000 + 3600,
        iat: Date.now() / 1000,
        nbf: Date.now() / 1000,
      })

      // Mock asset lookup for both checkImageAccess and main route
      let callCount = 0
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => {
                  callCount++
                  return {
                    data: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      request_id: "550e8400-e29b-41d4-a716-446655440002",
                      storage_path: "test/path.jpg",
                      created_at: "2025-10-26T00:00:00Z",
                      request: {
                        id: "550e8400-e29b-41d4-a716-446655440002",
                        creator_id: "user_123",
                      },
                    },
                    error: null,
                  }
                }),
              })),
            })),
          }
        }
        if (table === "generation_participants") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: null,
                    error: { message: "Not found" },
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "Forbidden",
        message: "Access denied to this image",
      })
    })

    it("should return 404 for non-existent asset", async () => {
      // Mock asset lookup
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: null,
                  error: { message: "Not found" },
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(404)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "NotFound",
        message: "Image asset not found",
      })
    })

    it("should return 400 for invalid asset ID format", async () => {
      const res = await app.request("/v1/images/invalid-uuid", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "ValidationError",
        message: "Invalid asset ID format",
      })
    })

    it("should return 500 when StorageService fails", async () => {
      // Mock StorageService to fail
      const { StorageService } = await import("@fall-activities/core")
      vi.mocked(StorageService).mockImplementationOnce(
        () =>
          ({
            getSignedUrl: vi.fn().mockRejectedValue(new Error("Storage error")),
          }) as never
      )

      // Mock asset lookup
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    request_id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "test/path.jpg",
                    created_at: "2025-10-26T00:00:00Z",
                    request: {
                      id: "550e8400-e29b-41d4-a716-446655440002",
                      creator_id: "user_123",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(500)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "InternalServerError",
        message: "Failed to generate signed URL for image",
      })
    })
  })

  describe("GET /v1/images/:id/participants", () => {
    it("should return participants with creator and participant roles", async () => {
      // Mock JWT verification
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

      // Mock data
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    request_id: "550e8400-e29b-41d4-a716-446655440002",
                    request: {
                      id: "550e8400-e29b-41d4-a716-446655440002",
                      creator_id: "user_123",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "user_123",
                    display_name: "Test User",
                    username: "testuser",
                    avatar_url: "https://example.com/avatar.jpg",
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_participants") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                data: [
                  {
                    profile_id: "user_456",
                    profile: {
                      id: "user_456",
                      display_name: "Friend User",
                      username: "frienduser",
                      avatar_url: "https://example.com/friend-avatar.jpg",
                    },
                  },
                ],
                error: null,
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001/participants",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data).toHaveLength(2)
      expect(data[0]).toMatchObject({
        profile: {
          id: "user_123",
          displayName: "Test User",
          username: "testuser",
        },
        role: "creator",
      })
      expect(data[1]).toMatchObject({
        profile: {
          id: "user_456",
          displayName: "Friend User",
        },
        role: "participant",
      })
    })

    it("should return 403 for unauthorized user", async () => {
      // Mock JWT verification
      const { verifyJwt } = await import("@clerk/backend/jwt")
      vi.mocked(verifyJwt).mockResolvedValueOnce({
        sub: "user_unauthorized",
        sid: "sess_789",
        iss: "https://clerk.test",
        aud: "test",
        exp: Date.now() / 1000 + 3600,
        iat: Date.now() / 1000,
        nbf: Date.now() / 1000,
      })

      // Mock asset lookup for checkImageAccess
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440001",
                    request_id: "550e8400-e29b-41d4-a716-446655440002",
                    request: {
                      id: "550e8400-e29b-41d4-a716-446655440002",
                      creator_id: "user_123",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_participants") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: null,
                    error: { message: "Not found" },
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001/participants",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "Forbidden",
        message: "Access denied to this image",
      })
    })

    it("should return 403 when asset doesn't exist (security)", async () => {
      // Mock asset lookup to return not found
      // Note: checkImageAccess returns false when asset doesn't exist,
      // so we return 403 instead of 404 to avoid leaking information
      // about which asset IDs exist in the system
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: null,
                  error: { message: "Not found" },
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request(
        "/v1/images/550e8400-e29b-41d4-a716-446655440001/participants",
        {
          method: "GET",
          headers: {
            Authorization: "Bearer valid_token",
          },
        }
      )

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "Forbidden",
        message: "Access denied to this image",
      })
    })

    it("should return 400 for invalid asset ID format", async () => {
      const res = await app.request("/v1/images/invalid-uuid/participants", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data).toMatchObject({
        error: "ValidationError",
        message: "Invalid asset ID format",
      })
    })
  })
})
