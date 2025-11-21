import { describe, it, expect, beforeEach, vi, afterEach } from "vitest"
import { OpenAPIHono } from "@hono/zod-openapi"
import { clerkAuth } from "../src/middleware/auth.js"
import { friendsRouter } from "../src/routes/v1/friends.js"
import { acceptFriendRouter } from "../src/routes/v1/friends/[id]/accept.js"
import { rejectFriendRouter } from "../src/routes/v1/friends/[id]/reject.js"
import { deleteFriendRouter } from "../src/routes/v1/friends/[id]/index.js"
import type { SupabaseClient } from "@supabase/supabase-js"

// Mock the Supabase client
vi.mock("../src/lib/supabase.js", () => ({
  createSupabaseClient: vi.fn(),
}))

// Mock Clerk JWT verification
vi.mock("@clerk/backend/jwt", () => ({
  verifyJwt: vi.fn(),
}))

describe("Friends API Endpoints", () => {
  let app: OpenAPIHono
  let mockSupabaseClient: {
    from: ReturnType<typeof vi.fn>
  }

  const mockUser1Profile = {
    id: "user1-uuid",
    clerk_user_id: "clerk_user1",
    username: "user1",
    display_name: "User One",
    avatar_url: "https://example.com/user1.jpg",
  }

  const mockUser2Profile = {
    id: "user2-uuid",
    clerk_user_id: "clerk_user2",
    username: "user2",
    display_name: "User Two",
    avatar_url: "https://example.com/user2.jpg",
  }

  beforeEach(async () => {
    // Create app with middleware and routes
    app = new OpenAPIHono()
    app.use("*", clerkAuth())
    app.route("/friends", friendsRouter)
    app.route("/friends", acceptFriendRouter)
    app.route("/friends", rejectFriendRouter)
    app.route("/friends", deleteFriendRouter)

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

    // Mock Clerk auth by default
    const { verifyJwt } = await import("@clerk/backend/jwt")
    vi.mocked(verifyJwt).mockResolvedValue({
      sub: "clerk_user1",
      sid: "sess_123",
      iss: "https://clerk.test",
      aud: "test",
      exp: Date.now() / 1000 + 3600,
      iat: Date.now() / 1000,
      nbf: Date.now() / 1000,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe("POST /friends", () => {
    it("should create bidirectional friend request successfully", async () => {
      // Mock profile lookup for current user
      const mockProfileLookup = vi.fn()
        .mockResolvedValueOnce({
          data: mockUser1Profile,
          error: null,
        })
        .mockResolvedValueOnce({
          data: mockUser2Profile,
          error: null,
        })

      // Mock existing edge check (none found)
      const mockEdgeCheck = vi.fn().mockResolvedValue({
        data: null,
        error: { code: "PGRST116" },
      })

      // Mock edge creation
      const mockInsert = vi.fn()
        .mockResolvedValueOnce({
          data: { id: "edge1-uuid" },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { id: "edge2-uuid" },
          error: null,
        })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              or: () => ({
                or: () => ({
                  limit: () => ({
                    single: mockEdgeCheck,
                  }),
                }),
              }),
            }),
            insert: () => ({
              select: () => ({
                single: mockInsert,
              }),
            }),
          }
        }
      })

      const res = await app.request("/friends", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          friendUserId: "user2-uuid",
        }),
      })

      expect(res.status).toBe(201)
      const data = await res.json()
      expect(data.status).toBe("pending")
      expect(data.friend.id).toBe("user2-uuid")
      expect(mockInsert).toHaveBeenCalledTimes(2) // Both edges created
    })

    it("should prevent self-friending", async () => {
      // Mock profile lookup for current user
      mockSupabaseClient.from.mockReturnValue({
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: mockUser1Profile,
              error: null,
            }),
          }),
        }),
      })

      const res = await app.request("/friends", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          friendUserId: "user1-uuid", // Same as current user
        }),
      })

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.error).toBe("ValidationError")
      expect(data.message).toContain("yourself")
    })

    it("should return 404 when friend profile does not exist", async () => {
      // Mock profile lookup - user exists, friend does not
      const mockProfileLookup = vi.fn()
        .mockResolvedValueOnce({
          data: mockUser1Profile,
          error: null,
        })
        .mockResolvedValueOnce({
          data: null,
          error: { code: "PGRST116" },
        })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
      })

      const res = await app.request("/friends", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          friendUserId: "nonexistent-uuid",
        }),
      })

      expect(res.status).toBe(404)
      const data = await res.json()
      expect(data.error).toBe("NotFound")
      expect(data.message).toContain("Friend profile not found")
    })

    it("should return 409 when friendship already exists", async () => {
      // Mock profile lookups
      const mockProfileLookup = vi.fn()
        .mockResolvedValueOnce({
          data: mockUser1Profile,
          error: null,
        })
        .mockResolvedValueOnce({
          data: mockUser2Profile,
          error: null,
        })

      // Mock existing edge check (found)
      const mockEdgeCheck = vi.fn().mockResolvedValue({
        data: { id: "existing-edge" },
        error: null,
      })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              or: () => ({
                or: () => ({
                  limit: () => ({
                    single: mockEdgeCheck,
                  }),
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request("/friends", {
        method: "POST",
        headers: {
          Authorization: "Bearer valid_token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          friendUserId: "user2-uuid",
        }),
      })

      expect(res.status).toBe(409)
      const data = await res.json()
      expect(data.error).toBe("Conflict")
      expect(data.message).toContain("already exists")
    })
  })

  describe("GET /friends", () => {
    it("should list friend relationships with pagination", async () => {
      // Mock profile lookup for current user
      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  range: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: "edge1-uuid",
                        status: "accepted",
                        created_at: "2024-01-01T00:00:00Z",
                        friend: mockUser2Profile,
                      },
                    ],
                    error: null,
                    count: 1,
                  }),
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request("/friends?limit=20&offset=0", {
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.data).toHaveLength(1)
      expect(data.data[0].friend.id).toBe("user2-uuid")
      expect(data.data[0].status).toBe("accepted")
      expect(data.pagination.total).toBe(1)
    })

    it("should filter by status", async () => {
      // Mock profile lookup
      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: vi.fn().mockReturnValue({
                eq: () => ({
                  order: () => ({
                    range: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: "edge1-uuid",
                          status: "pending",
                          created_at: "2024-01-01T00:00:00Z",
                          friend: mockUser2Profile,
                        },
                      ],
                      error: null,
                      count: 1,
                    }),
                  }),
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request("/friends?status=pending", {
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.data[0].status).toBe("pending")
    })
  })

  describe("PUT /friends/:edgeId/accept", () => {
    it("should accept friend request and update both edges", async () => {
      const edgeId = "edge1-uuid"

      // Mock profile lookup
      const mockProfileLookup = vi.fn().mockResolvedValue({
        data: mockUser1Profile,
        error: null,
      })

      // Mock edge lookup
      const mockEdgeLookup = vi.fn().mockResolvedValue({
        data: {
          id: edgeId,
          owner_id: "user2-uuid",
          friend_id: "user1-uuid", // Current user is recipient
          status: "pending",
        },
        error: null,
      })

      // Mock update operations
      const mockUpdate = vi.fn().mockResolvedValue({
        error: null,
      })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: mockEdgeLookup,
              }),
            }),
            update: () => ({
              eq: mockUpdate,
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}/accept`, {
        method: "PUT",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.status).toBe("accepted")
      expect(mockUpdate).toHaveBeenCalledTimes(2) // Both edges updated
    })

    it("should return 403 when user is not the recipient", async () => {
      const edgeId = "edge1-uuid"

      // Mock profile lookup
      const mockProfileLookup = vi.fn().mockResolvedValue({
        data: mockUser1Profile,
        error: null,
      })

      // Mock edge lookup where current user is the owner (initiator), not friend (recipient)
      const mockEdgeLookup = vi.fn().mockResolvedValue({
        data: {
          id: edgeId,
          owner_id: "user1-uuid", // Current user is initiator
          friend_id: "user2-uuid",
          status: "pending",
        },
        error: null,
      })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: mockEdgeLookup,
              }),
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}/accept`, {
        method: "PUT",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data.error).toBe("Forbidden")
      expect(data.message).toContain("recipient")
    })

    it("should return 409 when friendship already accepted", async () => {
      const edgeId = "edge1-uuid"

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: edgeId,
                    owner_id: "user2-uuid",
                    friend_id: "user1-uuid",
                    status: "accepted", // Already accepted
                  },
                  error: null,
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}/accept`, {
        method: "PUT",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(409)
      const data = await res.json()
      expect(data.error).toBe("Conflict")
    })
  })

  describe("PUT /friends/:edgeId/reject", () => {
    it("should reject friend request and delete both edges", async () => {
      const edgeId = "edge1-uuid"

      // Mock profile lookup
      const mockProfileLookup = vi.fn().mockResolvedValue({
        data: mockUser1Profile,
        error: null,
      })

      // Mock edge lookup
      const mockEdgeLookup = vi.fn().mockResolvedValue({
        data: {
          id: edgeId,
          owner_id: "user2-uuid",
          friend_id: "user1-uuid", // Current user is recipient
          status: "pending",
        },
        error: null,
      })

      // Mock delete operations
      const mockDelete = vi.fn().mockResolvedValue({
        error: null,
      })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: mockEdgeLookup,
              }),
            }),
            delete: () => ({
              eq: mockDelete,
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}/reject`, {
        method: "PUT",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(204)
      expect(mockDelete).toHaveBeenCalledTimes(2) // Both edges deleted
    })

    it("should return 403 when user is not the recipient", async () => {
      const edgeId = "edge1-uuid"

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: edgeId,
                    owner_id: "user1-uuid", // Current user is initiator
                    friend_id: "user2-uuid",
                    status: "pending",
                  },
                  error: null,
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}/reject`, {
        method: "PUT",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data.error).toBe("Forbidden")
    })
  })

  describe("DELETE /friends/:edgeId", () => {
    it("should allow owner to delete friendship", async () => {
      const edgeId = "edge1-uuid"

      // Mock profile lookup
      const mockProfileLookup = vi.fn().mockResolvedValue({
        data: mockUser1Profile,
        error: null,
      })

      // Mock edge lookup where current user is owner
      const mockEdgeLookup = vi.fn().mockResolvedValue({
        data: {
          id: edgeId,
          owner_id: "user1-uuid", // Current user is owner
          friend_id: "user2-uuid",
          status: "accepted",
        },
        error: null,
      })

      // Mock delete operations
      const mockDelete = vi.fn().mockResolvedValue({
        error: null,
      })

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: mockProfileLookup,
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: mockEdgeLookup,
              }),
            }),
            delete: () => ({
              eq: mockDelete,
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}`, {
        method: "DELETE",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(204)
      expect(mockDelete).toHaveBeenCalledTimes(2) // Both edges deleted
    })

    it("should allow friend to delete friendship", async () => {
      const edgeId = "edge1-uuid"

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: edgeId,
                    owner_id: "user2-uuid",
                    friend_id: "user1-uuid", // Current user is friend
                    status: "accepted",
                  },
                  error: null,
                }),
              }),
            }),
            delete: () => ({
              eq: vi.fn().mockResolvedValue({
                error: null,
              }),
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}`, {
        method: "DELETE",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(204)
    })

    it("should return 403 when user is not involved in friendship", async () => {
      const edgeId = "edge1-uuid"

      mockSupabaseClient.from.mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: mockUser1Profile,
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === "friend_edges") {
          return {
            select: () => ({
              eq: () => ({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: edgeId,
                    owner_id: "user3-uuid", // Different user
                    friend_id: "user4-uuid", // Different user
                    status: "accepted",
                  },
                  error: null,
                }),
              }),
            }),
          }
        }
      })

      const res = await app.request(`/friends/${edgeId}`, {
        method: "DELETE",
        headers: {
          Authorization: "Bearer valid_token",
        },
      })

      expect(res.status).toBe(403)
      const data = await res.json()
      expect(data.error).toBe("Forbidden")
    })
  })
})
