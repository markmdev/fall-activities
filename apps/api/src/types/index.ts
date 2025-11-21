import { Context } from "hono"

/**
 * Standard API error response format
 */
export interface ErrorResponse {
  error: string
  message: string
  status: number
  details?: Record<string, unknown>
}

/**
 * Authenticated user context from Clerk JWT
 */
export interface AuthContext {
  userId: string
  sessionId: string
  orgId?: string
}

/**
 * Extended Hono context with authenticated user
 */
export type AppContext = Context & {
  get(key: "auth"): AuthContext
}

/**
 * Environment variables required by the API
 */
export interface Env {
  PORT?: string
  NODE_ENV?: string
  CLERK_SECRET_KEY: string
  SUPABASE_URL: string
  SUPABASE_SERVICE_ROLE_KEY: string
}

/**
 * Extend Hono's ContextVariableMap to add our custom context variables
 */
declare module "hono" {
  interface ContextVariableMap {
    auth: AuthContext
    requestBody: unknown
  }
}
