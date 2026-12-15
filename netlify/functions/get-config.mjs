import { CONFIG_KEY, getWeddingStore, jsonResponse } from '../lib/config-store.mjs';

export default async (req) => {
  if (req.method !== 'GET') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const store = getWeddingStore();
    const record = await store.getWithMetadata(CONFIG_KEY, {
      type: 'json',
      consistency: 'strong'
    });

    if (!record || !record.data) {
      return jsonResponse(200, {
        ok: true,
        source: 'default',
        config: null,
        updatedAt: null
      });
    }

    return jsonResponse(200, {
      ok: true,
      source: 'blob',
      config: record.data,
      updatedAt: record.metadata?.updatedAt || null
    });
  } catch (err) {
    console.error('get-config error:', err);
    return jsonResponse(500, {
      ok: false,
      error: 'Unable to read live config from Netlify Blobs'
    });
  }
};

