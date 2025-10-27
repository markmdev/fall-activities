/**
 * Vitest setup file
 * Sets up environment variables required for tests
 */

// Set required environment variables for tests
process.env.QSTASH_TOKEN = "test_qstash_token"
process.env.QSTASH_CURRENT_SIGNING_KEY = "test_signing_key"
process.env.QSTASH_NEXT_SIGNING_KEY = "test_next_signing_key"
process.env.WORKER_URL = "http://localhost:3001/worker/process-generation"
process.env.SUPABASE_URL = "https://test.supabase.co"
process.env.SUPABASE_SERVICE_ROLE_KEY = "test_service_role_key"
process.env.CLERK_SECRET_KEY = "test_clerk_secret"
