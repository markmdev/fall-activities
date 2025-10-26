import { describe, it, expect, vi, beforeEach } from 'vitest';
import { purgeExpiredPhotos, scheduledPurgeHandler } from '../../src/storage/purge-expired-photos.js';
import type { SupabaseClient } from '@supabase/supabase-js';

// Mock Supabase client with database and storage
const createMockSupabaseClient = () => {
  const mockStorage = {
    from: vi.fn(),
    remove: vi.fn()
  };

  const mockDb = {
    from: vi.fn(),
    select: vi.fn(),
    eq: vi.fn(),
    lt: vi.fn(),
    update: vi.fn(),
    in: vi.fn(),
    queryResult: { data: null, error: null } as { data: unknown; error: unknown },
    updateResult: { error: null } as { error: unknown }
  };

  return {
    storage: {
      from: (bucket: string) => {
        mockStorage.from(bucket);
        return {
          remove: mockStorage.remove
        };
      }
    },
    from: (table: string) => {
      mockDb.from(table);
      return {
        select: (...args: string[]) => {
          mockDb.select(...args);
          return {
            eq: (...args: unknown[]) => {
              mockDb.eq(...args);
              return {
                lt: (...args: unknown[]) => {
                  mockDb.lt(...args);
                  // Return query result (for fetching expired photos)
                  return mockDb.queryResult;
                }
              };
            }
          };
        },
        update: (data: unknown) => {
          mockDb.update(data);
          return {
            in: (...args: unknown[]) => {
              mockDb.in(...args);
              // Return update result (for marking photos as purged)
              return mockDb.updateResult;
            }
          };
        }
      };
    },
    _mockStorage: mockStorage,
    _mockDb: mockDb
  } as unknown as SupabaseClient & {
    _mockStorage: typeof mockStorage;
    _mockDb: typeof mockDb;
  };
};

