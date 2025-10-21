import { createServiceClient } from '@/lib/supabase/service'

/**
 * Uploads a generated image (base64) to Supabase Storage
 * @param base64Data - Base64 encoded image data
 * @param fileName - Name for the file (without extension)
 * @returns Public URL of the uploaded image
 */
export async function uploadGeneratedImage(
  base64Data: string,
  fileName: string
): Promise<string> {
  // Use service role client to bypass RLS for storage uploads
  const supabase = createServiceClient()

  // Convert base64 to buffer
  const buffer = Buffer.from(base64Data, 'base64')

  // Create unique filename with timestamp
  const timestamp = Date.now()
  const filePath = `${timestamp}-${fileName}.png`

  // Upload to Supabase Storage
  const { data, error } = await supabase.storage
    .from('generated-images')
    .upload(filePath, buffer, {
      contentType: 'image/png',
      cacheControl: '3600',
    })

  if (error) {
    throw new Error(`Failed to upload image: ${error.message}`)
  }

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('generated-images')
    .getPublicUrl(data.path)

  return publicUrl
}

/**
 * Fetches source photos for a given profile
 * @param profileId - Profile ID to fetch photos for
 * @returns Array of source photo URLs and metadata
 */
export async function getSourcePhotos(profileId: string) {
  // Use service role client to bypass RLS
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('source_photos')
    .select('*')
    .eq('profile_id', profileId)
    .order('is_primary', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch source photos: ${error.message}`)
  }

  return data
}

/**
 * Fetches and converts a source photo to base64
 * @param url - Public URL of the image
 * @returns Base64 encoded image data
 */
export async function urlToBase64(url: string): Promise<string> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to fetch image from URL: ${url}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const base64 = buffer.toString('base64')

  return base64
}
