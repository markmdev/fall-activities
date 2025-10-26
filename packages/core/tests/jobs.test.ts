import { describe, it, expect } from 'vitest'
import {
  JobStatus,
  JobStatusSchema,
  SingleGenerationParamsSchema,
  CompositeGenerationParamsSchema,
  GenerationJobSchema,
  GenerationStatusSchema,
  JobPayloadSchema,
  QueueJobSchema,
} from '../src/jobs/types'

describe('Job Types', () => {
  describe('JobStatusSchema', () => {
    it('should validate valid job statuses', () => {
      expect(() => JobStatusSchema.parse('pending')).not.toThrow()
      expect(() => JobStatusSchema.parse('processing')).not.toThrow()
      expect(() => JobStatusSchema.parse('completed')).not.toThrow()
      expect(() => JobStatusSchema.parse('failed')).not.toThrow()
    })

    it('should reject invalid job statuses', () => {
      expect(() => JobStatusSchema.parse('invalid')).toThrow()
      expect(() => JobStatusSchema.parse('')).toThrow()
      expect(() => JobStatusSchema.parse(null)).toThrow()
    })
  })

  describe('SingleGenerationParamsSchema', () => {
    it('should validate valid single generation params', () => {
      const validParams = {
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
        creatorId: '123e4567-e89b-12d3-a456-426614174002',
        generationType: 'manual' as const,
      }

      const result = SingleGenerationParamsSchema.parse(validParams)
      expect(result).toEqual(validParams)
    })

    it('should reject invalid UUIDs', () => {
      const invalidParams = {
        activityId: 'not-a-uuid',
        participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
        creatorId: '123e4567-e89b-12d3-a456-426614174002',
        generationType: 'manual' as const,
      }

      expect(() => SingleGenerationParamsSchema.parse(invalidParams)).toThrow()
    })

    it('should reject empty participant array', () => {
      const invalidParams = {
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        participantIds: [],
        creatorId: '123e4567-e89b-12d3-a456-426614174002',
        generationType: 'manual' as const,
      }

      expect(() => SingleGenerationParamsSchema.parse(invalidParams)).toThrow()
    })

    it('should reject invalid generation type', () => {
      const invalidParams = {
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
        creatorId: '123e4567-e89b-12d3-a456-426614174002',
        generationType: 'invalid' as const,
      }

      expect(() => SingleGenerationParamsSchema.parse(invalidParams)).toThrow()
    })
  })

  describe('CompositeGenerationParamsSchema', () => {
    it('should validate valid composite generation params', () => {
      const validParams = {
        sceneImageBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        participantAvatarBase64: ['iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='],
        activityName: 'Pumpkin Carving',
        participantCount: 2,
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        creatorId: '123e4567-e89b-12d3-a456-426614174001',
        participantIds: ['123e4567-e89b-12d3-a456-426614174002', '123e4567-e89b-12d3-a456-426614174003'],
      }

      const result = CompositeGenerationParamsSchema.parse(validParams)
      expect(result).toEqual(validParams)
    })

    it('should reject empty avatar array', () => {
      const invalidParams = {
        sceneImageBase64: 'base64string',
        participantAvatarBase64: [],
        activityName: 'Pumpkin Carving',
        participantCount: 2,
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        creatorId: '123e4567-e89b-12d3-a456-426614174001',
        participantIds: ['123e4567-e89b-12d3-a456-426614174002'],
      }

      expect(() => CompositeGenerationParamsSchema.parse(invalidParams)).toThrow()
    })

    it('should reject invalid participant count', () => {
      const invalidParams = {
        sceneImageBase64: 'base64string',
        participantAvatarBase64: ['base64string'],
        activityName: 'Pumpkin Carving',
        participantCount: 0,
        activityId: '123e4567-e89b-12d3-a456-426614174000',
        creatorId: '123e4567-e89b-12d3-a456-426614174001',
        participantIds: ['123e4567-e89b-12d3-a456-426614174002'],
      }

      expect(() => CompositeGenerationParamsSchema.parse(invalidParams)).toThrow()
    })
  })

  describe('GenerationJobSchema', () => {
    it('should validate successful job', () => {
      const validJob = {
        jobId: 'job_123',
        status: JobStatus.COMPLETED,
        imageUrl: 'https://example.com/image.png',
        metadata: {
          prompt: 'Test prompt',
          modelId: 'gemini-2.5-flash-image',
          generatedAt: new Date().toISOString(),
        },
      }

      const result = GenerationJobSchema.parse(validJob)
      expect(result).toEqual(validJob)
    })

    it('should validate failed job', () => {
      const validJob = {
        jobId: 'job_123',
        status: JobStatus.FAILED,
        error: 'Generation failed',
      }

      const result = GenerationJobSchema.parse(validJob)
      expect(result).toEqual(validJob)
    })

    it('should reject invalid URL', () => {
      const invalidJob = {
        jobId: 'job_123',
        status: JobStatus.COMPLETED,
        imageUrl: 'not-a-url',
      }

      expect(() => GenerationJobSchema.parse(invalidJob)).toThrow()
    })
  })

  describe('GenerationStatusSchema', () => {
    it('should validate valid status', () => {
      const validStatus = {
        jobId: 'job_123',
        status: JobStatus.PROCESSING,
        progress: 50,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const result = GenerationStatusSchema.parse(validStatus)
      expect(result).toEqual(validStatus)
    })

    it('should reject progress outside 0-100 range', () => {
      const invalidStatus = {
        jobId: 'job_123',
        status: JobStatus.PROCESSING,
        progress: 150,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      expect(() => GenerationStatusSchema.parse(invalidStatus)).toThrow()
    })

    it('should reject invalid datetime', () => {
      const invalidStatus = {
        jobId: 'job_123',
        status: JobStatus.PROCESSING,
        createdAt: 'not-a-date',
        updatedAt: new Date().toISOString(),
      }

      expect(() => GenerationStatusSchema.parse(invalidStatus)).toThrow()
    })
  })

  describe('JobPayloadSchema', () => {
    it('should validate single generation payload', () => {
      const validPayload = {
        type: 'single' as const,
        params: {
          activityId: '123e4567-e89b-12d3-a456-426614174000',
          participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
          creatorId: '123e4567-e89b-12d3-a456-426614174002',
          generationType: 'manual' as const,
        },
      }

      const result = JobPayloadSchema.parse(validPayload)
      expect(result).toEqual(validPayload)
    })

    it('should validate composite generation payload', () => {
      const validPayload = {
        type: 'composite' as const,
        params: {
          sceneImageBase64: 'base64string',
          participantAvatarBase64: ['base64string'],
          activityName: 'Pumpkin Carving',
          participantCount: 2,
          activityId: '123e4567-e89b-12d3-a456-426614174000',
          creatorId: '123e4567-e89b-12d3-a456-426614174001',
          participantIds: ['123e4567-e89b-12d3-a456-426614174002'],
        },
      }

      const result = JobPayloadSchema.parse(validPayload)
      expect(result).toEqual(validPayload)
    })

    it('should reject invalid payload type', () => {
      const invalidPayload = {
        type: 'invalid' as const,
        params: {},
      }

      expect(() => JobPayloadSchema.parse(invalidPayload)).toThrow()
    })
  })

  describe('QueueJobSchema', () => {
    it('should validate valid queue job', () => {
      const validQueueJob = {
        id: 'queue_job_123',
        payload: {
          type: 'single' as const,
          params: {
            activityId: '123e4567-e89b-12d3-a456-426614174000',
            participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
            creatorId: '123e4567-e89b-12d3-a456-426614174002',
            generationType: 'manual' as const,
          },
        },
        status: JobStatus.PENDING,
        attempts: 0,
        maxAttempts: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const result = QueueJobSchema.parse(validQueueJob)
      expect(result).toEqual(validQueueJob)
    })

    it('should reject negative attempts', () => {
      const invalidQueueJob = {
        id: 'queue_job_123',
        payload: {
          type: 'single' as const,
          params: {
            activityId: '123e4567-e89b-12d3-a456-426614174000',
            participantIds: ['123e4567-e89b-12d3-a456-426614174001'],
            creatorId: '123e4567-e89b-12d3-a456-426614174002',
            generationType: 'manual' as const,
          },
        },
        status: JobStatus.PENDING,
        attempts: -1,
        maxAttempts: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      expect(() => QueueJobSchema.parse(invalidQueueJob)).toThrow()
    })
  })
})
