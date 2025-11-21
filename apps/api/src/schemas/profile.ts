import { z } from "zod"

/**
 * Zod validation schemas for profile endpoints
 *
 * Provides type-safe request validation with detailed error messages
 */

/**
 * Username validation rules:
 * - 3-20 characters
 * - Alphanumeric and underscore only
 * - Must start with alphanumeric character
 */
const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(
    /^[a-zA-Z0-9][a-zA-Z0-9_]*$/,
    "Username must start with alphanumeric and contain only alphanumeric characters and underscores"
  )

/**
 * Display name validation rules:
 * - 1-50 characters
 * - Any printable characters allowed
 */
const displayNameSchema = z
  .string()
  .min(1, "Display name must be at least 1 character")
  .max(50, "Display name must be at most 50 characters")
  .trim()

/**
 * Avatar URL validation rules:
 * - Valid URL format
 * - Max 500 characters
 * - HTTPS preferred for security
 */
const avatarUrlSchema = z
  .string()
  .url("Avatar URL must be a valid URL")
  .max(500, "Avatar URL must be at most 500 characters")

/**
 * Schema for PUT /v1/profile request body
 *
 * All fields are optional - allows partial updates
 * At least one field must be provided
 */
export const UpdateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    display_name: displayNameSchema.optional(),
    avatar_url: avatarUrlSchema.optional(),
  })
  .refine((data) => data.username || data.display_name || data.avatar_url, {
    message: "At least one field (username, display_name, or avatar_url) must be provided",
  })

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>

/**
 * Profile response schema for GET /v1/profile
 */
export const ProfileResponseSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string(), // Clerk user ID
  username: z.string(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})

export type ProfileResponse = z.infer<typeof ProfileResponseSchema>

/**
 * Common error response schema
 */
export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
})

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>
