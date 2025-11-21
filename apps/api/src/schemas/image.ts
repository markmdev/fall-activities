import { z } from "zod"

/**
 * Zod validation schemas for image endpoints
 *
 * Provides type-safe request validation and response schemas
 */

/**
 * Schema for GET /v1/images/:assetId path parameter
 */
export const ImageIdSchema = z.object({
  id: z.string().uuid("Asset ID must be a valid UUID"),
})

export type ImageIdInput = z.infer<typeof ImageIdSchema>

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
 * Response schema for GET /v1/images/:assetId
 */
export const ImageResponseSchema = z.object({
  id: z.string().uuid(),
  requestId: z.string().uuid(),
  imageUrl: z.string().url(),
  assetType: z.string(),
  createdAt: z.string().datetime(),
})

export type ImageResponse = z.infer<typeof ImageResponseSchema>

/**
 * Participant profile schema
 */
export const ParticipantProfileSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().nullable(),
  username: z.string().nullable(),
  avatarUrl: z.string().url().nullable(),
})

export type ParticipantProfile = z.infer<typeof ParticipantProfileSchema>

/**
 * Participant with role schema
 */
export const ParticipantWithRoleSchema = z.object({
  profile: ParticipantProfileSchema,
  role: z.enum(["creator", "participant"]),
})

export type ParticipantWithRole = z.infer<typeof ParticipantWithRoleSchema>

/**
 * Response schema for GET /v1/images/:assetId/participants
 */
export const ParticipantsResponseSchema = z.array(ParticipantWithRoleSchema)

export type ParticipantsResponse = z.infer<typeof ParticipantsResponseSchema>
