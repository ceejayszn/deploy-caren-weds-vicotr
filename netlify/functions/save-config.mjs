import { CONFIG_KEY, getWeddingStore, jsonResponse, verifyAdminSecret } from '../lib/config-store.mjs';

const MAX_BODY_BYTES = 250 * 1024;

export default async (req) => {
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed' });
  }

  const providedSecret = req.headers.get('x-admin-secret') || '';
  if (!verifyAdminSecret(providedSecret)) {
    return jsonResponse(401, {
      ok: false,
      error: 'Unauthorized: invalid admin secret'
    });
  }

  try {
    if (req.method === 'DELETE') {
      const store = getWeddingStore();
      await store.delete(CONFIG_KEY);
      return jsonResponse(200, {
        ok: true,
        source: 'default',
        updatedAt: new Date().toISOString()
      });
    }

    const rawBody = await req.text();
    if (!rawBody || rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse(400, {
        ok: false,
        error: 'Request payload is empty or exceeds size limit'
      });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse(400, { ok: false, error: 'Invalid JSON body' });
    }

    const config = parsed && typeof parsed === 'object' && 'config' in parsed ? parsed.config : parsed;
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return jsonResponse(400, {
        ok: false,
        error: 'Expected a JSON configuration object'
      });
    }

    const store = getWeddingStore();
    const updatedAt = new Date().toISOString();
    await store.setJSON(CONFIG_KEY, config, {
      metadata: { updatedAt }
    });

    return jsonResponse(200, {
      ok: true,
      source: 'blob',
      updatedAt
    });
  } catch (err) {
    console.error('save-config error:', err);
    return jsonResponse(500, {
      ok: false,
      error: 'Failed to save config to Netlify Blobs'
    });
  }
};
