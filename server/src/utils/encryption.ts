import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const SCRYPT_SALT = 'smtp-password-enc'; // fixed salt; key derived from JWT_SECRET only

/**
 * Same secret as tenant/auth: use JWT_SECRET only (no separate ENCRYPTION_KEY).
 * Key is derived via scrypt so any length JWT_SECRET works.
 */
function getEncryptionKey(): Buffer | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return crypto.scryptSync(secret, SCRYPT_SALT, KEY_LENGTH);
}

/**
 * Encrypt plaintext (e.g. SMTP password). Returns null if encryption not configured.
 */
export function encrypt(plaintext: string): string | null {
  const key = getEncryptionKey();
  if (!key) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, tag, enc]);
  return combined.toString('base64');
}

/**
 * Decrypt ciphertext. Returns null if decryption fails or not configured.
 */
export function decrypt(ciphertext: string): string | null {
  const key = getEncryptionKey();
  if (!key) return null;
  try {
    const combined = Buffer.from(ciphertext, 'base64');
    const iv = combined.subarray(0, IV_LENGTH);
    const tag = combined.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const enc = combined.subarray(IV_LENGTH + TAG_LENGTH);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return decipher.update(enc) + decipher.final('utf8');
  } catch {
    return null;
  }
}

/**
 * Encrypt SMTP password for storage. If encryption unavailable, stores as-is (dev only).
 */
export function encryptSmtpPassword(password: string): string {
  const enc = encrypt(password);
  if (enc) return enc;
  return password;
}

/**
 * Decrypt SMTP password from storage. If not encrypted, returns as-is.
 */
export function decryptSmtpPassword(stored: string | null): string | null {
  if (!stored) return null;
  const dec = decrypt(stored);
  if (dec) return dec;
  return stored;
}
