import type {
  SingleGenerationParams,
  CompositeGenerationParams,
  GenerationJob,
  GenerationStatus,
} from '../jobs/types.js'

/**
 * ImageGenerationProvider interface
 *
 * Abstract interface for image generation providers. Implementations can use
 * different model backends (Gemini Nano Banana, Flux, DALL-E, etc.) while
 * maintaining a consistent API for the application layer.
 *
 * This enables:
 * - Provider abstraction and swapping
 * - Feature flags for A/B testing different models
 * - Weighted routing across multiple providers
 * - Fallback strategies when primary provider fails
 */
export interface ImageGenerationProvider {
  /**
   * Provider identifier (e.g., 'nano-banana', 'flux', 'dalle-3')
   */
  readonly name: string

  /**
   * Generate a single image with participants doing an activity
   *
   * This is the legacy single-stage workflow where the provider
   * composites user photos directly into a generated scene.
   *
   * @param params - Generation parameters
   * @returns Promise resolving to generation job status
   */
  generateSingle(params: SingleGenerationParams): Promise<GenerationJob>

  /**
   * Generate composite image from pre-generated scene and user avatars
   *
   * This is the two-stage workflow:
   * 1. Scene generation (handled separately, e.g., via Imagen)
   * 2. User compositing (handled by this method)
   *
   * @param params - Composite generation parameters including scene and avatars
   * @returns Promise resolving to generation job status
   */
  generateComposite(params: CompositeGenerationParams): Promise<GenerationJob>

  /**
   * Get the current status of a generation job
   *
   * @param jobId - Job identifier
   * @returns Promise resolving to current job status
   */
  getStatus(jobId: string): Promise<GenerationStatus>
}
