import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 16
const AUTH_TAG_LENGTH = 16

// Get encryption key from environment
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is not set')
  }
  // Convert hex string to buffer
  return Buffer.from(key, 'hex')
}

/**
 * Encrypt a string using AES-256-GCM
 * Returns encrypted data and IV as hex strings
 */
export function encrypt(plaintext: string): { encrypted: string; iv: string } {
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

  let encrypted = cipher.update(plaintext, 'utf8', 'hex')
  encrypted += cipher.final('hex')

  const authTag = cipher.getAuthTag()

  // Combine encrypted data with auth tag
  const encryptedWithAuthTag = encrypted + authTag.toString('hex')

  return {
    encrypted: encryptedWithAuthTag,
    iv: iv.toString('hex'),
  }
}

/**
 * Decrypt a string using AES-256-GCM
 * Takes encrypted data and IV as hex strings
 */
export function decrypt(encrypted: string, ivHex: string): string {
  const key = getEncryptionKey()
  const iv = Buffer.from(ivHex, 'hex')

  // Extract auth tag from the end
  const authTag = Buffer.from(encrypted.slice(-AUTH_TAG_LENGTH * 2), 'hex')
  const encryptedData = encrypted.slice(0, -AUTH_TAG_LENGTH * 2)

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8')
  decrypted += decipher.final('utf8')

  return decrypted
}

/**
 * Check if encryption is properly configured
 */
export function isEncryptionConfigured(): boolean {
  try {
    const key = process.env.ENCRYPTION_KEY
    if (!key) return false

    // Validate key length (32 bytes = 64 hex characters)
    if (key.length !== 64) return false

    // Test encryption/decryption
    const test = encrypt('test')
    const decrypted = decrypt(test.encrypted, test.iv)
    return decrypted === 'test'
  } catch {
    return false
  }
}