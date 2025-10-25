# Fall Activities API

Backend API server for Fall Activities application, built with Hono framework.

## Overview

This API provides server-side operations for:
- Friend management
- Image generation operations
- Asset management
- Authentication and authorization

## Tech Stack

- **Framework**: Hono (ultrafast web framework on Web Standards)
- **Runtime**: Node.js (portable to Edge runtime)
- **Authentication**: Clerk JWT verification
- **Database**: Supabase (PostgreSQL with service role access)
- **Validation**: Zod with OpenAPI schema generation
- **Testing**: Vitest + Supertest

## Setup

### Prerequisites

- Node.js 18+
- pnpm (workspace manager)
- Clerk account with API keys
- Supabase project with service role key

### Environment Variables

Create a `.env` file in the repository root (or use `.env.local`):

```bash
# Clerk Authentication
CLERK_SECRET_KEY=sk_test_...

# Supabase Database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS (production only)
WEB_URL=https://fall-activities.com
```

See `docs/environment.md` for complete environment variable documentation.

### Installation

From the repository root:

```bash
pnpm install
```

## Development

### Start Dev Server

```bash
pnpm --filter api dev
```

Server runs at `http://localhost:3001` with hot reload enabled.

### Run Tests

```bash
# Run all tests
pnpm --filter api test

# Watch mode
pnpm --filter api test:watch
```

### Lint Code

```bash
pnpm --filter api lint
```

### Build for Production

```bash
pnpm --filter api build
```

### Start Production Server

```bash
pnpm --filter api start
```

## API Documentation

### Interactive Documentation

Visit `http://localhost:3001` for Swagger UI documentation.

OpenAPI schema available at `http://localhost:3001/doc`.

### Endpoints

#### Health Check

```http
GET /health
```

Returns service status, timestamp, and uptime. No authentication required.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-25T12:00:00.000Z",
  "uptime": 123.456
}
```

#### API v1 Routes

All routes under `/api/v1` require authentication via Clerk JWT.

**Authentication Header:**
```http
Authorization: Bearer <clerk_session_token>
```

Future endpoints:
- `GET /api/v1/friends` - List friends
- `POST /api/v1/generations` - Create generation
- `GET /api/v1/assets` - List assets

## Architecture

### Directory Structure

```
apps/api/
├── src/
│   ├── index.ts              # Main server entry point
│   ├── middleware/
│   │   ├── auth.ts           # Clerk JWT authentication
│   │   └── error-handler.ts  # Global error handling
│   ├── routes/
│   │   ├── health.ts         # Health check endpoint
│   │   └── v1/
│   │       └── index.ts      # API v1 routes
│   ├── lib/
│   │   └── supabase.ts       # Supabase client factory
│   └── types/
│       └── index.ts          # API-specific types
├── tests/
│   ├── health.test.ts        # Health endpoint tests
│   └── auth.test.ts          # Auth middleware tests
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

### Middleware Stack

Applied in order:

1. **Logger** - Request logging (Hono built-in)
2. **Request ID** - Unique ID per request (Hono built-in)
3. **Secure Headers** - Security headers (Hono built-in)
4. **CORS** - Cross-origin resource sharing
5. **Auth** - Clerk JWT verification (applied to `/api/v1/*` routes)
6. **Error Handler** - Global exception catching

### Error Response Format

All errors return JSON with consistent structure:

```json
{
  "error": "ErrorType",
  "message": "Human-readable error message",
  "status": 401
}
```

### Authentication Flow

1. Client obtains Clerk session token from frontend
2. Client includes token in `Authorization: Bearer <token>` header
3. API verifies JWT signature with Clerk's public key
4. API extracts user context (userId, sessionId, orgId)
5. User context available via `c.get('auth')` in route handlers

### Database Access

The API uses Supabase's service role key for backend operations:

- Bypasses Row Level Security (RLS)
- Full read/write access to all tables
- Use with caution and validate all inputs
- Import types from `@fall-activities/types` package

```typescript
import { createSupabaseClient } from "./lib/supabase.js"
import type { Database } from "@fall-activities/types"

const supabase = createSupabaseClient()
const { data, error } = await supabase.from("friends").select("*")
```

## Testing Strategy

### Unit Tests

Test individual functions and middleware in isolation with mocked dependencies.

### Integration Tests

Test full request/response cycles using Hono's test utilities:

```typescript
const app = new OpenAPIHono()
registerHealthRoutes(app)

const res = await app.request("/health")
expect(res.status).toBe(200)
```

### Authentication Tests

Auth middleware tests use mocked `verifyToken` from `@clerk/backend/jwt` to avoid real API calls.

## Performance Considerations

- Hono is optimized for edge runtimes (fast startup, low memory)
- Avoid Node-specific APIs in business logic to maintain portability
- Use connection pooling for Supabase (configured automatically)
- Consider adding rate limiting middleware (TODO - see future tasks)

## Security

- All API routes require authentication (except `/health` and `/doc`)
- JWT verification uses Clerk's battle-tested implementation
- Service role key stored securely in environment variables
- CORS configured to allow only trusted origins in production
- Secure headers applied globally via Hono middleware

## Deployment

### Node.js Platforms

Compatible with:
- Google Cloud Run
- AWS Lambda (via adapter)
- Vercel Functions
- Fly.io
- Railway
- Render

### Environment Configuration

Ensure all required environment variables are set in deployment platform.

### Health Checks

Use `GET /health` endpoint for:
- Kubernetes liveness/readiness probes
- Load balancer health checks
- Monitoring uptime checks

## Future Enhancements

- [ ] Rate limiting middleware
- [ ] Request validation middleware
- [ ] Metrics and monitoring (Prometheus/OpenTelemetry)
- [ ] API versioning strategy (v2, v3)
- [ ] WebSocket support for real-time features
- [ ] Caching layer (Redis)
- [ ] Background job processing (BullMQ)

## Troubleshooting

### Server won't start

- Check that all environment variables are set
- Verify port 3001 is not already in use
- Check logs for specific error messages

### Authentication failing

- Verify `CLERK_SECRET_KEY` is correct and starts with `sk_`
- Ensure JWT token is not expired
- Check token includes `Bearer ` prefix in Authorization header

### Database connection issues

- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are correct
- Check Supabase project is active and accessible
- Verify network connectivity to Supabase

## Resources

- [Hono Documentation](https://hono.dev/)
- [Clerk Backend SDK](https://clerk.com/docs/references/backend/overview)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)
- [Zod OpenAPI](https://github.com/honojs/middleware/tree/main/packages/zod-openapi)
- [Vitest Documentation](https://vitest.dev/)

## Support

For questions or issues, refer to:
- Project documentation in `docs/`
- Task briefs in `agent-work/tasks/`
- Architecture decisions in `memory.jsonl`
