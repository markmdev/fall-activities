'use client'

import { useState, useEffect } from 'react'
import type { Tables } from '@fall-activities/types'

/**
 * Hook to fetch all active activities
 *
 * @example
 * ```tsx
 * const { activities, loading, error } = useActivities()
 * ```
 */
export function useActivities() {
  const [activities, setActivities] = useState<Tables<'activities'>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchActivities() {
      try {
        setLoading(true)
        const response = await fetch('/api/activities')

        if (!response.ok) {
          throw new Error('Failed to fetch activities')
        }

        const data = await response.json()
        setActivities(data.activities)
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchActivities()
  }, [])

  return { activities, loading, error }
}
