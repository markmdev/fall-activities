import { Receiver } from "@upstash/qstash"
import type { Context, Next } from "hono"

/**
 * QStash signature verification middleware
 *
 * Verifies that incoming webhook requests are authentically from QStash
 * using cryptographic signature validation.
 *
 * Rejects requests with invalid or missing signatures (401 Unauthorized)
 */

// Validate required environment variables
if (!process.env.QSTASH_CURRENT_SIGNING_KEY) {
  throw new Error("QSTASH_CURRENT_SIGNING_KEY environment variable is required")
}

if (!process.env.QSTASH_NEXT_SIGNING_KEY) {
  throw new Error("QSTASH_NEXT_SIGNING_KEY environment variable is required")
}

/**
 * QStash receiver for signature verification
 * Uses both current and next signing keys for zero-downtime key rotation
 */
const receiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
})

/**
 * Middleware to verify QStash webhook signatures
 *
 * Usage:
 * app.post('/worker/process-generation', verifyQStashSignature, async (c) => { ... })
 */
export async function verifyQStashSignature(c: Context, next: Next) {
  const signature = c.req.header("upstash-signature")

  if (!signature) {
    console.error("Missing QStash signature header")
    return c.json(
      {
        error: "Unauthorized",
        message: "Missing QStash signature",
      },
      401
    )
  }

  try {
    // Get request body as text for signature verification
    const body = await c.req.text()

    // Verify signature
    await receiver.verify({
      signature,
      body,
    })

    // Signature valid - parse body and attach to context
    // This allows the handler to use c.req.json() without consuming the stream
    c.set("requestBody", JSON.parse(body))

    console.log("QStash signature verified successfully")
    await next()
  } catch (error) {
    console.error("QStash signature verification failed:", error)
    return c.json(
      {
        error: "Unauthorized",
        message: "Invalid QStash signature",
      },
      401
    )
  }
}
