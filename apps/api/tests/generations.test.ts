import { describe, it, expect, beforeEach, vi } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { generationsRouter } from "../src/routes/v1/generations.js"
import { clerkAuth } from "../src/middleware/auth.js"

// Mock dependencies
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

vi.mock("../src/lib/qstash.js", () => ({
  publishGenerationJob: vi.fn(),
}))

describe("Generations API", () => {
  let mockSupabase: any
  let mockAuth: any
  let app: OpenAPIHono

  beforeEach(async () => {
    vi.clearAllMocks()

    // Setup mock auth user
    mockAuth = { userId: "user_123" }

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
    app = new OpenAPIHono()
    app.use("*", clerkAuth())
    app.route("/v1/generations", generationsRouter)

    // Setup mock Supabase client
    mockSupabase = {
      from: vi.fn((table: string) => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({ data: null, error: null })),
            })),
            single: vi.fn(() => ({ data: null, error: null })),
          })),
          in: vi.fn(() => ({ data: [], error: null })),
          single: vi.fn(() => ({ data: null, error: null })),
          order: vi.fn(() => ({
            range: vi.fn(() => ({ data: [], error: null, count: 0 })),
          })),
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => ({ data: null, error: null })),
          })),
        })),
        update: vi.fn(() => ({
          eq: vi.fn(() => ({ data: null, error: null })),
        })),
      })),
      storage: {
        from: vi.fn((bucket: string) => ({
          upload: vi.fn(() => ({ data: { path: "test-path" }, error: null })),
          download: vi.fn(() => ({ data: null, error: null })),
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

  describe("POST /v1/generations", () => {
    it("should create generation request with valid selfie and participants", async () => {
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

      // Mock theme lookup
      mockSupabase.from = vi.fn((table: string) => {
        if (table === "themes") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      name: "Halloween",
                      slug: "halloween",
                      prompt_template: "Create a Halloween scene",
                    },
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              in: vi.fn(() => ({
                data: [{ id: "550e8400-e29b-41d4-a716-446655440002" }],
                error: null,
              })),
            })),
          }
        }
        if (table === "friend_edges") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  eq: vi.fn(() => ({
                    single: vi.fn(() => ({
                      data: { id: "friendship-123" },
                      error: null,
                    })),
                  })),
                })),
              })),
            })),
          }
        }
        if (table === "selfies") {
          return {
            insert: vi.fn(() => ({
              select: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: { id: "550e8400-e29b-41d4-a716-446655440004" },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_requests") {
          return {
            insert: vi.fn(() => ({
              select: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: { id: "550e8400-e29b-41d4-a716-446655440003" },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_participants") {
          return {
            insert: vi.fn(() => ({ error: null })),
          }
        }
        return mockSupabase.from(table)
      })

      // Mock QStash publish
      const { publishGenerationJob } = await import("../src/lib/qstash.js")
      vi.mocked(publishGenerationJob).mockResolvedValueOnce()

      // Create form data
      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "550e8400-e29b-41d4-a716-446655440001")
      formData.append("participantIds", JSON.stringify(["550e8400-e29b-41d4-a716-446655440002"]))

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(202)
      const data = await res.json()
      expect(data).toHaveProperty("jobId")
      expect(data.status).toBe("queued")
      expect(data).toHaveProperty("statusUrl")
    })

    it("should reject requests without selfie", async () => {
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

      const formData = new FormData()
      formData.append("themeId", "550e8400-e29b-41d4-a716-446655440001")

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.error).toBe("ValidationError")
      expect(data.message).toContain("selfie")
    })

    it("should reject requests with oversized selfie", async () => {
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

      const formData = new FormData()
      // Create 11MB file
      formData.append(
        "selfie",
        new File([new Uint8Array(11 * 1024 * 1024)], "selfie.jpg", {
          type: "image/jpeg",
        })
      )
      formData.append("themeId", "550e8400-e29b-41d4-a716-446655440001")

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.error).toBe("ValidationError")
      expect(data.message).toContain("10MB")
    })

    it("should reject requests with invalid image type", async () => {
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

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.gif", { type: "image/gif" })
      )
      formData.append("themeId", "550e8400-e29b-41d4-a716-446655440001")

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.error).toBe("ValidationError")
      expect(data.message).toContain("JPEG, PNG, or WebP")
    })

    it("should return 404 when theme not found", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "themes") {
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

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "999e8400-e29b-41d4-a716-446655440999")

      process.env.CLERK_SECRET_KEY = "test_secret_key"

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(404)
      const data = await res.json()
      expect(data.error).toBe("NotFound")
      expect(data.message).toContain("Theme")
    })

    it("should return 403 when participant is not a friend", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "themes") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() => ({
                    data: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      name: "Halloween",
                      slug: "halloween",
                      prompt_template: "Create a Halloween scene",
                    },
                    error: null,
                  })),
                })),
              })),
            })),
          }
        }
        if (table === "profiles") {
          return {
            select: vi.fn(() => ({
              in: vi.fn(() => ({
                data: [{ id: "550e8400-e29b-41d4-a716-446655440002" }],
                error: null,
              })),
            })),
          }
        }
        if (table === "friend_edges") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  eq: vi.fn(() => ({
                    single: vi.fn(() => ({
                      data: null,
                      error: { message: "Not found" },
                    })),
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "550e8400-e29b-41d4-a716-446655440001")
      formData.append("participantIds", JSON.stringify(["550e8400-e29b-41d4-a716-446655440002"]))

      const res = await app.request("/v1/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
        },
        body: formData,
      })

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data.error).toBe("Forbidden")
      expect(data.message).toContain("not an accepted friend")
    })
  })

  describe("GET /v1/generations/:id", () => {
    it("should return generation status for owner", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    status: "processing",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: null,
                    failure_reason: null,
                    creator_id: "user_123",
                    theme: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      name: "Halloween",
                      slug: "halloween",
                      description: "Spooky theme",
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

      const res = await app.request("/v1/generations/550e8400-e29b-41d4-a716-446655440003", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.id).toBe("550e8400-e29b-41d4-a716-446655440003")
      expect(data.status).toBe("processing")
      expect(data.theme.name).toBe("Halloween")
    })

    it("should return signed URLs for completed generations", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    status: "completed",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: "2025-01-01T00:05:00Z",
                    failure_reason: null,
                    creator_id: "user_123",
                    theme: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      name: "Halloween",
                      slug: "halloween",
                      description: "Spooky theme",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        if (table === "generation_assets") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                data: [
                  {
                    id: "550e8400-e29b-41d4-a716-446655440005",
                    storage_path: "user_123/550e8400-e29b-41d4-a716-446655440003.png",
                    created_at: "2025-01-01T00:05:00Z",
                  },
                ],
                error: null,
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request("/v1/generations/550e8400-e29b-41d4-a716-446655440003", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.status).toBe("completed")
      expect(data.assets).toBeDefined()
      expect(data.assets?.length).toBe(1)
      expect(data.assets?.[0].url).toContain("signed-url")
    })

    it("should return 403 for unauthorized users", async () => {
      // Mock JWT verification for different user
      const { verifyJwt } = await import("@clerk/backend/jwt")
      vi.mocked(verifyJwt).mockReset().mockResolvedValue({
        sub: "user_456", // Different user
        sid: "sess_456",
        iss: "https://clerk.test",
        aud: "test",
        exp: Date.now() / 1000 + 3600,
        iat: Date.now() / 1000,
        nbf: Date.now() / 1000,
      })

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => ({
                  data: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    status: "completed",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: "2025-01-01T00:05:00Z",
                    failure_reason: null,
                    creator_id: "user_123", // Different user
                    theme: {
                      id: "550e8400-e29b-41d4-a716-446655440001",
                      name: "Halloween",
                      slug: "halloween",
                      description: "Spooky theme",
                    },
                  },
                  error: null,
                })),
              })),
            })),
          }
        }
        // Return empty mock for unknown tables
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({ data: null, error: null })),
            })),
          })),
        }
      })

      const res = await app.request("/v1/generations/550e8400-e29b-41d4-a716-446655440003", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data.error).toBe("Forbidden")
    })

    it("should return 404 for missing generation", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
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

      const res = await app.request("/v1/generations/999e8400-e29b-41d4-a716-446655440888", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(404)
      const data = await res.json()
      expect(data.error).toBe("NotFound")
    })
  })

  describe("GET /v1/generations", () => {
    it("should list user's generations with pagination", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => ({
                    data: [
                      {
                        id: "550e8400-e29b-41d4-a716-446655440011",
                        status: "completed",
                        requested_at: "2025-01-01T00:00:00Z",
                        theme: {
                          id: "550e8400-e29b-41d4-a716-446655440001",
                          name: "Halloween",
                          slug: "halloween",
                        },
                      },
                      {
                        id: "550e8400-e29b-41d4-a716-446655440012",
                        status: "processing",
                        requested_at: "2025-01-01T01:00:00Z",
                        theme: {
                          id: "550e8400-e29b-41d4-a716-446655440002",
                          name: "Christmas",
                          slug: "christmas",
                        },
                      },
                    ],
                    error: null,
                    count: 2,
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request("/v1/generations?limit=20&offset=0", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.data).toHaveLength(2)
      expect(data.pagination.limit).toBe(20)
      expect(data.pagination.offset).toBe(0)
      expect(data.pagination.total).toBe(2)
    })

    it("should filter by status correctly", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          const finalResult = {
            data: [
              {
                id: "550e8400-e29b-41d4-a716-446655440011",
                status: "completed",
                requested_at: "2025-01-01T00:00:00Z",
                theme: {
                  id: "550e8400-e29b-41d4-a716-446655440001",
                  name: "Halloween",
                  slug: "halloween",
                },
              },
            ],
            error: null,
            count: 1,
          }

          return {
            select: vi.fn(() => ({
              eq: vi.fn((field: string) => {
                const chain = {
                  eq: vi.fn(() => chain),
                  order: vi.fn(() => chain),
                  range: vi.fn(() => ({
                    ...finalResult,
                    eq: vi.fn(() => finalResult),
                  })),
                }
                return chain
              }),
            })),
          }
        }
        // Return empty mock for unknown tables
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({ data: null, error: null })),
            })),
          })),
        }
      })

      const res = await app.request("/v1/generations?status=completed", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.data.every((item: any) => item.status === "completed")).toBe(
        true
      )
    })

    it("should return empty array when no generations", async () => {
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

      mockSupabase.from = vi.fn((table: string) => {
        if (table === "generation_requests") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => ({
                    data: [],
                    error: null,
                    count: 0,
                  })),
                })),
              })),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const res = await app.request("/v1/generations", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.data).toEqual([])
      expect(data.pagination.total).toBe(0)
    })
  })
})
