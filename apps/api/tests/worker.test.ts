import { describe, it, expect, beforeEach, vi } from "vitest"
import { Hono } from "hono"
import { processGenerationRouter } from "../src/routes/worker/process-generation.js"

// Mock dependencies
vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

vi.mock("@fall-activities/core", () => ({
  NanoBananaProvider: vi.fn(),
}))

vi.mock("../src/middleware/qstash-verify.js", () => ({
  verifyQStashSignature: vi.fn(),
}))

describe("Worker /process-generation", () => {
  let mockSupabase: ReturnType<typeof vi.fn>
  let mockProvider: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    vi.clearAllMocks()

    // Setup mock Supabase client
    mockSupabase = {
      from: vi.fn((_table: string) => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => ({ data: null, error: null })),
          })),
        })),
        update: vi.fn(() => ({
          eq: vi.fn(() => ({ data: null, error: null })),
        })),
        insert: vi.fn(() => ({ error: null })),
      })),
      storage: {
        from: vi.fn((_bucket: string) => ({
          download: vi.fn(() => ({ data: null, error: null })),
          upload: vi.fn(() => ({ data: { path: "test-path" }, error: null })),
          getPublicUrl: vi.fn(() => ({
            data: { publicUrl: "https://example.com/image.png" },
          })),
        })),
      },
    }

    const { createSupabaseClient } = await import("../src/lib/supabase.js")
    vi.mocked(createSupabaseClient).mockReturnValue(mockSupabase)

    // Setup mock provider
    mockProvider = {
      generate: vi.fn(),
    }

    const { NanoBananaProvider } = await import("@fall-activities/core")
    vi.mocked(NanoBananaProvider).mockImplementation(() => mockProvider)

    // Reset QStash verify to default behavior
    const { verifyQStashSignature } = await import(
      "../src/middleware/qstash-verify.js"
    )
    vi.mocked(verifyQStashSignature).mockImplementation(async (c, next) => {
      const body = await c.req.json()
      c.set("requestBody", body)
      return next()
    })
  })

  it("should process generation successfully", async () => {
    // Mock request data
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "queued",
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [
                    {
                      profile_id: "550e8400-e29b-41d4-a716-446655440004",
                      profile: {
                        id: "550e8400-e29b-41d4-a716-446655440004",
                        avatar_url:
                          "https://example.supabase.co/storage/v1/object/public/avatars/friend-123/avatar.jpg",
                      },
                    },
                  ],
                },
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ data: null, error: null })),
          })),
        }
      }
      if (table === "generation_assets") {
        return {
          insert: vi.fn(() => ({ error: null })),
        }
      }
      return mockSupabase.from(table)
    })

    // Mock storage downloads
    mockSupabase.storage.from = vi.fn((bucket: string) => {
      if (bucket === "selfies") {
        return {
          download: vi.fn(() => ({
            data: new Blob([new Uint8Array(100)]),
            error: null,
          })),
        }
      }
      if (bucket === "avatars") {
        return {
          download: vi.fn(() => ({
            data: new Blob([new Uint8Array(100)]),
            error: null,
          })),
        }
      }
      if (bucket === "generated-images") {
        return {
          upload: vi.fn(() => ({ data: { path: "test-path" }, error: null })),
          getPublicUrl: vi.fn(() => ({
            data: { publicUrl: "https://example.com/image.png" },
          })),
        }
      }
      return mockSupabase.storage.from(bucket)
    })

    // Mock provider generate
    mockProvider.generate.mockResolvedValueOnce({
      imageBase64: Buffer.from(new Uint8Array(100)).toString("base64"),
      prompt: "A Halloween scene",
      modelId: "nanobanana-v1",
      metadata: {
        elapsedSeconds: 5.2,
      },
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
    expect(data.requestId).toBe("550e8400-e29b-41d4-a716-446655440000")
    expect(data.imageUrl).toBeTruthy()
  })

  it("should reject invalid signatures", async () => {
    // Mock QStash verification to reject
    const { verifyQStashSignature } = await import(
      "../src/middleware/qstash-verify.js"
    )
    vi.mocked(verifyQStashSignature).mockImplementationOnce(async (c) => {
      return c.json(
        {
          error: "Unauthorized",
          message: "Invalid QStash signature",
        },
        401
      )
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(401)
  })

  it("should return 404 when request not found", async () => {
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

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "999e8400-e29b-41d4-a716-446655440999",
      }),
    })

    expect(res.status).toBe(404)
    const data = await res.json()
    expect(data.error).toBe("NotFound")
  })

  it("should skip already processing requests (idempotency)", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "processing", // Already processing
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [],
                },
                error: null,
              })),
            })),
          })),
        }
      }
      return mockSupabase.from(table)
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.message).toBe("Already processed")
  })

  it("should skip already completed requests (idempotency)", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "completed", // Already completed
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [],
                },
                error: null,
              })),
            })),
          })),
        }
      }
      return mockSupabase.from(table)
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.message).toBe("Already processed")
  })

  it("should handle selfie download failure", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "queued",
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [],
                },
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ data: null, error: null })),
          })),
        }
      }
      return mockSupabase.from(table)
    })

    mockSupabase.storage.from = vi.fn((bucket: string) => {
      if (bucket === "selfies") {
        return {
          download: vi.fn(() => ({
            data: null,
            error: { message: "Storage error" },
          })),
        }
      }
      return mockSupabase.storage.from(bucket)
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.error).toBe("InternalServerError")
  })

  it("should handle generation failure and update status", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "queued",
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [],
                },
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ data: null, error: null })),
          })),
        }
      }
      return mockSupabase.from(table)
    })

    mockSupabase.storage.from = vi.fn((bucket: string) => {
      if (bucket === "selfies") {
        return {
          download: vi.fn(() => ({
            data: new Blob([new Uint8Array(100)]),
            error: null,
          })),
        }
      }
      return mockSupabase.storage.from(bucket)
    })

    // Mock provider to throw error
    mockProvider.generate.mockRejectedValueOnce(
      new Error("AI generation failed")
    )

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.error).toBe("InternalServerError")
  })

  it("should handle upload failure", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "queued",
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [],
                },
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ data: null, error: null })),
          })),
        }
      }
      return mockSupabase.from(table)
    })

    mockSupabase.storage.from = vi.fn((bucket: string) => {
      if (bucket === "selfies") {
        return {
          download: vi.fn(() => ({
            data: new Blob([new Uint8Array(100)]),
            error: null,
          })),
        }
      }
      if (bucket === "generated-images") {
        return {
          upload: vi.fn(() => ({
            data: null,
            error: { message: "Upload failed" },
          })),
        }
      }
      return mockSupabase.storage.from(bucket)
    })

    mockProvider.generate.mockResolvedValueOnce({
      imageBase64: Buffer.from(new Uint8Array(100)).toString("base64"),
      prompt: "A Halloween scene",
      modelId: "nanobanana-v1",
      metadata: {
        elapsedSeconds: 5.2,
      },
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    expect(res.status).toBe(500)
    const data = await res.json()
    expect(data.error).toBe("InternalServerError")
  })

  it("should gracefully handle participant avatar download failures", async () => {
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "generation_requests") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn(() => ({
                data: {
                  id: "550e8400-e29b-41d4-a716-446655440000",
                  creator_id: "550e8400-e29b-41d4-a716-446655440001",
                  creator_selfie_id: "550e8400-e29b-41d4-a716-446655440002",
                  theme_id: "550e8400-e29b-41d4-a716-446655440003",
                  custom_prompt: null,
                  status: "queued",
                  theme: {
                    id: "550e8400-e29b-41d4-a716-446655440003",
                    name: "Halloween",
                    slug: "halloween",
                    prompt_template: "Create a Halloween scene",
                  },
                  selfie: {
                    id: "550e8400-e29b-41d4-a716-446655440002",
                    storage_path: "user_123/selfie.jpg",
                  },
                  participants: [
                    {
                      profile_id: "550e8400-e29b-41d4-a716-446655440004",
                      profile: {
                        id: "550e8400-e29b-41d4-a716-446655440004",
                        avatar_url:
                          "https://example.supabase.co/storage/v1/object/public/avatars/friend-123/avatar.jpg",
                      },
                    },
                  ],
                },
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(() => ({ data: null, error: null })),
          })),
        }
      }
      if (table === "generation_assets") {
        return {
          insert: vi.fn(() => ({ error: null })),
        }
      }
      return mockSupabase.from(table)
    })

    mockSupabase.storage.from = vi.fn((bucket: string) => {
      if (bucket === "selfies") {
        return {
          download: vi.fn(() => ({
            data: new Blob([new Uint8Array(100)]),
            error: null,
          })),
        }
      }
      if (bucket === "avatars") {
        // Avatar download fails
        return {
          download: vi.fn(() => ({
            data: null,
            error: { message: "Avatar not found" },
          })),
        }
      }
      if (bucket === "generated-images") {
        return {
          upload: vi.fn(() => ({ data: { path: "test-path" }, error: null })),
          getPublicUrl: vi.fn(() => ({
            data: { publicUrl: "https://example.com/image.png" },
          })),
        }
      }
      return mockSupabase.storage.from(bucket)
    })

    // Generation should still succeed with empty participant array
    mockProvider.generate.mockResolvedValueOnce({
      imageBase64: Buffer.from(new Uint8Array(100)).toString("base64"),
      prompt: "A Halloween scene",
      modelId: "nanobanana-v1",
      metadata: {
        elapsedSeconds: 5.2,
      },
    })

    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    })

    // Should still succeed even though participant avatar failed
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it("should validate invalid request payload", async () => {
    const app = new Hono()
    app.route("/worker/process-generation", processGenerationRouter)

    const res = await app.request("/worker/process-generation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Missing requestId
      }),
    })

    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBe("ValidationError")
  })
})
