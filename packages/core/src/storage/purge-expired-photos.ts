import type { SupabaseClient } from '@supabase/supabase-js';
import { StorageService } from './StorageService.js';

/**
 * Purge expired profile photos from storage
 * This should be called by a scheduled job (cron or Supabase edge function)
 *
 * Algorithm:
 * 1. Query profile_photos table for records where status='active' AND expires_at < NOW()
 * 2. Extract storage paths from these records
 * 3. Delete files from storage using StorageService
 * 4. Update database records to status='purged'
 *
 * @param supabase - Supabase client instance
 * @returns Object with counts of processed and purged photos
 */
export async function purgeExpiredPhotos(supabase: SupabaseClient): Promise<{
  processed: number;
  purged: number;
  errors: number;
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
    return { processed: 0, purged: 0, errors: 0 };
  }

  const storagePaths = expiredPhotos
    .map(photo => photo.storage_path)
    .filter((path): path is string => !!path);

  let purgedCount = 0;
  let errorCount = 0;

  // Delete from storage
  try {
    purgedCount = await storageService.purgeExpiredPhotos(storagePaths);
  } catch (error) {
    console.error('Failed to purge photos from storage:', error);
    errorCount = storagePaths.length;
  }

  // Update database records
  const photoIds = expiredPhotos.map(photo => photo.id);
  const { error: updateError } = await supabase
    .from('profile_photos')
    .update({ status: 'purged', purged_at: new Date().toISOString() })
    .in('id', photoIds);

  if (updateError) {
    console.error('Failed to update photo records:', updateError);
    errorCount += photoIds.length;
  }

  return {
    processed: expiredPhotos.length,
    purged: purgedCount,
    errors: errorCount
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
      ...result
    });

    return {
      success: true,
      ...result
    };
  } catch (error) {
    console.error('Purge job failed:', error);

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
