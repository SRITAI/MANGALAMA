'use strict';

const crypto = require('crypto');
const {
  createAdminClient,
  isHttps,
  parseCookies,
  sendJson,
  allowOrigin,
  readJson,
} = require('./supabase');
const storeData = require('./store-data');

const ADMIN_COOKIE = 'mf_admin';
const SESSION_MS = 8 * 3600 * 1000;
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

function mapSupabaseBrief(row, signedImages = []) {
  return {
    id: row.id,
    source: 'supabase-custom',
    reference: row.reference,
    status: row.status,
    priority: 'normal',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email || '',
      city: '',
    },
    requirements: row.requirements || {},
    budgetValue: 0,
    followUpDate: '',
    assignedTo: '',
    notes: row.notes || '',
    activity: [],
    images: signedImages,
  };
}

function mapSupabaseLead(row) {
  return {
    id: row.id,
    source: 'supabase-manual',
    reference: row.reference,
    status: row.status,
    priority: 'normal',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email || '',
      city: '',
    },
    requirements: { furniture: row.furniture_interest || '' },
    budgetValue: 0,
    followUpDate: '',
    assignedTo: '',
    notes: row.notes || '',
    activity: [],
    images: [],
  };
}

function mapSupabaseOrder(row) {
  return {
    id: row.id,
    source: 'supabase-razorpay',
    paymentId: row.payment_id,
    amount: row.amount,
    subtotal: Math.round(Number(row.amount || 0) / 100),
    currency: row.currency || 'INR',
    items: row.items || [],
    customer: row.customer || {},
    status: row.status === 'captured' ? 'confirmed' : row.status,
    paymentStatus: row.status === 'captured' ? 'paid' : 'unpaid',
    notes: '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function fetchAllLeads(admin) {
  const local = storeData.getLocalLeads();
  if (!admin) return local;
  try {
    const [briefsRes, manualRes] = await Promise.all([
      admin.from('custom_briefs').select('*').order('created_at', { ascending: false }),
      admin.from('crm_leads').select('*').order('created_at', { ascending: false }),
    ]);
    const briefs = [];
    for (const row of briefsRes.data || []) {
      const signedImages = [];
      for (const img of Array.isArray(row.images) ? row.images : []) {
        if (!img?.path) continue;
        try {
          const { data: signed } = await admin.storage.from(BUCKET).createSignedUrl(img.path, 3600);
          if (signed?.signedUrl) {
            signedImages.push({ url: signed.signedUrl, originalName: img.originalName || 'Reference photo', type: img.type || '' });
          }
        } catch {}
      }
      briefs.push(mapSupabaseBrief(row, signedImages));
    }
    const manual = (manualRes.data || []).map(mapSupabaseLead);
    return [...local, ...briefs, ...manual].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch {
    return local;
  }
}

async function fetchAllOrders(admin) {
  const local = storeData.getLocalOrders();
  if (!admin) return local;
  try {
    const { data } = await admin.from('orders').select('*').order('created_at', { ascending: false });
    const sb = (data || []).map(mapSupabaseOrder);
    return [...local, ...sb].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch {
    return local;
  }
}

function buildCustomersDirectory(leads, orders) {
  const map = new Map();
  const keyOf = (cust) => {
    const phone = String(cust?.phone || '').replace(/\D+/g, '').slice(-10);
    const email = String(cust?.email || '').trim().toLowerCase();
    return phone || email || String(cust?.name || '').trim().toLowerCase();
  };
  const touch = (cust, dateStr) => {
    const key = keyOf(cust);
    if (!key) return null;
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: cust?.name || 'Customer',
        phone: cust?.phone || '',
        email: cust?.email || '',
        city: cust?.city || cust?.address || '',
        leadsCount: 0,
        ordersCount: 0,
        orderValue: 0,
        lastActive: dateStr || '',
        statuses: [],
      });
    }
    const rec = map.get(key);
    if (!rec.name && cust?.name) rec.name = cust.name;
    if (!rec.phone && cust?.phone) rec.phone = cust.phone;
    if (!rec.email && cust?.email) rec.email = cust.email;
    if (!rec.city && (cust?.city || cust?.address)) rec.city = cust.city || cust.address;
    if (dateStr && dateStr > rec.lastActive) rec.lastActive = dateStr;
    return rec;
  };
  for (const l of leads) {
    const r = touch(l.customer, l.updatedAt || l.createdAt);
    if (r) {
      r.leadsCount++;
      if (l.status && !r.statuses.includes(l.status)) r.statuses.push(l.status);
    }
  }
  for (const o of orders) {
    const r = touch(o.customer, o.updatedAt || o.createdAt);
    if (r) {
      r.ordersCount++;
      if (o.status !== 'cancelled') {
        r.orderValue += Number(o.subtotal ?? Math.round((o.amount || 0) / 100));
      }
    }
  }
  return [...map.values()].sort((a, b) => String(b.lastActive).localeCompare(String(a.lastActive)));
}