describe('purgeExpiredPhotos', () => {
  let mockClient: ReturnType<typeof createMockSupabaseClient>;

  beforeEach(() => {
    mockClient = createMockSupabaseClient();
  });

  it('should purge all expired photos when all deletions succeed', async () => {
    // Mock database query returning expired photos
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: 'user-1/photo-2.jpg' },
      { id: 'photo-3', storage_path: 'user-2/photo-3.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletions - all succeed
    mockClient._mockStorage.remove.mockResolvedValue({
      data: [{ name: 'deleted' }],
      error: null
    });

    // Mock database update - succeeds
    mockClient._mockDb.updateResult = { error: null };

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(3);
    expect(result.failed).toBe(0);

    // Verify storage deletions were called for each photo individually
    expect(mockClient._mockStorage.remove).toHaveBeenCalledTimes(3);
    expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(['user-1/photo-1.jpg']);
    expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(['user-1/photo-2.jpg']);
    expect(mockClient._mockStorage.remove).toHaveBeenCalledWith(['user-2/photo-3.jpg']);

    // Verify database update was called with only successfully deleted photo IDs
    expect(mockClient._mockDb.update).toHaveBeenCalledWith({ status: 'purged' });
    expect(mockClient._mockDb.in).toHaveBeenCalledWith('id', ['photo-1', 'photo-2', 'photo-3']);
  });

  it('should handle partial deletion failures correctly', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: 'user-1/photo-2.jpg' },
      { id: 'photo-3', storage_path: 'user-2/photo-3.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletions - photo-2 fails, others succeed
    mockClient._mockStorage.remove
      .mockResolvedValueOnce({ data: [{ name: 'deleted' }], error: null }) // photo-1 succeeds
      .mockResolvedValueOnce({ data: null, error: { message: 'Permission denied' } }) // photo-2 fails
      .mockResolvedValueOnce({ data: [{ name: 'deleted' }], error: null }); // photo-3 succeeds

    // Mock database update - succeeds
    mockClient._mockDb.updateResult = { error: null };

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(2); // photo-1 and photo-3
    expect(result.failed).toBe(1); // photo-2

    // Verify database update was called with ONLY successfully deleted photo IDs
    expect(mockClient._mockDb.in).toHaveBeenCalledWith('id', ['photo-1', 'photo-3']);
    // photo-2 should NOT be in the update list
  });

  it('should not update database if all deletions fail', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: 'user-1/photo-2.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletions - all fail
    mockClient._mockStorage.remove.mockResolvedValue({
      data: null,
      error: { message: 'Storage unavailable' }
    });

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(0);
    expect(result.failed).toBe(2);

    // Verify database update was NOT called since no deletions succeeded
    expect(mockClient._mockDb.update).not.toHaveBeenCalled();
  });

  it('should handle photos without storage_path', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: null }, // Missing storage_path
      { id: 'photo-3', storage_path: 'user-2/photo-3.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletions - succeed for valid paths
    mockClient._mockStorage.remove.mockResolvedValue({
      data: [{ name: 'deleted' }],
      error: null
    });

    mockClient._mockDb.updateResult = { error: null };

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(2); // photo-1 and photo-3
    expect(result.failed).toBe(1); // photo-2 (no storage_path)

    // Verify storage delete was called only for photos with valid paths
    expect(mockClient._mockStorage.remove).toHaveBeenCalledTimes(2);
    expect(mockClient._mockStorage.remove).not.toHaveBeenCalledWith([null]);

    // Verify database update called with only successfully deleted photos
    expect(mockClient._mockDb.in).toHaveBeenCalledWith('id', ['photo-1', 'photo-3']);
  });

  it('should return zero counts when no expired photos exist', async () => {
    mockClient._mockDb.queryResult = { data: [], error: null };

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(0);
    expect(result.failed).toBe(0);

    // Verify no storage operations were performed
    expect(mockClient._mockStorage.remove).not.toHaveBeenCalled();
    expect(mockClient._mockDb.update).not.toHaveBeenCalled();
  });

  it('should throw error when database query fails', async () => {
    mockClient._mockDb.queryResult = { data: null, error: { message: 'Database connection failed' } };

    await expect(purgeExpiredPhotos(mockClient)).rejects.toThrow(
      'Failed to query expired photos: Database connection failed'
    );
  });

  it('should log error but continue when database update fails after successful deletions', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletion succeeds
    mockClient._mockStorage.remove.mockResolvedValue({
      data: [{ name: 'deleted' }],
      error: null
    });

    // Mock database update fails
    mockClient._mockDb.updateResult = { error: { message: 'Database write failed' } };

    const result = await purgeExpiredPhotos(mockClient);

    // Should still report successful deletion from storage
    expect(result.purged).toBe(1);
    expect(result.failed).toBe(0);

    // Verify error was logged
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to update purged photo status:',
      expect.objectContaining({ message: 'Database write failed' })
    );

    consoleErrorSpy.mockRestore();
  });

  it('should handle mixed success/failure scenarios correctly', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: null }, // No path
      { id: 'photo-3', storage_path: 'user-2/photo-3.jpg' },
      { id: 'photo-4', storage_path: 'user-3/photo-4.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    // Mock storage deletions
    mockClient._mockStorage.remove
      .mockResolvedValueOnce({ data: [{ name: 'deleted' }], error: null }) // photo-1 succeeds
      // photo-2 skipped (no path)
      .mockResolvedValueOnce({ data: null, error: { message: 'Not found' } }) // photo-3 fails
      .mockResolvedValueOnce({ data: [{ name: 'deleted' }], error: null }); // photo-4 succeeds

    mockClient._mockDb.updateResult = { error: null };

    const result = await purgeExpiredPhotos(mockClient);

    expect(result.purged).toBe(2); // photo-1 and photo-4
    expect(result.failed).toBe(2); // photo-2 (no path) and photo-3 (deletion failed)

    // Verify only successfully deleted photos are marked as purged
    expect(mockClient._mockDb.in).toHaveBeenCalledWith('id', ['photo-1', 'photo-4']);
  });
});

describe('scheduledPurgeHandler', () => {
  let mockClient: ReturnType<typeof createMockSupabaseClient>;

  beforeEach(() => {
    mockClient = createMockSupabaseClient();
  });

  it('should return success result when purge completes successfully', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: 'user-1/photo-2.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    mockClient._mockStorage.remove.mockResolvedValue({
      data: [{ name: 'deleted' }],
      error: null
    });

    const result = await scheduledPurgeHandler(mockClient);

    expect(result.success).toBe(true);
    expect(result.purged).toBe(2);
    expect(result.failed).toBe(0);
  });

  it('should return success with partial failures', async () => {
    const expiredPhotos = [
      { id: 'photo-1', storage_path: 'user-1/photo-1.jpg' },
      { id: 'photo-2', storage_path: 'user-1/photo-2.jpg' }
    ];

    mockClient._mockDb.queryResult = { data: expiredPhotos, error: null };

    mockClient._mockStorage.remove
      .mockResolvedValueOnce({ data: [{ name: 'deleted' }], error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'Failed' } });

    const result = await scheduledPurgeHandler(mockClient);

    expect(result.success).toBe(true);
    expect(result.purged).toBe(1);
    expect(result.failed).toBe(1);
  });

  it('should return error result when purge throws exception', async () => {
    mockClient._mockDb.queryResult = { data: null, error: { message: 'Database offline' } };

    const result = await scheduledPurgeHandler(mockClient);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Failed to query expired photos: Database offline');
  });

  it('should handle unknown errors gracefully', async () => {
    // Force an error by making select throw a non-Error object
    vi.spyOn(mockClient, 'from').mockImplementationOnce(() => {
      throw 'Unknown error';
    });

    const result = await scheduledPurgeHandler(mockClient);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Unknown error');
  });
});
