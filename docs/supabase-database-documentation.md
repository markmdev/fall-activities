# Supabase Database Documentation

## Overview

This document provides comprehensive documentation for all Supabase tables in the Fall Activities project. The database is designed to support a social platform for fall activities with image generation, user profiles, friendships, and social interactions.

## Database Schema Summary

The database consists of **8 main tables** with the following relationships:
- **Core Tables**: `profiles`, `activities`
- **Content Tables**: `generated_images`, `source_photos`
- **Social Tables**: `friendships`, `likes`, `comments`, `image_participants`

## Table Documentation

### 1. `profiles` Table

**Purpose**: Stores user profile information linked to Clerk authentication.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique profile identifier |
| `clerk_user_id` | `text` | UNIQUE, NOT NULL | - | Clerk authentication user ID |
| `username` | `text` | NOT NULL | - | User's chosen username |
| `display_name` | `text` | NOT NULL | - | User's display name |
| `avatar_url` | `text` | NULLABLE | - | URL to user's avatar image |
| `bio` | `text` | NULLABLE | - | User's biography/description |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Profile creation timestamp |
| `updated_at` | `timestamptz` | NOT NULL | `now()` | Last profile update timestamp |

**Relationships**:
- **One-to-Many**: `profiles` → `generated_images` (creator_id)
- **One-to-Many**: `profiles` → `source_photos` (profile_id)
- **One-to-Many**: `profiles` → `friendships` (user_id, friend_id)
- **One-to-Many**: `profiles` → `likes` (profile_id)
- **One-to-Many**: `profiles` → `comments` (profile_id)
- **One-to-Many**: `profiles` → `image_participants` (profile_id)

**RLS**: Enabled

---

### 2. `activities` Table

**Purpose**: Defines available fall activities with their prompt templates for AI image generation.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique activity identifier |
| `name` | `text` | NOT NULL | - | Activity name (e.g., "Pumpkin Carving") |
| `emoji` | `text` | NOT NULL | - | Emoji representing the activity |
| `prompt_template` | `text` | NOT NULL | - | AI prompt template for image generation |
| `is_active` | `boolean` | NOT NULL | `true` | Whether the activity is currently available |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Activity creation timestamp |

**Relationships**:
- **One-to-Many**: `activities` → `generated_images` (activity_id)

**RLS**: Enabled

**Current Data**: 10 rows (activities are pre-populated)

---

### 3. `generated_images` Table

**Purpose**: Stores AI-generated images created by users for various activities.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique image identifier |
| `creator_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the user who created the image |
| `activity_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the activity this image represents |
| `image_url` | `text` | NOT NULL | - | URL to the generated image |
| `prompt` | `text` | NOT NULL | - | The prompt used to generate the image |
| `generation_type` | `generation_type` | NOT NULL | `'manual'` | How the image was generated (manual/suggested) |
| `is_public` | `boolean` | NOT NULL | `true` | Whether the image is visible to other users |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Image creation timestamp |

**Enums**:
- `generation_type`: `'manual'` | `'suggested'`

**Relationships**:
- **Many-to-One**: `generated_images` → `profiles` (creator_id)
- **Many-to-One**: `generated_images` → `activities` (activity_id)
- **One-to-Many**: `generated_images` → `likes` (image_id)
- **One-to-Many**: `generated_images` → `comments` (image_id)
- **One-to-Many**: `generated_images` → `image_participants` (image_id)

**RLS**: Enabled

---

### 4. `source_photos` Table

**Purpose**: Stores user-uploaded source photos that can be used for AI image generation.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique photo identifier |
| `profile_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the user who uploaded the photo |
| `storage_path` | `text` | NOT NULL | - | Path to the file in Supabase Storage |
| `url` | `text` | NOT NULL | - | Public URL to access the photo |
| `is_primary` | `boolean` | NOT NULL | `false` | Whether this is the user's primary photo |
| `uploaded_at` | `timestamptz` | NOT NULL | `now()` | Photo upload timestamp |

**Relationships**:
- **Many-to-One**: `source_photos` → `profiles` (profile_id)

**RLS**: Enabled

---

### 5. `friendships` Table

**Purpose**: Manages friend relationships between users.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique friendship identifier |
| `user_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the user who initiated the friendship |
| `friend_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the friend |
| `status` | `friendship_status` | NOT NULL | `'pending'` | Current status of the friendship |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Friendship creation timestamp |

**Enums**:
- `friendship_status`: `'pending'` | `'accepted'` | `'blocked'`

**Relationships**:
- **Many-to-One**: `friendships` → `profiles` (user_id)
- **Many-to-One**: `friendships` → `profiles` (friend_id)

**RLS**: Enabled

**Unique Constraints**: 
- `(user_id, friend_id)` - Prevents duplicate friendships

---

### 6. `likes` Table

**Purpose**: Tracks user likes on generated images.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique like identifier |
| `image_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the liked image |
| `profile_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the user who liked the image |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Like timestamp |

**Relationships**:
- **Many-to-One**: `likes` → `generated_images` (image_id)
- **Many-to-One**: `likes` → `profiles` (profile_id)

**RLS**: Enabled

**Unique Constraints**: 
- `(image_id, profile_id)` - Prevents duplicate likes from the same user

---

### 7. `comments` Table

**Purpose**: Stores user comments on generated images.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique comment identifier |
| `image_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the commented image |
| `profile_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the user who wrote the comment |
| `content` | `text` | NOT NULL | - | Comment text content |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Comment creation timestamp |
| `updated_at` | `timestamptz` | NOT NULL | `now()` | Last comment update timestamp |

**Relationships**:
- **Many-to-One**: `comments` → `generated_images` (image_id)
- **Many-to-One**: `comments` → `profiles` (profile_id)

**RLS**: Enabled

---

### 8. `image_participants` Table

**Purpose**: Tracks which users are participants/tagged in generated images.

**Columns**:
| Column | Type | Constraints | Default | Description |
|--------|------|-------------|---------|-------------|
| `id` | `uuid` | PRIMARY KEY | `gen_random_uuid()` | Unique participant identifier |
| `image_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the image |
| `profile_id` | `uuid` | FOREIGN KEY, NOT NULL | - | ID of the participating user |
| `created_at` | `timestamptz` | NOT NULL | `now()` | Participation timestamp |

