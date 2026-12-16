import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(numBytes = 20): string {
  const bytes = crypto.randomBytes(numBytes);
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(encoded: string): Buffer {
  const clean = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/**
 * Generates a 6-digit RFC 6238 TOTP code (HMAC-SHA1, 30s period).
 */
export function generateTotpCode(secretBase32: string, timestampMs = Date.now(), periodSec = 30): string {
  const key = decodeBase32(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / periodSec);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, '0');
}

export function buildTotpUri(secretBase32: string, account = 'admin@woopypapi.uz', issuer = 'Woopy Papi'): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secretBase32)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export class TotpVerifier {
  private readonly usedCodes = new Map<string, number>();

  /**
   * Verifies a 6-digit TOTP code with ±1 window tolerance and single-use replay protection.
   */
  verify(secretBase32: string, inputCode: string, timestampMs = Date.now()): boolean {
    const clean = inputCode.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) return false;

    this.pruneExpired(timestampMs);
    const periodSec = 30;
    const baseStep = Math.floor(timestampMs / 1000 / periodSec);

    for (const delta of [-1, 0, 1]) {
      const step = baseStep + delta;
      const expected = generateTotpCode(secretBase32, step * periodSec * 1000, periodSec);
      const a = Buffer.from(clean);
      const b = Buffer.from(expected);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const replayKey = `${step}:${clean}`;
        if (this.usedCodes.has(replayKey)) {
          return false; // Replay blocked
        }
        this.usedCodes.set(replayKey, timestampMs + 120_000);
        return true;
      }
    }
    return false;
  }

  private pruneExpired(now: number): void {
    for (const [k, exp] of this.usedCodes.entries()) {
      if (exp <= now) this.usedCodes.delete(k);
    }
  }
}
