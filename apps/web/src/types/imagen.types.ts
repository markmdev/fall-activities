/**
 * TypeScript types for Imagen AI service
 *
 * Imagen is Google's high-fidelity image generation model.
 * These types support our two-stage generation workflow.
 */

import type { SceneReference } from '@/lib/utils/scene-parser'

/**
 * Result from Imagen scene generation (Stage 1)
 */
export interface ImagenSceneResult {
  /** Base64-encoded scene image */
  sceneImageBase64: string

  /** Scene location string (e.g., "ramen restaurant in shibuya, tokyo, japan") */
  location: string

  /** Full scene description used for generation */
  sceneDescription: string

  /** Reference scene ID (1-30) that was used */
  referenceId: number

  /** The raw reference scene object */
  reference: SceneReference

  /** Full prompt composed for Imagen (useful for debugging/reporting) */
  prompt: string
}

/**
 * Options for scene generation
 */
export interface SceneGenerationOptions {
  /** Optional: Force a specific scene ID (1-30) instead of random */
  specificSceneId?: number

  /** Number of scenes to generate (default: 1) */
  numberOfScenes?: number

  /** Image size: '1K' (1024x1024) or '2K' (2048x2048) */
  imageSize?: '1K' | '2K'

  /** Aspect ratio for generated image */
  aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9'
}

/**
 * Imagen API configuration
 */
export interface ImagenConfig {
  /** Number of images to generate (1-4) */
  numberOfImages?: number

  /** Image size */
  imageSize?: '1K' | '2K'

  /** Aspect ratio */
  aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9'

  /** Person generation policy */
  personGeneration?: 'dont_allow' | 'allow_adult' | 'allow_all'
}
