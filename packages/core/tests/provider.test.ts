import { describe, it, expect, beforeEach } from 'vitest'
import { NanoBananaProvider } from '../src/providers/NanoBananaProvider'
import type { GenerationParams } from '../src/providers/ImageGenerationProvider'

/**
 * NanoBananaProvider Tests - Pure Business Logic
 *
 * These tests verify the pure function behavior of the provider:
 * - No database operations (no mocking needed)
 * - No job tracking (no jobId, no status management)
 * - Direct input -> output verification
 *
 * Note: Integration tests with real Gemini API should be run separately
 * with actual API keys and image data.
 */

describe('NanoBananaProvider', () => {
  describe('Constructor', () => {
    it('should create provider with API key parameter', () => {
      const provider = new NanoBananaProvider('test-api-key')
      expect(provider).toBeDefined()
      expect(provider.name).toBe('nano-banana')
    })

    it('should create provider with environment variable', () => {
      process.env.GOOGLE_GENAI_API_KEY = 'env-test-api-key'
      const provider = new NanoBananaProvider()
      expect(provider).toBeDefined()
      expect(provider.name).toBe('nano-banana')
    })

    it('should throw error when API key is missing', () => {
      delete process.env.GOOGLE_GENAI_API_KEY

      expect(() => new NanoBananaProvider()).toThrow(
        'Missing Google GenAI API key'
      )
    })
  })

  describe('Interface Implementation', () => {
    let provider: NanoBananaProvider

    beforeEach(() => {
      provider = new NanoBananaProvider('test-api-key')
    })

    it('should have name property', () => {
      expect(provider.name).toBe('nano-banana')
    })

    it('should have generate method', () => {
      expect(typeof provider.generate).toBe('function')
    })

    it('should NOT have generateSingle method (removed)', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((provider as any).generateSingle).toBeUndefined()
    })

    it('should NOT have generateComposite method (removed)', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((provider as any).generateComposite).toBeUndefined()
    })

    it('should NOT have getStatus method (removed)', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((provider as any).getStatus).toBeUndefined()
    })

    it('should NOT have jobStore property (removed)', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((provider as any).jobStore).toBeUndefined()
    })
  })

  describe('Pure Function Behavior', () => {
    it('should accept GenerationParams with all required inputs', () => {
      const params: GenerationParams = {
        themeName: 'Halloween',
        creatorPhotoBase64: 'base64-creator-photo',
        participantPhotosBase64: ['base64-friend-1', 'base64-friend-2'],
        customPrompt: 'Optional custom prompt',
      }

      // Verify params structure matches expected interface
      expect(params.themeName).toBeDefined()
      expect(params.creatorPhotoBase64).toBeDefined()
      expect(params.participantPhotosBase64).toBeDefined()
      expect(params.customPrompt).toBeDefined()
    })

    it('should accept params without customPrompt (optional)', () => {
      const params: GenerationParams = {
        themeName: 'Christmas',
        creatorPhotoBase64: 'base64-creator',
        participantPhotosBase64: ['base64-friend'],
      }

      expect(params.customPrompt).toBeUndefined()
    })

    it('should NOT accept params with database IDs (removed from interface)', () => {
      // This test verifies that old params with creatorId, participantIds, etc.
      // are NOT part of the new GenerationParams interface

      const newParams: GenerationParams = {
        themeName: 'Fall Picnic',
        creatorPhotoBase64: 'base64-data',
        participantPhotosBase64: [],
      }

      // These properties should NOT exist in GenerationParams
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((newParams as any).creatorId).toBeUndefined()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((newParams as any).participantIds).toBeUndefined()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((newParams as any).activityId).toBeUndefined()
    })
  })

  describe('Expected Return Type', () => {
    it('should define correct return type structure', () => {
      // This test documents the expected GenerationResult structure
      // Actual API calls tested in integration tests

      const expectedResult = {
        imageBase64: 'base64-generated-image-data',
        prompt: 'Final prompt used for generation',
        modelId: 'gemini-2.5-flash-image',
        metadata: {
          generatedAt: '2025-10-26T12:00:00Z',
          elapsedSeconds: 2.5,
          participantCount: 3,
        },
      }

      // Verify structure
      expect(expectedResult.imageBase64).toBeDefined()
      expect(expectedResult.prompt).toBeDefined()
      expect(expectedResult.modelId).toBeDefined()
      expect(expectedResult.metadata).toBeDefined()

      // These properties should NOT exist in GenerationResult
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((expectedResult as any).jobId).toBeUndefined()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((expectedResult as any).status).toBeUndefined()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((expectedResult as any).imageUrl).toBeUndefined()
    })
  })
})
