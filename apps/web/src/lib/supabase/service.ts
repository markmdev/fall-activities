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

  console.log('🔑 [Service Client] Creating service role client...')
  console.log('🔑 [Service Client] URL:', supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'NOT SET')
  console.log('🔑 [Service Client] Service Key:', supabaseServiceKey ? `${supabaseServiceKey.substring(0, 20)}...` : 'NOT SET')

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ [Service Client] Missing environment variables!')
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Ensure SUPABASE_PROJECT_URL and SUPABASE_SERVICE_ROLE_KEY are set.'
    )
  }

  const client = createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  console.log('✅ [Service Client] Service role client created successfully')
  return client
}
