import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64
const COST = 16_384
function deriveKey(password: string, salt: string, cost: number) {
  return new Promise<Buffer>((resolve, reject) => nodeScrypt(password, salt, KEY_LENGTH, { N: cost, r: 8, p: 1 }, (error, derived) => error ? reject(error) : resolve(derived as Buffer)))
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const derived = await deriveKey(password, salt, COST)
  return `scrypt:${COST}:${salt}:${derived.toString('hex')}`
}

export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, costString, salt, storedHex] = encoded.split(':')
  if (algorithm !== 'scrypt' || !costString || !salt || !storedHex) return false
  const derived = await deriveKey(password, salt, Number(costString))
  const stored = Buffer.from(storedHex, 'hex')
  return stored.length === derived.length && timingSafeEqual(stored, derived)
}
