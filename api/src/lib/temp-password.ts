// No 0/O/1/l/I so a password read aloud or typed from a message is not ambiguous.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
export function generateTemporaryPassword(length = 16): string {
  const limit = 256 - (256 % alphabet.length); // rejection sampling avoids modulo bias
  let out = '';
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (byte < limit && out.length < length) out += alphabet[byte % alphabet.length];
    }
  }
  return out;
}
