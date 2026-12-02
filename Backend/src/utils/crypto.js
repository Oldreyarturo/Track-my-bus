import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.AES_SECRET, 'hex');

export function encrypt(text) {
  if (!text) return null;
  const iv  = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Cifra datos binarios (por ejemplo, una imagen).
 * Devuelve un Buffer con el formato: iv (12 bytes) + tag (16 bytes) + datos cifrados.
 */
export function encryptBuffer(buffer) {
  const iv     = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  const enc    = Buffer.concat([cipher.update(buffer), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]);
}

/** Inverso de encryptBuffer. */
export function decryptBuffer(stored) {
  const iv       = stored.subarray(0, 12);
  const tag      = stored.subarray(12, 28);
  const data     = stored.subarray(28);
  const decipher = createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

export function decrypt(stored) {
  if (!stored) return null;
  const [ivHex, tagHex, encHex] = stored.split(':');
  const decipher = createDecipheriv(ALGORITHM, KEY, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(encHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}