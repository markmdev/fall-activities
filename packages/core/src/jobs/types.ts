import { z } from 'zod'

/**
 * Job Types - Pure Business Logic Layer
 *
 * LAYER 1 - PURE EXECUTION (packages/core)
 *
 * These types support pure image generation execution only.
 * Job orchestration (creation, tracking, status management) belongs
 * in Layer 2 (API) and Layer 3 (Worker).
 *
 * Removed from this layer:
 * - JobStatus enum (no status tracking in core)
 * - jobId generation (no job management in core)
 * - SingleGenerationParams/CompositeGenerationParams (consolidated)
 * - GenerationJob (returns GenerationResult instead)
 * - GenerationStatus (no status tracking in core)
 * - QueueJob (belongs in worker layer)
 */

/**
 * Generation parameters schema
 *
 * All inputs required for pure image generation execution.
 * Caller must provide ALL data (no database fetches).
 */
export const GenerationParamsSchema = z.object({
  /**
   * Theme/activity name for prompt generation
   */
  themeName: z.string().min(1),

  /**
   * Creator's photo as base64 string (fresh selfie)
   */
  creatorPhotoBase64: z.string().min(1),

  /**
   * Participant photos as base64 strings (friend avatars)
   */
  participantPhotosBase64: z.array(z.string().min(1)),

  /**
   * Optional custom prompt override
   */
  customPrompt: z.string().optional(),
})

export type GenerationParams = z.infer<typeof GenerationParamsSchema>

/**
 * Pure generation result schema
 *
 * Output from pure image generation execution.
 * No job tracking, no storage URLs, no database IDs.
 */
export const GenerationResultSchema = z.object({
  /**
   * Generated image as base64 string
   */
  imageBase64: z.string().min(1),

  /**
   * Final prompt used for generation
   */
  prompt: z.string().min(1),

  /**
   * Model identifier (e.g., 'gemini-2.5-flash-image')
   */
  modelId: z.string().min(1),

  /**
   * Optional metadata (generation timestamp, config, etc.)
   */
  metadata: z.record(z.unknown()).optional(),
})

export type GenerationResult = z.infer<typeof GenerationResultSchema>

/**
 * DEPRECATED TYPES - For backward compatibility only
 *
 * These types are deprecated and should not be used in new code.
 * They exist only to prevent breaking changes in other packages
 * until those packages are updated to use the new architecture.
 *
 * Migration path:
 * - Remove jobId-based patterns from calling code
 * - Use GenerationParams -> GenerationResult directly
 * - Move job orchestration to API/Worker layers
 */

/**
 * @deprecated Use direct function calls instead of job tracking
 */
export const JobStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const

/**
 * @deprecated Use direct function calls instead of job tracking
 */
export type JobStatusType = typeof JobStatus[keyof typeof JobStatus]

/**
 * @deprecated Use direct function calls instead of job tracking
 */
export const JobStatusSchema = z.enum([
  JobStatus.PENDING,
  JobStatus.PROCESSING,
  JobStatus.COMPLETED,
  JobStatus.FAILED,
])

/**
 * @deprecated Use GenerationParams instead
 */
export const SingleGenerationParamsSchema = z.object({
  activityName: z.string().optional(),
  participantIds: z.array(z.string().uuid()).min(1),
  creatorId: z.string().uuid(),
  generationType: z.enum(['manual', 'suggested']).optional(),
})

/**
 * @deprecated Use GenerationParams instead
 */
export type SingleGenerationParams = z.infer<typeof SingleGenerationParamsSchema>

/**
 * @deprecated Use GenerationParams instead
 */
export const CompositeGenerationParamsSchema = z.object({
  sceneImageBase64: z.string(),
  participantAvatarBase64: z.array(z.string()).min(1),
  activityName: z.string(),
  participantCount: z.number().int().positive(),
  creatorId: z.string().uuid(),
  participantIds: z.array(z.string().uuid()).min(1),
})

/**
 * @deprecated Use GenerationParams instead
 */
export type CompositeGenerationParams = z.infer<typeof CompositeGenerationParamsSchema>

/**
 * @deprecated Use GenerationResult instead
 */
export const GenerationJobSchema = z.object({
  jobId: z.string(),
  status: JobStatusSchema,
  imageUrl: z.string().url().optional(),
  error: z.string().optional(),
  metadata: z.object({
    prompt: z.string().optional(),
    modelId: z.string().optional(),
    generatedAt: z.string().datetime().optional(),
  }).optional(),
})

/**
 * @deprecated Use GenerationResult instead
 */
export type GenerationJob = z.infer<typeof GenerationJobSchema>

/**
 * @deprecated Job status tracking belongs in API/Worker layers
 */
export const GenerationStatusSchema = z.object({
  jobId: z.string(),
  status: JobStatusSchema,
  progress: z.number().min(0).max(100).optional(),
  imageUrl: z.string().url().optional(),
  error: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

/**
 * @deprecated Job status tracking belongs in API/Worker layers
 */
export type GenerationStatus = z.infer<typeof GenerationStatusSchema>

/**
 * @deprecated Job queuing belongs in Worker layer
 */
export const JobPayloadSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('single'),
    params: SingleGenerationParamsSchema,
  }),
  z.object({
    type: z.literal('composite'),
    params: CompositeGenerationParamsSchema,
  }),
])

/**
 * @deprecated Job queuing belongs in Worker layer
 */
export type JobPayload = z.infer<typeof JobPayloadSchema>

/**
 * @deprecated Job queuing belongs in Worker layer
 */
export const QueueJobSchema = z.object({
  id: z.string(),
  payload: JobPayloadSchema,
  status: JobStatusSchema,
  attempts: z.number().int().min(0),
  maxAttempts: z.number().int().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  processedAt: z.string().datetime().optional(),
})

/**
 * @deprecated Job queuing belongs in Worker layer
 */
export type QueueJob = z.infer<typeof QueueJobSchema>
