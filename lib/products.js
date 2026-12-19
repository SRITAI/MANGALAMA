const fs = require('fs');
const path = require('path');
const { createPublicClient, sendJson, mapProduct } = require('./supabase');

const catalogueFile = path.join(__dirname, '..', 'catalogue.json');

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const supabase = createPublicClient();
    if (!supabase) {
      const items = JSON.parse(fs.readFileSync(catalogueFile, 'utf8'));
      return sendJson(res, 200, items, { 'Cache-Control': 'public, max-age=30' });
    }
    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, type, price, image, tag, description, size, images')
      .order('id', { ascending: true });
    if (error) {
      console.error('Failed to load products from Supabase:', error.message);
      return sendJson(res, 502, { error: 'Unable to load furniture catalogue' });
    }
    return sendJson(res, 200, (data || []).map(mapProduct), {
      'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
    });
  } catch (error) {
    console.error('Products handler error:', error.message);
    return sendJson(res, 500, { error: 'Unable to load furniture catalogue' });
  }
};
