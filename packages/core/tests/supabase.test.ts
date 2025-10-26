import { describe, it, expect, beforeEach } from 'vitest'
import { createServiceClient, createAnonClient } from '../src/supabase/client'

// Mock environment variables
const mockEnv = {
  SUPABASE_URL: 'https://test.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  SUPABASE_ANON_KEY: 'test-anon-key',
}

describe('Supabase Client', () => {
  beforeEach(() => {
    // Reset environment variables before each test
    process.env.SUPABASE_URL = mockEnv.SUPABASE_URL
    process.env.SUPABASE_SERVICE_ROLE_KEY = mockEnv.SUPABASE_SERVICE_ROLE_KEY
    process.env.SUPABASE_ANON_KEY = mockEnv.SUPABASE_ANON_KEY
  })

  describe('createServiceClient', () => {
    it('should create client with environment variables', () => {
      const client = createServiceClient()
      expect(client).toBeDefined()
    })

    it('should create client with explicit parameters', () => {
      const client = createServiceClient(
        'https://custom.supabase.co',
        'custom-service-key'
      )
      expect(client).toBeDefined()
    })

    it('should throw error when URL is missing', () => {
      delete process.env.SUPABASE_URL

      expect(() => createServiceClient()).toThrow(
        'Missing required environment variables'
      )
    })

    it('should throw error when service role key is missing', () => {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY

      expect(() => createServiceClient()).toThrow(
        'Missing required environment variables'
      )
    })
  })

  describe('createAnonClient', () => {
    it('should create client with environment variables', () => {
      const client = createAnonClient()
      expect(client).toBeDefined()
    })

    it('should create client with explicit parameters', () => {
      const client = createAnonClient(
        'https://custom.supabase.co',
        'custom-anon-key'
      )
      expect(client).toBeDefined()
    })

    it('should throw error when URL is missing', () => {
      delete process.env.SUPABASE_URL

      expect(() => createAnonClient()).toThrow(
        'Missing required environment variables'
      )
    })

    it('should throw error when anon key is missing', () => {
      delete process.env.SUPABASE_ANON_KEY

      expect(() => createAnonClient()).toThrow(
        'Missing required environment variables'
      )
    })
  })
})
