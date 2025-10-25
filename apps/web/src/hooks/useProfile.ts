'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Tables } from '@fall-activities/types'

/**
 * Hook to fetch and manage user profile
 *
 * @param userId - Optional user ID. If not provided, fetches current user's profile
 *
 * @example
 * ```tsx
 * const { profile, loading, error, updateProfile, syncProfile } = useProfile()
 *
 * // Update profile
 * await updateProfile({ display_name: 'New Name' })
 *
 * // Sync Clerk → Supabase
 * await syncProfile()
 * ```
 */
export function useProfile(userId?: string) {
  const [profile, setProfile] = useState<Tables<'profiles'> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true)
      const url = userId ? `/api/profile?userId=${userId}` : '/api/profile'
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error('Failed to fetch profile')
      }

      const data = await response.json()
      setProfile(data.profile)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const updateProfile = async (updates: {
    username?: string
    display_name?: string
    bio?: string
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        throw new Error('Failed to update profile')
      }

      const data = await response.json()
      setProfile(data.profile)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const syncProfile = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile/sync', {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error('Failed to sync profile')
      }

      const data = await response.json()
      setProfile(data.profile)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const uploadAvatar = async (file: File) => {
    try {
      setLoading(true)
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to upload avatar')
      }

      const data = await response.json()
      setProfile(data.profile)
      setError(null)

      return data.profile
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    profile,
    loading,
    error,
    updateProfile,
    syncProfile,
    uploadAvatar,
    refetch: fetchProfile,
  }
}
