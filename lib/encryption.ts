/**
 * Encryption utilities for sensitive data (Chargily API keys)
 * Uses AES-256-GCM encryption
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 16
const AUTH_TAG_LENGTH = 16
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY

if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length !== 64) {
  throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes)')
}

// Convert hex string to buffer
const KEY_BUFFER = Buffer.from(ENCRYPTION_KEY, 'hex')

/**
 * Encrypts a plaintext string
 * @param plaintext The text to encrypt
 * @returns Encrypted string in format: iv:authTag:encryptedData (all hex-encoded)
 */
export function encrypt(plaintext: string): string {
  if (!plaintext) {
    throw new Error('Cannot encrypt empty string')
  }

  // Generate random IV
  const iv = randomBytes(IV_LENGTH)

  // Create cipher
  const cipher = createCipheriv(ALGORITHM, KEY_BUFFER, iv)

  // Encrypt the plaintext
  let encrypted = cipher.update(plaintext, 'utf8', 'hex')
  encrypted += cipher.final('hex')

  // Get authentication tag
  const authTag = cipher.getAuthTag()

  // Return: iv:authTag:encryptedData (all hex-encoded)
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

/**
 * Decrypts an encrypted string
 * @param encryptedString String in format: iv:authTag:encryptedData
 * @returns Decrypted plaintext
 */
export function decrypt(encryptedString: string): string {
  if (!encryptedString) {
    throw new Error('Cannot decrypt empty string')
  }

  // Split the encrypted string
  const parts = encryptedString.split(':')
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted string format')
  }

  const [ivHex, authTagHex, encryptedHex] = parts

  // Convert from hex to buffers
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const encrypted = Buffer.from(encryptedHex, 'hex')

  // Validate lengths
  if (iv.length !== IV_LENGTH) {
    throw new Error('Invalid IV length')
  }
  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Invalid auth tag length')
  }

  // Create decipher
  const decipher = createDecipheriv(ALGORITHM, KEY_BUFFER, iv)
  decipher.setAuthTag(authTag)

  // Decrypt
  let decrypted = decipher.update(encrypted)
  decrypted = Buffer.concat([decrypted, decipher.final()])

  return decrypted.toString('utf8')
}

/**
 * Test encryption/decryption roundtrip
 * Useful for verifying the encryption key is configured correctly
 */
export function testEncryption(): boolean {
  try {
    const testString = 'test_encryption_' + Date.now()
    const encrypted = encrypt(testString)
    const decrypted = decrypt(encrypted)
    return decrypted === testString
  } catch (error) {
    console.error('Encryption test failed:', error)
    return false
  }
}
