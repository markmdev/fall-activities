# @fall-activities/core

Shared domain logic, service clients, and business rules for the fall-activities platform.

## Features

- **Storage Service**: Supabase Storage integration with signed URLs, image validation, and lifecycle management
- **Type-safe APIs**: Full TypeScript support with Zod schema validation
- **Comprehensive testing**: Unit tests with mocked Supabase client

## Installation

```bash
pnpm add @fall-activities/core
```

## Storage Service

The Storage Service provides secure image upload, retrieval, and lifecycle management using Supabase Storage.

### Setup

#### 1. Create Storage Buckets

Create two buckets in your Supabase dashboard:

- `profile-photos` - Private bucket for user profile photos
- `generated-images` - Private bucket for AI-generated images

Or use the provided SQL configuration:

```bash
psql $DATABASE_URL < packages/core/src/storage/bucket-setup.sql
```

#### 2. Configure Environment Variables

Add to your `.env` file:

```env
SUPABASE_URL=your-project-url
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_PROFILE_PHOTOS_BUCKET=profile-photos
SUPABASE_GENERATED_IMAGES_BUCKET=generated-images
```

#### 3. Initialize Service

```typescript
import { createClient } from '@supabase/supabase-js';
import { StorageService } from '@fall-activities/core';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

const storageService = new StorageService(supabase);
```

### Usage Examples

#### Upload Image

```typescript
import { StorageBucket } from '@fall-activities/core';

// Upload from File object (browser)
const file = document.getElementById('file-input').files[0];
const result = await storageService.upload({
  bucket: StorageBucket.PROFILE_PHOTOS,
  path: `${userId}/profile-photo.jpg`,
  file
});

console.log('Uploaded to:', result.path);
// => user-123/profile-photo.jpg

// Upload from Buffer (server)
const buffer = await fs.readFile('photo.jpg');
const result = await storageService.upload({
  bucket: StorageBucket.PROFILE_PHOTOS,
  path: `${userId}/profile-photo.jpg`,
  file: buffer,
  contentType: 'image/jpeg'
});
```

#### Generate Signed URL

```typescript
// Get signed URL with default expiry (7 days for photos, 1 hour for images)
const urlResult = await storageService.getSignedUrl({
  bucket: StorageBucket.PROFILE_PHOTOS,
  path: `${userId}/profile-photo.jpg`
});

console.log('Signed URL:', urlResult.signedUrl);
console.log('Expires at:', urlResult.expiresAt);

// Custom expiry (in seconds)
const urlResult = await storageService.getSignedUrl({
  bucket: StorageBucket.GENERATED_IMAGES,
  path: `${userId}/generated/image-1.jpg`,
  expiresIn: 60 * 60 * 24 // 24 hours
});
```

#### List Files

```typescript
// List all files in user's directory
const result = await storageService.listFiles({
  bucket: StorageBucket.PROFILE_PHOTOS,
  path: userId,
  limit: 50,
  sortBy: { column: 'created_at', order: 'desc' }
});

console.log('Files:', result.files);
console.log('Has more:', result.hasMore);

// Pagination
const nextPage = await storageService.listFiles({
  bucket: StorageBucket.PROFILE_PHOTOS,
  path: userId,
  limit: 50,
  offset: 50
});
```

#### Delete Files

```typescript
// Delete single file
await storageService.delete({
  bucket: StorageBucket.PROFILE_PHOTOS,
  paths: [`${userId}/old-photo.jpg`]
});

// Delete multiple files
await storageService.delete({
  bucket: StorageBucket.PROFILE_PHOTOS,
  paths: [
    `${userId}/photo1.jpg`,
    `${userId}/photo2.jpg`,
    `${userId}/photo3.jpg`
  ]
});
```

### Image Validation

The service automatically validates images before upload:

- **Supported formats**: JPEG, PNG, WebP
- **Max file size**: 10MB
- **Max dimensions**: 4096x4096px

```typescript
import { validateImage, validateImageWithDimensions } from '@fall-activities/core';

// Manual validation
try {
  const validation = validateImage(file);
  console.log('Valid image:', validation);
} catch (error) {
  console.error('Validation failed:', error.message);
}

// Validate with automatic dimension detection (browser only)
try {
  const validation = await validateImageWithDimensions(file);
  console.log('Image dimensions:', validation.width, 'x', validation.height);
} catch (error) {
  console.error('Invalid dimensions:', error.message);
}
```

### Automatic Purge Job

Schedule the purge job to clean up expired profile photos:

```typescript
import { purgeExpiredPhotos } from '@fall-activities/core';

// Run as scheduled job (cron, edge function, etc.)
const result = await purgeExpiredPhotos(supabase);

console.log('Processed:', result.processed);
console.log('Purged:', result.purged);
console.log('Errors:', result.errors);
```

#### Deploy as Supabase Edge Function

Create `supabase/functions/purge-expired-photos/index.ts`:

```typescript
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { scheduledPurgeHandler } from '@fall-activities/core';

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const result = await scheduledPurgeHandler(supabase);

  return new Response(JSON.stringify(result), {
    headers: { 'Content-Type': 'application/json' }
  });
});
```

Schedule via cron:

```bash
supabase functions deploy purge-expired-photos
supabase functions schedule purge-expired-photos --cron "0 2 * * *" # 2am daily
```

### Error Handling

All storage operations throw `StorageError` with specific error types:

```typescript
import { StorageError, StorageErrorType } from '@fall-activities/core';

try {
  await storageService.upload({
    bucket: StorageBucket.PROFILE_PHOTOS,
    path: `${userId}/photo.jpg`,
    file
  });
} catch (error) {
  if (error instanceof StorageError) {
    switch (error.type) {
      case StorageErrorType.VALIDATION_ERROR:
        console.error('Invalid file:', error.message);
        break;
      case StorageErrorType.UPLOAD_ERROR:
        console.error('Upload failed:', error.message);
        break;
      default:
        console.error('Storage error:', error.message);
    }
  }
}
```

### Storage Path Conventions

Organize files by user ID to enable proper RLS policies:

```typescript
// Profile photos
const profilePhotoPath = `${userId}/profile-${timestamp}.jpg`;

// Generated images
const generatedImagePath = `${userId}/generated/${requestId}.jpg`;

// Temporary uploads
const tempPath = `${userId}/temp/${uuid}.jpg`;
```

### Bucket Policies

The included RLS policies ensure:

1. Users can only upload/read/delete their own files
2. **Accepted friends** can read each other's generated images (status='accepted' required)
3. All operations require authentication
4. Files are organized by user ID for proper isolation

**Security Note**: The friends policy uses parentheses to ensure proper SQL operator precedence:

```sql
-- CORRECT: status='accepted' applies to BOTH OR branches
WHERE (
  (user_id = auth.uid() AND friend_id = target)
  OR
  (friend_id = auth.uid() AND user_id = target)
)
AND status = 'accepted'

-- WRONG: status='accepted' only applies to second branch
WHERE user_id = auth.uid() AND friend_id = target
   OR friend_id = auth.uid() AND user_id = target
   AND status = 'accepted'
```

See `packages/core/src/storage/bucket-setup.sql` for complete policy definitions.

## Development

### Run Tests

```bash
pnpm --filter @fall-activities/core test
```

### Watch Mode

```bash
pnpm --filter @fall-activities/core test:watch
```

### Lint

```bash
pnpm --filter @fall-activities/core lint
```

### Type Check

```bash
pnpm --filter @fall-activities/core build
```

## License

Private - Fall Activities Platform
