# @fall-activities/core

Core domain logic, model orchestration interfaces, and business rules for the Fall Activities platform. This package houses shared code reused across API, web, and future React Native applications.

## Installation

```bash
pnpm install @fall-activities/core
```

## Features

- **Image Generation Provider Interface**: Abstract interface for swappable model backends
- **NanoBananaProvider**: Implementation using Google's Gemini Nano Banana (gemini-2.5-flash-image)
- **Supabase Client Wrappers**: Typed client utilities for database operations
- **Background Job Types**: Zod-validated contracts for queue worker integration
- **Type Safety**: Full TypeScript support with runtime validation

## Usage

### Image Generation

#### Using NanoBananaProvider

```typescript
import { NanoBananaProvider } from '@fall-activities/core'

// Initialize provider
const provider = new NanoBananaProvider(process.env.GOOGLE_GENAI_API_KEY)

// Single-stage generation
const job = await provider.generateSingle({
  activityId: 'activity-uuid',
  participantIds: ['user-1-uuid', 'user-2-uuid'],
  creatorId: 'creator-uuid',
  generationType: 'manual',
})

console.log('Job ID:', job.jobId)
console.log('Status:', job.status)
console.log('Image URL:', job.imageUrl)

// Check job status
const status = await provider.getStatus(job.jobId)
console.log('Current status:', status.status)
```

#### Two-stage (Composite) Generation

```typescript
import { NanoBananaProvider } from '@fall-activities/core'

const provider = new NanoBananaProvider()

// Generate composite image from scene + avatars
const job = await provider.generateComposite({
  sceneImageBase64: '...base64-encoded-scene...',
  participantAvatarBase64: ['...avatar1...', '...avatar2...'],
  activityName: 'Pumpkin Carving',
  participantCount: 2,
  activityId: 'activity-uuid',
  creatorId: 'creator-uuid',
  participantIds: ['user-1-uuid', 'user-2-uuid'],
})

console.log('Composite job:', job)
```

### Custom Provider Implementation

```typescript
import type { ImageGenerationProvider } from '@fall-activities/core'

class FluxProvider implements ImageGenerationProvider {
  readonly name = 'flux'

  async generateSingle(params) {
    // Your implementation
  }

  async generateComposite(params) {
    // Your implementation
  }

  async getStatus(jobId) {
    // Your implementation
  }
}
```

### Supabase Client Utilities

```typescript
import {
  createServiceClient,
  createAnonClient,
  getProfile,
  getProfiles,
  getActivity,
  getPrimarySourcePhoto,
  createGenerationRequest,
  updateGeneratedImage,
  linkImageParticipants,
} from '@fall-activities/core/supabase'

// Create service client (bypasses RLS, backend only)
const serviceClient = createServiceClient()

// Create anon client (respects RLS, client-side)
const anonClient = createAnonClient()

// Fetch user profile
const profile = await getProfile(serviceClient, 'user-uuid')

// Fetch multiple profiles
const profiles = await getProfiles(serviceClient, ['uuid-1', 'uuid-2'])

// Fetch activity
const activity = await getActivity(serviceClient, 'activity-uuid')

// Get primary source photo
const photoUrl = await getPrimarySourcePhoto(serviceClient, 'user-uuid')

// Create generation request
const generatedImage = await createGenerationRequest(serviceClient, {
  creatorId: 'creator-uuid',
  activityId: 'activity-uuid',
  status: 'pending',
  jobId: 'job-123',
})

// Update generated image
await updateGeneratedImage(serviceClient, 'image-uuid', {
  imageUrl: 'https://...',
  prompt: 'Generated prompt',
})

// Link participants to image
await linkImageParticipants(serviceClient, 'image-uuid', ['user-1', 'user-2'])
```

### Background Job Types

```typescript
import {
  JobStatus,
  SingleGenerationParamsSchema,
  CompositeGenerationParamsSchema,
  JobPayloadSchema,
  QueueJobSchema,
} from '@fall-activities/core/jobs'

// Validate job payload
const payload = JobPayloadSchema.parse({
  type: 'single',
  params: {
    activityId: 'activity-uuid',
    participantIds: ['user-uuid'],
    creatorId: 'creator-uuid',
    generationType: 'manual',
  },
})

// Validate queue job
const queueJob = QueueJobSchema.parse({
  id: 'queue-job-123',
  payload,
  status: JobStatus.PENDING,
  attempts: 0,
  maxAttempts: 3,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})
```

## Package Exports

### Main Export

```typescript
import { NanoBananaProvider, createServiceClient, JobStatus } from '@fall-activities/core'
```

### Subpath Exports

```typescript
// Provider interfaces and implementations
import { ImageGenerationProvider, NanoBananaProvider } from '@fall-activities/core/providers'

// Supabase utilities
import { createServiceClient, getProfile } from '@fall-activities/core/supabase'

// Job types and schemas
import { JobStatus, JobPayloadSchema } from '@fall-activities/core/jobs'
```

## Environment Variables

```bash
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# Google GenAI (for NanoBananaProvider)
GOOGLE_GENAI_API_KEY=your-google-genai-api-key
```

## Development

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Type checking
pnpm typecheck

# Lint
pnpm lint
```

## Architecture

This package enables:

- **Provider Abstraction**: Swap model backends without changing application code
- **Feature Flags**: A/B test different providers with weighted routing
- **Fallback Strategies**: Gracefully handle provider failures
- **Shared Logic**: Reuse domain logic across web, API, and mobile apps
- **Type Safety**: Runtime validation with Zod + compile-time types with TypeScript

## Related Packages

- `@fall-activities/types` - Database types and schemas
- `@fall-activities/config` - Shared configuration and environment parsing

## License

Private - Fall Activities Platform
