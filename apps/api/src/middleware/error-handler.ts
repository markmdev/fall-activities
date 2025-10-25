import { Context } from "hono"
import { HTTPException } from "hono/http-exception"
import type { ErrorResponse } from "../types/index.js"

/**
 * Global error handler middleware
 * Catches all errors and returns consistent JSON error responses
 */
export function errorHandler(err: Error, c: Context) {
  console.error("Error:", err)

  // Handle Hono HTTP exceptions
  if (err instanceof HTTPException) {
    const response: ErrorResponse = {
      error: err.name,
      message: err.message,
      status: err.status,
    }
    return c.json(response, err.status)
  }

  // Handle generic errors
  const response: ErrorResponse = {
    error: "InternalServerError",
    message:
      process.env.NODE_ENV === "production"
        ? "An unexpected error occurred"
        : err.message,
    status: 500,
  }

  return c.json(response, 500)
}
