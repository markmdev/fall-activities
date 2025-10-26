import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StorageService } from '../../src/storage/StorageService.js';
import {
  StorageError,
  StorageErrorType,
  StorageBucket,
  URL_EXPIRY
} from '../../src/storage/types.js';
import type { SupabaseClient } from '@supabase/supabase-js';

// Mock Supabase client
const createMockSupabaseClient = () => {
  const mockStorage = {
    from: vi.fn(),
    upload: vi.fn(),
    createSignedUrl: vi.fn(),
    remove: vi.fn(),
    list: vi.fn()
  };

  return {
    storage: {
      from: (bucket: string) => {
        mockStorage.from(bucket);
        return {
          upload: mockStorage.upload,
          createSignedUrl: mockStorage.createSignedUrl,
          remove: mockStorage.remove,
          list: mockStorage.list
        };
      }
    },
    _mockStorage: mockStorage
  } as unknown as SupabaseClient & { _mockStorage: typeof mockStorage };
};

describe('StorageService', () => {
  let mockClient: ReturnType<typeof createMockSupabaseClient>;
  let storageService: StorageService;

  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    storageService = new StorageService(mockClient);
  });

  describe('upload', () => {
    it('should upload a file successfully', async () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });
      const mockData = { path: 'user-id/test.jpg', fullPath: 'profile-photos/user-id/test.jpg' };

      mockClient._mockStorage.upload.mockResolvedValue({ data: mockData, error: null });

      const result = await storageService.upload({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg',
        file
      });

      expect(result).toEqual({
        path: mockData.path,
        fullPath: mockData.fullPath
      });
      expect(mockClient._mockStorage.from).toHaveBeenCalledWith(StorageBucket.PROFILE_PHOTOS);
      expect(mockClient._mockStorage.upload).toHaveBeenCalledWith(
        'user-id/test.jpg',
        file,
        expect.objectContaining({
          contentType: 'image/jpeg',
          cacheControl: '3600',
          upsert: false
        })
      );
    });

    it('should reject invalid file type', async () => {
      const file = new File([new ArrayBuffer(1024)], 'test.gif', { type: 'image/gif' });

      await expect(
        storageService.upload({
          bucket: StorageBucket.PROFILE_PHOTOS,
          path: 'user-id/test.gif',
          file
        })
      ).rejects.toThrow(StorageError);
    });

    it('should reject oversized files', async () => {
      const file = new File([new ArrayBuffer(11 * 1024 * 1024)], 'test.jpg', { type: 'image/jpeg' });

      await expect(
        storageService.upload({
          bucket: StorageBucket.PROFILE_PHOTOS,
          path: 'user-id/test.jpg',
          file
        })
      ).rejects.toThrow(StorageError);
    });

    it('should handle upload errors', async () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });

      mockClient._mockStorage.upload.mockResolvedValue({
        data: null,
        error: { message: 'Storage quota exceeded' }
      });

      await expect(
        storageService.upload({
          bucket: StorageBucket.PROFILE_PHOTOS,
          path: 'user-id/test.jpg',
          file
        })
      ).rejects.toThrow(StorageError);
    });

    it('should use custom content type for Buffer', async () => {
      const buffer = Buffer.alloc(1024);
      const mockData = { path: 'user-id/test.jpg', fullPath: 'profile-photos/user-id/test.jpg' };

      mockClient._mockStorage.upload.mockResolvedValue({ data: mockData, error: null });

      await storageService.upload({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg',
        file: buffer,
        contentType: 'image/jpeg'
      });

      expect(mockClient._mockStorage.upload).toHaveBeenCalledWith(
        'user-id/test.jpg',
        buffer,
        expect.objectContaining({
          contentType: 'image/jpeg'
        })
      );
    });

    it('should support upsert option', async () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });
      const mockData = { path: 'user-id/test.jpg', fullPath: 'profile-photos/user-id/test.jpg' };

      mockClient._mockStorage.upload.mockResolvedValue({ data: mockData, error: null });

      await storageService.upload({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg',
        file,
        upsert: true
      });

      expect(mockClient._mockStorage.upload).toHaveBeenCalledWith(
        'user-id/test.jpg',
        file,
        expect.objectContaining({
          upsert: true
        })
      );
    });
  });

  describe('getSignedUrl', () => {
    it('should generate signed URL for profile photo with 7-day expiry', async () => {
      const mockData = { signedUrl: 'https://example.com/signed-url' };

      mockClient._mockStorage.createSignedUrl.mockResolvedValue({ data: mockData, error: null });

      const result = await storageService.getSignedUrl({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg'
      });

      expect(result.signedUrl).toBe(mockData.signedUrl);
      expect(result.path).toBe('user-id/test.jpg');
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(mockClient._mockStorage.createSignedUrl).toHaveBeenCalledWith(
        'user-id/test.jpg',
        URL_EXPIRY.PROFILE_PHOTO
      );
    });

    it('should generate signed URL for generated image with 1-hour expiry', async () => {
      const mockData = { signedUrl: 'https://example.com/signed-url' };

      mockClient._mockStorage.createSignedUrl.mockResolvedValue({ data: mockData, error: null });

      await storageService.getSignedUrl({
        bucket: StorageBucket.GENERATED_IMAGES,
        path: 'user-id/image.jpg'
      });

      expect(mockClient._mockStorage.createSignedUrl).toHaveBeenCalledWith(
        'user-id/image.jpg',
        URL_EXPIRY.GENERATED_IMAGE
      );
    });

    it('should use custom expiry when provided', async () => {
      const mockData = { signedUrl: 'https://example.com/signed-url' };
      const customExpiry = 3600;

      mockClient._mockStorage.createSignedUrl.mockResolvedValue({ data: mockData, error: null });

      await storageService.getSignedUrl({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg',
        expiresIn: customExpiry
      });

      expect(mockClient._mockStorage.createSignedUrl).toHaveBeenCalledWith(
        'user-id/test.jpg',
        customExpiry
      );
    });

    it('should handle signed URL errors', async () => {
      mockClient._mockStorage.createSignedUrl.mockResolvedValue({
        data: null,
        error: { message: 'File not found' }
      });

      await expect(
        storageService.getSignedUrl({
          bucket: StorageBucket.PROFILE_PHOTOS,
          path: 'user-id/test.jpg'
        })
      ).rejects.toThrow(StorageError);
    });

    it('should calculate correct expiry timestamp', async () => {
      const mockData = { signedUrl: 'https://example.com/signed-url' };
      const expiresIn = 3600;
      const beforeTime = Date.now();

      mockClient._mockStorage.createSignedUrl.mockResolvedValue({ data: mockData, error: null });

      const result = await storageService.getSignedUrl({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id/test.jpg',
        expiresIn
      });

      const afterTime = Date.now();
      const expectedMin = beforeTime + expiresIn * 1000;
      const expectedMax = afterTime + expiresIn * 1000;

      expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMin);
      expect(result.expiresAt.getTime()).toBeLessThanOrEqual(expectedMax);
    });
  });

  describe('delete', () => {
    it('should delete single file successfully', async () => {
      mockClient._mockStorage.remove.mockResolvedValue({
        data: [{ name: 'test.jpg' }],
        error: null
      });

      await storageService.delete({
        bucket: StorageBucket.PROFILE_PHOTOS,
        paths: ['user-id/test.jpg']
      });

      expect(mockClient._mockStorage.from).toHaveBeenCalledWith(StorageBucket.PROFILE_PHOTOS);
      expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(['user-id/test.jpg']);
    });

    it('should delete multiple files successfully', async () => {
      const paths = ['user-id/test1.jpg', 'user-id/test2.jpg', 'user-id/test3.jpg'];

      mockClient._mockStorage.remove.mockResolvedValue({
        data: paths.map(p => ({ name: p })),
        error: null
      });

      await storageService.delete({
        bucket: StorageBucket.PROFILE_PHOTOS,
        paths
      });

      expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(paths);
    });

    it('should handle delete errors', async () => {
      mockClient._mockStorage.remove.mockResolvedValue({
        data: null,
        error: { message: 'Permission denied' }
      });

      await expect(
        storageService.delete({
          bucket: StorageBucket.PROFILE_PHOTOS,
          paths: ['user-id/test.jpg']
        })
      ).rejects.toThrow(StorageError);
    });
  });

  describe('listFiles', () => {
    it('should list files with default options', async () => {
      const mockFiles = [
        {
          name: 'test1.jpg',
          id: '1',
          updated_at: '2024-01-01',
          created_at: '2024-01-01',
          last_accessed_at: '2024-01-01',
          metadata: {}
        },
        {
          name: 'test2.jpg',
          id: '2',
          updated_at: '2024-01-02',
          created_at: '2024-01-02',
          last_accessed_at: '2024-01-02',
          metadata: {}
        }
      ];

      mockClient._mockStorage.list.mockResolvedValue({ data: mockFiles, error: null });

      const result = await storageService.listFiles({
        bucket: StorageBucket.PROFILE_PHOTOS
      });

      expect(result.files).toHaveLength(2);
      expect(result.hasMore).toBe(false);
      expect(mockClient._mockStorage.list).toHaveBeenCalledWith('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      });
    });

    it('should list files with custom path and pagination', async () => {
      const mockFiles = Array(50).fill(null).map((_, i) => ({
        name: `test${i}.jpg`,
        id: String(i),
        updated_at: '2024-01-01',
        created_at: '2024-01-01',
        last_accessed_at: '2024-01-01',
        metadata: {}
      }));

      mockClient._mockStorage.list.mockResolvedValue({ data: mockFiles, error: null });

      const result = await storageService.listFiles({
        bucket: StorageBucket.PROFILE_PHOTOS,
        path: 'user-id',
        limit: 50,
        offset: 100
      });

      expect(result.files).toHaveLength(50);
      expect(result.hasMore).toBe(true); // When exactly limit files returned, there might be more
      expect(mockClient._mockStorage.list).toHaveBeenCalledWith('user-id', {
        limit: 50,
        offset: 100,
        sortBy: { column: 'created_at', order: 'desc' }
      });
    });

    it('should indicate hasMore when limit is reached', async () => {
      const mockFiles = Array(100).fill(null).map((_, i) => ({
        name: `test${i}.jpg`,
        id: String(i),
        updated_at: '2024-01-01',
        created_at: '2024-01-01',
        last_accessed_at: '2024-01-01',
        metadata: {}
      }));

      mockClient._mockStorage.list.mockResolvedValue({ data: mockFiles, error: null });

      const result = await storageService.listFiles({
        bucket: StorageBucket.PROFILE_PHOTOS,
        limit: 100
      });

      expect(result.hasMore).toBe(true);
    });

    it('should handle list errors', async () => {
      mockClient._mockStorage.list.mockResolvedValue({
        data: null,
        error: { message: 'Permission denied' }
      });

      await expect(
        storageService.listFiles({
          bucket: StorageBucket.PROFILE_PHOTOS
        })
      ).rejects.toThrow(StorageError);
    });

    it('should support custom sorting', async () => {
      mockClient._mockStorage.list.mockResolvedValue({ data: [], error: null });

      await storageService.listFiles({
        bucket: StorageBucket.PROFILE_PHOTOS,
        sortBy: { column: 'name', order: 'asc' }
      });

      expect(mockClient._mockStorage.list).toHaveBeenCalledWith('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' }
      });
    });
  });

  describe('purgeExpiredPhotos', () => {
    it('should purge expired photos successfully', async () => {
      const paths = ['user-id/photo1.jpg', 'user-id/photo2.jpg'];

      mockClient._mockStorage.remove.mockResolvedValue({
        data: paths.map(p => ({ name: p })),
        error: null
      });

      const count = await storageService.purgeExpiredPhotos(paths);

      expect(count).toBe(2);
      expect(mockClient._mockStorage.from).toHaveBeenCalledWith('profile-photos');
      expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(paths);
    });

    it('should return 0 for empty paths array', async () => {
      const count = await storageService.purgeExpiredPhotos([]);
      expect(count).toBe(0);
      expect(mockClient._mockStorage.remove).not.toHaveBeenCalled();
    });

    it('should throw error on purge failure', async () => {
      const paths = ['user-id/photo1.jpg'];

      mockClient._mockStorage.remove.mockResolvedValue({
        data: null,
        error: { message: 'Failed to delete' }
      });

      await expect(storageService.purgeExpiredPhotos(paths)).rejects.toThrow(StorageError);
    });
  });
});
