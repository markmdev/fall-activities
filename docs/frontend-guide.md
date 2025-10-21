# Frontend Integration Guide

## Quick Start for Frontend Developers

This guide shows you how to use the backend APIs via React hooks. Everything is type-safe and ready to use!

---

## Available React Hooks

All hooks are exported from `@/hooks`:

```typescript
import {
  useActivities,
  useProfile,
  useSourcePhotos,
  useGenerateImage,
  useFeed,
  useImageDetails,
  useFriends,
  useLikes,
  useComments,
  useUserSearch,
} from '@/hooks'
```

---

## 1. Activities (Pumpkin Picking, etc.)

### `useActivities()`

Fetches all fall activities users can choose from.

```tsx
import { useActivities } from '@/hooks'

function ActivitySelector() {
  const { activities, loading, error } = useActivities()

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>

  return (
    <div>
      {activities.map((activity) => (
        <button key={activity.id}>
          {activity.emoji} {activity.name}
        </button>
      ))}
    </div>
  )
}
```

---

## 2. User Profile

### `useProfile(userId?)`

Get and manage user profiles, including avatar upload.

```tsx
import { useProfile } from '@/hooks'

function ProfilePage() {
  const { profile, loading, updateProfile, uploadAvatar, syncProfile } = useProfile()

  const handleUpdate = async () => {
    await updateProfile({
      display_name: 'New Name',
      bio: 'Fall enthusiast 🍂',
    })
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      await uploadAvatar(file)
      alert('Avatar uploaded! This will be used for AI generation.')
    } catch (error) {
      alert('Upload failed')
    }
  }

  const handleSync = async () => {
    await syncProfile() // Sync from Clerk (usually not needed with webhooks)
  }

  if (loading) return <div>Loading...</div>

  return (
    <div>
      <img src={profile?.avatar_url || '/default-avatar.png'} className="w-24 h-24 rounded-full" />
      <input type="file" accept="image/*" onChange={handleAvatarUpload} />

      <h1>{profile?.display_name}</h1>
      <p>{profile?.bio}</p>
      <button onClick={handleUpdate}>Update Profile</button>
    </div>
  )
}
```

**View Another User's Profile:**

```tsx
const { profile, loading } = useProfile('user-id-here')
```

---

## 3. Source Photos (for AI Generation)

### `useSourcePhotos(userId?)`

Upload, view, and manage source photos.

```tsx
import { useSourcePhotos } from '@/hooks'

function PhotoUpload() {
  const { photos, loading, uploadPhoto, deletePhoto, setPrimary } = useSourcePhotos()

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      await uploadPhoto(file, true) // isPrimary = true
      alert('Photo uploaded!')
    } catch (error) {
      alert('Upload failed')
    }
  }

  const handleDelete = async (photoId: string) => {
    await deletePhoto(photoId)
  }

  return (
    <div>
      <input type="file" accept="image/*" onChange={handleUpload} />

      <div className="grid grid-cols-3 gap-4">
        {photos.map((photo) => (
          <div key={photo.id} className="relative">
            <img src={photo.url} alt="Source" />
            {photo.is_primary && <span>⭐ Primary</span>}
            <button onClick={() => setPrimary(photo.id)}>Set Primary</button>
            <button onClick={() => handleDelete(photo.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 4. AI Image Generation

### `useGenerateImage()`

Generate AI images with friends doing fall activities.

```tsx
import { useGenerateImage, useActivities } from '@/hooks'

function ImageGenerator() {
  const { activities } = useActivities()
  const { generateImage, loading, error } = useGenerateImage()

  const handleGenerate = async () => {
    try {
      const result = await generateImage({
        activityId: activities[0].id, // Pumpkin Picking
        participantIds: ['friend1-id', 'friend2-id'],
        generationType: 'manual',
      })

      console.log('Generated:', result.imageUrl)
      console.log('Participants:', result.participants)
      console.log('Activity:', result.activity)
    } catch (err) {
      console.error('Generation failed:', err)
    }
  }

  return (
    <div>
      <button onClick={handleGenerate} disabled={loading}>
        {loading ? 'Generating...' : 'Generate Image'}
      </button>
      {error && <p>Error: {error}</p>}
    </div>
  )
}
```

**Important:** Users must have an avatar uploaded before generating images! The avatar is used as the source photo for AI generation.

---

## 5. Public Feed

### `useFeed(options?)`

Instagram-style feed with pagination.

```tsx
import { useFeed } from '@/hooks'

