import { describe, it, expect, beforeEach } from 'vitest'
import { NanoBananaProvider } from '../src/providers/NanoBananaProvider'
import { JobStatus } from '../src/jobs/types'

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

    it('should have generateSingle method', () => {
      expect(typeof provider.generateSingle).toBe('function')
    })

    it('should have generateComposite method', () => {
      expect(typeof provider.generateComposite).toBe('function')
    })

    it('should have getStatus method', () => {
      expect(typeof provider.getStatus).toBe('function')
    })
  })

  describe('getStatus', () => {
    let provider: NanoBananaProvider

    beforeEach(() => {
      provider = new NanoBananaProvider('test-api-key')
    })

    it('should return failed status for non-existent job', async () => {
      const status = await provider.getStatus('non-existent-job-id')

      expect(status.jobId).toBe('non-existent-job-id')
      expect(status.status).toBe(JobStatus.FAILED)
      expect(status.error).toBe('Job not found')
      expect(status.createdAt).toBeDefined()
      expect(status.updatedAt).toBeDefined()
    })
  })
})