function sendCsv(res, filename, content) {
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end('\uFEFF' + content);
}

function writeError(res, err) {
  if (err && ['EROFS', 'EACCES', 'EPERM'].includes(err.code)) {
    return sendJson(res, 503, { error: 'Server storage is read-only here. Connect SUPABASE_SECRET_KEY to save changes online.' });
  }
  throw err;
}

module.exports = async (req, res) => {
  try {
    if (!allowOrigin(req, res)) return;
    const parsedUrl = new URL(req.url, 'http://localhost');
    const route = parsedUrl.pathname;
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
      const admin = createAdminClient();
      return sendJson(res, 200, { ok: true, csrf: auth.csrf, supabaseAdmin: Boolean(admin) });
    }

    if (req.method !== 'GET' && req.headers['x-admin-csrf'] !== auth.csrf) {
      return sendJson(res, 403, { error: 'Security check failed' });
    }

    if (route === '/api/admin/logout' && req.method === 'POST') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) });
    }

    const admin = createAdminClient();

    /* ---------- DASHBOARD ---------- */
    if (route === '/api/admin/dashboard' && req.method === 'GET') {
      const store = storeData.getStoreData();
      const [leads, orders] = await Promise.all([fetchAllLeads(admin), fetchAllOrders(admin)]);
      const today = new Date().toISOString().slice(0, 10);

      const leadFunnel = {};
      for (const s of storeData.LEAD_STATUSES) leadFunnel[s] = 0;
      for (const l of leads) leadFunnel[l.status] = (leadFunnel[l.status] || 0) + 1;

      const byCategory = store.categories.map((c) => ({
        id: c.id,
        name: c.name,
        count: store.products.filter((p) => p.categoryId === c.id).length,
      }));

      const activeOrders = orders.filter((o) => o.status !== 'cancelled');
      const pipelineValue = leads
        .filter((l) => !['lost', 'won'].includes(l.status))
        .reduce((s, l) => s + Number(l.budgetValue || 0), 0);
      const orderValue = activeOrders.reduce((s, o) => s + Number(o.subtotal ?? Math.round((o.amount || 0) / 100)), 0);
      const paidValue = orders
        .filter((o) => o.paymentStatus === 'paid')
        .reduce((s, o) => s + Number(o.subtotal ?? Math.round((o.amount || 0) / 100)), 0);
      const followUpsDue = leads.filter(
        (l) => l.followUpDate && l.followUpDate <= today && !['won', 'lost'].includes(l.status)
      );
      const closedLeads = leads.filter((l) => ['won', 'lost'].includes(l.status)).length;
      const wonLeads = leads.filter((l) => l.status === 'won').length;

      return sendJson(res, 200, {
        mode: admin ? 'supabase+local' : 'local',
        products: store.products.length,
        visibleProducts: store.products.filter((p) => p.visible !== false).length,
        hiddenProducts: store.products.filter((p) => p.visible === false).length,
        categories: store.categories.length,
        leads: leads.length,
        newLeads: leads.filter((l) => ['new', 'awaiting-review'].includes(l.status)).length,
        followUpsDueCount: followUpsDue.length,
        followUpsDue: followUpsDue.slice(0, 6),
        orders: orders.length,
        pendingOrders: orders.filter((o) => o.status === 'pending').length,
        paidOrders: orders.filter((o) => o.paymentStatus === 'paid').length,
        pipelineValue,
        orderValue,
        paidValue,
        conversionRate: closedLeads > 0 ? Math.round((wonLeads / closedLeads) * 100) : 0,
        leadFunnel,
        byCategory,
        customersCount: buildCustomersDirectory(leads, orders).length,
      });
    }

    /* ---------- PRODUCTS CRUD + BULK ---------- */
    if (route === '/api/admin/products' && req.method === 'GET') {
      const store = storeData.getStoreData();
      return sendJson(res, 200, { categories: store.categories, products: store.products, updatedAt: store.updatedAt });
    }

    if (route === '/api/admin/products/bulk' && req.method === 'PATCH') {
      try {
        const body = await readJson(req, 200000);
        const store = storeData.getStoreData();
        const action = body.action;
        const catFilter = clean(body.categoryId, 40).toLowerCase();

        if (action === 'percentPrice') {
          const pct = Number(body.percent);
          if (!Number.isFinite(pct) || pct < -50 || pct > 200) {
            return sendJson(res, 400, { error: 'Enter a percentage between -50 and +200.' });
          }
          const roundTo = Math.max(1, Number(body.roundTo) || 100);
          let updated = 0;
          store.products = store.products.map((p) => {
            if (catFilter && catFilter !== 'all' && p.categoryId !== catFilter) return p;
            if (p.quoteOnly || p.price == null || Number(p.price) <= 0) return p;
            const nextPrice = Math.max(100, Math.round((Number(p.price) * (1 + pct / 100)) / roundTo) * roundTo);
            updated++;
            return { ...p, price: nextPrice, updatedAt: new Date().toISOString() };
          });
          storeData.saveStoreData(store);
          return sendJson(res, 200, { ok: true, updated });
        }

        if (action === 'inlinePrice') {
          const id = clean(body.id, 80);
          const price = Math.round(Number(body.price));
          if (!id || !Number.isFinite(price) || price < 1 || price > 10000000) {
            return sendJson(res, 400, { error: 'Invalid product ID or price.' });
          }
          const target = store.products.find((p) => p.id === id);
          if (!target) return sendJson(res, 404, { error: 'Product not found.' });
          target.price = price;
          target.quoteOnly = false;
          target.updatedAt = new Date().toISOString();
          storeData.saveStoreData(store);
          return sendJson(res, 200, { ok: true, product: target });
        }

        if (action === 'toggleVisible') {
          const id = clean(body.id, 80);
          const target = store.products.find((p) => p.id === id);
          if (!target) return sendJson(res, 404, { error: 'Product not found.' });
          target.visible = typeof body.visible === 'boolean' ? body.visible : target.visible === false;
          target.updatedAt = new Date().toISOString();
          storeData.saveStoreData(store);
          return sendJson(res, 200, { ok: true, product: target });
        }

        return sendJson(res, 400, { error: 'Unsupported bulk action.' });
      } catch (err) {
        return writeError(res, err);
      }
    }

    if (route === '/api/admin/products' && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
      try {
        const body = await readJson(req, 150000);
        const store = storeData.getStoreData();
        const validCatIds = store.categories.map((c) => c.id);

        if (req.method === 'DELETE') {
          const id = clean(body.id, 80);
          const before = store.products.length;
          store.products = store.products.filter((p) => p.id !== id);
          if (store.products.length === before) return sendJson(res, 404, { error: 'Product not found.' });
          storeData.saveStoreData(store);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'PUT') {
          const id = clean(body.id, 80);
          const idx = store.products.findIndex((p) => p.id === id);
          if (idx < 0) return sendJson(res, 404, { error: 'Product not found.' });
          const parsed = storeData.normalizeProductInput(body.product || {}, store.products[idx], validCatIds);
          if (parsed.error) return sendJson(res, 400, { error: parsed.error });
          parsed.product.id = id;
          store.products[idx] = parsed.product;
          storeData.saveStoreData(store);
          return sendJson(res, 200, parsed.product);
        }

        const parsed = storeData.normalizeProductInput(body.product || {}, null, validCatIds);
        if (parsed.error) return sendJson(res, 400, { error: parsed.error });
        const base = `${parsed.product.categoryId}-${storeData.slugify(parsed.product.title).slice(0, 18)}`;
        let newId = base;
        let n = 2;
        while (store.products.some((p) => p.id === newId)) newId = `${base}-${n++}`;
        parsed.product.id = newId;
        parsed.product.createdAt = new Date().toISOString();
        store.products.unshift(parsed.product);
        storeData.saveStoreData(store);
        return sendJson(res, 201, parsed.product);
      } catch (err) {
        return writeError(res, err);
      }
    }

    /* ---------- MEDIA UPLOAD & ASSET BROWSER ---------- */
    if (route === '/api/admin/assets' && req.method === 'GET') {
      return sendJson(res, 200, storeData.listAssetImages());
    }

    if (route === '/api/admin/upload-image' && req.method === 'POST') {
      try {
        const body = await readJson(req, 8 * 1024 * 1024);
        const saved = storeData.saveUploadedImage(body.dataUrl, body.name || 'product');
        if (saved.error) return sendJson(res, 400, { error: saved.error });
        return sendJson(res, 201, saved);
      } catch (err) {
        return writeError(res, err);
      }
    }

    /* ---------- CRM LEADS ---------- */
    if (route === '/api/admin/leads' && req.method === 'GET') {
      return sendJson(res, 200, await fetchAllLeads(admin));
    }

    if (route === '/api/admin/leads' && req.method === 'POST') {
      try {
        const body = await readJson(req, 50000);
        const result = storeData.createLocalLead({ ...body, source: body.source || 'manual' });
        if (result.error) return sendJson(res, 400, { error: result.error });
        return sendJson(res, 201, result.lead);
      } catch (err) {
        return writeError(res, err);
      }
    }

    if (route === '/api/admin/lead' && req.method === 'PATCH') {
      try {
        const body = await readJson(req, 50000);
        const id = clean(body.id, 80);
        const source = clean(body.source, 30);
        if (source.startsWith('supabase-') && admin) {
          const table = source === 'supabase-custom' ? 'custom_briefs' : 'crm_leads';
          const { error } = await admin
            .from(table)
            .update({ status: body.status, notes: clean(body.notes, 3000) })
            .eq('id', id);
          if (error) return sendJson(res, 502, { error: 'Could not update Supabase lead.' });
          return sendJson(res, 200, { ok: true });
        }
        const updated = storeData.updateLocalLead(id, body);
        if (!updated) return sendJson(res, 404, { error: 'Lead not found.' });
        return sendJson(res, 200, updated);
      } catch (err) {
        return writeError(res, err);
      }
    }

    if (route === '/api/admin/lead' && req.method === 'DELETE') {
      try {
        const body = await readJson(req, 10000);
        const id = clean(body.id, 80);
        if (!storeData.deleteLocalLead(id)) return sendJson(res, 404, { error: 'Lead not found in local CRM.' });
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        return writeError(res, err);
      }
    }

    /* ---------- ORDERS DESK ---------- */
    if (route === '/api/admin/orders' && req.method === 'GET') {
      return sendJson(res, 200, await fetchAllOrders(admin));
    }

    if (route === '/api/admin/orders' && req.method === 'POST') {
      try {
        const body = await readJson(req, 80000);
        const resOrder = storeData.createLocalOrder({ ...body, source: 'showroom', allowCustomItem: true });
        if (resOrder.error) return sendJson(res, 400, { error: resOrder.error });
        return sendJson(res, 201, resOrder.order);
      } catch (err) {
        return writeError(res, err);
      }
    }

    if (route === '/api/admin/orders' && req.method === 'PATCH') {
      try {
        const body = await readJson(req, 20000);
        const id = clean(body.id, 80);
        const updated = storeData.updateLocalOrder(id, body);
        if (!updated) return sendJson(res, 404, { error: 'Order not found.' });
        return sendJson(res, 200, updated);
      } catch (err) {
        return writeError(res, err);
      }
    }

    /* ---------- CUSTOMERS DIRECTORY ---------- */
    if (route === '/api/admin/customers' && req.method === 'GET') {
      const [leads, orders] = await Promise.all([fetchAllLeads(admin), fetchAllOrders(admin)]);
      return sendJson(res, 200, buildCustomersDirectory(leads, orders));
    }

    /* ---------- STORE SETTINGS ---------- */
    if (route === '/api/admin/settings' && req.method === 'GET') {
      const store = storeData.getStoreData();
      return sendJson(res, 200, { settings: store.settings, mode: admin ? 'supabase+local' : 'local', updatedAt: store.updatedAt });
    }

    if (route === '/api/admin/settings' && req.method === 'PUT') {
      try {
        const body = await readJson(req, 20000);
        const store = storeData.getStoreData();
        const rawWa = String(body.whatsappNumber || '').replace(/\D+/g, '');
        if (rawWa && !/^[1-9]\d{9,14}$/.test(rawWa)) {
          return sendJson(res, 400, { error: 'Enter WhatsApp number with country code (digits only, e.g. 9198XXXXXXXX).' });
        }
        store.settings = {
          whatsappNumber: rawWa,
          phone: clean(body.phone, 40),
          email: clean(body.email, 120),
          address: clean(body.address, 260),
          hours: clean(body.hours, 160),
          announcement: clean(body.announcement, 200),
        };
        storeData.saveStoreData(store);
        return sendJson(res, 200, { ok: true, settings: store.settings });
      } catch (err) {
        return writeError(res, err);
      }
    }

    /* ---------- CSV EXPORT & JSON BACKUP ---------- */
    if (route === '/api/admin/export' && req.method === 'GET') {
      const type = parsedUrl.searchParams.get('type') || 'products';
      if (type === 'products') {
        const store = storeData.getStoreData();
        const csv = storeData.toCsv(
          ['ID', 'Category', 'Title', 'Price INR', 'Stock Status', 'Visible', 'Featured', 'Note', 'Photo'],
          store.products.map((p) => [p.id, p.categoryId, p.title, p.price, p.stockStatus, p.visible !== false, Boolean(p.featured), p.note, p.photo])
        );
        return sendCsv(res, 'mangalam-products.csv', csv);
      }
      if (type === 'leads') {
        const leads = await fetchAllLeads(admin);
        const csv = storeData.toCsv(
          ['Reference', 'Name', 'Phone', 'Email', 'City', 'Source', 'Status', 'Priority', 'Interest', 'Budget INR', 'Follow-up Date', 'Created', 'Notes'],
          leads.map((l) => [l.reference, l.customer?.name, l.customer?.phone, l.customer?.email, l.customer?.city, l.source, l.status, l.priority, l.requirements?.furniture, l.budgetValue || '', l.followUpDate || '', l.createdAt, l.notes])
        );
        return sendCsv(res, 'mangalam-crm-leads.csv', csv);
      }
      if (type === 'orders') {
        const orders = await fetchAllOrders(admin);
        const csv = storeData.toCsv(
          ['Order ID', 'Customer', 'Phone', 'Address', 'Items', 'Total INR', 'Status', 'Payment Status', 'Created', 'Notes'],
          orders.map((o) => [
            o.id,
            o.customer?.name,
            o.customer?.phone,
            o.customer?.address,
            (o.items || []).map((i) => `${i.title} x${i.qty}`).join('; '),
            o.subtotal ?? Math.round((o.amount || 0) / 100),
            o.status,
            o.paymentStatus,
            o.createdAt,
            o.notes,
          ])
        );
        return sendCsv(res, 'mangalam-orders.csv', csv);
      }
      return sendJson(res, 400, { error: 'Unknown export type.' });
    }

    if (route === '/api/admin/backup' && req.method === 'GET') {
      const store = storeData.getStoreData();
      const [leads, orders] = await Promise.all([fetchAllLeads(admin), fetchAllOrders(admin)]);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="mangalam-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        'Cache-Control': 'no-store',
      });
      return res.end(JSON.stringify({ exportedAt: new Date().toISOString(), store, leads, orders }, null, 2));
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Admin API error:', error.message);
    return sendJson(res, error.status || 400, {
      error: error.message === 'Request too large' ? error.message : 'Could not complete request',
    });
  }
};
