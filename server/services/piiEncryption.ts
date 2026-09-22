import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.PII_ENCRYPTION_KEY || 'campuscash_secret_encryption_key_32b!';
const IV_LENGTH = 16;

/**
 * Encrypt sensitive PII (PAN numbers, bank account numbers, DOB)
 */
export function encryptPII(text: string | null | undefined): string | null {
  if (!text) return null;
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  } catch (err) {
    console.error('Encryption error:', err);
    return text;
  }
}

/**
 * Decrypt sensitive PII
 */
export function decryptPII(encryptedText: string | null | undefined): string | null {
  if (!encryptedText) return null;
  if (!encryptedText.includes(':')) return encryptedText;
  try {
    const parts = encryptedText.split(':');
    const iv = Buffer.from(parts.shift()!, 'hex');
    const encrypted = parts.join(':');
    const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption error:', err);
    return encryptedText;
  }
}

/**
 * Mask sensitive string for display (e.g. ABCDE****F or ******1234)
 */
export function maskPII(value: string | null | undefined, type: 'pan' | 'bank'): string {
  if (!value) return 'Not Provided';
  const decrypted = decryptPII(value) || '';
  if (type === 'pan') {
    if (decrypted.length < 10) return decrypted;
    return `${decrypted.substring(0, 5)}****${decrypted.substring(9)}`;
  }
  if (type === 'bank') {
    if (decrypted.length < 4) return decrypted;
    return `••••••••${decrypted.slice(-4)}`;
  }
  return decrypted;
}
