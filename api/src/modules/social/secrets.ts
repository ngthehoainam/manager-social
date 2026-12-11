function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error('Social encryption key must be 32 hex-encoded bytes');
  const bytes = new Uint8Array(32);
  for (let index = 0; index < 32; index++) bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}

async function encryptionKey(hex: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', hexToBytes(hex).buffer as ArrayBuffer, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptSecret(value: string, keyHex: string): Promise<{ ciphertext: string; nonce: string }> {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    await encryptionKey(keyHex),
    new TextEncoder().encode(value)
  );
  return { ciphertext: bytesToHex(new Uint8Array(ciphertext)), nonce: bytesToHex(nonce) };
}

export async function decryptSecret(ciphertext: string, nonce: string, keyHex: string): Promise<string> {
  const bytes = Uint8Array.from(ciphertext.match(/../g)!, (pair) => Number.parseInt(pair, 16));
  const nonceBytes = Uint8Array.from(nonce.match(/../g)!, (pair) => Number.parseInt(pair, 16));
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonceBytes }, await encryptionKey(keyHex), bytes);
  return new TextDecoder().decode(plaintext);
}

export function randomToken(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function tokenHash(token: string): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}
