When starting a new conversation with a user - always look at the docs located in docs/

---

# Fall Activities - AI Social Photo App

## Overview

A social app that generates AI images of you and your friends doing fun fall activities. Built for a 4-hour hackathon with focus on: **Fast, Functional, Flashy**.

### Core Features

1. **User Profiles** - Clerk authentication with Supabase profile sync
2. **Photo Upload** - Users upload 3-5 source photos for AI generation
3. **Friend Network** - Add friends and build your social graph
4. **AI Image Generation** - Generate images of friends doing fall activities
   - Manual selection (pick friends + activity)
   - AI suggestions (app suggests combinations)
5. **Public Feed** - Instagram-style feed of all generated images
6. **Social Engagement** - Likes and comments on generated images

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4
- **Authentication**: Clerk
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage
- **Realtime**: Supabase Realtime (live feed updates)
- **AI Generation**: [TBD - specify your image generation API]

---

## Database Schema

### Tables

#### 1. `profiles`
User profiles synced with Clerk authentication.

```sql
- id: uuid (PK)
- clerk_user_id: text (unique) - Clerk user identifier
- username: text
- display_name: text
- avatar_url: text - Supabase Storage URL
- bio: text (optional)
- created_at: timestamp
- updated_at: timestamp
```

#### 2. `source_photos`
Photos users upload for AI generation training.

```sql
- id: uuid (PK)
- profile_id: uuid (FK → profiles)
- storage_path: text - Supabase Storage path
- url: text - Public URL
- is_primary: boolean - Main profile photo
- uploaded_at: timestamp
```

#### 3. `friendships`
Bidirectional friend connections.

```sql
- id: uuid (PK)
- user_id: uuid (FK → profiles)
- friend_id: uuid (FK → profiles)
- status: enum ('pending', 'accepted', 'blocked')
- created_at: timestamp
- UNIQUE (user_id, friend_id)
```

#### 4. `activities`
Predefined fall activities for image generation.

```sql
- id: uuid (PK)
- name: text - "Pumpkin Picking", "Apple Orchard", etc.
- emoji: text - "🎃", "🍎", etc.
- prompt_template: text - AI prompt template
- is_active: boolean
- created_at: timestamp
```

**Seed Data:**
- 🎃 Pumpkin Picking
- 🍎 Apple Orchard
- 🌽 Corn Maze
- 🚜 Hayride
- 🍂 Leaf Peeping
- 🔥 Bonfire Night
- 🎭 Halloween Party
- 🥧 Pie Baking

#### 5. `generated_images`
AI-generated images of friends doing activities.

```sql
- id: uuid (PK)
- creator_id: uuid (FK → profiles) - Who generated it
- activity_id: uuid (FK → activities)
- image_url: text - Supabase Storage URL
- prompt: text - Actual prompt used for generation
- generation_type: enum ('manual', 'suggested')
- is_public: boolean (default true)
- created_at: timestamp
```

#### 6. `image_participants`
Many-to-many: which friends are in each generated image.

```sql
- id: uuid (PK)
- image_id: uuid (FK → generated_images)
- profile_id: uuid (FK → profiles)
- UNIQUE (image_id, profile_id)
```

#### 7. `likes`
Reactions to generated images.

```sql
- id: uuid (PK)
- image_id: uuid (FK → generated_images)
- profile_id: uuid (FK → profiles)
- created_at: timestamp
- UNIQUE (image_id, profile_id)
```

#### 8. `comments`
Comments on generated images.

```sql
- id: uuid (PK)
- image_id: uuid (FK → generated_images)
- profile_id: uuid (FK → profiles)
- content: text
- created_at: timestamp
- updated_at: timestamp
```

---

## Supabase Storage Buckets

1. **`source-photos`** - User-uploaded source photos
2. **`generated-images`** - AI-generated images
3. **`avatars`** - Profile avatars

All buckets: Public read, authenticated write with ownership policies.

---

## Row Level Security (RLS)

### Public Read, Authenticated Write Pattern

- **profiles**: Public read, own profile update only
- **source_photos**: Public read, own photos insert/update/delete
- **friendships**: Public read, own friendships insert/update
- **activities**: Public read, admin insert/update
- **generated_images**: Public read, creator can insert/update/delete
- **image_participants**: Public read, creator can insert/delete
- **likes**: Public read, authenticated insert, own delete
- **comments**: Public read, authenticated insert, own update/delete

---

## Development Workflow (4-Hour Hackathon)

### Hour 1: Foundation (DONE)
- ✅ Next.js setup
- ✅ Clerk integration
- ✅ Database schema design
- ✅ Supabase setup

### Hour 2: Core Features
- [ ] Profile creation/sync (Clerk → Supabase)
- [ ] Photo upload UI + Supabase Storage
- [ ] Friend system (add/accept/list)
- [ ] Activities display

### Hour 3: AI Generation
- [ ] AI image generation integration
- [ ] Manual selection UI (pick friends + activity)
- [ ] AI suggestion algorithm
- [ ] Image display on feed

### Hour 4: Social & Polish
- [ ] Feed implementation with Realtime
- [ ] Likes and comments
- [ ] UI polish with Tailwind
- [ ] Deployment

---

## API Patterns

### Supabase Client (Server Components)

```typescript
import { createClient } from '@/lib/supabase/server'

const supabase = await createClient()
const { data } = await supabase.from('profiles').select('*')
```

### Supabase Client (Client Components)

```typescript
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()
const { data } = await supabase.from('generated_images').select('*')
```

### Clerk → Supabase Profile Sync

```typescript
// After Clerk sign-up, create Supabase profile
await supabase.from('profiles').insert({
  clerk_user_id: user.id,
  username: user.username,
  display_name: user.fullName,
  avatar_url: user.imageUrl,
})
```

---

## Key Optimizations

1. **Indexed Queries** - All foreign keys indexed for fast lookups
2. **Realtime Feed** - Supabase Realtime on `generated_images` for instant updates
3. **Public-First Design** - Simple RLS rules, no complex privacy logic
4. **Predefined Activities** - Faster than custom prompts, better AI results
5. **Eager Loading** - Join profiles/activities in feed queries to minimize round-trips

---

## Notes for Future Development

- Add pagination to feed (cursor-based)
- Implement image caching (CDN)
- Add notifications for likes/comments
- Add image download feature
- Consider private/friends-only generation mode
- Add analytics for popular activities
- Implement user blocking/reporting