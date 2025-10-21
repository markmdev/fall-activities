'use client'

import { useState, useEffect, useCallback } from 'react'

/**
 * Comment with author profile
 */
export interface Comment {
  id: string
  content: string
  created_at: string
  updated_at: string
  image_id: string
  profile_id: string
  profile: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
}

/**
 * Hook to manage comments for an image
 *
 * @param imageId - ID of the image
 *
 * @example
 * ```tsx
 * const { comments, loading, addComment, editComment, deleteComment, loadMore } = useComments(imageId)
 *
 * const handleSubmit = async (text: string) => {
 *   await addComment(text)
 * }
 *
 * return (
 *   <div>
 *     {comments.map(comment => (
 *       <div key={comment.id}>
 *         <p>{comment.profile.display_name}: {comment.content}</p>
 *         <button onClick={() => deleteComment(comment.id)}>Delete</button>
 *       </div>
 *     ))}
 *     {hasMore && <button onClick={loadMore}>Load More</button>}
 *   </div>
 * )
 * ```
 */
export function useComments(imageId: string | null) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)
  const limit = 20

  const fetchComments = useCallback(async (currentOffset: number, append: boolean = false) => {
    if (!imageId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(
        `/api/images/${imageId}/comments?limit=${limit}&offset=${currentOffset}`
      )

      if (!response.ok) {
        throw new Error('Failed to fetch comments')
      }

      const data = await response.json()

      if (append) {
        setComments((prev) => [...prev, ...data.comments])
      } else {
        setComments(data.comments)
      }

      setHasMore(data.pagination.hasMore)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [imageId])

  useEffect(() => {
    setOffset(0)
    fetchComments(0, false)
  }, [fetchComments])

  const addComment = async (content: string) => {
    if (!imageId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/images/${imageId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to add comment')
      }

      const data = await response.json()

      // Add new comment to the beginning (newest first)
      setComments((prev) => [data.comment, ...prev])
      setError(null)

      return data.comment
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const editComment = async (commentId: string, content: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to edit comment')
      }

      const data = await response.json()

      // Update comment in local state
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? data.comment : c))
      )
      setError(null)

      return data.comment
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const deleteComment = async (commentId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/comments/${commentId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to delete comment')
      }

      // Remove comment from local state
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      const newOffset = offset + limit
      setOffset(newOffset)
      fetchComments(newOffset, true)
    }
  }

  const refetch = () => {
    setOffset(0)
    fetchComments(0, false)
  }

  return {
    comments,
    loading,
    error,
    hasMore,
    addComment,
    editComment,
    deleteComment,
    loadMore,
    refetch,
  }
}
