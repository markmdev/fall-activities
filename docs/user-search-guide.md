# User Search Guide

This guide explains how to use the user search API and `useUserSearch` hook to find and add friends.

---

## Overview

The user search feature allows users to:
- Search for other users by username or display name
- See friendship status for each result
- Exclude existing friends from results (optional)
- Implement friend discovery flows

---

## API Endpoint

### `GET /api/users/search`

Search for users by username or display name.

**Query Parameters:**
- `q` (required): Search query (min 2 characters)
- `limit` (optional): Results per page (default: 20, max: 50)
- `excludeFriends` (optional): Exclude existing friends (default: true)

**Example Request:**
```typescript
const response = await fetch('/api/users/search?q=john&limit=10')
const data = await response.json()
```

**Response:**
```json
{
  "users": [
    {
      "id": "user-uuid-1",
      "username": "johndoe",
      "display_name": "John Doe",
      "avatar_url": "https://...",
      "friendshipStatus": "none"
    },
    {
      "id": "user-uuid-2",
      "username": "john_smith",
      "display_name": "John Smith",
      "avatar_url": null,
      "friendshipStatus": "pending_sent"
    }
  ]
}
```

**Friendship Status Values:**
- `none`: Not friends, no pending request
- `pending_sent`: Current user sent a friend request (waiting for acceptance)
- `pending_received`: Other user sent a friend request (can accept)
- `accepted`: Already friends

---

## React Hook: `useUserSearch`

### Basic Usage

```tsx
import { useUserSearch } from '@/hooks'

function UserSearchComponent() {
  const { results, loading, error, search, clear } = useUserSearch()

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    search(query)
  }

  return (
    <div>
      <input
        type="text"
        placeholder="Search users..."
        onChange={handleSearch}
      />

      {loading && <p>Searching...</p>}
      {error && <p className="error">{error}</p>}

      <div className="results">
        {results.map((user) => (
          <div key={user.id}>
            <img src={user.avatar_url || '/default-avatar.png'} alt={user.username} />
            <div>
              <p>{user.display_name}</p>
              <p>@{user.username}</p>
              <p>Status: {user.friendshipStatus}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

### With Friend Request Button

```tsx
import { useUserSearch, useFriends } from '@/hooks'

function AddFriendsPage() {
  const { results, loading, search } = useUserSearch()
  const { sendRequest } = useFriends()

  const handleAddFriend = async (userId: string) => {
    try {
      await sendRequest(userId)
      // Re-search to update friendship status
      search(lastQuery)
    } catch (error) {
      alert('Failed to send friend request')
    }
  }

  return (
    <div>
      {results.map((user) => (
        <div key={user.id}>
          <p>{user.display_name}</p>
          {user.friendshipStatus === 'none' && (
            <button onClick={() => handleAddFriend(user.id)}>
              Add Friend
            </button>
          )}
          {user.friendshipStatus === 'pending_sent' && (
            <button disabled>Request Sent</button>
          )}
          {user.friendshipStatus === 'accepted' && (
            <button disabled>Friends ✓</button>
          )}
        </div>
      ))}
    </div>
  )
}
```

### Configuration Options

```tsx
// Include friends in results (default: excludes them)
const { results } = useUserSearch({ excludeFriends: false })

// Limit results (default: 20, max: 50)
const { results } = useUserSearch({ limit: 10 })

// Both options
const { results } = useUserSearch({
  limit: 15,
  excludeFriends: false,
})
```

### Debounced Search

For better UX, debounce search input:

```tsx
import { useUserSearch } from '@/hooks'
import { useState, useEffect } from 'react'

function DebouncedSearch() {
  const { results, loading, search } = useUserSearch()
  const [query, setQuery] = useState('')

  // Debounce search by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      search(query)
    }, 300)

    return () => clearTimeout(timer)
  }, [query, search])

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search users..."
      />
      {loading && <p>Searching...</p>}
      {/* Results display */}
    </div>
  )
}
```

---

## Hook API Reference

### `useUserSearch(options?)`

**Options:**
```typescript
interface UseUserSearchOptions {
  limit?: number           // Max results (default: 20, max: 50)
  excludeFriends?: boolean // Exclude existing friends (default: true)
}
```

**Returns:**
```typescript
{
  results: UserSearchResult[]  // Search results
  loading: boolean             // Is search in progress?
  error: string | null         // Error message if failed
  lastQuery: string            // Last searched query
  search: (query: string) => Promise<void>  // Perform search
  clear: () => void            // Clear results
}
```

**Types:**
```typescript
interface UserSearchResult {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  friendshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted'
}
```

---

## Search Behavior

### Minimum Query Length
- Queries must be **at least 2 characters**
- Queries shorter than 2 characters will clear results automatically

### Search Algorithm
- **Case-insensitive** partial matching
- Searches both `username` and `display_name` fields
- Uses PostgreSQL `ILIKE` operator

**Examples:**
- Query `"john"` matches:
  - `johndoe`
  - `John Smith`
  - `smithjohn`
  - `Big John`

### Exclusions
- **Current user** is always excluded from results
- **Existing friends** are excluded by default (configurable)

---

## Performance Considerations

1. **Database Indexing**: The `profiles` table has indexes on `username` and `display_name` for fast searches

2. **Result Limiting**: Default limit of 20 results prevents overwhelming UI

3. **Debouncing**: Implement client-side debouncing to avoid excessive API calls

4. **Caching**: Consider caching results for repeated searches

---

## Complete Example: Friend Finder

```tsx
'use client'

import { useState } from 'react'
import { useUserSearch, useFriends } from '@/hooks'

export function FriendFinder() {
  const [query, setQuery] = useState('')
  const { results, loading, error, search } = useUserSearch()
  const { sendRequest } = useFriends()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    search(query)
  }

  const handleAddFriend = async (userId: string, username: string) => {
    try {
      await sendRequest(userId)
      alert(`Friend request sent to @${username}!`)
      // Refresh search to update status
      search(query)
    } catch (error) {
      alert('Failed to send friend request')
    }
  }

  return (
    <div className="friend-finder">
      <h2>Find Friends</h2>

      <form onSubmit={handleSearch}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username or name..."
          className="search-input"
        />
        <button type="submit" disabled={query.length < 2}>
          Search
        </button>
      </form>

      {loading && <p>Searching...</p>}
      {error && <p className="error">{error}</p>}

      <div className="results-grid">
        {results.map((user) => (
          <div key={user.id} className="user-card">
            <img
              src={user.avatar_url || '/default-avatar.png'}
              alt={user.username}
              className="avatar"
            />
            <div className="info">
              <h3>{user.display_name}</h3>
              <p className="username">@{user.username}</p>
            </div>
            <div className="action">
              {user.friendshipStatus === 'none' && (
                <button onClick={() => handleAddFriend(user.id, user.username)}>
                  Add Friend
                </button>
              )}
              {user.friendshipStatus === 'pending_sent' && (
                <span className="badge">Request Sent</span>
              )}
              {user.friendshipStatus === 'pending_received' && (
                <span className="badge">Pending</span>
              )}
              {user.friendshipStatus === 'accepted' && (
                <span className="badge success">Friends ✓</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {results.length === 0 && !loading && query.length >= 2 && (
        <p className="no-results">No users found matching "{query}"</p>
      )}
    </div>
  )
}
```

---

## Next Steps

- Implement friend request notifications
- Add infinite scroll for large result sets
- Add filters (e.g., "Suggested Friends")
- Implement mutual friends display
