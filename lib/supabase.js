const { createClient } = require('@supabase/supabase-js');

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

function getSupabaseConfig(env = process.env) {
  const url = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const publishableKey = (
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const secretKey = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return {
    url,
    publishableKey,
    secretKey,
    hasPublic: !!url && !!publishableKey,
    hasAdmin: !!url && !!secretKey,
  };
}

function createPublicClient(env = process.env) {
  const { url, publishableKey, hasPublic } = getSupabaseConfig(env);
  if (!hasPublic) return null;
  return createClient(url, publishableKey, CLIENT_OPTIONS);
}

function createUserClient(accessToken, env = process.env) {
  const { url, publishableKey, hasPublic } = getSupabaseConfig(env);
  if (!hasPublic || !accessToken) return null;
  return createClient(url, publishableKey, {
    ...CLIENT_OPTIONS,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

function createAdminClient(env = process.env) {
  const { url, secretKey, hasAdmin } = getSupabaseConfig(env);
  if (!hasAdmin) return null;
  return createClient(url, secretKey, CLIENT_OPTIONS);
}

function isHttps(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (proto === 'https') return true;
  if (proto === 'http') return false;
  return !!req.socket?.encrypted;
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

function appendSetCookie(res, cookie) {
  const existing = res.getHeader?.('Set-Cookie');
  if (!existing) {
    res.setHeader?.('Set-Cookie', [cookie]);
    return;
  }
  const list = Array.isArray(existing) ? [...existing, cookie] : [String(existing), cookie];
  res.setHeader?.('Set-Cookie', list);
}

function sendJson(res, status, data, headers = {}) {
  const outHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  };
  res.writeHead(status, outHeaders);
  res.end(JSON.stringify(data));
}

function allowOrigin(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (!host) return false;
  if ([`http://${host}`, `https://${host}`].includes(origin)) return true;
  sendJson(res, 403, { error: 'Origin not allowed' });
  return false;
}

async function readJson(req, maxBytes = 100000) {
  if (req.body !== undefined && req.body !== null && req.readableEnded !== false) {
    const text = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw Object.assign(new Error('Request too large'), { status: 413 });
    }
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    return JSON.parse((Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body) || '{}');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw Object.assign(new Error('Request too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    type: row.type,
    price: row.price,
    image: row.image,
    tag: row.tag || '',
    description: row.description || '',
    size: row.size || '',
    images: Array.isArray(row.images) ? row.images : [],
  };
}

module.exports = {
  getSupabaseConfig,
  createPublicClient,
  createUserClient,
  createAdminClient,
  isHttps,
  parseCookies,
  appendSetCookie,
  sendJson,
  allowOrigin,
  readJson,
  mapProduct,
};
