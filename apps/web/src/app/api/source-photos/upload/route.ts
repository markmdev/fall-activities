import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/source-photos/upload
 *
 * Uploads a source photo for the current user
 * Accepts multipart/form-data with 'file' field
 *
 * Request body (FormData):
 * - file: File (image)
 * - isPrimary?: boolean
 *
 * @returns Uploaded photo details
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

    // Use service role client to bypass RLS for photo upload
    const supabase = createServiceClient()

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
    const isPrimary = formData.get('isPrimary') === 'true'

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

    // 6. Generate unique file path
    const timestamp = Date.now()
    const fileExtension = file.name.split('.').pop() || 'jpg'
    const filePath = `${profile.id}/${timestamp}.${fileExtension}`

    // 7. Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('source-photos')
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '3600',
      })

    if (uploadError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPLOAD_FAILED',
          message: 'Failed to upload file',
          details: uploadError.message,
        },
        { status: 500 }
      )
    }

    // 8. Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('source-photos')
      .getPublicUrl(uploadData.path)

    // 9. If this is primary, unset other primary photos
    if (isPrimary) {
      await supabase
        .from('source_photos')
        .update({ is_primary: false })
        .eq('profile_id', profile.id)
    }

    // 10. Insert database record
    const { data: sourcePhoto, error: insertError } = await supabase
      .from('source_photos')
      .insert({
        profile_id: profile.id,
        storage_path: uploadData.path,
        url: publicUrl,
        is_primary: isPrimary,
      })
      .select()
      .single()

    if (insertError) {
      // Clean up uploaded file if DB insert fails
      await supabase.storage.from('source-photos').remove([uploadData.path])

      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to save photo record',
          details: insertError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ photo: sourcePhoto }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/source-photos/upload:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to upload source photo',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
