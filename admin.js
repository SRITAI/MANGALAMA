'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  const LEAD_STATUSES = ['new', 'awaiting-review', 'contacted', 'qualified', 'quoted', 'won', 'lost'];
  const KANBAN_COLS = ['new', 'contacted', 'qualified', 'quoted', 'won', 'lost'];
  const ORDER_STATUSES = ['pending', 'confirmed', 'in-production', 'ready', 'delivered', 'cancelled'];
  const PAYMENT_STATUSES = ['unpaid', 'advance-paid', 'paid'];
  const STOCK_STATUSES = ['Made to order', 'In showroom', 'Custom only', 'Enquire for availability', 'Out of stock'];

  const state = {
    csrf: '',
    mode: 'local',
    view: 'dashboard',
    crmMode: 'list',
    dashboard: null,
    categories: [],
    products: [],
    leads: [],
    orders: [],
    customers: [],
    assets: [],
    settings: {},
    edit: null,
    pickerTargetInput: null,
  };

  let toastTimer = null;
  function toast(msg, isErr = false) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-err', isErr);
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  async function api(path, method = 'GET', body) {
    const res = await fetch('/api/admin/' + path, {
      method,
      credentials: 'same-origin',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(method !== 'GET' && state.csrf ? { 'x-admin-csrf': state.csrf } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  const catName = (id) => state.categories.find((c) => c.id === id)?.name || id;
  const todayIso = () => new Date().toISOString().slice(0, 10);

  async function refreshAll() {
    const [dash, prodRes, leads, orders, customers, assets, setRes] = await Promise.all([
      api('dashboard'),
      api('products'),
      api('leads'),
      api('orders'),
      api('customers'),
      api('assets'),
      api('settings'),
    ]);
    state.dashboard = dash;
    state.mode = dash.mode || 'local';
    state.categories = prodRes.categories || [];
    state.products = prodRes.products || [];
    state.leads = leads || [];
    state.orders = orders || [];
    state.customers = customers || [];
    state.assets = assets || [];
    state.settings = setRes.settings || {};

    $('#modeBadge').hidden = false;
    $('#modeBadge').textContent = state.mode === 'supabase+local' ? 'Supabase + Local' : 'Local Mode';
    $('#tabCntProducts').textContent = String(state.products.length);
    $('#tabCntLeads').textContent = String(state.leads.length);
    $('#tabCntOrders').textContent = String(state.orders.length);

    const catSel = $('#productCatFilter');
    const prevCat = catSel.value;
    catSel.innerHTML = `<option value="">All ${state.categories.length} categories</option>` +
      state.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    catSel.value = prevCat;

    renderAll();
  }

  function renderAll() {
    renderDashboard();
    renderProducts();
    renderMedia();
    renderLeads();
    renderOrders();
    renderCustomers();
    renderSettings();
  }

  function switchView(name) {
    state.view = name;
    $$('.adm-tabs button').forEach((b) => b.classList.toggle('is-active', b.dataset.view === name));
    ['dashboard', 'products', 'media', 'leads', 'orders', 'customers', 'settings'].forEach((v) => {
      $('#' + v + 'View').hidden = v !== name;
    });
  }

  /* ---------- 1. DASHBOARD ---------- */
  function renderDashboard() {
    const d = state.dashboard;
    if (!d) return;
    $('#kpiGrid').innerHTML = [
      { v: d.products, l: 'Products', s: `${d.visibleProducts} live · ${d.hiddenProducts} hidden`, cls: '' },
      { v: d.leads, l: 'CRM Leads', s: `${d.newLeads} new / awaiting`, cls: '' },
      { v: d.followUpsDueCount, l: 'Follow-ups Due', s: 'Today or overdue', cls: d.followUpsDueCount > 0 ? 'is-alert' : '' },
      { v: d.orders, l: 'Order Requests', s: `${d.pendingOrders} pending`, cls: '' },
      { v: inr(d.pipelineValue), l: 'CRM Pipeline', s: 'Open lead budgets', cls: 'is-accent' },
      { v: inr(d.paidValue || d.orderValue), l: d.paidValue ? 'Paid Sales' : 'Order Value', s: `${d.paidOrders} paid · ${d.conversionRate}% win`, cls: '' },
    ].map((k) => `<div class="kpi-card ${k.cls}"><strong>${esc(k.v)}</strong><span>${esc(k.l)}</span><small>${esc(k.s)}</small></div>`).join('');

    const maxFunnel = Math.max(1, ...Object.values(d.leadFunnel || {}));
    $('#funnelBars').innerHTML = LEAD_STATUSES.map((st) => {
      const cnt = d.leadFunnel?.[st] || 0;
      const cls = st === 'won' ? 'is-green' : st === 'lost' ? 'is-red' : '';
      return `<div class="bar-row"><span>${esc(st)}</span><div class="bar-track"><div class="bar-fill ${cls}" style="width:${Math.round((cnt / maxFunnel) * 100)}%"></div></div><span>${cnt}</span></div>`;
    }).join('');

    const maxCat = Math.max(1, ...(d.byCategory || []).map((c) => c.count));
    $('#catBars').innerHTML = (d.byCategory || []).map((c) =>
      `<div class="bar-row"><span>${esc(c.name.replace(/ Furniture| Solutions/g, ''))}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.count / maxCat) * 100)}%"></div></div><span>${c.count}</span></div>`
    ).join('');

    const due = d.followUpsDue || [];
    $('#followUpBadge').textContent = `${d.followUpsDueCount} due`;
    $('#dueList').innerHTML = due.length
      ? due.map((l) => `<div class="mini-item"><div><strong>${esc(l.customer?.name)}</strong><small>${esc(l.customer?.phone)} · Due ${esc(l.followUpDate)}</small></div><button type="button" class="btn-paper btn-sm" data-open-lead="${esc(l.id)}">Open →</button></div>`).join('')
      : '<p class="hint" style="margin:0">No follow-ups due today. Add a follow-up date on any CRM lead to track calls.</p>';

    const recent = state.orders.slice(0, 5);
    $('#recentOrders').innerHTML = recent.length
      ? recent.map((o) => `<div class="mini-item"><div><strong>${esc(o.customer?.name)} · ${inr(o.subtotal ?? Math.round((o.amount || 0) / 100))}</strong><small>${esc(o.id)} · ${esc(String(o.createdAt || '').slice(0, 10))}</small></div><span class="badge ${esc(o.status)}">${esc(o.status)}</span></div>`).join('')
      : '<p class="hint" style="margin:0">No orders yet. Checkout requests from the store appear here automatically.</p>';
  }

  /* ---------- 2. PRODUCTS ---------- */
  function renderProducts() {
    const q = $('#productSearch').value.trim().toLowerCase();
    const cat = $('#productCatFilter').value;
    const vis = $('#productVisFilter').value;
    const list = state.products.filter((p) => {
      if (cat && p.categoryId !== cat) return false;
      if (vis === 'visible' && p.visible === false) return false;
      if (vis === 'hidden' && p.visible !== false) return false;
      if (q && ![p.title, p.id, p.note, p.material, p.finish].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    $('#productList').innerHTML = list.length
      ? list.map((p) => `
        <article class="prod-row${p.visible === false ? ' is-hidden' : ''}">
          <img src="${esc(p.photo)}" alt="${esc(p.title)}" width="74" height="56">
          <div>
            <strong>${esc(p.title)}${p.featured ? ' ★' : ''}</strong>
            <small>${esc(p.id)} · ${esc(p.note || 'No short note')}</small>
          </div>
          <div class="prod-cat"><span class="badge">${esc(catName(p.categoryId).replace(/ Furniture| Solutions/g, ''))}</span></div>
          <div class="prod-price inline-price">
            <span>₹</span>
            <input type="number" min="1" max="10000000" value="${p.price != null ? Number(p.price) : ''}" placeholder="Quote" data-price-input="${esc(p.id)}" aria-label="Price for ${esc(p.title)}">
            <button type="button" class="btn-yellow btn-sm" data-save-price="${esc(p.id)}">Save</button>
          </div>
          <div class="prod-stock">
            <span class="badge ${p.visible === false ? 'lost' : 'won'}">${p.visible === false ? 'Hidden' : esc(p.stockStatus || 'Live')}</span>
          </div>
          <div class="row-actions">
            <button type="button" class="btn-paper btn-sm" data-toggle-vis="${esc(p.id)}">${p.visible === false ? 'Show' : 'Hide'}</button>
            <button type="button" class="btn-paper btn-sm" data-edit-product="${esc(p.id)}">Edit</button>
            <button type="button" class="btn-paper btn-sm" data-dup-product="${esc(p.id)}">Copy</button>
            <button type="button" class="btn-paper btn-sm btn-danger" data-del-product="${esc(p.id)}">Delete</button>
          </div>
        </article>`).join('')
      : '<p class="hint">No products match this filter.</p>';
  }

  /* ---------- 3. MEDIA LIBRARY ---------- */
  function renderMedia() {
    $('#mediaGrid').innerHTML = state.assets.length
      ? state.assets.map((a) => `
        <article class="media-card">
          <img src="${esc(a.path)}" alt="${esc(a.name)}" loading="lazy">
          <div class="media-card-meta">
            <small>${a.isUpload ? '<b>UPLOAD</b> · ' : ''}${esc(a.name)}</small>
            <button type="button" class="btn-paper btn-sm" data-copy-path="${esc(a.path)}">Copy path</button>
          </div>
        </article>`).join('')
      : '<p class="hint">No images found yet.</p>';
  }

  /* ---------- 4. CRM & LEADS ---------- */
  function filteredLeads() {
    const q = $('#leadSearch').value.trim().toLowerCase();
    const st = $('#leadStatusFilter').value;
    const pr = $('#leadPriorityFilter').value;
    return state.leads.filter((l) => {
      if (st && l.status !== st) return false;
      if (pr && (l.priority || 'normal') !== pr) return false;
      if (q && ![l.customer?.name, l.customer?.phone, l.customer?.email, l.customer?.city, l.requirements?.furniture, l.reference].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderLeads() {
    const rows = filteredLeads();
    const today = todayIso();
    $('#leadList').hidden = state.crmMode !== 'list';
    $('#leadKanban').hidden = state.crmMode !== 'kanban';

    $('#leadList').innerHTML = rows.length
      ? rows.map((l) => {
          const overdue = l.followUpDate && l.followUpDate < today && !['won', 'lost'].includes(l.status);
          return `<article class="lead-row">
            <div>
              <strong>${esc(l.customer?.name || 'Customer')}</strong>
              <small>${esc(l.reference)} · ${esc(l.source)}</small>
            </div>
            <div>
              <strong>${esc(l.customer?.phone || '—')}</strong>
              <small>${esc(l.customer?.email || l.customer?.city || '')}</small>
            </div>
            <div class="lead-interest">
              <strong>${esc(l.requirements?.furniture || 'General enquiry').slice(0, 56)}</strong>
              <small>${l.budgetValue ? 'Budget ' + inr(l.budgetValue) : esc(l.requirements?.budgetText || '')}</small>
            </div>
            <div>
              <span class="badge ${esc(l.status)}">${esc(l.status)}</span>
              <span class="badge ${esc(l.priority || 'normal')}" style="margin-left:3px">${esc(l.priority || 'normal')}</span>
            </div>
            <div class="lead-follow">
              <span class="due-flag ${overdue ? 'is-overdue' : ''}">${l.followUpDate ? (overdue ? 'Overdue: ' : 'Due: ') + esc(l.followUpDate) : 'No follow-up'}</span>
            </div>
            <div class="row-actions">
              <button type="button" class="btn-yellow btn-sm" data-open-lead="${esc(l.id)}">Open →</button>
            </div>
          </article>`;
        }).join('')
      : '<p class="hint">No CRM leads found yet. Quote requests, checkout orders, and manual leads show up here.</p>';

    $('#leadKanban').innerHTML = KANBAN_COLS.map((col) => {
      const colRows = rows.filter((l) => (l.status === 'awaiting-review' ? 'new' : l.status) === col);
      return `<div class="kanban-col">
        <div class="kanban-head"><span>${esc(col)}</span><span>${colRows.length}</span></div>
        ${colRows.map((l) => `
          <div class="kanban-card">
            <strong>${esc(l.customer?.name)}</strong>
            <small>${esc(l.customer?.phone)} ${l.budgetValue ? '· ' + inr(l.budgetValue) : ''}</small>
            <div>${esc(l.requirements?.furniture || '').slice(0, 50)}</div>
            <div class="kanban-card-actions">
              <span class="badge ${esc(l.priority || 'normal')}">${esc(l.priority || 'normal')}</span>
              <button type="button" class="btn-paper btn-sm" data-open-lead="${esc(l.id)}">Open</button>
            </div>
          </div>`).join('') || '<small style="color:var(--muted)">Empty</small>'}
      </div>`;
    }).join('');
  }

  /* ---------- 5. ORDERS ---------- */
  function renderOrders() {
    const q = $('#orderSearch').value.trim().toLowerCase();
    const st = $('#orderStatusFilter').value;
    const rows = state.orders.filter((o) => {
      if (st && o.status !== st) return false;
      if (q && ![o.id, o.customer?.name, o.customer?.phone, o.customer?.address].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    $('#orderList').innerHTML = rows.length
      ? rows.map((o) => {
          const total = o.subtotal ?? Math.round((o.amount || 0) / 100);
          const isLocal = o.source !== 'supabase-razorpay';
          return `<article class="order-row">
            <div>
              <strong>${esc(o.id)}</strong>
              <small>${esc(String(o.createdAt || '').slice(0, 16).replace('T', ' '))} · ${esc(o.source || 'order')}</small>
            </div>
            <div>
              <strong>${esc(o.customer?.name)}</strong>
              <small>${esc(o.customer?.phone)}</small>
            </div>
            <div class="ord-items">
              <small>${esc((o.items || []).map((i) => `${i.title || i.name} ×${i.qty}`).join(', ')).slice(0, 80)}</small>
            </div>
            <div><strong>${inr(total)}</strong></div>
            <div>
              ${isLocal ? `<select class="row-select" data-order-status="${esc(o.id)}" aria-label="Order status">
                ${ORDER_STATUSES.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>` : `<span class="badge ${esc(o.status)}">${esc(o.status)}</span>`}
            </div>
            <div class="ord-pay">
              ${isLocal ? `<select class="row-select" data-order-pay="${esc(o.id)}" aria-label="Payment status">
                ${PAYMENT_STATUSES.map((s) => `<option value="${s}" ${(o.paymentStatus || 'unpaid') === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>` : `<span class="badge ${esc(o.paymentStatus || 'paid')}">${esc(o.paymentStatus || 'paid')}</span>`}
            </div>
            <div class="row-actions">
              <button type="button" class="btn-paper btn-sm" data-print-order="${esc(o.id)}">Print</button>
            </div>
          </article>`;
        }).join('')
      : '<p class="hint">No orders yet. Orders placed via Checkout or "+ Showroom order" appear here.</p>';
  }

  /* ---------- 6. CUSTOMERS ---------- */
  function renderCustomers() {
    const q = $('#customerSearch').value.trim().toLowerCase();
    const rows = state.customers.filter((c) => !q || [c.name, c.phone, c.email, c.city].join(' ').toLowerCase().includes(q));
    $('#customerList').innerHTML = rows.length
      ? rows.map((c) => `
        <article class="cust-row">
          <div><strong>${esc(c.name)}</strong><small>${esc(c.city || 'Location not set')}</small></div>
          <div><strong>${esc(c.phone || '—')}</strong><small>${esc(c.email)}</small></div>
          <div class="cust-leads"><span class="badge">${c.leadsCount} leads</span></div>
          <div><span class="badge won">${c.ordersCount} orders</span></div>
          <div><strong>${inr(c.orderValue)}</strong></div>
          <div class="cust-last"><small>${esc(String(c.lastActive || '').slice(0, 10))}</small></div>
        </article>`).join('')
      : '<p class="hint">Customers populate automatically as leads and orders come in.</p>';
  }

  /* ---------- 7. SETTINGS ---------- */
  function renderSettings() {
    const f = $('#settingsForm');
    if (!f) return;
    ['whatsappNumber', 'phone', 'email', 'hours', 'address', 'announcement'].forEach((k) => {
      if (f.elements[k]) f.elements[k].value = state.settings[k] || '';
    });
    $('#connectionInfo').innerHTML = state.mode === 'supabase+local'
      ? '<strong>Storage status:</strong> Supabase Admin + Local Store connected. Changes sync immediately to this server.'
      : '<strong>Storage status:</strong> Local Mode (saved in <code>private-data/store-data.json</code>, <code>crm.json</code>, and <code>orders.json</code> — zero setup needed on localhost!). Add <code>SUPABASE_SECRET_KEY</code> in Vercel env vars for cloud-synced admin writes on production.';
  }

  /* ---------- IMAGE UPLOAD HELPER ---------- */
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 5 * 1024 * 1024) return reject(Error('Image must be under 5 MB.'));
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file) {
    const dataUrl = await fileToDataUrl(file);
    return api('upload-image', 'POST', { dataUrl, name: file.name.replace(/\.[^.]+$/, '') });
  }

  /* ---------- MODALS ---------- */
  const editor = $('#editorDialog');

  function openProductModal(p = null) {
    state.edit = { kind: 'product', id: p?.id || null };
    $('#editorTitle').textContent = p ? 'EDIT PRODUCT' : 'ADD NEW PRODUCT';
    const slots = [0, 1, 2, 3, 4].map((i) => (p?.images?.[i] || (i === 0 ? p?.photo : '') || ''));
    $('#editorFields').innerHTML = `
      <div class="editor-grid">
        <label>Product Title *
          <input name="title" required maxlength="120" value="${esc(p?.title || '')}" placeholder="Example: Royal Teak Sofa Set">
        </label>
        <label>Category *
          <select name="categoryId">
            ${state.categories.map((c) => `<option value="${esc(c.id)}" ${p?.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </label>
        <label>Price (₹ INR — leave blank for Quote only)
          <input name="price" type="number" min="1" max="10000000" value="${p?.price != null ? esc(p.price) : ''}" placeholder="Quote on request">
        </label>
        <label>Availability / Stock Label
          <select name="stockStatus">
            ${STOCK_STATUSES.map((s) => `<option value="${esc(s)}" ${(p?.stockStatus || 'Made to order') === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </label>
        <label class="wide">Short Tagline / Note (shown on card)
          <input name="note" maxlength="220" value="${esc(p?.note || '')}" placeholder="Solid teak frame · Custom fabrics & sizing">
        </label>
        <label>Material
          <input name="material" maxlength="180" value="${esc(p?.material || '')}" placeholder="Example: Seasoned teak & velvet">
        </label>
        <label>Finish
          <input name="finish" maxlength="180" value="${esc(p?.finish || '')}" placeholder="Example: Matte natural polish">
        </label>
        <label class="wide">Dimensions (L × W × H)
          <input name="dimensions" maxlength="220" value="${esc(p?.dimensions || '')}" placeholder="Confirm for selected size">
        </label>
        <label class="wide">Full Description
          <textarea name="description" maxlength="1500">${esc(p?.description || '')}</textarea>
        </label>
        <div class="wide">
          <p class="adm-eyebrow" style="margin:6px 0 8px">Product Images (Slot 1 is main photo · up to 5 views)</p>
          <div class="img-slots">
            ${slots.map((val, i) => `
              <div class="img-slot-row">
                <img id="slotPrev${i}" src="${esc(val || 'assets/mangalam-favicon.png')}" alt="">
                <input name="img${i}" id="slotInput${i}" value="${esc(val)}" placeholder="assets/photo.jpg or upload →">
                <label class="btn-paper btn-sm file-btn">Upload<input type="file" data-slot-upload="${i}" accept="image/jpeg,image/png,image/webp" hidden></label>
                <button type="button" class="btn-paper btn-sm" data-pick-asset="slotInput${i}">Pick</button>
              </div>`).join('')}
          </div>
        </div>
        <div class="wide check-row">
          <label><input type="checkbox" name="visible" ${!p || p.visible !== false ? 'checked' : ''}> Visible on live website</label>
          <label><input type="checkbox" name="featured" ${p?.featured ? 'checked' : ''}> Featured</label>
          <label><input type="checkbox" name="isCutout" ${p?.isCutout ? 'checked' : ''}> Cutout PNG styling</label>
        </div>
      </div>`;
    $('#editorError').textContent = '';
    $('#saveEditorBtn').textContent = p ? 'Save changes' : 'Create product';
    editor.showModal();
  }

  function openBulkPriceModal() {
    state.edit = { kind: 'bulkPrice' };
    $('#editorTitle').textContent = 'BULK PRICE ADJUSTMENT';
    $('#editorFields').innerHTML = `
      <p class="hint">Increase or decrease prices by a percentage across one category or the entire catalogue (rounded cleanly).</p>
      <div class="editor-grid">
        <label>Target Category
          <select name="categoryId">
            <option value="all">All categories (${state.products.length} products)</option>
            ${state.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
          </select>
        </label>
        <label>Change Percentage (%)
          <input name="percent" type="number" step="1" min="-50" max="200" required placeholder="Example: 10 or -5">
        </label>
        <label class="wide">Round prices to nearest (₹)
          <select name="roundTo">
            <option value="100">₹100 (clean pricing)</option>
            <option value="50">₹50</option>
            <option value="10">₹10</option>
            <option value="1">Exact rupee</option>
          </select>
        </label>
      </div>`;
    $('#editorError').textContent = '';
    $('#saveEditorBtn').textContent = 'Apply price update';
    editor.showModal();
  }

  function openLeadModal(lead = null) {
    state.edit = { kind: lead ? 'leadEdit' : 'leadNew', id: lead?.id || null, source: lead?.source || 'manual' };
    const isSb = lead?.source?.startsWith('supabase-');
    if (!lead) {
      $('#editorTitle').textContent = 'ADD CRM LEAD';
      $('#editorFields').innerHTML = `
        <div class="editor-grid">
          <label>Customer Name *<input name="name" required maxlength="100"></label>
          <label>Phone / WhatsApp *<input name="phone" required maxlength="24"></label>
          <label>Email<input name="email" type="email" maxlength="150"></label>
          <label>City / Area<input name="city" maxlength="100"></label>
          <label>Furniture Interest<input name="interest" maxlength="500" placeholder="3-seater sofa, modular kitchen…"></label>
          <label>Estimated Budget (₹)<input name="budget" type="number" min="0"></label>
          <label>Priority<select name="priority"><option value="normal">Normal</option><option value="high">High</option><option value="low">Low</option></select></label>
          <label>Follow-up Date<input name="followUpDate" type="date"></label>
          <label class="wide">Initial Notes<textarea name="notes" maxlength="2000"></textarea></label>
        </div>`;
      $('#saveEditorBtn').textContent = 'Save lead';
    } else {
      $('#editorTitle').textContent = lead.reference || 'LEAD DETAIL';
      const phoneDigits = String(lead.customer?.phone || '').replace(/\D+/g, '');
      const waDigits = phoneDigits.length === 10 ? '91' + phoneDigits : phoneDigits;
      $('#editorFields').innerHTML = `
        <div class="editor-grid">
          <div class="wide">
            <strong style="font-size:18px">${esc(lead.customer?.name)}</strong>
            <div class="contact-strip">
              ${phoneDigits ? `<a class="btn-paper btn-sm" href="tel:${esc(phoneDigits)}">Call ${esc(lead.customer.phone)}</a>` : ''}
              ${waDigits.length >= 10 ? `<a class="btn-yellow btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waDigits)}">WhatsApp ↗</a>` : ''}
              ${lead.customer?.email ? `<a class="btn-paper btn-sm" href="mailto:${esc(lead.customer.email)}">${esc(lead.customer.email)}</a>` : ''}
            </div>
          </div>
          <div class="wide">
            <strong>Requirements</strong>
            <p class="hint" style="margin:4px 0 0">${esc(lead.requirements?.furniture || '—')} ${lead.requirements?.details ? '· ' + esc(lead.requirements.details) : ''}</p>
            ${Array.isArray(lead.images) && lead.images.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${lead.images.map((im) => `<a href="${esc(im.url)}" target="_blank" rel="noopener"><img src="${esc(im.url)}" alt="" style="width:84px;height:84px;object-fit:cover;border:1.5px solid #000"></a>`).join('')}</div>` : ''}
          </div>
          <label>Pipeline Status
            <select name="status">${LEAD_STATUSES.map((s) => `<option value="${s}" ${lead.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </label>
          <label>Priority
            <select name="priority" ${isSb ? 'disabled' : ''}>${['low', 'normal', 'high'].map((s) => `<option value="${s}" ${(lead.priority || 'normal') === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </label>
          <label>Budget (₹)
            <input name="budgetValue" type="number" min="0" value="${Number(lead.budgetValue || 0)}" ${isSb ? 'disabled' : ''}>
          </label>
          <label>Follow-up Date
            <input name="followUpDate" type="date" value="${esc(lead.followUpDate || '')}" ${isSb ? 'disabled' : ''}>
          </label>
          <label class="wide">Internal Notes
            <textarea name="notes" maxlength="3000">${esc(lead.notes || '')}</textarea>
          </label>
          ${!isSb ? `
            <label>Log Activity Type
              <select name="activityType"><option value="call">Call</option><option value="whatsapp">WhatsApp</option><option value="visit">Showroom Visit</option><option value="quote">Quote Sent</option><option value="note">Note</option></select>
            </label>
            <label>Add Timeline Entry (optional)
              <input name="activityNote" maxlength="600" placeholder="Example: Customer wants walnut finish">
            </label>
            <div class="wide">
              <strong style="font-size:13px;text-transform:uppercase">Activity Timeline</strong>
              <div class="activity-list">
                ${(lead.activity || []).map((a) => `<div class="activity-item"><b>${esc(a.type).toUpperCase()}:</b> ${esc(a.text)}<small>${esc(String(a.at || '').slice(0, 16).replace('T', ' '))}</small></div>`).join('') || '<small class="hint">No activity logged yet.</small>'}
              </div>
              <button type="button" class="btn-paper btn-sm btn-danger" style="margin-top:10px" data-del-lead="${esc(lead.id)}">Delete lead</button>
            </div>` : ''}
        </div>`;
      $('#saveEditorBtn').textContent = 'Update lead';
    }
    $('#editorError').textContent = '';
    editor.showModal();
  }

  function openNewOrderModal() {
    state.edit = { kind: 'orderNew' };
    $('#editorTitle').textContent = 'CREATE SHOWROOM ORDER';
    $('#editorFields').innerHTML = `
      <div class="editor-grid">
        <label>Customer Name *<input name="name" required maxlength="100"></label>
        <label>Phone *<input name="phone" required maxlength="24"></label>
        <label class="wide">Delivery Address<input name="address" maxlength="400"></label>
        <label class="wide">Select Product *
          <select name="productId">
            ${state.products.filter((p) => !p.quoteOnly && p.price != null && Number(p.price) > 0).map((p) => `<option value="${esc(p.id)}">${esc(p.title)} (${inr(p.price)})</option>`).join('')}
          </select>
        </label>
        <label>Quantity<input name="qty" type="number" min="1" max="50" value="1" required></label>
        <label>Payment Status
          <select name="paymentStatus">${PAYMENT_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}</select>
        </label>
        <label class="wide">Notes<textarea name="notes" maxlength="1000"></textarea></label>
      </div>`;
    $('#editorError').textContent = '';
    $('#saveEditorBtn').textContent = 'Create order';
    editor.showModal();
  }

  function openAssetPicker(targetInputId) {
    state.pickerTargetInput = targetInputId;
    $('#assetPickerGrid').innerHTML = state.assets.map((a) => `
      <button type="button" class="media-pick-btn" data-choose-asset="${esc(a.path)}">
        <img src="${esc(a.path)}" alt="${esc(a.name)}" loading="lazy">
        <span>${esc(a.name)}</span>
      </button>`).join('');
    $('#assetPickerDialog').showModal();
  }

  function printOrderSlip(o) {
    const w = window.open('', '_blank', 'width=760,height=800');
    if (!w) return toast('Allow popups to print order slip.', true);
    const total = o.subtotal ?? Math.round((o.amount || 0) / 100);
    w.document.write(`<!doctype html><html><head><title>${esc(o.id)}</title><style>body{font:14px Arial,sans-serif;padding:30px;color:#171512}h1{margin:0 0 6px}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #333;padding:8px;text-align:left}.tot{font-size:18px;font-weight:bold;text-align:right}</style></head><body><h1>MANGALAM FURNITURES — ORDER / QUOTE SLIP</h1><p><strong>Ref:</strong> ${esc(o.id)} &nbsp;|&nbsp; <strong>Date:</strong> ${esc(String(o.createdAt || '').slice(0, 10))} &nbsp;|&nbsp; <strong>Status:</strong> ${esc(o.status)}</p><p><strong>Customer:</strong> ${esc(o.customer?.name)} (${esc(o.customer?.phone)})<br><strong>Address:</strong> ${esc(o.customer?.address || '—')}</p><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${(o.items || []).map((i) => `<tr><td>${esc(i.title || i.name)}</td><td>${i.qty}</td><td>${inr(i.price)}</td><td>${inr((i.price || 0) * (i.qty || 1))}</td></tr>`).join('')}</tbody></table><p class="tot">Total (Sample est.): ${inr(total)}</p><p>${esc(o.notes || '')}</p><script>window.print()<\/script></body></html>`);
    w.document.close();
  }

  /* ---------- EVENTS ---------- */
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api('login', 'POST', { password: $('#loginPassword').value });
      state.csrf = res.csrf;
      $('#loginPassword').value = '';
      $('#loginView').hidden = true;
      $('#workspace').hidden = false;
      $('#logoutBtn').hidden = false;
      await refreshAll();
    } catch (err) {
      $('#loginError').textContent = err.message;
    }
  };

  $('#logoutBtn').onclick = async () => {
    try { await api('logout', 'POST'); } catch {}
    location.reload();
  };

  $$('.adm-tabs button').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
  $('#quickAddProduct').onclick = $('#newProductBtn').onclick = () => openProductModal(null);
  $('#quickAddLead').onclick = $('#newLeadBtn').onclick = () => openLeadModal(null);
  $('#bulkPriceBtn').onclick = openBulkPriceModal;
  $('#newOrderBtn').onclick = openNewOrderModal;
  $('#closeEditor').onclick = $('#cancelEditor').onclick = () => editor.close();
  $('#closeAssetPicker').onclick = () => $('#assetPickerDialog').close();

  ['productSearch', 'productCatFilter', 'productVisFilter'].forEach((id) => $('#' + id).addEventListener('input', renderProducts));
  ['leadSearch', 'leadStatusFilter', 'leadPriorityFilter'].forEach((id) => $('#' + id).addEventListener('input', renderLeads));
  ['orderSearch', 'orderStatusFilter'].forEach((id) => $('#' + id).addEventListener('input', renderOrders));
  $('#customerSearch').addEventListener('input', renderCustomers);

  $$('[data-crm-mode]').forEach((b) => b.addEventListener('click', () => {
    state.crmMode = b.dataset.crmMode;
    $$('[data-crm-mode]').forEach((x) => x.classList.toggle('is-active', x === b));
    renderLeads();
  }));

  $('#mediaUploadInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast('Uploading image…');
      await uploadImageFile(file);
      state.assets = await api('assets');
      renderMedia();
      toast('Image uploaded to assets/!');
    } catch (err) {
      toast(err.message, true);
    } finally {
      e.target.value = '';
    }
  });

  $('#editorFields').addEventListener('change', async (e) => {
    const slot = e.target.dataset?.slotUpload;
    if (slot === undefined) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast('Uploading photo…');
      const up = await uploadImageFile(file);
      $('#slotInput' + slot).value = up.path;
      $('#slotPrev' + slot).src = up.path;
      state.assets = await api('assets');
      renderMedia();
      toast('Photo attached!');
    } catch (err) {
      toast(err.message, true);
    } finally {
      e.target.value = '';
    }
  });

  $('#editorFields').addEventListener('input', (e) => {
    if (e.target.id?.startsWith('slotInput')) {
      const i = e.target.id.replace('slotInput', '');
      const prev = $('#slotPrev' + i);
      if (prev && e.target.value.trim()) prev.src = e.target.value.trim();
    }
  });

  document.addEventListener('click', async (e) => {
    const jump = e.target.closest('[data-jump-view]');
    if (jump) return switchView(jump.dataset.jumpView);

    const pickBtn = e.target.closest('[data-pick-asset]');
    if (pickBtn) return openAssetPicker(pickBtn.dataset.pickAsset);

    const chooseBtn = e.target.closest('[data-choose-asset]');
    if (chooseBtn && state.pickerTargetInput) {
      const inp = $('#' + state.pickerTargetInput);
      if (inp) {
        inp.value = chooseBtn.dataset.chooseAsset;
        const idx = state.pickerTargetInput.replace('slotInput', '');
        if ($('#slotPrev' + idx)) $('#slotPrev' + idx).src = chooseBtn.dataset.chooseAsset;
      }
      $('#assetPickerDialog').close();
      return;
    }

    const copyBtn = e.target.closest('[data-copy-path]');
    if (copyBtn) {
      navigator.clipboard?.writeText(copyBtn.dataset.copyPath).catch(() => {});
      return toast('Copied: ' + copyBtn.dataset.copyPath);
    }

    const savePrice = e.target.closest('[data-save-price]');
    if (savePrice) {
      const id = savePrice.dataset.savePrice;
      const inp = document.querySelector(`[data-price-input="${CSS.escape(id)}"]`);
      try {
        await api('products/bulk', 'PATCH', { action: 'inlinePrice', id, price: Number(inp.value) });
        toast('Price updated live!');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }

    const visBtn = e.target.closest('[data-toggle-vis]');
    if (visBtn) {
      const p = state.products.find((x) => x.id === visBtn.dataset.toggleVis);
      if (!p) return;
      try {
        await api('products/bulk', 'PATCH', { action: 'toggleVisible', id: p.id, visible: p.visible === false });
        toast(p.visible === false ? 'Product is now visible!' : 'Product hidden from store.');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }

    const editProd = e.target.closest('[data-edit-product]');
    if (editProd) return openProductModal(state.products.find((x) => x.id === editProd.dataset.editProduct));

    const dupProd = e.target.closest('[data-dup-product]');
    if (dupProd) {
      const src = state.products.find((x) => x.id === dupProd.dataset.dupProduct);
      if (!src) return;
      try {
        await api('products', 'POST', { product: { ...src, title: src.title + ' (Copy)' } });
        toast('Product duplicated!');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }

    const delProd = e.target.closest('[data-del-product]');
    if (delProd) {
      const p = state.products.find((x) => x.id === delProd.dataset.delProduct);
      if (!p || !confirm(`Delete "${p.title}" from the store catalogue?`)) return;
      try {
        await api('products', 'DELETE', { id: p.id });
        toast('Product deleted.');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }

    const openLeadBtn = e.target.closest('[data-open-lead]');
    if (openLeadBtn) return openLeadModal(state.leads.find((x) => x.id === openLeadBtn.dataset.openLead));

    const delLeadBtn = e.target.closest('[data-del-lead]');
    if (delLeadBtn) {
      if (!confirm('Delete this CRM lead?')) return;
      try {
        await api('lead', 'DELETE', { id: delLeadBtn.dataset.delLead });
        editor.close();
        toast('Lead deleted.');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }

    const printBtn = e.target.closest('[data-print-order]');
    if (printBtn) {
      const o = state.orders.find((x) => x.id === printBtn.dataset.printOrder);
      if (o) printOrderSlip(o);
    }
  });

  document.addEventListener('change', async (e) => {
    const ordSt = e.target.dataset?.orderStatus;
    if (ordSt) {
      try {
        await api('orders', 'PATCH', { id: ordSt, status: e.target.value });
        toast('Order status updated!');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
      return;
    }
    const ordPay = e.target.dataset?.orderPay;
    if (ordPay) {
      try {
        await api('orders', 'PATCH', { id: ordPay, paymentStatus: e.target.value });
        toast('Payment status updated!');
        await refreshAll();
      } catch (err) {
        toast(err.message, true);
      }
    }
  });

  $('#editorForm').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    try {
      if (state.edit.kind === 'product') {
        const images = [0, 1, 2, 3, 4].map((i) => String(data['img' + i] || '').trim()).filter(Boolean);
        const product = {
          title: data.title,
          categoryId: data.categoryId,
          price: String(data.price || '').trim() === '' ? null : Number(data.price),
          quoteOnly: String(data.price || '').trim() === '',
          stockStatus: data.stockStatus,
          note: data.note,
          material: data.material,
          finish: data.finish,
          dimensions: data.dimensions,
          description: data.description,
          photo: images[0] || '',
          images,
          visible: form.elements.visible.checked,
          featured: form.elements.featured.checked,
          isCutout: form.elements.isCutout.checked,
        };
        await api('products', state.edit.id ? 'PUT' : 'POST', { id: state.edit.id, product });
        toast(state.edit.id ? 'Product saved & live!' : 'New product added!');
      } else if (state.edit.kind === 'bulkPrice') {
        const res = await api('products/bulk', 'PATCH', {
          action: 'percentPrice',
          categoryId: data.categoryId,
          percent: Number(data.percent),
          roundTo: Number(data.roundTo),
        });
        toast(`Updated prices on ${res.updated} products!`);
      } else if (state.edit.kind === 'leadNew') {
        await api('leads', 'POST', data);
        toast('Lead added to CRM!');
      } else if (state.edit.kind === 'leadEdit') {
        await api('lead', 'PATCH', {
          id: state.edit.id,
          source: state.edit.source,
          status: data.status,
          priority: data.priority,
          budgetValue: data.budgetValue,
          followUpDate: data.followUpDate,
          notes: data.notes,
          activityType: data.activityType,
          activityNote: data.activityNote,
        });
        toast('Lead updated!');
      } else if (state.edit.kind === 'orderNew') {
        await api('orders', 'POST', {
          name: data.name,
          phone: data.phone,
          address: data.address,
          paymentStatus: data.paymentStatus,
          notes: data.notes,
          items: [{ id: data.productId, qty: Number(data.qty || 1) }],
        });
        toast('Showroom order created!');
      }
      editor.close();
      await refreshAll();
    } catch (err) {
      $('#editorError').textContent = err.message;
    }
  };

  $('#settingsForm').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await api('settings', 'PUT', data);
      state.settings = res.settings;
      $('#settingsStatus').textContent = 'Settings saved live!';
      toast('Store settings saved!');
      setTimeout(() => { $('#settingsStatus').textContent = ''; }, 3000);
    } catch (err) {
      toast(err.message, true);
    }
  };

  // Auto-restore session
  api('session')
    .then(async (res) => {
      state.csrf = res.csrf;
      $('#loginView').hidden = true;
      $('#workspace').hidden = false;
      $('#logoutBtn').hidden = false;
      await refreshAll();
    })
    .catch(() => {});
})();
