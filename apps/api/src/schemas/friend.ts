import { z } from "zod"

/**
 * Zod validation schemas for friend management endpoints
 *
 * Provides type-safe request validation for friend requests, listings, and operations
 */

/**
 * Schema for POST /v1/friends request body
 *
 * Validates:
 * - friendUserId: Must be valid UUID of the friend to send request to
 */
export const CreateFriendRequestSchema = z.object({
  friendUserId: z.string().uuid("Friend user ID must be a valid UUID"),
})

export type CreateFriendRequestInput = z.infer<typeof CreateFriendRequestSchema>

/**
 * Schema for GET /v1/friends/:edgeId path parameter
 */
export const FriendEdgeIdSchema = z.object({
  edgeId: z.string().uuid("Edge ID must be a valid UUID"),
})

export type FriendEdgeIdInput = z.infer<typeof FriendEdgeIdSchema>

/**
 * Schema for GET /v1/friends query parameters
 *
 * Supports status filtering and pagination
 */
export const ListFriendsSchema = z.object({
  limit: z
    .string()
    .optional()
    .default("20")
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(100)),
  offset: z
    .string()
    .optional()
    .default("0")
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(0)),
  status: z
    .enum(["pending", "accepted", "blocked"])
    .optional(),
})

export type ListFriendsInput = z.infer<typeof ListFriendsSchema>

/**
 * Profile schema for friend data
 */
export const FriendProfileSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
})

export type FriendProfile = z.infer<typeof FriendProfileSchema>

/**
 * Common error response schema
 */
export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
})

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>

/**
 * Success response for POST /v1/friends
 */
export const CreateFriendRequestResponseSchema = z.object({
  edgeId: z.string().uuid(),
  status: z.literal("pending"),
  friend: FriendProfileSchema,
  createdAt: z.string().datetime(),
})

export type CreateFriendRequestResponse = z.infer<typeof CreateFriendRequestResponseSchema>

/**
 * Friend relationship item for GET /v1/friends
 */
export const FriendRelationshipSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "accepted", "blocked"]),
  friend: FriendProfileSchema,
  createdAt: z.string().datetime(),
})

export type FriendRelationship = z.infer<typeof FriendRelationshipSchema>

/**
 * List response for GET /v1/friends
 */
export const ListFriendsResponseSchema = z.object({
  data: z.array(FriendRelationshipSchema),
  pagination: z.object({
    limit: z.number().int(),
    offset: z.number().int(),
    total: z.number().int(),
  }),
})

export type ListFriendsResponse = z.infer<typeof ListFriendsResponseSchema>

/**
 * Success response for PUT /v1/friends/:edgeId/accept
 */
export const AcceptFriendResponseSchema = z.object({
  edgeId: z.string().uuid(),
  status: z.literal("accepted"),
  friend: FriendProfileSchema,
  acceptedAt: z.string().datetime(),
})

export type AcceptFriendResponse = z.infer<typeof AcceptFriendResponseSchema>
