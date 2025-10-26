import type { SupabaseClient } from '@supabase/supabase-js';
import {
  StorageError,
  StorageErrorType,
  StorageBucket,
  URL_EXPIRY,
  type UploadOptions,
  type UploadResult,
  type SignedUrlOptions,
  type SignedUrlResult,
  type DeleteOptions,
  type ListFilesOptions,
  type ListFilesResult,
  type FileMetadata
} from './types.js';
import { validateImage } from './validation.js';

/**
 * Service for managing file uploads, downloads, and lifecycle in Supabase Storage
 */
export class StorageService {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Upload a file to Supabase Storage
   * Validates image type and size before upload
   */
  async upload(options: UploadOptions): Promise<UploadResult> {
    try {
      // Validate image before upload
      validateImage(options.file, options.contentType);

      // Prepare file data
      const fileBody = options.file instanceof File ? options.file : options.file;
      const contentType = options.contentType || (options.file instanceof File ? options.file.type : undefined);

      // Upload to storage
      const { data, error } = await this.supabase.storage
        .from(options.bucket)
        .upload(options.path, fileBody, {
          contentType,
          cacheControl: options.cacheControl || '3600',
          upsert: options.upsert || false
        });

      if (error) {
        throw new StorageError(
          StorageErrorType.UPLOAD_ERROR,
          `Failed to upload file: ${error.message}`,
          error
        );
      }

      if (!data) {
        throw new StorageError(
          StorageErrorType.UPLOAD_ERROR,
          'Upload succeeded but no data returned'
        );
      }

      return {
        path: data.path,
        fullPath: data.fullPath
      };
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError(
        StorageErrorType.UPLOAD_ERROR,
        'Unexpected error during upload',
        error
      );
    }
  }

  /**
   * Generate a signed URL for secure file access
   * Default expiry: 1 hour for generated images, 7 days for profile photos
   */
  async getSignedUrl(options: SignedUrlOptions): Promise<SignedUrlResult> {
    try {
      // Determine default expiry based on bucket
      const defaultExpiry = options.bucket.includes('profile')
        ? URL_EXPIRY.PROFILE_PHOTO
        : URL_EXPIRY.GENERATED_IMAGE;

      const expiresIn = options.expiresIn || defaultExpiry;

      const { data, error } = await this.supabase.storage
        .from(options.bucket)
        .createSignedUrl(options.path, expiresIn);

      if (error) {
        throw new StorageError(
          StorageErrorType.SIGNED_URL_ERROR,
          `Failed to create signed URL: ${error.message}`,
          error
        );
      }

      if (!data?.signedUrl) {
        throw new StorageError(
          StorageErrorType.SIGNED_URL_ERROR,
          'Signed URL generation succeeded but no URL returned'
        );
      }

      const expiresAt = new Date(Date.now() + expiresIn * 1000);

      return {
        signedUrl: data.signedUrl,
        path: options.path,
        expiresAt
      };
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError(
        StorageErrorType.SIGNED_URL_ERROR,
        'Unexpected error generating signed URL',
        error
      );
    }
  }

  /**
   * Delete one or more files from storage
   */
  async delete(options: DeleteOptions): Promise<void> {
    try {
      const { data, error } = await this.supabase.storage
        .from(options.bucket)
        .remove(options.paths);

      if (error) {
        throw new StorageError(
          StorageErrorType.DELETE_ERROR,
          `Failed to delete files: ${error.message}`,
          error
        );
      }

      if (!data) {
        throw new StorageError(
          StorageErrorType.DELETE_ERROR,
          'Delete operation succeeded but no data returned'
        );
      }
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError(
        StorageErrorType.DELETE_ERROR,
        'Unexpected error during delete',
        error
      );
    }
  }

  /**
   * List files in a storage bucket
   */
  async listFiles(options: ListFilesOptions): Promise<ListFilesResult> {
    try {
      const { data, error } = await this.supabase.storage
        .from(options.bucket)
        .list(options.path || '', {
          limit: options.limit || 100,
          offset: options.offset || 0,
          sortBy: options.sortBy || { column: 'created_at', order: 'desc' }
        });

      if (error) {
        throw new StorageError(
          StorageErrorType.LIST_ERROR,
          `Failed to list files: ${error.message}`,
          error
        );
      }

      if (!data) {
        throw new StorageError(
          StorageErrorType.LIST_ERROR,
          'List operation succeeded but no data returned'
        );
      }

      const files: FileMetadata[] = data.map((file) => ({
        name: file.name,
        id: file.id,
        updatedAt: file.updated_at,
        createdAt: file.created_at,
        lastAccessedAt: file.last_accessed_at,
        metadata: file.metadata || {}
      }));

      const hasMore = data.length === (options.limit || 100);

      return {
        files,
        hasMore
      };
    } catch (error) {
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError(
        StorageErrorType.LIST_ERROR,
        'Unexpected error listing files',
        error
      );
    }
  }

  /**
   * Purge expired profile photos from storage
   * This should be called by a scheduled job (cron or edge function)
   *
   * @param expiredPhotoPaths - Array of storage paths for photos marked as expired in DB
   * @returns Number of files successfully purged
   */
  async purgeExpiredPhotos(expiredPhotoPaths: string[]): Promise<number> {
    if (expiredPhotoPaths.length === 0) {
      return 0;
    }

    try {
      await this.delete({
        bucket: StorageBucket.PROFILE_PHOTOS,
        paths: expiredPhotoPaths
      });

      return expiredPhotoPaths.length;
    } catch (error) {
      throw new StorageError(
        StorageErrorType.DELETE_ERROR,
        'Failed to purge expired photos',
        error
      );
    }
  }
}
