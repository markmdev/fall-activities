import { z } from 'zod';

/**
 * Supported image MIME types
 */
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/**
 * Maximum file size in bytes (10MB)
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/**
 * Maximum image dimensions
 */
export const MAX_IMAGE_WIDTH = 4096;
export const MAX_IMAGE_HEIGHT = 4096;

/**
 * Storage bucket names
 */
export enum StorageBucket {
  PROFILE_PHOTOS = 'profile-photos',
  GENERATED_IMAGES = 'generated-images'
}

/**
 * Signed URL expiry durations in seconds
 */
export const URL_EXPIRY = {
  PROFILE_PHOTO: 7 * 24 * 60 * 60, // 7 days
  GENERATED_IMAGE: 60 * 60 // 1 hour
} as const;

/**
 * Image validation schema
 */
export const ImageValidationSchema = z.object({
  type: z.enum(SUPPORTED_IMAGE_TYPES),
  size: z.number().max(MAX_FILE_SIZE),
  width: z.number().max(MAX_IMAGE_WIDTH).optional(),
  height: z.number().max(MAX_IMAGE_HEIGHT).optional()
});

export type ImageValidation = z.infer<typeof ImageValidationSchema>;

/**
 * Upload options
 */
export interface UploadOptions {
  bucket: StorageBucket;
  path: string;
  file: File | Buffer;
  contentType?: string;
  cacheControl?: string;
  upsert?: boolean;
}

/**
 * Signed URL options
 */
export interface SignedUrlOptions {
  bucket: StorageBucket;
  path: string;
  expiresIn?: number;
}

/**
 * Delete options
 */
export interface DeleteOptions {
  bucket: StorageBucket;
  paths: string[];
}

/**
 * List files options
 */
export interface ListFilesOptions {
  bucket: StorageBucket;
  path?: string;
  limit?: number;
  offset?: number;
  sortBy?: {
    column: 'name' | 'created_at' | 'updated_at';
    order: 'asc' | 'desc';
  };
}

/**
 * Upload result
 */
export interface UploadResult {
  path: string;
  fullPath: string;
}

/**
 * Signed URL result
 */
export interface SignedUrlResult {
  signedUrl: string;
  path: string;
  expiresAt: Date;
}

/**
 * File metadata
 */
export interface FileMetadata {
  name: string;
  id: string;
  updatedAt: string;
  createdAt: string;
  lastAccessedAt: string;
  metadata: Record<string, unknown>;
}

/**
 * List files result
 */
export interface ListFilesResult {
  files: FileMetadata[];
  hasMore: boolean;
}

/**
 * Storage error types
 */
export enum StorageErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UPLOAD_ERROR = 'UPLOAD_ERROR',
  DELETE_ERROR = 'DELETE_ERROR',
  SIGNED_URL_ERROR = 'SIGNED_URL_ERROR',
  LIST_ERROR = 'LIST_ERROR',
  BUCKET_ERROR = 'BUCKET_ERROR'
}

/**
 * Storage error
 */
export class StorageError extends Error {
  constructor(
    public type: StorageErrorType,
    message: string,
    public cause?: unknown
  ) {
    super(message);
    this.name = 'StorageError';
  }
}
