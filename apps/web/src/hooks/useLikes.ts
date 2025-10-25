'use client'

import { useState, useEffect, useCallback } from 'react'

/**
 * Hook to manage likes for an image
 *
 * Includes optimistic updates for instant UI feedback
 *
 * @param imageId - ID of the image to manage likes for
 *
 * @example
 * ```tsx
 * const { isLiked, likeCount, toggleLike, loading } = useLikes(imageId)
 *
 * return (
 *   <button onClick={toggleLike} disabled={loading}>
 *     {isLiked ? '❤️' : '🤍'} {likeCount}
 *   </button>
 * )
 * ```
 */
export function useLikes(imageId: string | null) {
  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check if current user has liked this image
  const checkLikeStatus = useCallback(async () => {
    if (!imageId) return

    try {
      // Get the image details which includes likeCount
      const response = await fetch(`/api/feed/${imageId}`)
      if (response.ok) {
        const data = await response.json()
        setLikeCount(data.likeCount || 0)
      }

      // Check if current user liked it
      const likesResponse = await fetch(`/api/images/${imageId}/like`)
      if (likesResponse.ok) {
        await likesResponse.json()
        // This is a simplified check - in production you'd check if current user is in the list
        // For now, we'll need to track this separately or add a dedicated endpoint
        setIsLiked(false) // TODO: Implement proper check
      }
    } catch (err) {
      console.error('Failed to check like status:', err)
    }
  }, [imageId])

  useEffect(() => {
    checkLikeStatus()
  }, [checkLikeStatus])

  const toggleLike = async () => {
    if (!imageId || loading) return

    // Optimistic update
    const previousIsLiked = isLiked
    const previousCount = likeCount

    setIsLiked(!isLiked)
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1))

    try {
      setLoading(true)
      setError(null)

      if (isLiked) {
        // Unlike
        const response = await fetch(`/api/images/${imageId}/like`, {
          method: 'DELETE',
        })

        if (!response.ok) {
          throw new Error('Failed to unlike image')
        }
      } else {
        // Like
        const response = await fetch(`/api/images/${imageId}/like`, {
          method: 'POST',
        })

        if (!response.ok) {
          throw new Error('Failed to like image')
        }
      }
    } catch (err) {
      // Revert optimistic update on error
      setIsLiked(previousIsLiked)
      setLikeCount(previousCount)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  return {
    isLiked,
    likeCount,
    toggleLike,
    loading,
    error,
  }
}