**Relationships**:
- **Many-to-One**: `image_participants` → `generated_images` (image_id)
- **Many-to-One**: `image_participants` → `profiles` (profile_id)

**RLS**: Enabled

**Unique Constraints**: 
- `(image_id, profile_id)` - Prevents duplicate participation entries

---

## Database Enums

### `friendship_status`
- `'pending'` - Friend request sent, awaiting acceptance
- `'accepted'` - Friendship confirmed by both parties
- `'blocked'` - User has blocked the other user

### `generation_type`
- `'manual'` - Image generated by user manually
- `'suggested'` - Image generated from AI suggestions

---

## Key Relationships

### User-Centric Relationships
- **Profile** → **Generated Images** (1:many) - Users can create multiple images
- **Profile** → **Source Photos** (1:many) - Users can upload multiple source photos
- **Profile** → **Friendships** (1:many) - Users can have multiple friendships
- **Profile** → **Likes** (1:many) - Users can like multiple images
- **Profile** → **Comments** (1:many) - Users can comment on multiple images
- **Profile** → **Image Participants** (1:many) - Users can be tagged in multiple images

### Content-Centric Relationships
- **Generated Image** → **Likes** (1:many) - Images can receive multiple likes
- **Generated Image** → **Comments** (1:many) - Images can have multiple comments
- **Generated Image** → **Image Participants** (1:many) - Images can have multiple participants
- **Activity** → **Generated Images** (1:many) - Activities can have multiple generated images

### Social Graph
- **Friendships** create a bidirectional social graph between users
- **Image Participants** create connections between users and shared content
- **Likes and Comments** create engagement metrics for content

---

## Security & Access Control

### Row Level Security (RLS)
All tables have RLS enabled, ensuring that:
- Users can only access their own data and public content
- Proper authentication is required for all operations
- Data isolation between users is maintained

### Authentication Integration
- Uses Clerk for user authentication
- `clerk_user_id` in profiles table links to Clerk's user system
- Supabase handles database-level security and access control

---

## Usage Patterns

### Content Creation Flow
1. User uploads source photos → `source_photos` table
2. User selects activity → `activities` table
3. AI generates image using activity prompt → `generated_images` table
4. Other users can like/comment → `likes`/`comments` tables

### Social Interaction Flow
1. Users send friend requests → `friendships` table
2. Users tag friends in images → `image_participants` table
3. Users engage with content → `likes`/`comments` tables

### Data Relationships
- **Activities** provide the foundation for content creation
- **Profiles** serve as the central user entity
- **Generated Images** are the primary content type
- **Social tables** (friendships, likes, comments) enable user interaction

---

## Technical Notes

### UUID Usage
All primary keys use UUIDs for better distributed system compatibility and security.

### Timestamps
All tables include `created_at` timestamps, with some including `updated_at` for tracking modifications.

### Default Values
- UUIDs are auto-generated using `gen_random_uuid()`
- Timestamps default to `now()`
- Boolean flags have sensible defaults (`true` for active states, `false` for optional features)

### Foreign Key Constraints
All foreign key relationships are properly constrained to maintain referential integrity.

### Unique Constraints
Prevent duplicate relationships (e.g., multiple likes from same user, duplicate friendships).

---

## API Integration

The database is designed to work seamlessly with:
- **Supabase Client Libraries** for real-time subscriptions
- **Next.js API Routes** for server-side operations
- **Clerk Authentication** for user management
- **Supabase Storage** for file uploads
- **AI Services** for image generation

This schema supports a full-featured social platform for fall activities with robust user management, content creation, and social interaction capabilities.
