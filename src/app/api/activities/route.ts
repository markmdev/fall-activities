import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { ActivitiesResponse, ErrorResponse } from '@/types/api.types'

/**
 * GET /api/activities
 *
 * Fetches all active fall activities
 *
 * @returns Array of activities with their details
 */
export async function GET() {
  try {
    const supabase = await createClient()

    const { data: activities, error } = await supabase
      .from('activities')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true })

    if (error) {
      console.error('Error fetching activities:', error)
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch activities',
          details: error.message,
        },
        { status: 500 }
      )
    }

    const response: ActivitiesResponse = {
      activities: activities || [],
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Unexpected error in /api/activities:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
