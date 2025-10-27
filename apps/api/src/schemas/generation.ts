import { z } from "zod"

/**
 * Zod validation schemas for generation endpoints
 *
 * Provides type-safe request validation with detailed error messages
 */

/**
 * Schema for POST /v1/generations request body
 *
 * Validates:
 * - themeId: Must be valid UUID
 * - participantIds: Optional array of UUIDs (max 10 participants)
 * - customPrompt: Optional string (max 500 chars)
 *
 * Note: Selfie image is validated separately in multipart/form-data handler
 */
export const CreateGenerationSchema = z.object({
  themeId: z.string().uuid("Theme ID must be a valid UUID"),
  participantIds: z
    .array(z.string().uuid("Participant ID must be a valid UUID"))
    .max(10, "Maximum 10 participants allowed")
    .optional()
    .default([]),
  customPrompt: z
    .string()
    .max(500, "Custom prompt must be 500 characters or less")
    .optional(),
})

export type CreateGenerationInput = z.infer<typeof CreateGenerationSchema>

/**
 * Schema for GET /v1/generations/:id path parameter
 */
export const GenerationIdSchema = z.object({
  id: z.string().uuid("Generation ID must be a valid UUID"),
})

export type GenerationIdInput = z.infer<typeof GenerationIdSchema>

/**
 * Schema for GET /v1/generations query parameters
 *
 * Supports pagination and status filtering
 */
export const ListGenerationsSchema = z.object({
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
    .enum(["queued", "processing", "completed", "failed"])
    .optional(),
})

export type ListGenerationsInput = z.infer<typeof ListGenerationsSchema>

/**
 * Schema for worker job payload
 */
export const WorkerJobSchema = z.object({
  requestId: z.string().uuid("Request ID must be a valid UUID"),
})

export type WorkerJobInput = z.infer<typeof WorkerJobSchema>

/**
 * Schema for selfie image validation
 *
 * Used in multipart/form-data upload handler
 */
export const SelfieImageSchema = z.object({
  size: z
    .number()
    .max(10 * 1024 * 1024, "Image size must be 10MB or less"),
  type: z
    .string()
    .refine(
      (type) =>
        ["image/jpeg", "image/png", "image/webp"].includes(type),
      "Image must be JPEG, PNG, or WebP format"
    ),
})

export type SelfieImageInput = z.infer<typeof SelfieImageSchema>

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
 * Success response for POST /v1/generations
 */
export const CreateGenerationResponseSchema = z.object({
  jobId: z.string().uuid(),
  status: z.literal("queued"),
  statusUrl: z.string().url(),
})

export type CreateGenerationResponse = z.infer<typeof CreateGenerationResponseSchema>

/**
 * Generation status response for GET /v1/generations/:id
 */
export const GenerationStatusResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["queued", "processing", "completed", "failed"]),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
  failureReason: z.string().nullable(),
  theme: z.object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable(),
  }),
  assets: z
    .array(
      z.object({
        id: z.string().uuid(),
        url: z.string().url(),
        createdAt: z.string().datetime(),
      })
    )
    .optional(),
})

export type GenerationStatusResponse = z.infer<typeof GenerationStatusResponseSchema>

/**
 * List response for GET /v1/generations
 */
export const ListGenerationsResponseSchema = z.object({
  data: z.array(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["queued", "processing", "completed", "failed"]),
      createdAt: z.string().datetime(),
      theme: z.object({
        id: z.string().uuid(),
        name: z.string(),
        slug: z.string(),
      }),
    })
  ),
  pagination: z.object({
    limit: z.number().int(),
    offset: z.number().int(),
    total: z.number().int(),
  }),
})

export type ListGenerationsResponse = z.infer<typeof ListGenerationsResponseSchema>
