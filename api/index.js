const { sendJson, allowOrigin, readJson } = require('../lib/supabase');
const products = require('../lib/products');
const customerAuth = require('../lib/customer-auth');
const adminApi = require('../lib/admin-api');
const studioApi = require('../lib/studio-api');
const customBrief = require('../lib/custom-brief');
const storeData = require('../lib/store-data');

const publicHits = new Map();
function checkPublicRate(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
  const now = Date.now();
  const slot = publicHits.get(ip) || { count: 0, reset: now + 15 * 60000 };
  if (now > slot.reset) {
    slot.count = 0;
    slot.reset = now + 15 * 60000;
  }
  slot.count++;
  publicHits.set(ip, slot);
  return slot.count <= 20;
}

module.exports = async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;

  if (pathname === '/api/storefront' && ['GET', 'HEAD'].includes(req.method)) {
    return sendJson(res, 200, storeData.getPublicStorefront());
  }

  if (pathname === '/api/orders' && req.method === 'POST') {
    if (!allowOrigin(req, res)) return;
    if (!checkPublicRate(req)) return sendJson(res, 429, { error: 'Too many requests. Try again shortly.' });
    try {
      const body = await readJson(req, 50000);
      const resOrder = storeData.createLocalOrder({ ...body, source: 'checkout', status: 'pending', paymentStatus: 'unpaid' });
      if (resOrder.error) return sendJson(res, 400, { error: resOrder.error });
      // Also log in CRM as a high-priority enquiry automatically
      storeData.createLocalLead({
        name: resOrder.order.customer.name,
        phone: resOrder.order.customer.phone,
        email: resOrder.order.customer.email,
        city: resOrder.order.customer.address,
        source: 'checkout',
        priority: 'high',
        interest: resOrder.order.items.map((i) => `${i.title} ×${i.qty}`).join(', '),
        budget: resOrder.order.subtotal,
        notes: `Order request ${resOrder.order.id}. ${body.notes || ''}`.trim(),
        reference: resOrder.order.id,
      });
      return sendJson(res, 201, { ok: true, id: resOrder.order.id, subtotal: resOrder.order.subtotal });
    } catch (err) {
      if (['EROFS', 'EACCES', 'EPERM'].includes(err.code)) {
        return sendJson(res, 503, { error: 'Online order storage unavailable; use the downloaded request copy.' });
      }
      return sendJson(res, err.status || 400, { error: 'Could not save order request.' });
    }
  }

  if (pathname === '/api/leads' && req.method === 'POST') {
    if (!allowOrigin(req, res)) return;
    if (!checkPublicRate(req)) return sendJson(res, 429, { error: 'Too many requests. Try again shortly.' });
    try {
      const body = await readJson(req, 30000);
      const result = storeData.createLocalLead({ ...body, source: body.source || 'quote', status: 'new' });
      if (result.error) return sendJson(res, 400, { error: result.error });
      return sendJson(res, 201, { ok: true, reference: result.lead.reference });
    } catch (err) {
      if (['EROFS', 'EACCES', 'EPERM'].includes(err.code)) {
        return sendJson(res, 503, { error: 'Could not save online enquiry.' });
      }
      return sendJson(res, err.status || 400, { error: 'Could not save enquiry.' });
    }
  }

  if (pathname === '/api/products') return products(req, res);
  if (pathname.startsWith('/api/customer/')) return customerAuth(req, res);
  if (pathname.startsWith('/api/admin/')) return adminApi(req, res);
  if (pathname === '/api/studio/config') return studioApi(req, res);

  if (pathname.startsWith('/api/studio/')) {
    const auth = await customerAuth.getCustomerSession(req, res);
    if (!auth) return sendJson(res, 401, { error: 'Sign in to continue.' });
    return studioApi(req, res);
  }

  if (pathname === '/api/custom-brief') {
    const auth = await customerAuth.getCustomerSession(req, res);
    if (!auth) return sendJson(res, 401, { error: 'Sign in to continue.' });
    return customBrief(req, res, auth);
  }

  if (pathname.startsWith('/api/payments/')) return sendJson(res, 409, { error: 'Quote requests only. Confirm a written quote with the showroom.' });

  return sendJson(res, 404, { error: 'Not found' });
};
