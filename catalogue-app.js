'use strict';
(() => {
  const categories = window.MANGALAM_CATEGORIES;
  const products = window.MANGALAM_PRODUCTS;
  const config = window.MANGALAM_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const drawings = {
    kitchen: '<path d="M15 75h90V35H15zm0-24h90M43 35v40m30-40v40M20 25h33V8H20zm48 0h30V8H68zM25 43h7m19 0h8m22 0h8M20 75v6m80-6v6"/>',
    wardrobes: '<path d="M24 8h72v75H24zm24 0v75m24-75v75M41 40v12m14-12v12m24-12v12M29 83v5m62-5v5"/>',
    interiors: '<path d="M10 84h100M15 84V10h90v74M25 20h25v40H25zm40-2v62m12-62v62m12-62v62M20 70h35v14M31 31h13m-13 9h13"/>',
    default: '<path d="M20 65V40q0-8 8-8h64q8 0 8 8v25M12 54q0-8 8-8t8 8v5h64v-5q0-8 8-8t8 8v22H12zm8 22v8m80-8v8M60 32v27"/>'
  };
  const icon = category => `<svg viewBox="0 0 120 100" aria-hidden="true">${drawings[category] || drawings.default}</svg>`;
  const menu = $('.menu');
  menu.addEventListener('click', () => {
    const open = $('#mainNav').classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $('#mainNav').addEventListener('click', e => { if (e.target.closest('a,button')) { $('#mainNav').classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open navigation'); } });
  document.addEventListener('keydown', e => {if(e.key === 'Escape'){ $('#mainNav').classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open navigation'); }});
  const dialog = $('#quoteDialog');
  let quoteTrigger;
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-quote]');
    if (!button) return;
    quoteTrigger = button;
    $('#quoteProduct').value = button.dataset.quote;
    $('#quoteStatus').textContent = '';
    dialog.showModal();
  });
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => quoteTrigger?.focus());
  const quoteText = () => {
    const data = new FormData($('#quoteForm'));
    return ['MANGALAM FURNITURE, SHAMLI — QUOTE REQUEST', '', ...[['Product / project','product'],['Name','customer'],['Requirements','requirements'],['Budget','budget']].map(([label,key]) => `${label}: ${data.get(key) || 'Not specified'}`), '', 'Please confirm actual photos, dimensions, material, finish, colours, customisation, price, delivery and installation. This is an enquiry, not an order.'].join('\n');
  };
  $('#quoteForm').addEventListener('submit', e => {
    e.preventDefault();
    const url = URL.createObjectURL(new Blob([quoteText()], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a'); link.href = url; link.download = 'Mangalam-quote-request.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#quoteStatus').textContent = 'Your download is ready. Share the file with your showroom representative; nothing has been sent automatically.';
  });
  if (/^[1-9]\d{9,14}$/.test(config.whatsappNumber || '')) {
    $('#whatsappQuote').hidden = false;
    $('#quoteHelp').textContent = 'Download your request, or open WhatsApp to review and send it to the showroom. This does not place an order.';
    $('#whatsappQuote').onclick = () => {if($('#quoteForm').reportValidity()) window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(quoteText())}`, '_blank', 'noopener,noreferrer');};
  }
  if ($('#businessDetails') && (config.address || config.hours)) $('#businessDetails').textContent = [config.address, config.hours].filter(Boolean).join(' · ');
  if ($('#products')) {
    const card = c => `<a class="category-card" href="index.html?category=${c.id}#collection" data-category="${c.id}"><div class="category-visual">${c.image ? `<img src="${c.image}" alt="${escape(c.name)} style inspiration" loading="lazy"><span class="caption">Style inspiration</span>` : icon(c.id)}</div><div class="category-text"><h3>${escape(c.name)}</h3><span>${products.filter(p => p.categoryId === c.id).length} product types</span><b aria-hidden="true">↗</b></div></a>`;
    $('#mainCategories').innerHTML = categories.slice(0,8).map(card).join('');
    $('#extraCategories').innerHTML = categories.slice(8).map(card).join('');
    $('#category').insertAdjacentHTML('beforeend', categories.map(c => `<option value="${c.id}">${escape(c.name)}</option>`).join(''));
    let limit = 12;
    const initial = new URLSearchParams(location.search).get('category');
    if (categories.some(c => c.id === initial)) $('#category').value = initial;
    function render() {
      const query = $('#search').value.trim().toLocaleLowerCase();
      const category = $('#category').value;
      const matches = products.filter(p => (category === 'all' || p.categoryId === category) && `${p.name} ${p.category}`.toLocaleLowerCase().includes(query));
      const visible = matches.slice(0,limit);
      $('#resultCount').textContent = `Showing ${visible.length} of ${matches.length} product types${category === 'all' ? '' : ' · '+categories.find(c=>c.id===category).name}`;
      $('#products').innerHTML = visible.length ? visible.map(p => `<article class="product-card"><p class="eyebrow">${escape(p.category)}</p><h3>${escape(p.name)}</h3><p>Price & specifications on request</p><a href="product.html?id=${p.id}" aria-label="View details for ${escape(p.name)}">View details & enquire <span aria-hidden="true">↗</span></a></article>`).join('') : '<div class="empty"><h3>No matching products</h3><p>Try a different search or reset the filters to browse every category.</p></div>';
      $('#showMore').hidden = matches.length <= limit;
      $('#showMore').textContent = `Show ${Math.min(12,matches.length-limit)} more products ↓`;
    }
    function syncCategory() { const url = new URL(location.href); if($('#category').value === 'all') url.searchParams.delete('category'); else url.searchParams.set('category',$('#category').value); history.replaceState(null,'',url); }
    $('#search').addEventListener('input', () => {limit=12;render();});
    $('#category').addEventListener('change', () => {limit=12;syncCategory();render();});
    $('#clearFilters').onclick = () => {$('#search').value='';$('#category').value='all';limit=12;syncCategory();render();};
    $('#showMore').onclick = () => {const previous=limit;limit+=12;render();$('#products').children[previous]?.querySelector('a')?.focus({preventScroll:true});};
    document.querySelectorAll('[data-category]').forEach(link => link.addEventListener('click', e => {e.preventDefault();$('#category').value=link.dataset.category;$('#search').value='';limit=12;syncCategory();render();$('#collection').scrollIntoView();$('#search').focus({preventScroll:true});}));
    render();
  }
  if ($('#productDetail')) {
    const p = products.find(p => p.id === new URLSearchParams(location.search).get('id'));
    if (!p) {$('#productDetail').innerHTML='<section class="section"><h1>Product not found</h1><p>This product link may belong to the previous catalogue.</p><a class="button" href="index.html#collection">Browse the new catalogue →</a></section>';return;}
    document.title = `${p.name} | Mangalam Furniture, Shamli`;
    $('#crumb').textContent=p.name;
    const specs = [['Dimensions (L × W × H)',p.dimensions || 'Confirm for your selected design'],['Material',p.material || 'To be confirmed in your quote'],['Finish',p.finish || 'To be confirmed in your quote'],['Available colours',p.colours.length ? p.colours.join(', ') : 'Ask for current samples'],['Customisation',p.customisation || 'Discuss size and finish options'],['Price',p.price == null ? 'Get a quote' : '₹'+Number(p.price).toLocaleString('en-IN')]];
    $('#productDetail').innerHTML=`<div class="detail-layout"><div class="detail-visual">${p.images.length ? `<img class="detail-photo" id="detailPhoto" src="${escape(p.images[0])}" alt="${escape(p.name)}"><div class="gallery-thumbs">${p.images.map((src,i)=>`<button data-photo="${i}" aria-label="View product image ${i+1}"><img src="${escape(src)}" alt=""></button>`).join('')}</div>` : `${icon(p.categoryId)}<h3>${escape(p.category)}</h3><p>Actual product photos will be shared with your quote.</p><span class="muted">Category illustration · Not a product photograph</span>`}</div><div><p class="eyebrow">${escape(p.category)}</p><h1>${escape(p.name)}</h1><p>${escape(p.description)}</p><dl class="specs">${specs.map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><button class="button" data-quote="${escape(p.name)}">Get a quote ↗</button><div class="checklist"><h2>Before you order</h2><ul><li>Confirm dimensions and delivery access.</li><li>Review actual photos and material samples.</li><li>Approve price, lead time and installation details.</li></ul></div><a href="index.html?category=${p.categoryId}#collection">← More in ${escape(p.category)}</a></div></div>`;
    document.querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>{$('#detailPhoto').src=p.images[Number(button.dataset.photo)];});
  }
})();
