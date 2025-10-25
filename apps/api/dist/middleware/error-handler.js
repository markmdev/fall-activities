import { HTTPException } from "hono/http-exception";
/**
 * Global error handler middleware
 * Catches all errors and returns consistent JSON error responses
 */
export function errorHandler(err, c) {
    console.error("Error:", err);
    // Handle Hono HTTP exceptions
    if (err instanceof HTTPException) {
        const response = {
            error: err.name,
            message: err.message,
            status: err.status,
        };
        return c.json(response, err.status);
    }
    // Handle generic errors
    const response = {
        error: "InternalServerError",
        message: process.env.NODE_ENV === "production"
            ? "An unexpected error occurred"
            : err.message,
        status: 500,
    };
    return c.json(response, 500);
}
//# sourceMappingURL=error-handler.js.map