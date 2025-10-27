import { Client } from "@upstash/qstash"

/**
 * QStash client wrapper for enqueueing background jobs
 *
 * Usage:
 * - publishGenerationJob(requestId) to enqueue a generation request
 * - Client automatically handles retries (3 attempts with exponential backoff)
 */

// Validate required environment variables
if (!process.env.QSTASH_TOKEN) {
  throw new Error("QSTASH_TOKEN environment variable is required")
}

if (!process.env.WORKER_URL) {
  throw new Error("WORKER_URL environment variable is required")
}

/**
 * QStash client instance
 * Configured with API token from environment
 */
export const qstash = new Client({
  token: process.env.QSTASH_TOKEN,
})

/**
 * Publish a generation job to QStash queue
 *
 * @param requestId - UUID of the generation_request record to process
 * @returns QStash message ID for tracking
 */
export async function publishGenerationJob(
  requestId: string
): Promise<string> {
  const workerUrl = `${process.env.WORKER_URL}/worker/process-generation`

  console.log(`Publishing generation job for request ${requestId} to ${workerUrl}`)

  const result = await qstash.publishJSON({
    url: workerUrl,
    body: { requestId },
    retries: 3, // Retry 3 times on failure
    // Optional: Add delay for rate limiting
    // delay: 1, // 1 second delay
  })

  console.log(`Generation job published successfully: ${result.messageId}`)

  return result.messageId
}
