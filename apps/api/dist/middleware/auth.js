import { createMiddleware } from "hono/factory";
import { verifyJwt } from "@clerk/backend/jwt";
/**
 * Clerk JWT authentication middleware
 * Verifies the Authorization header contains a valid Clerk session token
 * and attaches the authenticated user context to the request
 */
export function clerkAuth() {
    return createMiddleware(async (c, next) => {
        const authHeader = c.req.header("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            const response = {
                error: "Unauthorized",
                message: "Missing or invalid Authorization header",
                status: 401,
            };
            return c.json(response, 401);
        }
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        const secretKey = process.env.CLERK_SECRET_KEY;
        if (!secretKey) {
            const response = {
                error: "InternalServerError",
                message: "Server configuration error: missing CLERK_SECRET_KEY",
                status: 500,
            };
            return c.json(response, 500);
        }
        try {
            // Verify the JWT token with Clerk
            const payload = await verifyJwt(token, {
                key: secretKey,
            });
            // Extract user context from token payload
            const authContext = {
                userId: payload.sub,
                sessionId: payload.sid,
                orgId: payload.org_id,
            };
            // Attach auth context to request
            c.set("auth", authContext);
            await next();
        }
        catch (error) {
            console.error("JWT verification failed:", error);
            const response = {
                error: "Unauthorized",
                message: "Invalid or expired token",
                status: 401,
            };
            return c.json(response, 401);
        }
    });
}
//# sourceMappingURL=auth.js.map