function Feed() {
  const { items, loading, loadMore, hasMore } = useFeed({
    limit: 20,
    autoLoad: true,
  })

  return (
    <div>
      <div className="grid gap-4">
        {items.map((item) => (
          <FeedCard key={item.id} item={item} />
        ))}
      </div>

      {hasMore && (
        <button onClick={loadMore} disabled={loading}>
          {loading ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  )
}

function FeedCard({ item }: { item: FeedItem }) {
  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <img src={item.creator.avatar_url || ''} className="w-8 h-8 rounded-full" />
        <span>{item.creator.display_name}</span>
        <span>{item.activity.emoji}</span>
      </div>

      <img src={item.imageUrl} alt={item.activity.name} className="w-full" />

      <div className="mt-2">
        <p>❤️ {item.likeCount} likes</p>
        <p>💬 {item.commentCount} comments</p>
      </div>

      <div className="text-sm text-gray-600">
        With: {item.participants.map((p) => p.display_name).join(', ')}
      </div>
    </div>
  )
}
```

---

## 6. Single Image Details

### `useImageDetails(imageId)`

Get full details for a specific image.

```tsx
import { useImageDetails } from '@/hooks'

function ImageModal({ imageId }: { imageId: string }) {
  const { image, loading, error } = useImageDetails(imageId)

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>
  if (!image) return null

  return (
    <div>
      <img src={image.imageUrl} alt={image.activity.name} />
      <h2>
        {image.activity.emoji} {image.activity.name}
      </h2>
      <p>By: {image.creator.display_name}</p>
      <p>Participants: {image.participants.map((p) => p.display_name).join(', ')}</p>
      <p>❤️ {image.likeCount} 💬 {image.commentCount}</p>
    </div>
  )
}
```

---

## Common Patterns

### Loading States

All hooks return `loading` boolean:

```tsx
const { data, loading } = useSomeHook()

if (loading) return <Spinner />
```

### Error Handling

All hooks return `error` string:

```tsx
const { data, error } = useSomeHook()

if (error) return <ErrorMessage message={error} />
```

### Refetching Data

Most hooks provide a `refetch` function:

```tsx
const { photos, refetch } = useSourcePhotos()

// After uploading:
await uploadPhoto(file)
refetch() // Refresh the list
```

---

## Complete Example: Image Generation Flow

```tsx
'use client'

import { useState } from 'react'
import {
  useActivities,
  useSourcePhotos,
  useGenerateImage,
  useProfile,
} from '@/hooks'

export default function GeneratePage() {
  const [selectedActivity, setSelectedActivity] = useState<string>('')
  const [selectedFriends, setSelectedFriends] = useState<string[]>([])

  const { profile } = useProfile()
  const { activities, loading: activitiesLoading } = useActivities()
  const { photos } = useSourcePhotos()
  const { generateImage, loading: generating, error } = useGenerateImage()

  const handleGenerate = async () => {
    if (!selectedActivity || selectedFriends.length === 0) {
      alert('Select activity and friends!')
      return
    }

    try {
      const result = await generateImage({
        activityId: selectedActivity,
        participantIds: [...selectedFriends, profile!.id],
        generationType: 'manual',
      })

      alert('Image generated! ' + result.imageUrl)
    } catch (err) {
      console.error(err)
    }
  }

  // Check if user has source photos
  if (photos.length === 0) {
    return (
      <div>
        <h1>Upload Source Photos First!</h1>
        <p>You need to upload at least one photo before generating images.</p>
      </div>
    )
  }

  return (
    <div className="p-8">
      <h1>Generate Fall Activity Image</h1>

      {/* Activity Selection */}
      <div className="mb-4">
        <h2>Choose Activity</h2>
        <div className="grid grid-cols-4 gap-2">
          {activities.map((activity) => (
            <button
              key={activity.id}
              onClick={() => setSelectedActivity(activity.id)}
              className={selectedActivity === activity.id ? 'bg-blue-500' : ''}
            >
              {activity.emoji} {activity.name}
            </button>
          ))}
        </div>
      </div>

      {/* Friend Selection (simplified - you'd fetch friends here) */}
      <div className="mb-4">
        <h2>Select Friends</h2>
        {/* Add friend selector component here */}
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={generating || !selectedActivity}
        className="bg-green-500 text-white px-6 py-2 rounded"
      >
        {generating ? 'Generating...' : 'Generate Image 🎨'}
      </button>

      {error && <p className="text-red-500 mt-2">Error: {error}</p>}
    </div>
  )
}
```

---

## Type Safety

All hooks are fully typed! TypeScript will autocomplete and catch errors:

```typescript
const { profile } = useProfile()

// TypeScript knows:
profile.display_name // string
profile.avatar_url // string | null
profile.id // string
```

---

## 7. Friends System

### `useFriends(statusFilter?)`

Manage friend requests and connections.

```tsx
import { useFriends } from '@/hooks'

function FriendsPage() {
  const { friends, loading, sendRequest, acceptRequest, removeFriend } = useFriends('accepted')

  return (
    <div>
      <h2>My Friends</h2>
      {friends.map((friend) => (
        <div key={friend.friendshipId}>
          <img src={friend.profile.avatar_url || ''} className="w-12 h-12 rounded-full" />
          <span>{friend.profile.display_name}</span>
          <button onClick={() => removeFriend(friend.friendshipId)}>Remove</button>
        </div>
      ))}
    </div>
  )
}
```

**Friend Requests (Pending):**

```tsx
function FriendRequests() {
  const { friends, acceptRequest, removeFriend } = useFriends('pending')

  return (
    <div>
      <h2>Friend Requests</h2>
      {friends
        .filter((f) => !f.isRequester) // Only show requests TO me
        .map((friend) => (
          <div key={friend.friendshipId}>
            <span>{friend.profile.display_name}</span>
            <button onClick={() => acceptRequest(friend.friendshipId)}>Accept</button>
            <button onClick={() => removeFriend(friend.friendshipId)}>Decline</button>
          </div>
        ))}
    </div>
  )
}
```

---

## 8. User Search

### `useUserSearch(options?)`

Search for users to add as friends.

```tsx
import { useUserSearch, useFriends } from '@/hooks'

function FindFriends() {
  const { results, loading, search } = useUserSearch()
  const { sendRequest } = useFriends()

  const handleAddFriend = async (userId: string) => {
    await sendRequest(userId)
    alert('Friend request sent!')
  }

  return (
    <div>
      <input
        type="text"
        placeholder="Search users..."
        onChange={(e) => search(e.target.value)}
      />
      {loading && <p>Searching...</p>}
      {results.map((user) => (
        <div key={user.id}>
          <span>{user.display_name} (@{user.username})</span>
          {user.friendshipStatus === 'none' && (
            <button onClick={() => handleAddFriend(user.id)}>Add Friend</button>
          )}
          {user.friendshipStatus === 'pending_sent' && <span>Request Sent</span>}
          {user.friendshipStatus === 'accepted' && <span>Friends ✓</span>}
        </div>
      ))}
    </div>
  )
}
```

See `docs/user-search-guide.md` for complete examples with debouncing and advanced filtering.

---

## 9. Likes

### `useLikes(imageId)`

Like and unlike images with optimistic updates.

```tsx
import { useLikes } from '@/hooks'

function LikeButton({ imageId }: { imageId: string }) {
  const { isLiked, likeCount, loading, toggleLike } = useLikes(imageId)

  return (
    <button onClick={toggleLike} disabled={loading}>
      {isLiked ? '❤️' : '🤍'} {likeCount}
    </button>
  )
}
```

**Features:**
- Optimistic UI updates (instant feedback)
- Automatically reverts on error
- Debounced to prevent spam

---

## 10. Comments

### `useComments(imageId)`

View, add, edit, and delete comments.

```tsx
import { useComments } from '@/hooks'
import { useState } from 'react'

function CommentSection({ imageId }: { imageId: string }) {
  const { comments, loading, addComment, deleteComment, loadMore, hasMore } = useComments(imageId)
  const [newComment, setNewComment] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    try {
      await addComment(newComment)
      setNewComment('')
    } catch (error) {
      alert('Failed to post comment')
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
        />
        <button type="submit">Post</button>
      </form>

      <div className="mt-4">
        {comments.map((comment) => (
          <div key={comment.id} className="mb-2">
            <div className="flex items-center gap-2">
              <img src={comment.profile.avatar_url || ''} className="w-8 h-8 rounded-full" />
              <strong>{comment.profile.display_name}</strong>
            </div>
            <p>{comment.content}</p>
            <button onClick={() => deleteComment(comment.id)}>Delete</button>
          </div>
        ))}
      </div>

      {hasMore && (
        <button onClick={loadMore} disabled={loading}>
          Load More Comments
        </button>
      )}
    </div>
  )
}
```

---

## Next Steps

1. **Realtime Updates**:
   - Use Supabase Realtime for live feed updates
   - Real-time notifications for likes/comments

2. **UI Polish**:
   - Image lightbox/modal
   - Skeleton loaders
   - Infinite scroll for feed

3. **Advanced Features**:
   - AI-suggested friend groups
   - Activity recommendations
   - User analytics

---

## Need Help?

- Check `/docs/api-documentation.md` for API details
- All hooks are in `/src/hooks/`
- All types are in `/src/types/`
- API routes are in `/src/app/api/`

Happy coding! 🚀
