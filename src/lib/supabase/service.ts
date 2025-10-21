import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

/**
 * Creates a Supabase client with SERVICE ROLE privileges
 *
 * ⚠️ IMPORTANT SECURITY NOTES:
 * - This client BYPASSES Row Level Security (RLS)
 * - Only use in server-side code (API routes, webhooks)
 * - NEVER expose to client-side code
 * - Only use for system operations (profile creation, admin tasks)
 *
 * Use cases:
 * - Creating profiles during sign-up (before RLS can authenticate)
 * - Webhook handlers (system operations)
 * - Admin operations that need to bypass RLS
 *
 * @returns Supabase client with admin privileges
 */
export function createServiceClient() {
  const supabaseUrl = process.env.SUPABASE_PROJECT_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Ensure SUPABASE_PROJECT_URL and SUPABASE_SERVICE_ROLE_KEY are set.'
    )
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
