const crypto = require('crypto');
const { createUserClient, sendJson, allowOrigin, readJson } = require('./supabase');
const storeData = require('./store-data');

const REQUIREMENT_KEYS = ['furniture', 'dimensions', 'material', 'finish', 'budget', 'location', 'timeline'];
const BUCKET = 'custom-references';

module.exports = async (req, res, auth) => {
  try {
    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: 'Please submit the brief using the form.' });
    }
    if (!allowOrigin(req, res)) return;
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      return sendJson(res, 415, { error: 'Invalid request format.' });
    }

    const body = await readJson(req, 18 * 1024 * 1024);
    if (!/^[a-f0-9-]{36}$/i.test(body.submissionId || '')) {
      return sendJson(res, 400, { error: 'Please refresh the page and try again.' });
    }

    const customer = body.customer || {};
    if (
      typeof customer.name !== 'string' ||
      !customer.name.trim() ||
      customer.name.length > 100 ||
      !/^[6-9]\d{9}$/.test(customer.phone || '')
    ) {
      return sendJson(res, 400, { error: 'Enter your name and a valid 10 digit mobile number.' });
    }
    if (
      customer.email &&
      (typeof customer.email !== 'string' ||
        customer.email.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
    ) {
      return sendJson(res, 400, { error: 'Please check your email address.' });
    }

    const requirements = {};
    for (const key of REQUIREMENT_KEYS) {
      const value = body.requirements?.[key] || '';
      if (typeof value !== 'string' || value.length > 2000) {
        return sendJson(res, 400, { error: 'Please keep each requirement under 2,000 characters.' });
      }
      requirements[key] = value.trim();
    }
    if (!requirements.furniture) {
      return sendJson(res, 400, { error: 'Describe the furniture you would like to customise.' });
    }

    const images = body.images || [];
    if (!Array.isArray(images) || images.length > 3) {
      return sendJson(res, 400, { error: 'Please attach up to 3 images.' });
    }

    const uploads = [];
    for (const [index, img] of images.entries()) {
      if (typeof img?.data !== 'string') {
        return sendJson(res, 400, { error: 'Invalid image.' });
      }
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(img.data);
      if (!match) {
        return sendJson(res, 400, { error: 'Choose JPG, PNG or WebP reference images.' });
      }
      const bytes = Buffer.from(match[2], 'base64');
      if (!bytes.length || bytes.length > 4 * 1024 * 1024) {
        return sendJson(res, 400, { error: 'Each image must be under 4 MB.' });
      }
      const valid =
        match[1] === 'image/jpeg'
          ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
          : match[1] === 'image/png'
            ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
      if (!valid) {
        return sendJson(res, 400, { error: 'One of the images could not be read. Choose a valid photo.' });
      }
      const ext = match[1] === 'image/jpeg' ? 'jpg' : match[1] === 'image/png' ? 'png' : 'webp';
      uploads.push({
        bytes,
        path: `${auth?.customer?.id || 'guest'}/${body.submissionId}/reference-${index + 1}.${ext}`,
        originalName: String(img.name || 'Reference image').slice(0, 200),
        type: match[1],
      });
    }

    const reference = 'MF-CUSTOM-' + crypto.randomBytes(5).toString('hex').toUpperCase();
    const client = auth?.customer?.id && auth?.accessToken ? createUserClient(auth.accessToken) : null;
    if (!client) {
      const detailLines = Object.entries(requirements)
        .filter(([, value]) => value)
        .map(([key, value]) => `${key}: ${value}`);
      if (uploads.length) {
        detailLines.push(`referenceImages (${uploads.length}): ${uploads.map((u) => u.originalName).join(', ')}`);
      }
      const savedLead = storeData.createLocalLead({
        name: customer.name.trim(),
        phone: customer.phone,
        email: customer.email || '',
        city: requirements.location || '',
        source: 'custom-studio',
        priority: 'high',
        interest: requirements.furniture,
        details: detailLines.join('\n').slice(0, 2000),
        budgetText: requirements.budget || '',
        notes: uploads.length
          ? `Guest design brief with ${uploads.length} attached reference name(s); confirm photos on WhatsApp/call.`
          : 'Submitted via Custom Design Studio without sign-in.',
        reference,
      });
      if (savedLead.error) {
        return sendJson(res, 400, { error: savedLead.error });
      }
      return sendJson(res, 201, { reference: savedLead.lead.reference });
    }

    const { data: existing } = await client
      .from('custom_briefs')
      .select('reference')
      .eq('id', body.submissionId)
      .maybeSingle();
    if (existing?.reference) {
      return sendJson(res, 200, { reference: existing.reference });
    }

    const storedImages = [];
    for (const upload of uploads) {
      const { error: uploadError } = await client.storage.from(BUCKET).upload(upload.path, upload.bytes, {
        contentType: upload.type,
        upsert: false,
      });
      if (uploadError && !/already exists|duplicate/i.test(uploadError.message || '')) {
        console.error('Storage upload error:', uploadError.message);
        return sendJson(res, 502, { error: 'Could not upload reference images. Please try again.' });
      }
      storedImages.push({
        path: upload.path,
        originalName: upload.originalName,
        type: upload.type,
      });
    }

    const { data: saved, error: insertError } = await client
      .from('custom_briefs')
      .insert({
        id: body.submissionId,
        user_id: auth.customer.id,
        reference,
        status: 'awaiting-review',
        customer_name: customer.name.trim(),
        customer_phone: customer.phone,
        customer_email: customer.email || '',
        requirements,
        images: storedImages,
      })
      .select('reference')
      .single();

    if (insertError) {
      console.error('Custom brief insert error:', insertError.message);
      return sendJson(res, 502, { error: 'Could not save this brief. Please try again.' });
    }

    return sendJson(res, 201, { reference: saved.reference });
  } catch (error) {
    console.error('Custom brief handler error:', error.message);
    if (['EROFS', 'EACCES', 'EPERM'].includes(error.code)) {
      return sendJson(res, 503, {
        error: 'Online brief storage is unavailable right now. Please click Download brief to save your copy.',
      });
    }
    return sendJson(res, error.status || 400, {
      error: error.status === 413
        ? 'Your images are too large. Choose up to 3 smaller images.'
        : 'Could not save this brief. Please check your details and try again.',
    });
  }
};
