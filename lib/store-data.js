'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const SEED_FILE = path.join(ROOT, 'store-seed.json');
const PRIVATE_DIR = path.join(ROOT, 'private-data');
const STORE_FILE = path.join(PRIVATE_DIR, 'store-data.json');
const CRM_FILE = path.join(PRIVATE_DIR, 'crm.json');
const ORDERS_FILE = path.join(PRIVATE_DIR, 'orders.json');
const ASSETS_DIR = path.join(ROOT, 'assets');

const LEAD_STATUSES = ['new', 'awaiting-review', 'contacted', 'qualified', 'quoted', 'won', 'lost'];
const LEAD_PRIORITIES = ['low', 'normal', 'high'];
const ORDER_STATUSES = ['pending', 'confirmed', 'in-production', 'ready', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'advance-paid', 'paid'];
const STOCK_STATUSES = ['Made to order', 'In showroom', 'Custom only', 'Enquire for availability', 'Out of stock'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function clean(value, max = 500) {
  return String(value ?? '').replace(/\0/g, '').trim().slice(0, max);
}

function readJsonFile(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

function readSeed() {
  return readJsonFile(SEED_FILE, { version: 1, categories: [], products: [], settings: {} });
}

function getStoreData() {
  const seed = readSeed();
  const saved = readJsonFile(STORE_FILE, null);
  if (!saved || !Array.isArray(saved.products) || !saved.products.length) {
    return {
      version: seed.version || 1,
      categories: Array.isArray(seed.categories) ? seed.categories : [],
      products: Array.isArray(seed.products) ? seed.products : [],
      settings: {
        whatsappNumber: '',
        phone: '',
        email: '',
        address: 'Shamli, Uttar Pradesh',
        hours: '',
        announcement: '',
        ...(seed.settings || {}),
      },
      updatedAt: null,
      isSeeded: true,
    };
  }
  return {
    version: saved.version || 1,
    categories: Array.isArray(saved.categories) && saved.categories.length ? saved.categories : (seed.categories || []),
    products: saved.products,
    settings: {
      whatsappNumber: '',
      phone: '',
      email: '',
      address: 'Shamli, Uttar Pradesh',
      hours: '',
      announcement: '',
      ...(seed.settings || {}),
      ...(saved.settings || {}),
    },
    updatedAt: saved.updatedAt || null,
    isSeeded: false,
  };
}

function saveStoreData(next) {
  const payload = {
    version: 1,
    categories: next.categories,
    products: next.products,
    settings: next.settings,
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(STORE_FILE, payload);
  return payload;
}

function sanitizeImagePath(raw) {
  const s = clean(raw, 400);
  if (!s) return '';
  // Allow local assets/ files (including nested catalogue/) or safe https image URLs
  if (/^assets\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(s)) return s;
  if (/^assets\/catalogue\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/i.test(s)) return s;
  if (/^https:\/\/[^\s<>"']+$/i.test(s)) return s;
  return '';
}

function slugify(str) {
  return clean(str, 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function normalizeProductInput(input, existing = null, validCatIds = []) {
  const title = clean(input.title ?? input.name ?? existing?.title, 120);
  const categoryId = clean(input.categoryId ?? input.category ?? existing?.categoryId, 40).toLowerCase();
  const rawPriceInput = input.price === '' || input.price === null ? null : (input.price !== undefined ? Number(input.price) : (existing?.price == null ? null : Number(existing.price)));
  const isQuoteOnly = input.quoteOnly === true || rawPriceInput === null;
  const price = isQuoteOnly ? null : Math.round(rawPriceInput);
  const note = clean(input.note ?? existing?.note, 220);
  const description = clean(input.description ?? existing?.description, 1500);
  const material = clean(input.material ?? existing?.material, 180);
  const finish = clean(input.finish ?? existing?.finish, 180);
  const dimensions = clean(input.dimensions ?? input.size ?? existing?.dimensions, 220);
  const rawStock = clean(input.stockStatus ?? existing?.stockStatus, 40);
  const stockStatus = STOCK_STATUSES.includes(rawStock) ? rawStock : 'Made to order';
  const visible = typeof input.visible === 'boolean' ? input.visible : (existing ? existing.visible !== false : true);
  const featured = typeof input.featured === 'boolean' ? input.featured : Boolean(existing?.featured);
  const isCutout = typeof input.isCutout === 'boolean' ? input.isCutout : Boolean(existing?.isCutout);

  let rawImages = Array.isArray(input.images)
    ? input.images
    : typeof input.photo === 'string'
      ? [input.photo]
      : (existing?.images || []);
  const images = [...new Set(rawImages.map(sanitizeImagePath).filter(Boolean))].slice(0, 5);
  const mainPhoto = sanitizeImagePath(input.photo) || images[0] || existing?.photo || '';
  if (mainPhoto && !images.includes(mainPhoto)) images.unshift(mainPhoto);

  const errors = [];
  if (!title) errors.push('Product title is required.');
  if (!categoryId || (validCatIds.length && !validCatIds.includes(categoryId))) errors.push('Select a valid category.');
  if (!isQuoteOnly && (!Number.isFinite(price) || price < 1 || price > 10000000)) errors.push('Enter a valid price between ₹1 and ₹1,00,00,000, or leave blank for Quote only.');
  if (!mainPhoto) errors.push('Add at least one valid image (upload a file or pick from Assets).');
  if (errors.length) return { error: errors[0] };

  return {
    product: {
      id: existing?.id || '',
      categoryId,
      title,
      price,
      quoteOnly: isQuoteOnly,
      photo: mainPhoto,
      images: images.slice(0, 5),
      note,
      description,
      material,
      finish,
      dimensions,
      stockStatus,
      isCutout,
      visible,
      featured,
      updatedAt: new Date().toISOString(),
    },
  };
}

function getPublicStorefront() {
  const store = getStoreData();
  const visibleProducts = store.products.filter((p) => p.visible !== false);
  const s = store.settings || {};
  return {
    categories: store.categories,
    products: visibleProducts.map((p) => ({
      id: p.id,
      categoryId: p.categoryId,
      title: p.title,
      price: p.price == null ? null : p.price,
      quoteOnly: Boolean(p.quoteOnly || p.price == null || Number(p.price) <= 0),
      photo: p.photo,
      images: Array.isArray(p.images) ? p.images : [p.photo],
      note: p.note || '',
      description: p.description || '',
      material: p.material || '',
      finish: p.finish || '',
      dimensions: p.dimensions || '',
      colours: Array.isArray(p.colours) ? p.colours : [],
      stockStatus: p.stockStatus || 'Made to order',
      isCutout: Boolean(p.isCutout),
      featured: Boolean(p.featured),
    })),
    settings: {
      whatsappNumber: /^[1-9]\d{9,14}$/.test(s.whatsappNumber || '') ? s.whatsappNumber : '',
      phone: clean(s.phone, 40),
      email: clean(s.email, 120),
      address: clean(s.address, 260),
      hours: clean(s.hours, 160),
      announcement: clean(s.announcement, 200),
    },
    updatedAt: store.updatedAt,
  };
}

/* ---------- CRM Leads ---------- */
function getLocalLeads() {
  const rows = readJsonFile(CRM_FILE, []);
  return Array.isArray(rows) ? rows : [];
}

function saveLocalLeads(rows) {
  writeJsonAtomic(CRM_FILE, rows);
}

function createLocalLead(input = {}) {
  const name = clean(input.name, 100);
  const phone = clean(input.phone, 24);
  if (!name) return { error: 'Customer name is required.' };
  if (!phone && !input.email) return { error: 'Provide a phone number or email address.' };

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const status = LEAD_STATUSES.includes(input.status) ? input.status : 'new';
  const priority = LEAD_PRIORITIES.includes(input.priority) ? input.priority : 'normal';
  const budget = Number(input.budget);
  const lead = {
    id,
    source: clean(input.source, 30) || 'manual',
    reference: clean(input.reference, 40) || `MF-LEAD-${id.slice(0, 8).toUpperCase()}`,
    status,
    priority,
    customer: {
      name,
      phone,
      email: clean(input.email, 150),
      city: clean(input.city, 100),
    },
    requirements: {
      furniture: clean(input.interest || input.furniture || input.product, 500),
      details: clean(input.requirements || input.details, 2000),
      budgetText: clean(input.budgetText || (Number.isFinite(budget) && budget > 0 ? `₹${budget.toLocaleString('en-IN')}` : ''), 80),
    },
    budgetValue: Number.isFinite(budget) && budget > 0 ? Math.round(budget) : 0,
    followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(String(input.followUpDate || '')) ? String(input.followUpDate) : '',
    assignedTo: clean(input.assignedTo, 80),
    notes: clean(input.notes, 3000),
    activity: [
      {
        at: now,
        type: 'created',
        text: `Lead created (${clean(input.source, 30) || 'manual'}).`,
      },
    ],
    images: [],
    createdAt: now,
    updatedAt: now,
  };
  const rows = getLocalLeads();
  rows.unshift(lead);
  saveLocalLeads(rows);
  return { lead };
}

function updateLocalLead(id, patch = {}) {
  const rows = getLocalLeads();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const row = rows[idx];
  const now = new Date().toISOString();
  const activity = Array.isArray(row.activity) ? [...row.activity] : [];

  if (patch.status && LEAD_STATUSES.includes(patch.status) && patch.status !== row.status) {
    activity.unshift({ at: now, type: 'status', text: `Status changed: ${row.status} → ${patch.status}` });
    row.status = patch.status;
  }
  if (patch.priority && LEAD_PRIORITIES.includes(patch.priority)) {
    row.priority = patch.priority;
  }
  if (patch.followUpDate !== undefined) {
    const fd = String(patch.followUpDate || '').trim();
    row.followUpDate = /^\d{4}-\d{2}-\d{2}$/.test(fd) ? fd : '';
  }
  if (patch.assignedTo !== undefined) row.assignedTo = clean(patch.assignedTo, 80);
  if (patch.notes !== undefined) row.notes = clean(patch.notes, 3000);
  if (patch.budgetValue !== undefined) {
    const bv = Number(patch.budgetValue);
    row.budgetValue = Number.isFinite(bv) && bv >= 0 ? Math.round(bv) : row.budgetValue || 0;
  }
  if (patch.customer && typeof patch.customer === 'object') {
    row.customer = {
      name: clean(patch.customer.name ?? row.customer?.name, 100),
      phone: clean(patch.customer.phone ?? row.customer?.phone, 24),
      email: clean(patch.customer.email ?? row.customer?.email, 150),
      city: clean(patch.customer.city ?? row.customer?.city, 100),
    };
  }
  if (patch.activityNote) {
    const type = ['call', 'whatsapp', 'visit', 'quote', 'note'].includes(patch.activityType) ? patch.activityType : 'note';
    activity.unshift({ at: now, type, text: clean(patch.activityNote, 600) });
  }
  row.activity = activity.slice(0, 60);
  row.updatedAt = now;
  rows[idx] = row;
  saveLocalLeads(rows);
  return row;
}

function deleteLocalLead(id) {
  const rows = getLocalLeads();
  const next = rows.filter((r) => r.id !== id);
  if (next.length === rows.length) return false;
  saveLocalLeads(next);
  return true;
}

/* ---------- Orders / Order Requests ---------- */
function getLocalOrders() {
  const rows = readJsonFile(ORDERS_FILE, []);
  return Array.isArray(rows) ? rows : [];
}

function saveLocalOrders(rows) {
  writeJsonAtomic(ORDERS_FILE, rows);
}

function createLocalOrder(input = {}, catalogProducts = null) {
  const customer = input.customer || {};
  const name = clean(customer.name ?? input.name, 100);
  const phone = clean(customer.phone ?? input.phone, 24);
  const address = clean(customer.address ?? input.address, 500);
  const email = clean(customer.email ?? input.email, 150);
  const notes = clean(input.notes, 1200);
  if (!name || !phone) return { error: 'Customer name and phone are required.' };

  const storeProducts = catalogProducts || getStoreData().products;
  const byId = new Map(storeProducts.map((p) => [p.id, p]));
  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items = [];
  for (const it of rawItems.slice(0, 30)) {
    const qty = Math.max(1, Math.min(50, Math.round(Number(it.qty || 1))));
    const found = it.id ? byId.get(it.id) : null;
    if (found) {
      if (found.quoteOnly || found.price == null || Number(found.price) <= 0) continue;
      items.push({ id: found.id, title: found.title, price: Number(found.price), qty, photo: found.photo || '' });
    } else if (input.allowCustomItem && it.title) {
      items.push({
        id: clean(it.id, 60) || 'custom',
        title: clean(it.title, 120),
        price: Math.max(0, Math.round(Number(it.price || 0))),
        qty,
        photo: sanitizeImagePath(it.photo),
      });
    }
  }
  if (!items.length) return { error: 'Add at least one valid product to the order.' };

  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const id = `MF-ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const now = new Date().toISOString();
  const status = ORDER_STATUSES.includes(input.status) ? input.status : 'pending';
  const paymentStatus = PAYMENT_STATUSES.includes(input.paymentStatus) ? input.paymentStatus : 'unpaid';

  const order = {
    id,
    source: clean(input.source, 30) || 'checkout',
    items,
    amount: subtotal * 100, // paise for compatibility with existing UI/Razorpay format
    subtotal,
    currency: 'INR',
    customer: { name, phone, email, address },
    status,
    paymentStatus,
    notes,
    createdAt: now,
    updatedAt: now,
  };
  const rows = getLocalOrders();
  rows.unshift(order);
  saveLocalOrders(rows);
  return { order };
}

function updateLocalOrder(id, patch = {}) {
  const rows = getLocalOrders();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  const row = rows[idx];
  if (patch.status && ORDER_STATUSES.includes(patch.status)) row.status = patch.status;
  if (patch.paymentStatus && PAYMENT_STATUSES.includes(patch.paymentStatus)) row.paymentStatus = patch.paymentStatus;
  if (patch.notes !== undefined) row.notes = clean(patch.notes, 2000);
  row.updatedAt = new Date().toISOString();
  rows[idx] = row;
  saveLocalOrders(rows);
  return row;
}

/* ---------- Safe Image Upload & Asset Browser ---------- */
function detectImageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function saveUploadedImage(dataUrl, labelHint = 'product') {
  const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || '').trim());
  if (!m) return { error: 'Only JPEG, PNG, or WEBP images are allowed.' };
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length || buf.length > MAX_UPLOAD_BYTES) {
    return { error: 'Image must be smaller than 5 MB.' };
  }
  const detected = detectImageExt(buf);
  if (!detected) return { error: 'File content does not match a valid image.' };
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const stem = slugify(labelHint).slice(0, 24).replace(/[^a-z0-9-]/g, '') || 'item';
  const fileStem = stem.replace(/-/g, '_');
  const filename = `upload_${fileStem}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`;
  const fullPath = path.join(ASSETS_DIR, filename);
  if (!fullPath.startsWith(ASSETS_DIR + path.sep)) return { error: 'Invalid upload path.' };
  fs.writeFileSync(fullPath, buf);
  return { path: `assets/${filename}`, filename, bytes: buf.length, mime: detected.mime };
}

function listAssetImages() {
  try {
    if (!fs.existsSync(ASSETS_DIR)) return [];
    const files = fs.readdirSync(ASSETS_DIR)
      .filter((f) => /^[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(f))
      .filter((f) => !/^mangalam-(logo|crest|favicon)/i.test(f) && !/poster/i.test(f));
    return files
      .map((name) => {
        const stat = fs.statSync(path.join(ASSETS_DIR, name));
        return {
          name,
          path: `assets/${name}`,
          bytes: stat.size,
          isUpload: name.startsWith('upload_'),
          mtime: stat.mtimeMs,
        };
      })
      .sort((a, b) => (b.isUpload - a.isUpload) || (b.mtime - a.mtime));
  } catch {
    return [];
  }
}

/* ---------- CSV Export (formula-injection safe) ---------- */
function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(headers, rows) {
  return [
    headers.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ].join('\r\n');
}

module.exports = {
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  STOCK_STATUSES,
  clean,
  slugify,
  sanitizeImagePath,
  getStoreData,
  saveStoreData,
  normalizeProductInput,
  getPublicStorefront,
  getLocalLeads,
  createLocalLead,
  updateLocalLead,
  deleteLocalLead,
  getLocalOrders,
  createLocalOrder,
  updateLocalOrder,
  saveUploadedImage,
  listAssetImages,
  toCsv,
};
