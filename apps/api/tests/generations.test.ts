import { describe, it, expect, beforeEach, vi } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { generationsRouter } from "../src/routes/v1/generations.js"
import { clerkAuth } from "../src/middleware/auth.js"

// Mock dependencies - define mocks inline to avoid hoisting issues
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

  beforeEach(async () => {
    vi.clearAllMocks()

    // Setup mock auth user
    mockAuth = { userId: "user_123" }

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
                      id: "theme-123",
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
                data: [{ id: "friend-123" }],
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
                  data: { id: "selfie-123" },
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
                  data: { id: "gen-req-123" },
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

      // Create test app
      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      // Create form data
      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "theme-123")
      formData.append("participantIds", JSON.stringify(["friend-123"]))

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      const formData = new FormData()
      formData.append("themeId", "theme-123")

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      const formData = new FormData()
      // Create 11MB file
      formData.append(
        "selfie",
        new File([new Uint8Array(11 * 1024 * 1024)], "selfie.jpg", {
          type: "image/jpeg",
        })
      )
      formData.append("themeId", "theme-123")

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.gif", { type: "image/gif" })
      )
      formData.append("themeId", "theme-123")

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "invalid-theme-id")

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
                      id: "theme-123",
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
                data: [{ id: "friend-123" }],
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      const formData = new FormData()
      formData.append(
        "selfie",
        new File([new Uint8Array(100)], "selfie.jpg", { type: "image/jpeg" })
      )
      formData.append("themeId", "theme-123")
      formData.append("participantIds", JSON.stringify(["friend-123"]))

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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
                    id: "gen-req-123",
                    status: "processing",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: null,
                    failure_reason: null,
                    creator_id: "user_123",
                    theme: {
                      id: "theme-123",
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

      const res = await app.request("/v1/generations/gen-req-123", {
        method: "GET",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.id).toBe("gen-req-123")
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
                    id: "gen-req-123",
                    status: "completed",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: "2025-01-01T00:05:00Z",
                    failure_reason: null,
                    creator_id: "user_123",
                    theme: {
                      id: "theme-123",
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
                    id: "asset-123",
                    storage_path: "user_123/gen-req-123.png",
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

      const res = await app.request("/v1/generations/gen-req-123", {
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
      // Mock JWT verification
      const { verifyJwt } = await import("@clerk/backend/jwt")
      vi.mocked(verifyJwt).mockResolvedValueOnce({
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
                    id: "gen-req-123",
                    status: "completed",
                    requested_at: "2025-01-01T00:00:00Z",
                    completed_at: "2025-01-01T00:05:00Z",
                    failure_reason: null,
                    creator_id: "user_123", // Different user
                    theme: {
                      id: "theme-123",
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

      const res = await app.request("/v1/generations/gen-req-123", {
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

      const res = await app.request("/v1/generations/invalid-id", {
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
                        id: "gen-1",
                        status: "completed",
                        requested_at: "2025-01-01T00:00:00Z",
                        theme: {
                          id: "theme-123",
                          name: "Halloween",
                          slug: "halloween",
                        },
                      },
                      {
                        id: "gen-2",
                        status: "processing",
                        requested_at: "2025-01-01T01:00:00Z",
                        theme: {
                          id: "theme-456",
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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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
          return {
            select: vi.fn(() => ({
              eq: vi.fn((field: string, value: string) => {
                if (field === "status") {
                  return {
                    order: vi.fn(() => ({
                      range: vi.fn(() => ({
                        data: [
                          {
                            id: "gen-1",
                            status: "completed",
                            requested_at: "2025-01-01T00:00:00Z",
                            theme: {
                              id: "theme-123",
                              name: "Halloween",
                              slug: "halloween",
                            },
                          },
                        ],
                        error: null,
                        count: 1,
                      })),
                    })),
                  }
                }
                return {
                  eq: vi.fn(() => ({
                    order: vi.fn(() => ({
                      range: vi.fn(() => ({
                        data: [],
                        error: null,
                        count: 0,
                      })),
                    })),
                  })),
                  order: vi.fn(() => ({
                    range: vi.fn(() => ({
                      data: [],
                      error: null,
                      count: 0,
                    })),
                  })),
                }
              }),
            })),
          }
        }
        return mockSupabase.from(table)
      })

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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

      const app = new OpenAPIHono()
      app.use("*", clerkAuth())
      app.route("/v1/generations", generationsRouter)

      process.env.CLERK_SECRET_KEY = "test_secret_key"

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
