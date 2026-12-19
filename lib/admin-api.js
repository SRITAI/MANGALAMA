const crypto = require('crypto');
const {
  createAdminClient,
  isHttps,
  parseCookies,
  sendJson,
  allowOrigin,
  readJson,
  mapProduct,
} = require('./supabase');

const ADMIN_COOKIE = 'mf_admin';
const SESSION_MS = 8 * 3600 * 1000;
const STATUS_VALUES = ['new', 'contacted', 'qualified', 'quoted', 'won', 'lost', 'awaiting-review'];
const BUCKET = 'custom-references';
const attempts = new Map();

function secretEqual(a, b) {
  const left = crypto.createHash('sha256').update(String(a)).digest();
  const right = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

function getSigningKey() {
  const dedicated = (process.env.SESSION_SECRET || '').trim();
  if (dedicated) return crypto.createHash('sha256').update(dedicated).digest();
  const pwd = process.env.ADMIN_PASSWORD || '';
  return crypto.createHmac('sha256', 'manglam-admin-session-v1').update(pwd).digest();
}

function signSession(csrf) {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS, csrf })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(req) {
  if (!process.env.ADMIN_PASSWORD) return null;
  const raw = parseCookies(req)[ADMIN_COOKIE];
  if (!raw || !raw.includes('.')) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', getSigningKey()).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed?.csrf || !parsed?.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function cookieHeader(req, value, maxAge) {
  return `${ADMIN_COOKIE}=${encodeURIComponent(value)}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}

function clean(value, max = 2000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function mapBrief(row, signedImages = []) {
  return {
    id: row.id,
    source: 'custom',
    reference: row.reference,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email || '',
    },
    requirements: row.requirements || {},
    notes: row.notes || '',
    images: signedImages,
  };
}

function mapLead(row) {
  return {
    id: row.id,
    source: 'manual',
    reference: row.reference,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email || '',
    },
    requirements: { furniture: row.furniture_interest || '' },
    notes: row.notes || '',
    images: [],
  };
}

function mapOrder(row) {
  return {
    id: row.id,
    paymentId: row.payment_id,
    amount: row.amount,
    currency: row.currency,
    items: row.items || [],
    customer: row.customer || {},
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = async (req, res) => {
  try {
    if (!allowOrigin(req, res)) return;
    const route = new URL(req.url, 'http://localhost').pathname;
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();

    if (route === '/api/admin/login' && req.method === 'POST') {
      if (!process.env.ADMIN_PASSWORD) {
        return sendJson(res, 503, { error: 'Admin password is not configured' });
      }
      const history = attempts.get(ip) || { count: 0, until: 0 };
      if (history.until > Date.now()) {
        return sendJson(res, 429, { error: 'Too many attempts. Try again later.' });
      }
      const body = await readJson(req, 10000);
      if (!secretEqual(body.password || '', process.env.ADMIN_PASSWORD)) {
        history.count++;
        if (history.count >= 5) {
          history.count = 0;
          history.until = Date.now() + 15 * 60000;
        }
        attempts.set(ip, history);
        return sendJson(res, 401, { error: 'Incorrect password' });
      }
      attempts.delete(ip);
      const csrf = crypto.randomBytes(24).toString('hex');
      const token = signSession(csrf);
      return sendJson(res, 200, { ok: true, csrf }, { 'Set-Cookie': cookieHeader(req, token, Math.floor(SESSION_MS / 1000)) });
    }

    const auth = verifySession(req);
    if (!auth) return sendJson(res, 401, { error: 'Sign in to continue' });

    if (route === '/api/admin/session' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, csrf: auth.csrf });
    }

    if (req.method !== 'GET' && req.headers['x-admin-csrf'] !== auth.csrf) {
      return sendJson(res, 403, { error: 'Security check failed' });
    }

    if (route === '/api/admin/logout' && req.method === 'POST') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) });
    }

    const admin = createAdminClient();
    if (!admin) {
      return sendJson(res, 503, {
        error: 'Add SUPABASE_SECRET_KEY in .env / Vercel env vars to connect Admin CRM to Supabase.',
      });
    }

    if (route === '/api/admin/dashboard' && req.method === 'GET') {
      const [products, briefs, manual, orders] = await Promise.all([
        admin.from('products').select('id', { count: 'exact', head: true }),
        admin.from('custom_briefs').select('status'),
        admin.from('crm_leads').select('status'),
        admin.from('orders').select('status'),
      ]);
      const anyErr = products.error || briefs.error || manual.error || orders.error;
      if (anyErr) {
        console.error('Admin dashboard error:', anyErr.message);
        return sendJson(res, 502, { error: 'Unable to load dashboard stats' });
      }
      const leads = [...(briefs.data || []), ...(manual.data || [])];
      const orderRows = orders.data || [];
      return sendJson(res, 200, {
        products: products.count || 0,
        leads: leads.length,
        newLeads: leads.filter((l) => ['new', 'awaiting-review'].includes(l.status)).length,
        orders: orderRows.length,
        paidOrders: orderRows.filter((o) => o.status === 'captured').length,
      });
    }

    if (route === '/api/admin/products' && req.method === 'GET') {
      const { data, error } = await admin.from('products').select('*').order('id', { ascending: true });
      if (error) return sendJson(res, 502, { error: 'Unable to load products' });
      return sendJson(res, 200, (data || []).map(mapProduct));
    }

    if (route === '/api/admin/products' && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
      const body = await readJson(req, 100000);
      const id = Number(body.id);

      if (req.method === 'DELETE') {
        if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'Invalid product ID' });
        const { data: removed, error } = await admin.from('products').delete().eq('id', id).select('name').maybeSingle();
        if (error) return sendJson(res, 502, { error: 'Could not delete product' });
        if (!removed) return sendJson(res, 404, { error: 'Product not found' });
        return sendJson(res, 200, { ok: true, removed: removed.name });
      }

      const item = body.product || {};
      const name = clean(item.name, 100);
      const category = clean(item.category, 30);
      const type = clean(item.type, 100);
      const description = clean(item.description, 1000);
      const size = clean(item.size, 300);
      const tag = clean(item.tag, 100);
      const price = Number(item.price);
      const imageIds = (Array.isArray(item.images) ? item.images : [])
        .map((x) => clean(x, 100))
        .filter((x) => /^photo-[0-9]+-[a-zA-Z0-9]+$/.test(x))
        .slice(0, 3);

      if (
        !name ||
        !['Living', 'Bedroom', 'Dining', 'Workspace'].includes(category) ||
        !type ||
        !Number.isSafeInteger(price) ||
        price < 1 ||
        price > 10000000 ||
        imageIds.length < 1
      ) {
        return sendJson(res, 400, { error: 'Complete name, category, type, price and a valid Unsplash photo ID' });
      }

      const payload = {
        name,
        category,
        type,
        price,
        image: imageIds[0],
        tag,
        description,
        size,
        images: imageIds.map((image, i) => ({
          image,
          label: ['Design reference', 'Style inspiration', 'Room inspiration'][i],
        })),
      };

      if (req.method === 'PUT') {
        if (!Number.isSafeInteger(id) || id < 1) return sendJson(res, 400, { error: 'Invalid product ID' });
        const { data, error } = await admin.from('products').update(payload).eq('id', id).select('*').maybeSingle();
        if (error) return sendJson(res, 502, { error: 'Could not update product' });
        if (!data) return sendJson(res, 404, { error: 'Product not found' });
        return sendJson(res, 200, mapProduct(data));
      }

      const { data, error } = await admin.from('products').insert(payload).select('*').single();
      if (error) return sendJson(res, 502, { error: 'Could not create product' });
      return sendJson(res, 200, mapProduct(data));
    }

    if (route === '/api/admin/leads' && req.method === 'GET') {
      const [briefsRes, manualRes] = await Promise.all([
        admin.from('custom_briefs').select('*').order('created_at', { ascending: false }),
        admin.from('crm_leads').select('*').order('created_at', { ascending: false }),
      ]);
      if (briefsRes.error || manualRes.error) {
        return sendJson(res, 502, { error: 'Unable to load leads' });
      }

      const briefs = await Promise.all(
        (briefsRes.data || []).map(async (row) => {
          const rawImages = Array.isArray(row.images) ? row.images : [];
          const signedImages = [];
          for (const img of rawImages) {
            if (!img?.path) continue;
            try {
              const { data: signed } = await admin.storage.from(BUCKET).createSignedUrl(img.path, 3600);
              if (signed?.signedUrl) {
                signedImages.push({
                  url: signed.signedUrl,
                  originalName: img.originalName || 'Reference photo',
                  type: img.type || '',
                });
              }
            } catch {}
          }
          return mapBrief(row, signedImages);
        })
      );

      const leads = [...briefs, ...(manualRes.data || []).map(mapLead)].sort((a, b) =>
        String(b.createdAt).localeCompare(String(a.createdAt))
      );
      return sendJson(res, 200, leads);
    }

    if (route === '/api/admin/leads' && req.method === 'POST') {
      const body = await readJson(req, 50000);
      const name = clean(body.name, 100);
      const phone = clean(body.phone, 20);
      if (!name || !phone) return sendJson(res, 400, { error: 'Name and phone are required' });
      const id = crypto.randomUUID();
      const reference = 'MF-LEAD-' + id.slice(0, 8).toUpperCase();
      const { data, error } = await admin
        .from('crm_leads')
        .insert({
          id,
          reference,
          status: 'new',
          customer_name: name,
          customer_phone: phone,
          customer_email: clean(body.email, 150),
          furniture_interest: clean(body.interest, 500),
          notes: clean(body.notes, 2000),
        })
        .select('*')
        .single();
      if (error) return sendJson(res, 502, { error: 'Could not save lead' });
      return sendJson(res, 201, mapLead(data));
    }

    if (route === '/api/admin/lead' && req.method === 'PATCH') {
      const body = await readJson(req, 50000);
      const id = clean(body.id, 50);
      const source = body.source;
      if (!/^[a-f0-9-]{36}$/i.test(id) || !['custom', 'manual'].includes(source) || !STATUS_VALUES.includes(body.status)) {
        return sendJson(res, 400, { error: 'Invalid lead update' });
      }
      const table = source === 'custom' ? 'custom_briefs' : 'crm_leads';
      const { data, error } = await admin
        .from(table)
        .update({ status: body.status, notes: clean(body.notes, 3000) })
        .eq('id', id)
        .select('id')
        .maybeSingle();
      if (error) return sendJson(res, 502, { error: 'Could not update lead' });
      if (!data) return sendJson(res, 404, { error: 'Lead not found' });
      return sendJson(res, 200, { ok: true });
    }

    if (route === '/api/admin/orders' && req.method === 'GET') {
      const { data, error } = await admin.from('orders').select('*').order('created_at', { ascending: false });
      if (error) return sendJson(res, 502, { error: 'Unable to load orders' });
      return sendJson(res, 200, (data || []).map(mapOrder));
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Admin API error:', error.message);
    return sendJson(res, error.status || 400, {
      error: error.message === 'Request too large' ? error.message : 'Could not complete request',
    });
  }
};
