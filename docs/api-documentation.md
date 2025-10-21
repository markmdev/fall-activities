# Fall Activities - API Documentation

## Nano Banana (Gemini AI) Integration

This document describes the backend API for AI image generation using Google's Gemini 2.5 Flash Image model (Nano Banana).

---

## Setup

### Environment Variables

Make sure these variables are set in `.env.local`:

```env
GOOGLE_GENAI_API_KEY=your_api_key_here
SUPABASE_PROJECT_URL=https://your-project.supabase.co
SUPABASE_PUBLIC_KEY=your_supabase_anon_key
NEXT_PUBLIC_SUPABASE_PROJECT_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLIC_KEY=your_supabase_anon_key
```

### Supabase Storage Bucket

Ensure the `generated-images` bucket exists in Supabase Storage with public read access:

1. Go to Supabase Dashboard → Storage
2. Create bucket named `generated-images`
3. Set it to public
4. Configure RLS policies for authenticated uploads

---

## API Endpoints

### 1. GET /api/activities

Fetches all active fall activities.

**Authentication:** Not required (public endpoint)

**Response:**

```typescript
{
  "activities": [
    {
      "id": "uuid",
      "name": "Pumpkin Picking",
      "emoji": "🎃",
      "prompt_template": "picking pumpkins in a rustic farm with autumn leaves",
      "is_active": true,
      "created_at": "2024-01-01T00:00:00Z"
    }
    // ... more activities
  ]
}
```

**Example:**

```typescript
const response = await fetch('/api/activities')
const { activities } = await response.json()
```

---

### 2. POST /api/generate-image

Generates an AI image of participants doing a fall activity.

**Authentication:** Required (Clerk)

**Request Body:**

```typescript
{
  "activityId": "uuid",           // Activity to generate
  "participantIds": ["uuid"],     // Profile IDs to include
  "generationType": "manual"      // "manual" or "suggested"
}
```

**Response (201 Created):**

```typescript
{
  "imageId": "uuid",
  "imageUrl": "https://supabase.co/storage/.../image.png",
  "prompt": "Create a photorealistic image of...",
  "participants": [
    {
      "id": "uuid",
      "username": "johndoe",
      "displayName": "John Doe",
      "avatarUrl": "https://..."
    }
  ],
  "activity": {
    "id": "uuid",
    "name": "Pumpkin Picking",
    "emoji": "🎃"
  }
}
```

**Error Responses:**

- `401 UNAUTHORIZED` - Not authenticated
- `404 PROFILE_NOT_FOUND` - User profile not synced
- `404 ACTIVITY_NOT_FOUND` - Invalid activity ID
- `404 PARTICIPANTS_NOT_FOUND` - Invalid participant IDs
- `400 NO_SOURCE_PHOTOS` - Participants missing source photos
- `400 INVALID_REQUEST` - Missing/invalid request fields
- `500 GENERATION_FAILED` - AI generation failed

**Example:**

```typescript
const response = await fetch('/api/generate-image', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    activityId: 'activity-uuid',
    participantIds: ['user1-uuid', 'user2-uuid'],
    generationType: 'manual',
  }),
})

if (!response.ok) {
  const error = await response.json()
  console.error('Generation failed:', error)
  return
}

const { imageUrl, imageId } = await response.json()
console.log('Generated image:', imageUrl)
```

---

## Architecture

### Service Layer

**`nano-banana.service.ts`** - Core AI generation logic

- Fetches activity and participant data
- Retrieves source photos
- Builds Gemini API prompt
- Calls Gemini 2.5 Flash Image
- Uploads result to Supabase Storage
- Creates database records

**`storage.service.ts`** - Supabase Storage utilities

- Upload generated images
- Fetch source photos
- Convert URLs to base64

### Database Flow

1. `generated_images` - Main image record
2. `image_participants` - Links participants to images
3. `source_photos` - User-uploaded photos for personalization

---

## How It Works

### Image Generation Process

1. **Frontend** sends request to `/api/generate-image`
2. **API** authenticates user with Clerk
3. **API** validates request and fetches data:
   - Activity prompt template
   - Participant profiles
   - Source photos for each participant
4. **Nano Banana Service**:
   - Converts source photos to base64
   - Builds descriptive prompt using activity template
   - Calls Gemini API with multi-image composition
   - Receives base64 image response
5. **Storage Service** uploads image to Supabase
6. **Database** records are created:
   - `generated_images` entry
   - `image_participants` entries
7. **Response** returned with image URL and metadata

### Prompt Strategy

The service uses multi-image composition:

```
Input: [Photo1, Photo2, ..., PhotoN] + Text Prompt
Output: Generated image with all faces composed into scene

Prompt Template:
"Create a photorealistic image of N friends {activity_template}.
Ensure all faces are clearly visible and recognizable.
The scene should have a cozy fall atmosphere with warm lighting.
Make it look natural and authentic. Square composition (1:1)."
```

---

## Prerequisites for Image Generation

### Users Must Have:

1. **Source Photos** uploaded to `source_photos` table
   - At least one photo per participant
   - Ideally marked as `is_primary`
2. **Active Activities** in database
3. **Clerk Authentication** set up

### Database Setup:

Ensure these tables exist with proper RLS policies:

- `profiles`
- `source_photos`
- `activities`
- `generated_images`
- `image_participants`

---

## Testing

### Quick Test Script

```typescript
// 1. Fetch activities
const activities = await fetch('/api/activities').then((r) => r.json())
console.log('Available activities:', activities)

// 2. Generate image
const result = await fetch('/api/generate-image', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    activityId: activities.activities[0].id,
    participantIds: ['your-profile-id'],
    generationType: 'manual',
  }),
}).then((r) => r.json())

console.log('Generated:', result.imageUrl)
```

---

## Error Handling

All errors follow this format:

```typescript
{
  "error": "ERROR_CODE",
  "message": "Human-readable message",
  "details": "Additional context (optional)"
}
```

Common error codes:

- `UNAUTHORIZED` - Not logged in
- `PROFILE_NOT_FOUND` - Profile sync issue
- `ACTIVITY_NOT_FOUND` - Invalid activity
- `PARTICIPANTS_NOT_FOUND` - Invalid participant IDs
- `NO_SOURCE_PHOTOS` - Missing source photos
- `INVALID_REQUEST` - Bad request data
- `GENERATION_FAILED` - AI generation error
- `DATABASE_ERROR` - Supabase error
- `INTERNAL_ERROR` - Unexpected error

---

## Performance Notes

- Image generation takes ~5-15 seconds
- Larger participant groups may take longer
- Consider implementing loading states in frontend
- Images are 1024x1024px (1:1 aspect ratio)
- All images include SynthID watermark (Gemini default)

---

## Future Enhancements

- Rate limiting per user
- Retry logic for failed generations
- Image variation support (generate multiple options)
- Custom aspect ratios
- Batch generation
- Progress tracking via webhooks
