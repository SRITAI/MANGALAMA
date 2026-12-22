const { sendJson } = require('../lib/supabase');
const products = require('../lib/products');
const customerAuth = require('../lib/customer-auth');
const adminApi = require('../lib/admin-api');
const studioApi = require('../lib/studio-api');
const customBrief = require('../lib/custom-brief');
// Enquiry catalogue: legacy payments are not routed.

module.exports = async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;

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
