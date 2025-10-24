/**
 * Scene Reference Parser
 *
 * Parses reference scenes from markdown files for AI image generation.
 * Used to load diverse, richly-detailed scene descriptions for Imagen generation.
 */

export interface SceneReference {
  id: number
  description: string
  location: string
  activity: string
  rawText: string
}

/**
 * Parses scene references from references/scenes.md
 *
 * Format expected:
 * 1. description text—more details, location info
 * 2. description text—more details, location info
 *
 * @param mdContent - Raw markdown content from scenes.md
 * @returns Array of parsed scene references
 */
export function parseSceneReferences(mdContent: string): SceneReference[] {
  const scenes: SceneReference[] = []

  // Split by lines and filter out empty lines
  const lines = mdContent
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)

  for (const line of lines) {
    // Match numbered list format: "1. description text"
    const match = line.match(/^(\d+)\.\s+(.+)$/)

    if (match) {
      const id = parseInt(match[1], 10)
      const description = match[2]

      // Extract location (words that appear after "in")
      const location = extractLocation(description)

      // Extract activity (first part before em dash)
      const activity = extractActivity(description)

      scenes.push({
        id,
        description,
        location,
        activity,
        rawText: line
      })
    }
  }

  return scenes
}

/**
 * Extracts location from scene description
 * Looks for patterns like "in [location]" or location names
 *
 * Examples:
 * - "koyo viewing at a zen temple in kyoto" → "kyoto"
 * - "oktoberfest beer hall in munich" → "munich"
 * - "apple orchard in upstate new york" → "upstate new york"
 */
function extractLocation(description: string): string {
  // Look for "in [location]" pattern
  const inMatch = description.match(/\bin\s+([^—,]+)/i)
  if (inMatch) {
    return inMatch[1].trim()
  }

  // Look for "at [location]" pattern
  const atMatch = description.match(/\bat\s+a?\s*([^—,]+)/i)
  if (atMatch) {
    return atMatch[1].trim()
  }

  // Default: return empty string
  return ''
}

/**
 * Extracts activity type from scene description
 * Takes the text before the em dash (—)
 *
 * Examples:
 * - "koyo viewing at a zen temple in kyoto—person sitting..." → "koyo viewing at a zen temple in kyoto"
 * - "ramen shop in vancouver—person slurping..." → "ramen shop in vancouver"
 */
function extractActivity(description: string): string {
  const parts = description.split('—')
  return parts[0].trim()
}

/**
 * Gets a random scene reference from the array
 */
export function getRandomScene(scenes: SceneReference[]): SceneReference {
  const randomIndex = Math.floor(Math.random() * scenes.length)
  return scenes[randomIndex]
}

/**
 * Gets a specific scene by ID
 * @param scenes - Array of scene references
 * @param id - Scene ID (1-30)
 * @returns Scene reference or undefined if not found
 */
export function getSceneById(scenes: SceneReference[], id: number): SceneReference | undefined {
  return scenes.find(scene => scene.id === id)
}
