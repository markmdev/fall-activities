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
# Clerk Authentication (required)
CLERK_SECRET_KEY=sk_test_...
# Get from: Clerk Dashboard → API Keys → Secret key

# Supabase Database (required)
SUPABASE_URL=https://your-project.supabase.co
# Get from: Supabase Dashboard → Project Settings → API → Project URL

SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
# Get from: Supabase Dashboard → Project Settings → API → service_role key
# WARNING: This key bypasses RLS. Never expose to client-side code.

# QStash Job Queue (required for image generation)
QSTASH_TOKEN=your_qstash_token
# Get from: Upstash Console → QStash → API Keys

QSTASH_CURRENT_SIGNING_KEY=your_current_signing_key
QSTASH_NEXT_SIGNING_KEY=your_next_signing_key
# Get from: Upstash Console → QStash → Signing Keys

WORKER_URL=http://localhost:3001
# Local: http://localhost:3001
# Production: https://api.fall-activities.com

# Server Configuration (optional)
PORT=3001
NODE_ENV=development

# CORS (production only)
WEB_URL=https://fall-activities.com
```

**Required Variables:**
- `CLERK_SECRET_KEY` - Verifies JWT tokens from Clerk authentication
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Backend access key (bypasses RLS)
- `QSTASH_TOKEN` - Upstash QStash API token for job queue
- `QSTASH_CURRENT_SIGNING_KEY` - QStash signature verification (current key)
- `QSTASH_NEXT_SIGNING_KEY` - QStash signature verification (next key for rotation)
- `WORKER_URL` - Base URL for worker endpoints

See `docs/environment.md` and `.env.example` for complete documentation.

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

##### GET /api/v1/me

Returns the authenticated user's profile from Supabase.

**Example Request:**
```bash
curl -H "Authorization: Bearer <your_clerk_token>" \
  http://localhost:3001/api/v1/me
```

**Success Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "clerk_user_id": "user_2abc123",
  "username": "johndoe",
  "display_name": "John Doe",
  "avatar_url": "https://img.clerk.com/...",
  "bio": "Creating memories with friends!",
  "created_at": "2024-01-01T00:00:00.000Z",
  "updated_at": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `401` - Missing or invalid authentication token
- `404` - Profile not found for authenticated user
- `500` - Internal server error

##### POST /api/v1/generations

Create a new async image generation request. Accepts a selfie upload, theme selection, and optional participants.

**Request:**
- Method: `POST`
- Headers: `Authorization: Bearer <clerk_token>`, `Content-Type: multipart/form-data`
- Body:
  - `selfie` (File, required) - JPEG/PNG/WebP image, max 10MB
  - `themeId` (UUID string, required) - Theme ID from themes table
  - `participantIds` (JSON array of UUIDs, optional) - Friend profiles to include, max 10
  - `customPrompt` (string, optional) - Custom prompt override, max 500 chars

**Success Response (202 Accepted):**
```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "queued",
  "statusUrl": "/v1/generations/550e8400-e29b-41d4-a716-446655440000"
}
```

**Error Responses:**
- `400` - Invalid request (missing selfie, invalid theme ID, invalid participant IDs, image too large)
- `401` - Missing/invalid authentication
- `403` - Participant is not an accepted friend
- `404` - Theme not found or participant not found
- `500` - Storage upload failed or QStash job enqueue failed

**Example:**
```bash
curl -X POST http://localhost:3001/api/v1/generations \
  -H "Authorization: Bearer <clerk_token>" \
  -F "selfie=@/path/to/selfie.jpg" \
  -F "themeId=550e8400-e29b-41d4-a716-446655440000" \
  -F 'participantIds=["friend-uuid-1", "friend-uuid-2"]' \
  -F "customPrompt=Create a spooky Halloween scene"
```

##### GET /api/v1/generations/:id

Get status and details of a specific generation request. Returns signed URLs for completed images (1 hour expiry).

**Success Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "createdAt": "2025-10-26T12:00:00.000Z",
  "completedAt": "2025-10-26T12:00:30.000Z",
  "failureReason": null,
  "theme": {
    "id": "theme-uuid",
    "name": "Halloween",
    "slug": "halloween",
    "description": "Spooky Halloween theme"
  },
  "assets": [
    {
      "id": "asset-uuid",
      "url": "https://supabase.co/storage/v1/object/sign/generated-images/...",
      "createdAt": "2025-10-26T12:00:30.000Z"
    }
  ]
}
```

**Status Values:**
- `queued` - Request created, waiting for worker to pick up
- `processing` - Worker is generating the image
- `completed` - Generation successful, assets available
- `failed` - Generation failed, see `failureReason`

**Error Responses:**
- `400` - Invalid generation ID format
- `401` - Missing/invalid authentication
- `403` - Not authorized to access this generation (not the creator)
- `404` - Generation request not found

##### GET /api/v1/generations

List the authenticated user's generation requests with pagination and filtering.

**Query Parameters:**
- `limit` (number, optional) - Results per page (1-100, default 20)
- `offset` (number, optional) - Offset for pagination (default 0)
- `status` (string, optional) - Filter by status (queued/processing/completed/failed)

**Success Response (200):**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "completed",
      "createdAt": "2025-10-26T12:00:00.000Z",
      "theme": {
        "id": "theme-uuid",
        "name": "Halloween",
        "slug": "halloween"
      }
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 42
  }
}
```

**Example:**
```bash
curl "http://localhost:3001/api/v1/generations?limit=10&status=completed" \
  -H "Authorization: Bearer <clerk_token>"
