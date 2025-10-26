import { describe, it, expect } from 'vitest';
import {
  validateImageType,
  validateImageSize,
  validateImageDimensions,
  validateImage
} from '../../src/storage/validation.js';
import {
  StorageError,
  StorageErrorType,
  MAX_FILE_SIZE,
  MAX_IMAGE_WIDTH,
  MAX_IMAGE_HEIGHT
} from '../../src/storage/types.js';

describe('Image Validation', () => {
  describe('validateImageType', () => {
    it('should accept JPEG files', () => {
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImageType(file)).not.toThrow();
    });

    it('should accept PNG files', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      expect(() => validateImageType(file)).not.toThrow();
    });

    it('should accept WebP files', () => {
      const file = new File(['test'], 'test.webp', { type: 'image/webp' });
      expect(() => validateImageType(file)).not.toThrow();
    });

    it('should reject unsupported file types', () => {
      const file = new File(['test'], 'test.gif', { type: 'image/gif' });
      expect(() => validateImageType(file)).toThrow(StorageError);
      expect(() => validateImageType(file)).toThrow(/Unsupported image type/);
    });

    it('should accept Buffer with valid content type', () => {
      const buffer = Buffer.from('test');
      expect(() => validateImageType(buffer, 'image/jpeg')).not.toThrow();
    });

    it('should reject Buffer without content type', () => {
      const buffer = Buffer.from('test');
      expect(() => validateImageType(buffer)).toThrow(StorageError);
      expect(() => validateImageType(buffer)).toThrow(/Content type must be provided/);
    });

    it('should reject Buffer with invalid content type', () => {
      const buffer = Buffer.from('test');
      expect(() => validateImageType(buffer, 'image/gif')).toThrow(StorageError);
    });
  });

  describe('validateImageSize', () => {
    it('should accept files under size limit', () => {
      const file = new File([new ArrayBuffer(1024 * 1024)], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImageSize(file)).not.toThrow();
    });

    it('should reject files over size limit', () => {
      const file = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImageSize(file)).toThrow(StorageError);
      expect(() => validateImageSize(file)).toThrow(/exceeds maximum allowed size/);
    });

    it('should accept Buffer under size limit', () => {
      const buffer = Buffer.alloc(1024 * 1024);
      expect(() => validateImageSize(buffer)).not.toThrow();
    });

    it('should reject Buffer over size limit', () => {
      const buffer = Buffer.alloc(MAX_FILE_SIZE + 1);
      expect(() => validateImageSize(buffer)).toThrow(StorageError);
    });
  });

  describe('validateImageDimensions', () => {
    it('should accept valid dimensions', () => {
      expect(() => validateImageDimensions(1920, 1080)).not.toThrow();
    });

    it('should reject width exceeding limit', () => {
      expect(() => validateImageDimensions(MAX_IMAGE_WIDTH + 1, 1080)).toThrow(StorageError);
      expect(() => validateImageDimensions(MAX_IMAGE_WIDTH + 1, 1080)).toThrow(/width.*exceeds/);
    });

    it('should reject height exceeding limit', () => {
      expect(() => validateImageDimensions(1920, MAX_IMAGE_HEIGHT + 1)).toThrow(StorageError);
      expect(() => validateImageDimensions(1920, MAX_IMAGE_HEIGHT + 1)).toThrow(/height.*exceeds/);
    });

    it('should accept maximum allowed dimensions', () => {
      expect(() => validateImageDimensions(MAX_IMAGE_WIDTH, MAX_IMAGE_HEIGHT)).not.toThrow();
    });
  });

  describe('validateImage', () => {
    it('should validate File with type and size', () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });
      const result = validateImage(file);

      expect(result).toEqual({
        type: 'image/jpeg',
        size: 1024,
        width: undefined,
        height: undefined
      });
    });

    it('should validate File with dimensions', () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });
      const result = validateImage(file, undefined, { width: 1920, height: 1080 });

      expect(result).toEqual({
        type: 'image/jpeg',
        size: 1024,
        width: 1920,
        height: 1080
      });
    });

    it('should validate Buffer with content type', () => {
      const buffer = Buffer.alloc(1024);
      const result = validateImage(buffer, 'image/png');

      expect(result).toEqual({
        type: 'image/png',
        size: 1024,
        width: undefined,
        height: undefined
      });
    });

    it('should throw on invalid type', () => {
      const file = new File([new ArrayBuffer(1024)], 'test.gif', { type: 'image/gif' });
      expect(() => validateImage(file)).toThrow(StorageError);
    });

    it('should throw on invalid size', () => {
      const file = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImage(file)).toThrow(StorageError);
    });

    it('should throw on invalid dimensions', () => {
      const file = new File([new ArrayBuffer(1024)], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImage(file, undefined, { width: MAX_IMAGE_WIDTH + 1, height: 1080 }))
        .toThrow(StorageError);
    });

    it('should include correct error type for validation errors', () => {
      const file = new File([new ArrayBuffer(1024)], 'test.gif', { type: 'image/gif' });

      try {
        validateImage(file);
      } catch (error) {
        expect(error).toBeInstanceOf(StorageError);
        expect((error as StorageError).type).toBe(StorageErrorType.VALIDATION_ERROR);
      }
    });
  });
});
