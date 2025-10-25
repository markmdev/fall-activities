/**
 * Clerk JWT authentication middleware
 * Verifies the Authorization header contains a valid Clerk session token
 * and attaches the authenticated user context to the request
 */
export declare function clerkAuth(): import("hono").MiddlewareHandler<any, string, {}, Response | (Response & import("hono").TypedResponse<{
    error: string;
    message: string;
    status: number;
}, 500, "json">)>;
//# sourceMappingURL=auth.d.ts.map