```

##### Future Endpoints

- `GET /api/v1/friends` - List friends
- `GET /api/v1/assets` - List assets

#### Worker Routes

Worker endpoints are internal routes called by QStash for async job processing. They use QStash signature verification instead of Clerk auth.

##### POST /worker/process-generation

Process a queued generation request. Called automatically by QStash after job is enqueued.

**Request:**
- Method: `POST`
- Headers: `upstash-signature` (QStash signature, required)
- Body:
  ```json
  {
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```

**Flow:**
1. Verify QStash signature
2. Fetch generation_request with theme, selfie, participants
3. Skip if already processing/completed (idempotency)
4. Update status to `processing`
5. Download creator selfie from storage
6. Download participant avatars from storage
7. Convert images to base64
8. Call NanoBananaProvider.generate() with params
9. Upload generated image to storage
10. Create generation_assets record
11. Update status to `completed`
12. On error: Update status to `failed`, return 500 (triggers QStash retry)

**Success Response (200):**
```json
{
  "success": true,
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "imageUrl": "https://supabase.co/storage/v1/object/public/generated-images/..."
}
```

**Error Responses:**
- `400` - Invalid job payload
- `401` - Missing/invalid QStash signature
- `404` - Generation request not found
- `500` - Generation failed (triggers QStash retry)

**QStash Configuration:**
- Retries: 3 attempts with exponential backoff
- Signature verification: Current + next keys for zero-downtime rotation
- Idempotency: Worker skips requests already processing/completed

## Architecture

### Directory Structure

```
apps/api/
├── src/
│   ├── index.ts              # Main server entry point
│   ├── middleware/
│   │   ├── auth.ts           # Clerk JWT authentication
│   │   ├── qstash-verify.ts  # QStash signature verification
│   │   └── error-handler.ts  # Global error handling
│   ├── routes/
│   │   ├── health.ts         # Health check endpoint
│   │   ├── v1/
│   │   │   ├── index.ts      # API v1 routes
│   │   │   ├── me.ts         # User profile endpoint
│   │   │   └── generations.ts # Generation endpoints
│   │   └── worker/
│   │       ├── index.ts      # Worker routes
│   │       └── process-generation.ts # Generation worker
│   ├── lib/
│   │   ├── supabase.ts       # Supabase client factory
│   │   └── qstash.ts         # QStash client wrapper
│   ├── schemas/
│   │   └── generation.ts     # Zod validation schemas
│   └── types/
│       └── index.ts          # API-specific types
├── tests/
│   ├── health.test.ts        # Health endpoint tests
│   ├── auth.test.ts          # Auth middleware tests
│   └── generations.test.ts   # Generation endpoints tests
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

The API uses Clerk for authentication with Supabase for data storage:

1. **Client Authentication**
   - Client obtains Clerk session token from frontend (via ClerkProvider)
   - Token is a signed JWT containing user claims (userId, sessionId, etc.)

2. **Request Authentication**
   - Client includes token in `Authorization: Bearer <token>` header
   - API middleware (`clerkAuth()`) intercepts all `/api/v1/*` requests

3. **Token Verification**
   - Middleware uses `@clerk/backend/jwt` to verify JWT signature
   - Verification uses `CLERK_SECRET_KEY` from environment
   - Invalid/expired tokens return 401 Unauthorized

4. **User Context**
   - Middleware extracts user claims from verified JWT
   - Auth context attached to request: `c.set('auth', { userId, sessionId, orgId })`
   - Route handlers access via `c.get('auth')`

5. **Profile Lookup**
   - Clerk `userId` is mapped to Supabase profile via `clerk_user_id` column
   - Each profile has unique `clerk_user_id` index for fast lookups

**Authentication Code Example:**
```typescript
import { clerkAuth } from "./middleware/auth.js"

// Apply to specific routes
app.use("/api/v1/*", clerkAuth())

// Access in route handler
app.get("/api/v1/me", async (c) => {
  const auth = c.get("auth")
  console.log(auth.userId) // Clerk user ID from JWT
})
```

### Database Access & Row Level Security

The API uses Supabase with Row Level Security (RLS) enabled on all user-facing tables.

#### Service Role Access

The API uses the service role key for backend operations:

```typescript
import { createSupabaseClient } from "./lib/supabase.js"
import type { Database } from "@fall-activities/types"

const supabase = createSupabaseClient()
const { data, error } = await supabase.from("profiles").select("*")
```

The service role client bypasses RLS by default, giving full read/write access. This is intentional for backend operations but requires careful input validation.

#### RLS Policies

RLS policies enforce data access controls at the database level. All policies use the `public.current_user_id()` function which reads from PostgreSQL's `current_setting('app.current_user_id')`.

**Enabled Tables:**
- `profiles` - User identity and metadata
- `source_photos` - User selfie uploads
- `friendships` - Friend relationships
- `generated_images` - AI-generated images
- `image_participants` - Multi-user image associations

**Policy Rules:**

1. **Profiles**
   - Users can read their own profile (`id = current_user_id()`)
   - Users can update their own profile fields (username, display_name, avatar_url, bio)

2. **Source Photos**
   - Users can manage (CRUD) only their own photos (`profile_id = current_user_id()`)

3. **Friendships**
   - Users can view friendships where they are requester or recipient
   - Users can create friendship requests as requester
   - Users can update/delete friendships they're involved in

4. **Generated Images**
   - Creators can manage their own images (`creator_id = current_user_id()`)
   - Participants can view public images they're tagged in
   - Private images only visible to creator

5. **Image Participants**
   - Creators can add/remove participants from their images
   - Users can view participant lists for accessible images

**Important Notes:**
- The service role key bypasses RLS. API code must implement authorization logic when using this client.
- For user-specific queries, the API can set the user context: `SELECT set_config('app.current_user_id', '<profile_id>', true)`
- RLS policies provide defense-in-depth but are not the primary authorization mechanism when using service role
- Future endpoints that proxy user queries directly should use RLS by setting the user context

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
