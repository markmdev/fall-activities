import type { SupabaseClient } from '@supabase/supabase-js';
import { StorageService } from './StorageService.js';
import { StorageBucket } from './types.js';

/**
 * Purge expired profile photos from storage
 * This should be called by a scheduled job (cron or Supabase edge function)
 *
 * Algorithm:
 * 1. Query profile_photos table for records where status='active' AND expires_at < NOW()
 * 2. Delete files from storage individually, tracking successes
 * 3. ONLY update database records to status='purged' for successfully deleted files
 *
 * CRITICAL: Database status must reflect reality. Never mark as purged unless
 * storage deletion succeeds to prevent data leaks.
 *
 * @param supabase - Supabase client instance
 * @returns Object with counts of purged and failed photos
 */
export async function purgeExpiredPhotos(supabase: SupabaseClient): Promise<{
  purged: number;
  failed: number;
}> {
  const storageService = new StorageService(supabase);

  // Query expired photos
  const { data: expiredPhotos, error: queryError } = await supabase
    .from('profile_photos')
    .select('id, storage_path')
    .eq('status', 'active')
    .lt('expires_at', new Date().toISOString());

  if (queryError) {
    throw new Error(`Failed to query expired photos: ${queryError.message}`);
  }

  if (!expiredPhotos || expiredPhotos.length === 0) {
    return { purged: 0, failed: 0 };
  }

  const successfullyDeleted: string[] = [];
  const failed: string[] = [];

  // Delete from storage individually to track successes
  for (const photo of expiredPhotos) {
    if (!photo.storage_path) {
      // Skip photos without storage path
      failed.push(photo.id);
      console.warn(`Photo ${photo.id} has no storage_path, skipping`);
      continue;
    }

    try {
      await storageService.delete({
        bucket: StorageBucket.PROFILE_PHOTOS,
        paths: [photo.storage_path]
      });
      successfullyDeleted.push(photo.id);
    } catch (error) {
      console.error(`Failed to delete photo ${photo.id} at ${photo.storage_path}:`, error);
      failed.push(photo.id);
      // Continue to try other photos
    }
  }

  // ONLY update database for successfully deleted files
  if (successfullyDeleted.length > 0) {
    const { error: updateError } = await supabase
      .from('profile_photos')
      .update({ status: 'purged' })
      .in('id', successfullyDeleted); // Only IDs that were actually deleted

    if (updateError) {
      console.error('Failed to update purged photo status:', updateError);
      // If database update fails, these files are deleted from storage but DB still shows active
      // This is safer than the reverse (DB shows purged but files remain)
      // A subsequent run will fail to find the files but can handle that gracefully
    }
  }

  return {
    purged: successfullyDeleted.length,
    failed: failed.length
  };
}

/**
 * Scheduled job handler for Supabase Edge Functions
 * Can be deployed as a Deno edge function with cron trigger
 */
export async function scheduledPurgeHandler(supabase: SupabaseClient) {
  try {
    const result = await purgeExpiredPhotos(supabase);

    console.log('Purge job completed:', {
      timestamp: new Date().toISOString(),
      purged: result.purged,
      failed: result.failed
    });

    return {
      success: true,
      purged: result.purged,
      failed: result.failed
    };
  } catch (error) {
    console.error('Purge job failed:', error);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
