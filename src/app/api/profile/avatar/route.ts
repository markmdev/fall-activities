import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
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
  console.log('🔵 [Avatar Upload] Request received')

  try {
    // 1. Authenticate
    console.log('🔵 [Avatar Upload] Step 1: Authenticating...')
    const { userId: clerkUserId } = await auth()
    console.log('🔵 [Avatar Upload] Clerk User ID:', clerkUserId)

    if (!clerkUserId) {
      console.log('❌ [Avatar Upload] No clerk user ID')
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
        { status: 401 }
      )
    }

    // Use service role client to bypass RLS for avatar upload
    console.log('🔵 [Avatar Upload] Step 2: Creating service client...')
    const supabase = createServiceClient()
    console.log('✅ [Avatar Upload] Service client created')

    // 2. Get user's profile
    console.log('🔵 [Avatar Upload] Step 3: Fetching profile for clerk_user_id:', clerkUserId)
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError) {
      console.log('❌ [Avatar Upload] Profile error:', profileError)
    }
    if (profile) {
      console.log('✅ [Avatar Upload] Profile found:', { id: profile.id, username: profile.username })
    }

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
    console.log('🔵 [Avatar Upload] Step 4: Parsing form data...')
    const formData = await request.formData()
    const file = formData.get('file') as File
    console.log('🔵 [Avatar Upload] File from form data:', file ? `${file.name} (${file.type}, ${file.size} bytes)` : 'null')

    if (!file) {
      console.log('❌ [Avatar Upload] No file in form data')
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'No file provided',
        },
        { status: 400 }
      )
    }

    // 4. Validate file type
    console.log('🔵 [Avatar Upload] Step 5: Validating file type...')
    if (!file.type.startsWith('image/')) {
      console.log('❌ [Avatar Upload] Invalid file type:', file.type)
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_FILE_TYPE',
          message: 'File must be an image',
        },
        { status: 400 }
      )
    }
    console.log('✅ [Avatar Upload] File type valid')

    // 5. Convert file to buffer
    console.log('🔵 [Avatar Upload] Step 6: Converting file to buffer...')
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    console.log('✅ [Avatar Upload] Buffer created, size:', buffer.length, 'bytes')

    // 6. Generate file path
    const timestamp = Date.now()
    const fileExtension = file.name.split('.').pop() || 'jpg'
    const filePath = `${profile.id}/avatar-${timestamp}.${fileExtension}`
    console.log('🔵 [Avatar Upload] Step 7: File path generated:', filePath)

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
    console.log('🔵 [Avatar Upload] Step 8: Uploading to Supabase Storage...')
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      console.log('❌ [Avatar Upload] Storage upload error:', uploadError)
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPLOAD_FAILED',
          message: 'Failed to upload avatar',
          details: uploadError.message,
        },
        { status: 500 }
      )
    }
    console.log('✅ [Avatar Upload] File uploaded to storage:', uploadData.path)

    // 9. Get public URL
    console.log('🔵 [Avatar Upload] Step 9: Getting public URL...')
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(uploadData.path)
    console.log('✅ [Avatar Upload] Public URL:', publicUrl)

    // 10. Update profile with new avatar URL
    console.log('🔵 [Avatar Upload] Step 10: Updating profile in database...')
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
      console.log('❌ [Avatar Upload] Profile update error:', updateError)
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
    console.log('✅ [Avatar Upload] Profile updated successfully')

    console.log('🎉 [Avatar Upload] Complete! New avatar URL:', updatedProfile.avatar_url)
    return NextResponse.json({ profile: updatedProfile }, { status: 200 })
  } catch (error) {
    console.error('❌❌❌ [Avatar Upload] FATAL ERROR:', error)
    console.error('❌ [Avatar Upload] Error stack:', error instanceof Error ? error.stack : 'No stack trace')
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
