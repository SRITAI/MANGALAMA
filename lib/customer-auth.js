const {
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
} = require('./supabase');

const ACCESS_COOKIE = 'mf_sb_access';
const REFRESH_COOKIE = 'mf_sb_refresh';

function cookieFlags(req, maxAge) {
  return `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}

function buildSessionCookies(req, session) {
  return [
    `${ACCESS_COOKIE}=${encodeURIComponent(session.access_token)}; ${cookieFlags(req, Math.max(60, Number(session.expires_in) || 3600))}`,
    `${REFRESH_COOKIE}=${encodeURIComponent(session.refresh_token)}; ${cookieFlags(req, 30 * 86400)}`,
  ];
}

function buildClearCookies(req) {
  return [
    `${ACCESS_COOKIE}=; ${cookieFlags(req, 0)}`,
    `${REFRESH_COOKIE}=; ${cookieFlags(req, 0)}`,
  ];
}

async function ensureProfile(user, accessToken, fallback = {}) {
  const client = createUserClient(accessToken);
  if (!client || !user) {
    return {
      id: user.id,
      email: user.email || '',
      name: fallback.name || user.user_metadata?.name || user.email?.split('@')[0] || 'Customer',
      phone: fallback.phone || user.user_metadata?.phone || '',
    };
  }
  const { data: existing } = await client
    .from('customer_profiles')
    .select('name, phone, email')
    .eq('user_id', user.id)
    .maybeSingle();
  if (existing) {
    return { id: user.id, name: existing.name, phone: existing.phone, email: existing.email };
  }
  const name = String(fallback.name || user.user_metadata?.name || '').trim().slice(0, 100);
  const phone = String(fallback.phone || user.user_metadata?.phone || '').trim();
  const email = String(user.email || fallback.email || '').trim().toLowerCase().slice(0, 150);
  if (name && /^[6-9]\d{9}$/.test(phone) && email) {
    const { data: inserted, error } = await client
      .from('customer_profiles')
      .insert({ user_id: user.id, name, phone, email })
      .select('name, phone, email')
      .single();
    if (!error && inserted) {
      return { id: user.id, ...inserted };
    }
  }
  return {
    id: user.id,
    name: name || (email ? email.split('@')[0] : 'Customer'),
    phone,
    email,
  };
}

async function getCustomerSession(req, res) {
  const pub = createPublicClient();
  if (!pub) return null;
  const cookies = parseCookies(req);
  const accessToken = cookies[ACCESS_COOKIE];
  const refreshToken = cookies[REFRESH_COOKIE];

  if (accessToken) {
    const { data, error } = await pub.auth.getUser(accessToken);
    if (!error && data?.user) {
      const customer = await ensureProfile(data.user, accessToken);
      return { customer, accessToken };
    }
  }

  if (refreshToken) {
    const { data, error } = await pub.auth.refreshSession({ refresh_token: refreshToken });
    if (!error && data?.session && data?.user) {
      if (res) {
        for (const c of buildSessionCookies(req, data.session)) appendSetCookie(res, c);
      }
      const customer = await ensureProfile(data.user, data.session.access_token);
      return { customer, accessToken: data.session.access_token };
    }
  }
  return null;
}

async function handler(req, res) {
  try {
    if (!allowOrigin(req, res)) return;
    if (!getSupabaseConfig().hasPublic) {
      return sendJson(res, 503, { error: 'Customer accounts are being set up. Please configure Supabase.' });
    }

    const route = new URL(req.url, 'http://localhost').pathname;

    if (route === '/api/customer/session' && req.method === 'GET') {
      const auth = await getCustomerSession(req, res);
      return sendJson(res, 200, { customer: auth ? auth.customer : null });
    }

    if (route === '/api/customer/logout' && req.method === 'POST') {
      const cookies = parseCookies(req);
      const token = cookies[ACCESS_COOKIE];
      if (token) {
        try {
          const client = createUserClient(token);
          await client?.auth.signOut();
        } catch {}
      }
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearCookies(req) });
    }

    if (!['/api/customer/register', '/api/customer/login'].includes(req.method === 'POST' ? route : '')) {
      return sendJson(res, 404, { error: 'Not found' });
    }

    const body = await readJson(req, 10000);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150 || password.length < 8 || password.length > 200) {
      return sendJson(res, 400, { error: 'Enter a valid email and a password of at least 8 characters' });
    }

    const pub = createPublicClient();

    if (route.endsWith('/register')) {
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      if (!name || name.length > 100 || !/^[6-9]\d{9}$/.test(phone)) {
        return sendJson(res, 400, { error: 'Enter your name and a valid 10 digit mobile number' });
      }
      const admin = createAdminClient();
      if (admin) {
        const { error: createError } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { name, phone },
        });
        if (createError) {
          const status = /already|registered|exists/i.test(createError.message) ? 409 : 400;
          return sendJson(res, status, {
            error: status === 409 ? 'Account already exists. Sign in instead.' : createError.message,
          });
        }
        const { data: loginData, error: loginError } = await pub.auth.signInWithPassword({ email, password });
        if (loginError || !loginData?.session || !loginData?.user) {
          return sendJson(res, 500, { error: 'Account created. Please sign in now.' });
        }
        const customer = await ensureProfile(loginData.user, loginData.session.access_token, { name, phone, email });
        return sendJson(res, 200, { customer }, { 'Set-Cookie': buildSessionCookies(req, loginData.session) });
      }
      const { data, error } = await pub.auth.signUp({
        email,
        password,
        options: { data: { name, phone } },
      });
      if (error) {
        const status = /already|registered|exists/i.test(error.message) ? 409 : 400;
        return sendJson(res, status, { error: status === 409 ? 'Account already exists. Sign in instead.' : error.message });
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return sendJson(res, 409, { error: 'Account already exists. Sign in instead.' });
      }
      if (!data.session) {
        return sendJson(res, 200, {
          customer: null,
          needsConfirmation: true,
          message: 'Account created. Please check your email to confirm, then sign in.',
        });
      }
      const customer = await ensureProfile(data.user, data.session.access_token, { name, phone, email });
      return sendJson(res, 200, { customer }, { 'Set-Cookie': buildSessionCookies(req, data.session) });
    }

    const { data, error } = await pub.auth.signInWithPassword({ email, password });
    if (error || !data?.session || !data?.user) {
      const unconfirmed = /confirm/i.test(error?.message || '');
      return sendJson(res, 401, {
        error: unconfirmed
          ? 'Please confirm your email address before signing in.'
          : 'Incorrect email or password',
      });
    }
    const customer = await ensureProfile(data.user, data.session.access_token);
    return sendJson(res, 200, { customer }, { 'Set-Cookie': buildSessionCookies(req, data.session) });
  } catch (error) {
    console.error('Customer auth error:', error.message);
    return sendJson(res, error.status || 400, { error: 'Could not complete sign in' });
  }
}

handler.getCustomerSession = getCustomerSession;
module.exports = handler;
