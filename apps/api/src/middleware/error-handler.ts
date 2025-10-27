import { Context } from "hono"
import { HTTPException } from "hono/http-exception"
import { ZodError } from "zod"
import type { ErrorResponse } from "../types/index.js"

/**
 * Global error handler middleware
 * Catches all errors and returns consistent JSON error responses
 */
export function errorHandler(err: Error, c: Context) {
  console.error("Error:", err)

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const response: ErrorResponse = {
      error: "ValidationError",
      message: "Invalid request data",
      status: 400,
      details: err.flatten(),
    }
    return c.json(response, 400)
  }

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
