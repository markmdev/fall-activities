/**
 * Imagen Service
 *
 * Handles scene generation using Google's Imagen 4 AI model.
 * This is Stage 1 of the two-stage image generation workflow.
 *
 * Workflow:
 * 1. Load reference scenes from references/scenes.md
 * 2. Randomly select one scene (or use specific ID)
 * 3. Combine scene with technical photography specs
 * 4. Generate scene image using Imagen API
 * 5. Return base64 image + metadata
 */

import fs from 'fs/promises'
import path from 'path'
// import { GoogleGenAI } from '@google/genai' // Commented out - using pre-generated images
import {
  parseSceneReferences,
  getRandomScene,
  getSceneById,
  type SceneReference
} from '@/lib/utils/scene-parser'
import type {
  ImagenSceneResult,
  SceneGenerationOptions,
  ImagenConfig
} from '@/types/imagen.types'

// Cache for parsed scene references (loaded once at startup)
let scenesCache: SceneReference[] | null = null

/**
 * Load and parse scene references from references/scenes.md
 * Results are cached for performance
 */
async function loadSceneReferences(): Promise<SceneReference[]> {
  if (scenesCache) {
    return scenesCache
  }

  console.log('📚 [Imagen] Loading scene references from references/scenes.md...')

  try {
    const scenesPath = path.join(process.cwd(), 'references', 'scenes.md')
    const content = await fs.readFile(scenesPath, 'utf-8')
    scenesCache = parseSceneReferences(content)

    console.log(`✅ [Imagen] Loaded ${scenesCache.length} scene references`)
    return scenesCache
  } catch (error) {
    console.error('❌ [Imagen] Failed to load scene references:', error)
    throw new Error(`Failed to load scene references: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Load technical photography specifications from prompts/scene-generation.md
 * These specs are combined with reference scenes to create the final prompt
 */
async function loadTechnicalSpecs(): Promise<string> {
  try {
    const specsPath = path.join(process.cwd(), 'prompts', 'scene-generation.md')
    const content = await fs.readFile(specsPath, 'utf-8')

    // Extract technical specs section (everything after "**technical photography specifications:**")
    const techSpecsMatch = content.match(/\*\*technical photography specifications:\*\*([\s\S]*?)(?:\*\*|$)/i)

    if (techSpecsMatch) {
      return techSpecsMatch[1].trim()
    }

    // Fallback: return full content if pattern not found
    console.warn('⚠️ [Imagen] Could not extract technical specs, using fallback')
    return content
  } catch (error) {
    console.error('❌ [Imagen] Failed to load technical specs:', error)
    throw new Error(`Failed to load technical specs: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Build the complete prompt for Imagen scene generation
 *
 * Combines:
 * - Selected reference scene description
 * - Technical photography specifications
 * - Scene composition requirements
 */
async function buildScenePrompt(selectedScene: SceneReference): Promise<string> {
  const technicalSpecs = await loadTechnicalSpecs()

  return `
generate a photorealistic scene of a fall activity without any people as the main subject. the scene must be captured with a contax t2 camera using kodak portra 400 film.

**scene description:**
${selectedScene.description}

**technical photography specifications:**
${technicalSpecs}

**composition requirements:**
- shoot from a natural human perspective (eye level or seated position)
- leave negative space where a person could naturally be positioned
- include depth with distinct foreground, middle ground, and background layers
- other people must be present in background but rendered out of focus
- capture environmental storytelling through ambient details
- avoid centered, symmetrical compositions—use rule of thirds
- include natural imperfections: slight motion blur, edge softness, off-center framing
- emulate casual snapshot composition, not intentional photography

**mandatory aesthetic qualities:**
- mid-2000s disposable camera feel
- authentic everyday casual documentation
- moment feels stolen, not staged
- organic framing as if photographer was present in the scene

**forbidden elements:**
- no text, watermarks, timestamps, or location identifiers in frame
- no obvious tourist landmarks, event signage, or branded materials
- no oversaturated colors or digital post-processing look
- no perfect digital clarity or sharpening
- no artificial studio lighting or flash
- no obviously empty or sterile spaces
- no professional photography composition

**output:**
return clean image without any overlays or text.
`.trim()
}

/**
 * Generate a scene using Imagen 4
 *
 * This is Stage 1 of the two-stage generation workflow.
 * Returns a photorealistic scene without people (or with people in background out of focus).
 *
 * @param options - Scene generation options
 * @returns Scene image (base64) with metadata
 */
export async function generateScene(
  options: SceneGenerationOptions = {}
): Promise<ImagenSceneResult> {
  console.log('🎬 [Imagen] Starting scene generation (Stage 1)...')

  const startTime = Date.now()

  try {
    // 1. Load scene references
    const scenes = await loadSceneReferences()

    // 2. Select scene (specific ID or random)
    let selectedScene: SceneReference

    if (options.specificSceneId) {
      const scene = getSceneById(scenes, options.specificSceneId)
      if (!scene) {
        throw new Error(`Scene with ID ${options.specificSceneId} not found`)
      }
      selectedScene = scene
      console.log(`🎬 [Imagen] Using specific scene #${selectedScene.id}: ${selectedScene.activity}`)
    } else {
      selectedScene = getRandomScene(scenes)
      console.log(`🎬 [Imagen] Randomly selected scene #${selectedScene.id}: ${selectedScene.activity}`)
    }

    // 3. Build complete prompt (kept for reference, not used with pre-generated images)
    // const prompt = await buildScenePrompt(selectedScene)
    // console.log('🎬 [Imagen] Built prompt with technical specs')

    // ===== COMMENTED OUT: Imagen 4 API Call =====
    // Using pre-generated images from public/scenes/ instead
    //
    // // 4. Initialize Gemini AI client (Imagen uses same SDK)
    // const ai = new GoogleGenAI({
    //   apiKey: process.env.GOOGLE_GENAI_API_KEY!
    // })
    //
    // // 5. Configure Imagen
    // const config: ImagenConfig = {
    //   numberOfImages: options.numberOfScenes || 1,
    //   imageSize: options.imageSize || '1K',
    //   aspectRatio: options.aspectRatio || '1:1',
    //   personGeneration: 'allow_adult' // Allow people in background
    // }
    //
    // console.log('🎬 [Imagen] Calling Imagen 4 API...')
    //
    // // 6. Generate scene with Imagen 4
    // const response = await ai.models.generateImages({
    //   model: 'models/imagen-4.0-ultra-generate-001',
    //   prompt: prompt,
    //   config: config
    // })
    //
    // // 7. Extract generated image
    // if (!response.generatedImages || response.generatedImages.length === 0) {
    //   throw new Error('No images generated by Imagen API')
    // }
    //
    // const generatedImage = response.generatedImages[0]
    // if (!generatedImage.image || !generatedImage.image.imageBytes) {
    //   throw new Error('No image data in Imagen response')
    // }
    //
    // const sceneImageBase64 = generatedImage.image.imageBytes
    // ===== END COMMENTED OUT SECTION =====

    // 4. Load pre-generated scene image from public/scenes/
    console.log('🎬 [Imagen] Loading pre-generated scene from public/scenes/')

    const scenesDir = path.join(process.cwd(), 'public', 'scenes')
    const files = await fs.readdir(scenesDir)

    // Filter for image files
    const imageFiles = files.filter(file =>
      /\.(png|jpg|jpeg)$/i.test(file) && file !== '.gitkeep'
    )

    if (imageFiles.length === 0) {
      throw new Error('No pre-generated scene images found in public/scenes/. Please add PNG/JPG files.')
    }

    // ===== OPTION 1: Pick random image (COMMENTED OUT) =====
    // const randomImage = imageFiles[Math.floor(Math.random() * imageFiles.length)]
    // const imagePath = path.join(scenesDir, randomImage)
    // console.log(`🎬 [Imagen] Selected random scene: ${randomImage}`)

    // ===== OPTION 2: Always use specific scene (ACTIVE) =====
    const specificSceneFile = 'unnamed.jpg'
    if (!imageFiles.includes(specificSceneFile)) {
      throw new Error(`Scene file '${specificSceneFile}' not found in public/scenes/. Available: ${imageFiles.join(', ')}`)
    }
    const imagePath = path.join(scenesDir, specificSceneFile)
    console.log(`🎬 [Imagen] Using specific scene: ${specificSceneFile}`)

    // Read and convert to base64
    const imageBuffer = await fs.readFile(imagePath)
    const sceneImageBase64 = imageBuffer.toString('base64')

    const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log(`✅ [Imagen] Scene generated successfully in ${elapsedTime}s`)

    // 8. Return result
    return {
      sceneImageBase64,
      location: selectedScene.location || 'unknown location',
      sceneDescription: selectedScene.description,
      referenceId: selectedScene.id,
      reference: selectedScene
    }
  } catch (error) {
    console.error('❌ [Imagen] Scene generation failed:', error)
    throw new Error(`Scene generation failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Pre-warm the scene references cache
 * Call this at application startup for better performance
 */
export async function preloadScenes(): Promise<void> {
  await loadSceneReferences()
}
