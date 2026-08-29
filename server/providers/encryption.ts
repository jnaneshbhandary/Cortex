import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

export const CREDENTIAL_KEY_VERSION = 'v1'
const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12

function encryptionKey() {
  const raw = process.env.PROVIDER_ENCRYPTION_KEY ?? ''
  const key = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64')
  if (key.length !== 32) throw new Error('PROVIDER_ENCRYPTION_KEY must be a 32-byte base64 or 64-character hex value.')
  return key
}

export type EncryptedCredential = { version: string; nonce: string; ciphertext: string; authTag: string }

export function encryptCredential(plainText: string): EncryptedCredential {
  const actualIv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), actualIv)
  const ciphertext = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
  return { version: CREDENTIAL_KEY_VERSION, nonce: actualIv.toString('base64'), ciphertext: ciphertext.toString('base64'), authTag: cipher.getAuthTag().toString('base64') }
}

export function decryptCredential(encrypted: EncryptedCredential) {
  if (encrypted.version !== CREDENTIAL_KEY_VERSION) throw new Error('Unsupported provider credential version.')
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), Buffer.from(encrypted.nonce, 'base64'))
  decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(encrypted.ciphertext, 'base64')), decipher.final()]).toString('utf8')
}

export function encryptionConfigured() {
  try { encryptionKey(); return true } catch { return false }
}
