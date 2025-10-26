import {
  SUPPORTED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_WIDTH,
  MAX_IMAGE_HEIGHT,
  StorageError,
  StorageErrorType,
  type ImageValidation
} from './types.js';

/**
 * Validate image file type
 */
export function validateImageType(file: File | Buffer, contentType?: string): void {
  let mimeType: string;

  if (file instanceof File) {
    mimeType = file.type;
  } else if (contentType) {
    mimeType = contentType;
  } else {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      'Content type must be provided for Buffer uploads'
    );
  }

  if (!SUPPORTED_IMAGE_TYPES.includes(mimeType as typeof SUPPORTED_IMAGE_TYPES[number])) {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      `Unsupported image type: ${mimeType}. Supported types: ${SUPPORTED_IMAGE_TYPES.join(', ')}`
    );
  }
}

/**
 * Validate image file size
 */
export function validateImageSize(file: File | Buffer): void {
  const size = file instanceof File ? file.size : file.length;

  if (size > MAX_FILE_SIZE) {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      `File size ${size} bytes exceeds maximum allowed size of ${MAX_FILE_SIZE} bytes (10MB)`
    );
  }
}

/**
 * Validate image dimensions (width and height)
 * Note: This requires browser APIs or image processing libraries for Buffer
 */
export function validateImageDimensions(width: number, height: number): void {
  if (width > MAX_IMAGE_WIDTH) {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      `Image width ${width}px exceeds maximum allowed width of ${MAX_IMAGE_WIDTH}px`
    );
  }

  if (height > MAX_IMAGE_HEIGHT) {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      `Image height ${height}px exceeds maximum allowed height of ${MAX_IMAGE_HEIGHT}px`
    );
  }
}

/**
 * Validate image file before upload
 * For File objects, validates type and size
 * For Buffer, requires contentType and validates size
 * Dimension validation requires separate check with width/height parameters
 */
export function validateImage(
  file: File | Buffer,
  contentType?: string,
  dimensions?: { width: number; height: number }
): ImageValidation {
  // Validate type
  validateImageType(file, contentType);

  // Validate size
  validateImageSize(file);

  // Validate dimensions if provided
  if (dimensions) {
    validateImageDimensions(dimensions.width, dimensions.height);
  }

  const mimeType = file instanceof File ? file.type : contentType!;
  const size = file instanceof File ? file.size : file.length;

  return {
    type: mimeType as typeof SUPPORTED_IMAGE_TYPES[number],
    size,
    width: dimensions?.width,
    height: dimensions?.height
  };
}

/**
 * Get image dimensions from File (browser only)
 * This is a helper that would work in browser environments
 */
export async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  // Check if running in browser environment
  if (typeof globalThis.window === 'undefined' || typeof globalThis.Image === 'undefined') {
    throw new StorageError(
      StorageErrorType.VALIDATION_ERROR,
      'Image dimension detection requires browser environment'
    );
  }

  return new Promise((resolve, reject) => {
    const img = new globalThis.Image();
    const url = globalThis.URL.createObjectURL(file);

    img.onload = () => {
      globalThis.URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      globalThis.URL.revokeObjectURL(url);
      reject(
        new StorageError(
          StorageErrorType.VALIDATION_ERROR,
          'Failed to load image for dimension detection'
        )
      );
    };

    img.src = url;
  });
}

/**
 * Validate image file with automatic dimension detection (browser only)
 */
export async function validateImageWithDimensions(file: File): Promise<ImageValidation> {
  const dimensions = await getImageDimensions(file);
  return validateImage(file, undefined, dimensions);
}
