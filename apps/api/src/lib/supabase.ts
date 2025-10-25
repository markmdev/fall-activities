import { createClient } from "@supabase/supabase-js"
import type { Database } from "@fall-activities/types"

/**
 * Creates a Supabase client with service role key for backend operations.
 * This client bypasses Row Level Security (RLS) and should only be used
 * in trusted backend code.
 */
export function createSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing required environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
    )
  }

  return createClient<Database>(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
