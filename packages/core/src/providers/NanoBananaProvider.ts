import { GoogleGenAI } from '@google/genai'
import type {
  ImageGenerationProvider,
  GenerationParams,
  GenerationResult,
} from './ImageGenerationProvider.js'

/**
 * NanoBananaProvider - Pure Business Logic Implementation
 *
 * LAYER 1 - PURE EXECUTION (packages/core)
 *
 * This provider implements pure image generation using Google's Gemini
 * Nano Banana (gemini-2.5-flash-image) model.
 *
 * Responsibilities:
 * - Build prompts from theme name
 * - Call Gemini API with photo inputs
 * - Extract generated image from response
 * - Return pure result (base64 image + metadata)
 *
 * NOT responsible for (handled by API/Worker layers):
 * - Creating generation_request records
 * - Fetching user profiles or photos
 * - Uploading images to storage
 * - Job tracking or status management
 * - Linking participants to generations
 *
 * Architecture:
 * Layer 1 (This) - Execute: generate(params) -> result
 * Layer 2 (API) - Orchestrate: Create request -> Enqueue job -> Return 202
 * Layer 3 (Worker) - Glue: Fetch data -> Call generate() -> Save result
 */
export class NanoBananaProvider implements ImageGenerationProvider {
  readonly name = 'nano-banana'

  private client: GoogleGenAI

  constructor(apiKey?: string) {
    const key = apiKey || process.env.GOOGLE_GENAI_API_KEY

    if (!key) {
      throw new Error(
        'Missing Google GenAI API key. Set GOOGLE_GENAI_API_KEY environment variable.'
      )
    }

    this.client = new GoogleGenAI({ apiKey: key })
  }

  /**
   * Generate image from theme and participant photos
   *
   * Pure function implementation:
   * 1. Build prompt from themeName
   * 2. Prepare Gemini API content parts (photos + prompt)
   * 3. Call Gemini API
   * 4. Extract image from response
   * 5. Return pure result (NO database, NO job tracking)
   *
   * @param params - Generation parameters with all required inputs
   * @returns Promise resolving to pure generation result
   */
  async generate(params: GenerationParams): Promise<GenerationResult> {
    console.log(`[${this.name}] Starting generation:`, {
      themeName: params.themeName,
      participantCount: params.participantPhotosBase64.length,
      hasCustomPrompt: !!params.customPrompt,
    })

    const startTime = Date.now()

    try {
      // 1. Build prompt from theme
      const prompt = this.buildPrompt(params)

      // 2. Prepare Gemini API content parts
      // Note: Include creator photo + all participant photos
      const allPhotosBase64 = [
        params.creatorPhotoBase64,
        ...params.participantPhotosBase64,
      ]

      const contentParts = [
        ...allPhotosBase64.map((base64) => ({
          inlineData: {
            mimeType: 'image/png' as const,
            data: base64,
          },
        })),
        { text: prompt },
      ]

      // 3. Call Gemini API
      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: contentParts,
        config: {
          imageConfig: {
            aspectRatio: '4:3',
          },
        },
      })

      // 4. Extract generated image
      const imageBase64 = this.extractImage(response)

      const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)
      console.log(`[${this.name}] Generation completed in ${elapsedTime}s`)

      // 5. Return pure result (NO database, NO job tracking)
      return {
        imageBase64,
        prompt,
        modelId: 'gemini-2.5-flash-image',
        metadata: {
          generatedAt: new Date().toISOString(),
          elapsedSeconds: parseFloat(elapsedTime),
          participantCount: allPhotosBase64.length,
        },
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      console.error(`[${this.name}] Generation failed:`, errorMessage)

      // Re-throw error - caller handles error reporting/tracking
      throw new Error(`Image generation failed: ${errorMessage}`)
    }
  }

  /**
   * Build generation prompt from parameters
   *
   * @param params - Generation parameters
   * @returns Formatted prompt string
   */
  private buildPrompt(params: GenerationParams): string {
    // Use custom prompt if provided
    if (params.customPrompt) {
      return params.customPrompt
    }

    // Build default prompt from theme
    const totalPeople = params.participantPhotosBase64.length + 1 // +1 for creator
    const peopleWord = totalPeople === 1 ? 'person' : `${totalPeople} friends`

    const prompt =
      `Create a photorealistic image of ${peopleWord} ${params.themeName}. ` +
      (totalPeople > 1 ? 'Ensure all faces are clearly visible and recognizable. ' : '') +
      'The scene should have a cozy fall atmosphere with warm lighting. ' +
      'Make it look natural and authentic. Square composition (1:1 aspect ratio).'

    return prompt
  }

  /**
   * Extract generated image from Gemini API response
   *
   * @param response - Gemini API response
   * @returns Base64 image data
   * @throws Error if no image found in response
   */
  private extractImage(response: unknown): string {
    // Type guard for response structure
    if (
      !response ||
      typeof response !== 'object' ||
      !('candidates' in response) ||
      !Array.isArray(response.candidates) ||
      !response.candidates[0]?.content?.parts
    ) {
      throw new Error('Invalid response structure from Gemini API')
    }

    const parts = response.candidates[0].content.parts as Array<{
      inlineData?: { data?: string }
    }>

    for (const part of parts) {
      if (part.inlineData?.data) {
        return part.inlineData.data
      }
    }

    throw new Error('No image generated by Gemini API')
  }
}
