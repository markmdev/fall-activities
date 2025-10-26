import { z } from 'zod'

/**
 * Job status enumeration
 */
export const JobStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const

export type JobStatusType = typeof JobStatus[keyof typeof JobStatus]

/**
 * Zod schema for job status
 */
export const JobStatusSchema = z.enum([
  JobStatus.PENDING,
  JobStatus.PROCESSING,
  JobStatus.COMPLETED,
  JobStatus.FAILED,
])

/**
 * Single image generation parameters
 */
export const SingleGenerationParamsSchema = z.object({
  activityId: z.string().uuid().optional(), // Optional - for backward compatibility
  activityName: z.string().optional(), // Activity name for prompt generation
  participantIds: z.array(z.string().uuid()).min(1),
  creatorId: z.string().uuid(),
  generationType: z.enum(['manual', 'suggested']).optional(),
})

export type SingleGenerationParams = z.infer<typeof SingleGenerationParamsSchema>

/**
 * Composite (two-stage) image generation parameters
 */
export const CompositeGenerationParamsSchema = z.object({
  sceneImageBase64: z.string(),
  participantAvatarBase64: z.array(z.string()).min(1),
  activityName: z.string(),
  participantCount: z.number().int().positive(),
  activityId: z.string().uuid().optional(), // Optional - for backward compatibility
  creatorId: z.string().uuid(),
  participantIds: z.array(z.string().uuid()).min(1),
})

export type CompositeGenerationParams = z.infer<typeof CompositeGenerationParamsSchema>

/**
 * Generation job result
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

export type GenerationJob = z.infer<typeof GenerationJobSchema>

/**
 * Generation status response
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

export type GenerationStatus = z.infer<typeof GenerationStatusSchema>

/**
 * Job payload for queue worker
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

export type JobPayload = z.infer<typeof JobPayloadSchema>

/**
 * Queue job wrapper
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

export type QueueJob = z.infer<typeof QueueJobSchema>
