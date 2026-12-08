import crypto from 'node:crypto';

const DEFAULT_SANDBOX_SECRET = 'A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6';

export function getMercantilSecretKey(overrideKey?: string): string {
  const key = overrideKey?.trim() || process.env.MERCANTIL_SECRET_KEY?.trim();
  return key || DEFAULT_SANDBOX_SECRET;
}

/**
 * Deriva la llave AES-128 tomando los primeros 16 bytes del hash SHA-256
 * de la clave secreta, replicando exactamente el repositorio `apimercantil/encrypt-examples`.
 */
export function deriveMercantilAesKey(secretKey: string): Buffer {
  const sha256Hash = crypto
    .createHash('sha256')
    .update(secretKey, 'utf8')
    .digest();
  return sha256Hash.subarray(0, 16);
}

/**
 * Cifra un texto plano usando AES-128-ECB con PKCS5Padding y salida en Base64.
 */
export function encryptMercantil(plainText: string, secretKey?: string): string {
  const key = deriveMercantilAesKey(getMercantilSecretKey(secretKey));
  const cipher = crypto.createCipheriv('aes-128-ecb', key, null);
  cipher.setAutoPadding(true);
  const encrypted = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);
  return encrypted.toString('base64');
}

/**
 * Descifra un texto en Base64 cifrado con AES-128-ECB + PKCS5Padding.
 */
export function decryptMercantil(
  cipherBase64: string,
  secretKey?: string,
): string {
  const key = deriveMercantilAesKey(getMercantilSecretKey(secretKey));
  const decipher = crypto.createDecipheriv('aes-128-ecb', key, null);
  decipher.setAutoPadding(true);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherBase64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Intenta descifrar un campo si viene en Base64 válido cifrado con la llave de Mercantil.
 * Si el valor ya está en texto plano (modo sandbox sin cifrado), lo devuelve intacto.
 */
export function tryDecryptMercantil(
  value: string,
  secretKey?: string,
): { value: string; wasEncrypted: boolean } {
  const trimmed = value.trim();
  if (!trimmed) {
    return { value: trimmed, wasEncrypted: false };
  }

  const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
  if (trimmed.length % 4 !== 0 || !base64Regex.test(trimmed)) {
    return { value: trimmed, wasEncrypted: false };
  }

  try {
    const decrypted = decryptMercantil(trimmed, secretKey);
    const hasControlChars = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/.test(decrypted);
    if (!decrypted || hasControlChars) {
      return { value: trimmed, wasEncrypted: false };
    }
    return { value: decrypted, wasEncrypted: true };
  } catch {
    return { value: trimmed, wasEncrypted: false };
  }
}
