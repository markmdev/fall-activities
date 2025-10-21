import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/profile/avatar
 *
 * Uploads a new avatar for the current user
 * This avatar is used as:
 * 1. Profile picture in the app
 * 2. Source image for AI generation
 *
 * Accepts multipart/form-data with 'file' field
 *
 * @returns Updated profile with new avatar URL
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate
    const { userId: clerkUserId } = await auth()

    if (!clerkUserId) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
        { status: 401 }
      )
    }

    const supabase = await createClient()

    // 2. Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PROFILE_NOT_FOUND',
          message: 'Profile not found. Sync your profile first.',
          details: profileError?.message,
        },
        { status: 404 }
      )
    }

    // 3. Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'No file provided',
        },
        { status: 400 }
      )
    }

    // 4. Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_FILE_TYPE',
          message: 'File must be an image',
        },
        { status: 400 }
      )
    }

    // 5. Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // 6. Generate file path
    const timestamp = Date.now()
    const fileExtension = file.name.split('.').pop() || 'jpg'
    const filePath = `${profile.id}/avatar-${timestamp}.${fileExtension}`

    // 7. Delete old avatar from storage (if exists and is in our storage)
    if (profile.avatar_url && profile.avatar_url.includes('supabase')) {
      try {
        // Extract path from URL
        const url = new URL(profile.avatar_url)
        const pathParts = url.pathname.split('/avatars/')
        if (pathParts.length > 1) {
          const oldPath = pathParts[1]
          await supabase.storage.from('avatars').remove([oldPath])
        }
      } catch (err) {
        // Ignore errors deleting old avatar
        console.warn('Failed to delete old avatar:', err)
      }
    }

    // 8. Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPLOAD_FAILED',
          message: 'Failed to upload avatar',
          details: uploadError.message,
        },
        { status: 500 }
      )
    }

    // 9. Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(uploadData.path)

    // 10. Update profile with new avatar URL
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({
        avatar_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id)
      .select()
      .single()

    if (updateError) {
      // Clean up uploaded file if DB update fails
      await supabase.storage.from('avatars').remove([uploadData.path])

      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPDATE_FAILED',
          message: 'Failed to update profile',
          details: updateError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ profile: updatedProfile }, { status: 200 })
  } catch (error) {
    console.error('Error in POST /api/profile/avatar:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to upload avatar',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
