/**
 * ImageGenerationProvider Interface
 *
 * LAYER 1 - PURE BUSINESS LOGIC (packages/core)
 *
 * This interface defines pure image generation execution. Implementations:
 * - Accept ALL inputs as parameters (no database fetches)
 * - Return ONLY generation results (no status tracking)
 * - Execute synchronously (caller waits for completion)
 * - Contain NO orchestration logic (job creation, status updates)
 *
 * Orchestration responsibilities (Layer 2/3 - API/Worker):
 * - Creating generation_request records
 * - Fetching user profiles and photos
 * - Uploading generated images to storage
 * - Tracking job status and progress
 * - Linking participants to generations
 *
 * Architecture:
 * Layer 1 (Core) - Pure execution: generate(params) -> result
 * Layer 2 (API) - Job creation: POST /generations -> 202 with jobId
 * Layer 3 (Worker) - Orchestration: fetch data -> call core -> save result
 */

/**
 * Parameters for image generation
 */
export interface GenerationParams {
  /**
   * Theme/activity name for prompt generation
   * Examples: "Halloween", "Christmas", "enjoying a fall picnic"
   */
  themeName: string

  /**
   * Creator's photo as base64 string (fresh selfie from current request)
   */
  creatorPhotoBase64: string

  /**
   * Participant photos as base64 strings (friend avatars)
   */
  participantPhotosBase64: string[]

  /**
   * Optional custom prompt override
   */
  customPrompt?: string
}

/**
 * Pure generation result (no job tracking, no URLs)
 */
export interface GenerationResult {
  /**
   * Generated image as base64 string
   */
  imageBase64: string

  /**
   * Final prompt used for generation
   */
  prompt: string

  /**
   * Model identifier (e.g., 'gemini-2.5-flash-image')
   */
  modelId: string

  /**
   * Optional metadata (generation timestamp, config, etc.)
   */
  metadata?: Record<string, unknown>
}

/**
 * ImageGenerationProvider interface
 *
 * Pure business logic abstraction for image generation providers.
 * Enables provider swapping, A/B testing, and fallback strategies.
 */
export interface ImageGenerationProvider {
  /**
   * Provider identifier (e.g., 'nano-banana', 'flux', 'dalle-3')
   */
  readonly name: string

  /**
   * Generate image from theme and participant photos
   *
   * Pure function: input params → call AI API → return result
   * NO side effects (database writes, job tracking, storage uploads)
   *
   * @param params - Generation parameters with all required inputs
   * @returns Promise resolving to pure generation result
   */
  generate(params: GenerationParams): Promise<GenerationResult>
}
