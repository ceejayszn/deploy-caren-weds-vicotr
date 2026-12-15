import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const STORE_NAME = 'wedding-day-site';
export const CONFIG_KEY = 'wedding-day-config';

const ADMIN_SALT = 'vic_carren_wedding_salt_2026_nakuru_sec';
const ADMIN_PASSWORD_HASH = 'a2458bea8b6b4544ee4d0924279fbe7f37131f82304c8984c053273a5c47f43c';

export function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function timingSafeStringEqual(a, b) {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the caller's admin secret against WEDDING_ADMIN_SECRET (when set)
 * or falls back to the site's salted SHA-256 admin master password hash.
 */
export function verifyAdminSecret(providedSecret) {
  if (!providedSecret || typeof providedSecret !== 'string') return false;
  const trimmed = providedSecret.trim();
  if (!trimmed) return false;

  const envSecret =
    (typeof Netlify !== 'undefined' && Netlify.env ? Netlify.env.get('WEDDING_ADMIN_SECRET') : undefined) ||
    process.env.WEDDING_ADMIN_SECRET ||
    '';

  if (envSecret) {
    return timingSafeStringEqual(trimmed, envSecret);
  }

  const derivedHash = crypto
    .createHash('sha256')
    .update(ADMIN_SALT + trimmed)
    .digest('hex');

  return timingSafeStringEqual(derivedHash, ADMIN_PASSWORD_HASH);
}

export function getWeddingStore() {
  return getStore(STORE_NAME);
}

