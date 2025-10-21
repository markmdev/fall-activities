import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * DELETE /api/source-photos/[id]
 *
 * Deletes a source photo (must be owner)
 *
 * @returns Success message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    const { id: photoId } = await params

    // Use service role client to bypass RLS for photo operations
    const supabase = createServiceClient()

    // Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PROFILE_NOT_FOUND',
          message: 'Profile not found',
          details: profileError?.message,
        },
        { status: 404 }
      )
    }

    // Get the photo to verify ownership and get storage path
    const { data: photo, error: fetchError } = await supabase
      .from('source_photos')
      .select('*')
      .eq('id', photoId)
      .single()

    if (fetchError || !photo) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PHOTO_NOT_FOUND',
          message: 'Photo not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    // Verify ownership
    if (photo.profile_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only delete your own photos',
        },
        { status: 403 }
      )
    }

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('source-photos')
      .remove([photo.storage_path])

    if (storageError) {
      console.error('Failed to delete from storage:', storageError)
      // Continue with database deletion even if storage fails
    }

    // Delete from database
    const { error: deleteError } = await supabase
      .from('source_photos')
      .delete()
      .eq('id', photoId)

    if (deleteError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DELETE_FAILED',
          message: 'Failed to delete photo',
          details: deleteError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Photo deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/source-photos/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to delete photo',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/source-photos/[id]/primary
 *
 * Sets a photo as the primary source photo
 *
 * @returns Updated photo
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    const { id: photoId } = await params

    // Use service role client to bypass RLS for photo operations
    const supabase = createServiceClient()

    // Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PROFILE_NOT_FOUND',
          message: 'Profile not found',
          details: profileError?.message,
        },
        { status: 404 }
      )
    }

    // Verify photo exists and ownership
    const { data: photo, error: fetchError } = await supabase
      .from('source_photos')
      .select('*')
      .eq('id', photoId)
      .single()

    if (fetchError || !photo) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PHOTO_NOT_FOUND',
          message: 'Photo not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    if (photo.profile_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only modify your own photos',
        },
        { status: 403 }
      )
    }

    // Unset all other primary photos for this user
    await supabase
      .from('source_photos')
      .update({ is_primary: false })
      .eq('profile_id', profile.id)

    // Set this photo as primary
    const { data: updatedPhoto, error: updateError } = await supabase
      .from('source_photos')
      .update({ is_primary: true })
      .eq('id', photoId)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPDATE_FAILED',
          message: 'Failed to set primary photo',
          details: updateError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ photo: updatedPhoto })
  } catch (error) {
    console.error('Error in PATCH /api/source-photos/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to update photo',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
