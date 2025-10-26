import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@fall-activities/types'

/**
 * Supabase client type with database schema
 */
export type TypedSupabaseClient = SupabaseClient<Database>

/**
 * Creates a Supabase client with service role key for backend operations.
 * This client bypasses Row Level Security (RLS) and should only be used
 * in trusted backend code (API server, background workers, etc.).
 *
 * @param url - Supabase project URL (defaults to SUPABASE_URL env var)
 * @param serviceRoleKey - Service role key (defaults to SUPABASE_SERVICE_ROLE_KEY env var)
 * @returns Typed Supabase client
 */
export function createServiceClient(
  url?: string,
  serviceRoleKey?: string
): TypedSupabaseClient {
  const supabaseUrl = url || process.env.SUPABASE_URL
  const supabaseKey = serviceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Missing required environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'
    )
  }

  return createClient<Database>(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

/**
 * Creates a Supabase client with anon key for client-side operations.
 * This client respects Row Level Security (RLS) policies.
 *
 * @param url - Supabase project URL (defaults to SUPABASE_URL env var)
 * @param anonKey - Anonymous/public key (defaults to SUPABASE_ANON_KEY env var)
 * @returns Typed Supabase client
 */
export function createAnonClient(
  url?: string,
  anonKey?: string
): TypedSupabaseClient {
  const supabaseUrl = url || process.env.SUPABASE_URL
  const supabaseAnonKey = anonKey || process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing required environment variables: SUPABASE_URL and SUPABASE_ANON_KEY'
    )
  }

  return createClient<Database>(supabaseUrl, supabaseAnonKey)
}
