const crypto = require('crypto');
const { createAdminClient, sendJson, allowOrigin, readJson } = require('./supabase');

function config() {
  const key = (process.env.RAZORPAY_KEY_ID || '').trim();
  const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const test = key.startsWith('rzp_test_');
  const enabled = !!key && !!secret && (test || process.env.CATALOGUE_APPROVED === 'true');
  return { key, secret, test, enabled };
}

async function razor(route, method = 'GET', body) {
  const c = config();
  const response = await fetch('https://api.razorpay.com/v1/' + route, {
    method,
    headers: {
      Authorization: 'Basic ' + Buffer.from(c.key + ':' + c.secret).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error('Payment provider could not complete this request. Please try again.');
  }
  return data;
}

module.exports = async (req, res) => {
  try {
    const route = new URL(req.url, 'http://localhost').pathname;
    const c = config();
    if (route === '/api/payments/config' && req.method === 'GET') {
      return sendJson(res, 200, {
        enabled: c.enabled,
        testMode: c.test,
        message: !c.key || !c.secret
          ? 'Online payments are being set up. Please check back soon.'
          : !c.enabled
            ? 'Online payments will open after the store confirms the catalogue.'
            : c.test
              ? 'Razorpay test mode — no real payment will be taken.'
              : 'Pay securely with Razorpay.',
      });
    }

    if (req.method !== 'POST') return sendJson(res, 404, { error: 'Not found' });
    if (!allowOrigin(req, res)) return;
    if (!c.enabled) return sendJson(res, 503, { error: 'Razorpay is not configured for payments yet.' });

    const admin = createAdminClient();
    if (!admin) {
      return sendJson(res, 503, { error: 'Order database is being set up. Add SUPABASE_SECRET_KEY.' });
    }

    const body = await readJson(req, 20000);

    if (route === '/api/payments/order') {
      if (!Array.isArray(body.items) || !body.items.length || body.items.length > 20) {
        throw new Error('Your bag is empty or invalid');
      }
      const { data: catalogue, error: catError } = await admin
        .from('products')
        .select('id, name, price');
      if (catError || !catalogue) {
        console.error('Payment catalogue fetch error:', catError?.message);
        return sendJson(res, 502, { error: 'Unable to verify product pricing. Please try again.' });
      }
      const seen = new Set();
      let amount = 0;
      const items = body.items.map((item) => {
        const p = catalogue.find((x) => x.id === item.id);
        if (!p || seen.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
          throw new Error('Invalid product quantity');
        }
        seen.add(item.id);
        amount += Math.round(p.price * 100) * item.quantity;
        return { id: p.id, name: p.name, quantity: item.quantity, unitAmount: Math.round(p.price * 100) };
      });
      const customer = body.customer || {};
      const cleanCustomer = {};
      for (const k of ['name', 'email', 'phone', 'pin', 'address', 'city', 'state']) {
        if (typeof customer[k] !== 'string' || !customer[k].trim() || customer[k].length > 500) {
          throw new Error('Complete your delivery details');
        }
        cleanCustomer[k] = customer[k].trim();
      }
      if (
        !/^[6-9]\d{9}$/.test(cleanCustomer.phone) ||
        !/^[1-9]\d{5}$/.test(cleanCustomer.pin) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCustomer.email)
      ) {
        throw new Error('Check your email, mobile number and PIN code');
      }
      if (!Number.isSafeInteger(amount) || amount < 100) throw new Error('Invalid order total');

      const order = await razor('orders', 'POST', {
        amount,
        currency: 'INR',
        receipt: 'MF-' + crypto.randomUUID().slice(0, 28),
      });
      const { error: insertError } = await admin.from('orders').insert({
        id: order.id,
        amount,
        currency: 'INR',
        items,
        customer: cleanCustomer,
        status: 'created',
      });
      if (insertError) {
        console.error('Order persist error:', insertError.message);
        return sendJson(res, 502, { error: 'Could not save order record. Please contact support.' });
      }
      return sendJson(res, 200, { id: order.id, amount, currency: 'INR', keyId: c.key });
    }

    if (route === '/api/payments/verify') {
      const { razorpay_order_id: id, razorpay_payment_id: paymentId, razorpay_signature: signature } = body;
      if (
        !/^order_[A-Za-z0-9]+$/.test(id || '') ||
        !/^pay_[A-Za-z0-9]+$/.test(paymentId || '') ||
        !/^[a-fA-F0-9]{64}$/.test(signature || '')
      ) {
        throw new Error('Invalid payment response');
      }
      const { data: order, error: fetchError } = await admin
        .from('orders')
        .select('id, amount, currency, status')
        .eq('id', id)
        .maybeSingle();
      if (fetchError || !order) throw new Error('Invalid order');

      const expected = crypto.createHmac('sha256', c.secret).update(order.id + '|' + paymentId).digest();
      if (!crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
        return sendJson(res, 400, { error: 'Payment verification failed' });
      }
      const payment = await razor('payments/' + paymentId);
      if (payment.order_id !== order.id || payment.amount !== order.amount || payment.currency !== 'INR') {
        return sendJson(res, 400, { error: 'Payment does not match the order' });
      }
      const allowedStatuses = ['created', 'authorized', 'captured', 'refunded', 'failed'];
      const nextStatus = allowedStatuses.includes(payment.status) ? payment.status : 'authorized';
      await admin.from('orders').update({ status: nextStatus, payment_id: paymentId }).eq('id', order.id);
      return sendJson(res, 200, { paid: payment.status === 'captured', orderId: order.id, status: payment.status });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Payments API error:', error.message);
    const safe = ['Your bag', 'Invalid', 'Complete', 'Check your', 'Payment provider'].some((s) =>
      error.message.startsWith(s)
    );
    return sendJson(res, 400, { error: safe ? error.message : 'Unable to process this request. Please try again.' });
  }
};
