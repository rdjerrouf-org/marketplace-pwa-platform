/**
 * Chargily Pay client wrapper
 * Creates tenant-specific Chargily clients using decrypted API keys
 */

import { ChargilyClient } from '@chargily/chargily-pay'
import { decrypt } from '@/lib/encryption'

/**
 * Create a Chargily client for a specific tenant
 * @param encryptedApiKey The encrypted API secret key from database
 * @param mode 'test' or 'live'
 * @returns Configured Chargily client
 */
export function createChargilyClient(
  encryptedApiKey: string,
  mode: 'test' | 'live' = 'test'
): ChargilyClient {
  if (!encryptedApiKey) {
    throw new Error('Chargily API key is required')
  }

  // Decrypt the API key
  let apiKey: string
  try {
    apiKey = decrypt(encryptedApiKey)
  } catch (error) {
    console.error('Failed to decrypt Chargily API key:', error)
    throw new Error('Invalid or corrupted Chargily API key')
  }

  // Validate decrypted key format (should start with test_sk_ or live_sk_)
  const expectedPrefix = mode === 'test' ? 'test_sk_' : 'live_sk_'
  if (!apiKey.startsWith(expectedPrefix)) {
    throw new Error(
      `Invalid API key format for ${mode} mode. Expected key starting with ${expectedPrefix}`
    )
  }

  // Create and return Chargily client
  return new ChargilyClient({
    api_key: apiKey,
    mode: mode,
  })
}

/**
 * Test Chargily connection
 * Attempts to verify the API key by making a test API call
 * @param encryptedApiKey The encrypted API secret key
 * @param mode 'test' or 'live'
 * @returns Promise<boolean> true if connection successful
 */
export async function testChargilyConnection(
  encryptedApiKey: string,
  mode: 'test' | 'live' = 'test'
): Promise<{ success: boolean; error?: string }> {
  try {
    const client = createChargilyClient(encryptedApiKey, mode)

    // Try to fetch account balance or make a simple API call
    // This will throw if the API key is invalid
    // Note: Adjust based on actual Chargily API methods available
    await client.getBalance()

    return { success: true }
  } catch (error: any) {
    console.error('Chargily connection test failed:', error)
    return {
      success: false,
      error: error.message || 'Failed to connect to Chargily',
    }
  }
}

/**
 * Validate Chargily API key format
 * @param apiKey Plain API key (not encrypted)
 * @param mode Expected mode
 * @returns boolean
 */
export function validateApiKeyFormat(
  apiKey: string,
  mode: 'test' | 'live'
): boolean {
  if (!apiKey || typeof apiKey !== 'string') {
    return false
  }

  const expectedPrefix = mode === 'test' ? 'test_sk_' : 'live_sk_'
  return apiKey.startsWith(expectedPrefix) && apiKey.length > 20
}
