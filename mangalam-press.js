'use strict';
(() => {
  const categories = window.MANGALAM_CATEGORIES || [];
  const products = window.MANGALAM_PRODUCTS || [];
  const config = window.MANGALAM_CONFIG || {};
  const $ = (sel) => document.querySelector(sel);
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Category Blueprint Line Illustrations ---------- */
  const drawings = {
    living: '<path d="M18 66V42q0-9 9-9h66q9 0 9 9v24M10 55q0-8 8-8t8 8v5h68v-5q0-8 8-8t8 8v23H10zM18 78v10M102 78v10M60 33v27"/><circle cx="42" cy="48" r="2"/><circle cx="78" cy="48" r="2"/>',
    bedroom: '<path d="M14 78V48h92v30M18 48V28q0-8 8-8h68q8 0 8 8v20M26 48V34h28v14M66 48V34h28v14M14 62h92M18 78v10M102 78v10"/>',
    kitchen: '<path d="M14 78h92V38H14zM14 54h92M44 38v40M76 38v40M18 28h32V10H18zM66 28h36V10H66zM26 46h8M54 46h10M86 46h10M18 78v7M102 78v7"/>',
    wardrobes: '<path d="M24 8h72v76H24zM48 8v76M72 8v76M40 42v12M56 42v12M80 42v12M30 84v6M90 84v6"/>',
    dining: '<path d="M18 44h84v9H18zM28 53v31M92 53v31M14 34h16v36M106 34H90v36M14 70h16M90 70h16M14 70v14M106 70v14"/>',
    office: '<path d="M16 42h88v8H16zM24 50v34M96 50v34M64 50h26v24H64zM64 62h26M34 42V22h32v20M44 42h12"/>',
    seating: '<path d="M36 62V30q0-14 24-14t24 14v32M26 52q0-7 8-7t8 7v10h36V52q0-7 8-7t8 7v20H26zM36 72l-4 18M84 72l4 18"/>',
    interiors: '<path d="M12 86h96M18 86V12h84v74M28 24h24v38H28zM66 22v64M78 22v64M90 22v64M22 72h36v14M34 36h12M34 44h12"/>',
    kids: '<path d="M20 84V16h12v68M88 84V16h12v68M32 34h56M32 62h56M32 42h56M32 70h56M74 34v50M82 34v50"/>',
    outdoor: '<path d="M60 12v68M20 34q40-26 80 0zM26 68h68M34 68v18M86 68v18M16 58h20M84 58h20"/>',
    bedding: '<path d="M14 48q12-12 46-12t46 12v24H14zM14 58h92M28 48q12-8 24 0M68 48q12-8 24 0M20 72v10M100 72v10"/>',
    decor: '<rect x="34" y="14" width="52" height="68" rx="26"/><path d="M46 28l18 18M44 42l26 26M22 88h76"/>',
    commercial: '<path d="M14 56h92v10H14zM24 66v18M96 66v18M34 34h52M60 34v22M26 56l-8-14M94 56l8-14M44 84h32"/>',
    default: '<path d="M20 65V40q0-8 8-8h64q8 0 8 8v25M12 54q0-8 8-8t8 8v5h64v-5q0-8 8-8t8 8v22H12zm8 22v8m80-8v8M60 32v27"/>',
  };
  const tones = ['tone-yellow', 'tone-cyan', 'tone-coral', 'tone-paper'];
  const catIcon = (id) => `<svg viewBox="0 0 120 96" aria-hidden="true">${drawings[id] || drawings.default}</svg>`;

  /* ---------- Mobile Menu ---------- */
  const menuBtn = $('#menuBtn');
  const mainNav = $('#mainNav');
  if (menuBtn && mainNav) {
    const closeMenu = () => {
      mainNav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open navigation');
    };
    menuBtn.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    mainNav.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------- Sofa Scroll-Progress Meter ---------- */
  const fillRect = $('#sofaProgressFill');
  const pctLabel = $('#sofaProgressPct');
  if (fillRect && pctLabel) {
    let tick = false;
    const updateGauge = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.round(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
      fillRect.setAttribute('width', String((pct / 100) * 110));
      pctLabel.textContent = `${pct}%`;
      tick = false;
    };
    window.addEventListener('scroll', () => {
      if (!tick) {
        tick = true;
        requestAnimationFrame(updateGauge);
      }
    }, { passive: true });
    window.addEventListener('resize', updateGauge);
    updateGauge();
  }

  /* ---------- Hero Interactive Lamp Switch ---------- */
  const lampBtn = $('#lampToggleBtn');
  const heroSection = $('.comic-hero');
  if (lampBtn && heroSection) {
    lampBtn.addEventListener('click', () => {
      const on = lampBtn.getAttribute('aria-pressed') !== 'true';
      lampBtn.setAttribute('aria-pressed', String(on));
      heroSection.classList.toggle('lamp-on', on);
      lampBtn.textContent = on ? '✦ Lamp ON · Click to dim' : '○ Turn lamp ON';
    });
  }

  /* ---------- ONE Interactive Workshop Workbench ---------- */
  const finishes = {
    forest: {
      name: 'Forest Velvet',
      wood: 'Natural Teak',
      note: 'Deep emerald velvet tone paired with warm teak joinery. Popular for living rooms that anchor neutral walls.',
      image: 'assets/workshop-forest.jpg',
      chip: '#1f4a36',
    },
    mustard: {
      name: 'Mustard Ochre',
      wood: 'Natural Teak',
      note: 'Warm marigold velvet finish bringing bright editorial energy to compact lounges and reading corners.',
      image: 'assets/workshop-mustard.jpg',
      chip: '#c99312',
    },
    cobalt: {
      name: 'Cobalt Blue',
      wood: 'Natural Teak',
      note: 'Crisp studio cobalt upholstery for bold contrast against ivory plaster walls and brass lighting.',
      image: 'assets/workshop-cobalt.jpg',
      chip: '#2158c4',
    },
    terracotta: {
      name: 'Terracotta Coral',
      wood: 'Natural Teak',
      note: 'Earthy baked-clay upholstery inspired by Indian craft tones, suited for warm timber interiors.',
      image: 'assets/workshop-terracotta.jpg',
      chip: '#b9412e',
    },
  };

  const wbImg = $('#workshopImage');
  const wbName = $('#workshopName');
  const wbNote = $('#workshopNote');
  const wbUpholstery = $('#workshopUpholstery');
  const wbModeLabel = $('#workshopModeLabel');
  if (wbImg && wbName) {
    let currentFinish = 'forest';
    let showRaw = false;

    const renderWorkbench = () => {
      const f = finishes[currentFinish];
      wbImg.src = showRaw ? 'assets/workshop-raw.jpg' : f.image;
      wbImg.alt = showRaw
        ? 'Illustrative bare wooden sofa frame ready for upholstery'
        : `Illustrative sofa preview in ${f.name} upholstery`;
      wbName.textContent = showRaw ? 'Raw Timber Frame' : f.name;
      wbNote.textContent = showRaw
        ? 'Seasoned joinery frame before cushioning and upholstery. Confirm actual wood grade in your written quote.'
        : f.note;
      if (wbUpholstery) wbUpholstery.textContent = showRaw ? 'Unupholstered frame' : f.name;
      if (wbModeLabel) wbModeLabel.textContent = showRaw ? 'RAW FRAME STAGE' : 'ILLUSTRATIVE PREVIEW';

      document.querySelectorAll('[data-finish]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.finish === currentFinish && !showRaw));
      });
      document.querySelectorAll('[data-wb-mode]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String((btn.dataset.wbMode === 'raw') === showRaw));
      });
    };

    document.querySelectorAll('[data-finish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFinish = btn.dataset.finish;
        showRaw = false;
        renderWorkbench();
      });
    });

    document.querySelectorAll('[data-wb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showRaw = btn.dataset.wbMode === 'raw';
        renderWorkbench();
      });
    });
  }

  /* ---------- Quote Dialog & Download + Conditional WhatsApp ---------- */
  const quoteDialog = $('#quoteDialog');
  let quoteTrigger = null;
  if (quoteDialog) {
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-quote]');
      if (!trigger) return;
      quoteTrigger = trigger;
      $('#quoteProduct').value = trigger.dataset.quote || 'Your furniture project';
      $('#quoteStatus').textContent = '';
      quoteDialog.showModal();
    });
    quoteDialog.querySelector('.dialog-close')?.addEventListener('click', () => quoteDialog.close());
    quoteDialog.addEventListener('click', (e) => {
      if (e.target === quoteDialog) quoteDialog.close();
    });
    quoteDialog.addEventListener('close', () => quoteTrigger?.focus());

    const quoteText = () => {
      const data = new FormData($('#quoteForm'));
      return [
        'MANGALAM FURNITURE, SHAMLI — QUOTE REQUEST',
        '',
        ...[
          ['Product / project', 'product'],
          ['Name', 'customer'],
          ['Requirements', 'requirements'],
          ['Budget', 'budget'],
        ].map(([label, key]) => `${label}: ${data.get(key) || 'Not specified'}`),
        '',
        'Please confirm actual photos, dimensions, material, finish, colours, customisation, price, delivery and installation. This is an enquiry, not an order.',
      ].join('\n');
    };

    $('#quoteForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = URL.createObjectURL(new Blob([quoteText()], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Mangalam-quote-request.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#quoteStatus').textContent = 'Your quote request file downloaded. Share it with the showroom; nothing was sent automatically.';
    });

    if (/^[1-9]\d{9,14}$/.test(config.whatsappNumber || '')) {
      const waBtn = $('#whatsappQuote');
      if (waBtn) {
        waBtn.hidden = false;
        $('#quoteHelp').textContent = 'Download your request, or open WhatsApp to review and send it to the showroom.';
        waBtn.onclick = () => {
          if ($('#quoteForm').reportValidity()) {
            window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(quoteText())}`, '_blank', 'noopener,noreferrer');
          }
        };
      }
    }
  }

  /* Business Details (verified config only) */
  if ($('#businessDetails') && (config.address || config.hours)) {
    $('#businessDetails').textContent = [config.address, config.hours].filter(Boolean).join(' · ');
  }

  /* ---------- Visual Furniture Catalogue (ALL 13 categories × 4 images, 83 entries) ---------- */
  const productGrid = $('#products');
  if (productGrid && categories.length && products.length) {
    const lookbook = $('#categoryLookbook');
    const strip = $('#categoryStrip');
    const inspoStrip = $('#catInspirationStrip');
    const select = $('#category');
    const search = $('#search');
    const countEl = $('#resultCount');
    const showMore = $('#showMore');
    const clearBtn = $('#clearFilters');

    const countByCat = (id) => products.filter((p) => p.categoryId === id).length;
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
    const getCatImages = (id) => {
      const c = catMap[id];
      if (!c) return [];
      if (Array.isArray(c.images) && c.images.length) return c.images;
      return c.image ? [c.image] : [];
    };
    const catOrderIndex = {};
    products.forEach((p) => {
      catOrderIndex[p.id] = catOrderIndex[p.categoryId] ?? 0;
      catOrderIndex[p.categoryId] = (catOrderIndex[p.categoryId] ?? 0) + 1;
    });

    if (lookbook) {
      const cardsHtml = categories.map((c, idx) => {
        const imgs = getCatImages(c.id).slice(0, 4);
        const count = countByCat(c.id);
        const isLast = idx === categories.length - 1;
        const mosaic = imgs.length
          ? `<div class="lb-mosaic ${isLast ? 'lb-mosaic--strip' : ''}">${imgs.map((src, i) => `<img src="${esc(src)}" alt="${esc(c.name)} style inspiration ${i + 1}" loading="lazy" width="320" height="240">`).join('')}</div>`
          : `<div class="lb-mosaic lb-mosaic--empty">${catIcon(c.id)}</div>`;
        return `<button type="button" class="lookbook-card ${isLast ? 'lookbook-card--wide' : ''}" data-cat-pill="${esc(c.id)}" aria-label="Filter ${esc(c.name)} (${count} product types)">
          <div class="lb-media">
            ${mosaic}
            <span class="lb-count">${count} types · ${imgs.length} views</span>
            <span class="lb-badge">Style inspiration</span>
          </div>
          <div class="lb-body">
            <h3>${esc(c.name.replace(/ Furniture| Solutions/g, ''))}</h3>
            <p>${esc(c.description || '')}</p>
            <span class="lb-cta">Explore category →</span>
          </div>
        </button>`;
      }).join('');
      const allTile = `<button type="button" class="lookbook-card lookbook-card--index" data-cat-pill="all" aria-label="View all ${products.length} product types across 13 categories">
        <span class="lb-index-kicker">Full directory</span>
        <h3>All ${products.length} Product Types</h3>
        <p>Browse all 13 categories side by side with search, filters and quick quote requests.</p>
        <span class="lb-cta">Show full catalogue →</span>
      </button>`;
      lookbook.innerHTML = cardsHtml + allTile;
    }

    if (strip) {
      strip.innerHTML =
        `<button type="button" class="cat-pill is-active" data-cat-pill="all">All <span>${products.length}</span></button>` +
        categories.map((c) => `<button type="button" class="cat-pill" data-cat-pill="${esc(c.id)}">${esc(c.name.replace(/ Furniture| Solutions/g, ''))} <span>${countByCat(c.id)}</span></button>`).join('');
    }

    if (select) {
      select.insertAdjacentHTML('beforeend', categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''));
    }

    let limit = 12;
    const initialCat = new URLSearchParams(location.search).get('category');
    if (categories.some((c) => c.id === initialCat) && select) {
      select.value = initialCat;
    }

    const syncUrl = () => {
      const url = new URL(location.href);
      if (select.value === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', select.value);
      history.replaceState(null, '', url);
    };

    const syncPills = () => {
      document.querySelectorAll('[data-cat-pill]').forEach((btn) => {
        const active = btn.dataset.catPill === select.value;
        btn.classList.toggle('is-active', active);
        if (btn.classList.contains('lookbook-card') || btn.classList.contains('cat-pill')) {
          btn.setAttribute('aria-pressed', String(active));
        }
      });
    };

    const renderInspirationBanner = (catObj) => {
      if (!inspoStrip) return;
      if (!catObj) {
        inspoStrip.hidden = true;
        inspoStrip.innerHTML = '';
        return;
      }
      const imgs = getCatImages(catObj.id).slice(0, 4);
      if (!imgs.length) {
        inspoStrip.hidden = true;
        return;
      }
      inspoStrip.hidden = false;
      inspoStrip.innerHTML = `
        <div class="inspo-head">
          <div>
            <strong>${esc(catObj.name)} — 4 style views</strong>
            <span>Style inspiration only · Confirm actual design, finish &amp; dimensions in your written quote</span>
          </div>
          <button type="button" class="btn-paper inspo-reset" data-cat-pill="all">View all categories</button>
        </div>
        <div class="inspo-grid">
          ${imgs.map((src, i) => `<figure class="inspo-item"><img src="${esc(src)}" alt="${esc(catObj.name)} style inspiration view ${i + 1}" loading="lazy" width="640" height="480"><figcaption>View 0${i + 1}</figcaption></figure>`).join('')}
        </div>`;
    };

    const render = () => {
      const q = (search?.value || '').trim().toLocaleLowerCase();
      const cat = select?.value || 'all';
      const matches = products.filter(
        (p) => (cat === 'all' || p.categoryId === cat) && `${p.name} ${p.category} ${p.description || ''}`.toLocaleLowerCase().includes(q)
      );
      const visible = matches.slice(0, limit);
      const catObj = categories.find((c) => c.id === cat);
      countEl.textContent = `Showing ${visible.length} of ${matches.length} product types${catObj ? ' · ' + catObj.name : ''}`;
      renderInspirationBanner(catObj);

      productGrid.innerHTML = visible.length
        ? visible
            .map((p, idx) => {
              const tone = tones[idx % tones.length];
              const hasRealPhoto = Array.isArray(p.images) && p.images.length > 0;
              const catImgs = getCatImages(p.categoryId);
              const fallbackImg = catImgs.length ? catImgs[(catOrderIndex[p.id] || 0) % catImgs.length] : '';
              const visual = hasRealPhoto
                ? `<img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy" width="640" height="480">`
                : fallbackImg
                  ? `<img src="${esc(fallbackImg)}" alt="${esc(p.name)} — ${esc(p.category)} style inspiration" loading="lazy" width="640" height="480"><span class="tile-illus-note">Style inspiration</span>`
                  : `${catIcon(p.categoryId)}<span class="tile-illus-note">Category illustration · Not a product photo</span>`;
              return `<article class="product-tile">
                <div class="tile-visual ${hasRealPhoto || fallbackImg ? 'has-photo' : tone}">
                  <span class="tile-cat-tag">${esc(p.category.replace(/ Furniture| Solutions/g, ''))}</span>
                  ${visual}
                </div>
                <div class="tile-body">
                  <h3>${esc(p.name)}</h3>
                  <p class="tile-meta">Price &amp; specs confirmed in quote</p>
                  <div class="tile-actions">
                    <a class="tile-link" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="View details for ${esc(p.name)}">View details ↗</a>
                    <button type="button" class="tile-quote-btn" data-quote="${esc(p.name)}" aria-label="Get a quote for ${esc(p.name)}">Quote</button>
                  </div>
                </div>
              </article>`;
            })
            .join('')
        : '<div class="empty-state"><h3>No matching product types</h3><p>Try a simpler keyword like sofa, kitchen, bed, or reset filters to browse all 83 entries.</p></div>';

      if (showMore) {
        showMore.hidden = matches.length <= limit;
        showMore.textContent = `Show ${Math.min(12, matches.length - limit)} more products ↓`;
      }
      syncPills();
    };

    search?.addEventListener('input', () => { limit = 12; render(); });
    select?.addEventListener('change', () => { limit = 12; syncUrl(); render(); });
    clearBtn?.addEventListener('click', () => {
      if (search) search.value = '';
      if (select) select.value = 'all';
      limit = 12;
      syncUrl();
      render();
    });
    showMore?.addEventListener('click', () => {
      const prev = limit;
      limit += 12;
      render();
      productGrid.children[prev]?.querySelector('a')?.focus({ preventScroll: true });
    });

    document.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-cat-pill]');
      if (pill && select) {
        select.value = pill.dataset.catPill;
        if (search) search.value = '';
        limit = 12;
        syncUrl();
        render();
        $('#collection')?.scrollIntoView({ behavior: 'smooth' });
      }
      const jump = e.target.closest('[data-jump-cat]');
      if (jump && select) {
        e.preventDefault();
        select.value = jump.dataset.jumpCat;
        if (search) search.value = '';
        limit = 12;
        syncUrl();
        render();
        $('#collection')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    render();
  }

  /* ---------- Product Detail Page ---------- */
  const detailHost = $('#productDetail');
  if (detailHost && products.length) {
    const id = new URLSearchParams(location.search).get('id');
    const p = products.find((x) => x.id === id);
    if (!p) {
      detailHost.innerHTML = `<section class="manifest-board" style="margin-bottom:50px"><h1>Product not found</h1><p>This product link may belong to the previous catalogue.</p><a class="btn-yellow" href="index.html#collection">Browse the catalogue →</a></section>`;
      return;
    }
    document.title = `${p.name} | Mangalam Furniture, Shamli`;
    if ($('#crumb')) $('#crumb').textContent = p.name;

    const specs = [
      ['Dimensions (L × W × H)', p.dimensions || 'Confirm for your selected design'],
      ['Material', p.material || 'To be confirmed in your quote'],
      ['Finish', p.finish || 'To be confirmed in your quote'],
      ['Available colours', Array.isArray(p.colours) && p.colours.length ? p.colours.join(', ') : 'Ask for current samples'],
      ['Customisation', p.customisation || 'Discuss size and finish options'],
      ['Price', p.price == null ? 'Get a quote' : '₹' + Number(p.price).toLocaleString('en-IN')],
    ];

    const catObj = categories.find((c) => c.id === p.categoryId);
    const hasOwnPhotos = Array.isArray(p.images) && p.images.length > 0;
    const catImgs = catObj && Array.isArray(catObj.images) ? catObj.images : catObj?.image ? [catObj.image] : [];
    const gallery = hasOwnPhotos ? p.images : catImgs;
    const isInspo = !hasOwnPhotos && gallery.length > 0;

    const visual = gallery.length
      ? `<div class="detail-photo-frame">
           <img class="detail-photo" id="detailPhoto" src="${esc(gallery[0])}" alt="${esc(p.name)}${isInspo ? ' — ' + esc(p.category) + ' style inspiration view 1' : ''}" width="640" height="480">
           ${isInspo ? '<span class="detail-inspo-pill">Category style inspiration</span>' : ''}
         </div>
         <div class="gallery-thumbs" role="group" aria-label="Gallery thumbnails">${gallery.map((src, i) => `<button type="button" data-photo="${i}" aria-pressed="${i === 0}" aria-label="View image ${i + 1} of ${gallery.length}"><img src="${esc(src)}" alt="" width="160" height="120"></button>`).join('')}</div>
         <p class="detail-gallery-note">${isInspo ? 'Category style inspiration · Not an actual product photo. Actual photos and samples will be shared with your written quote.' : 'Confirm finish, fabric and sizing in your written quote.'}</p>`
      : `${catIcon(p.categoryId)}
         <h3 class="cond" style="font-size:24px;margin:0 0 6px">${esc(p.category)}</h3>
         <p style="margin:0 0 6px;max-width:34ch">Actual product photos will be shared with your written quote.</p>
         <span style="font-size:12px;color:#5d5649;font-weight:700">Category illustration · Not a product photograph</span>`;

    detailHost.innerHTML = `<div class="detail-layout">
      <div class="detail-visual">${visual}</div>
      <div class="detail-info">
        <p class="eyebrow">${esc(p.category)}</p>
        <h1>${esc(p.name)}</h1>
        <p style="font-size:15.5px;color:#3f3a31">${esc(p.description)}</p>
        <dl class="specs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div style="display:flex;flex-wrap:wrap;gap:12px">
          <button type="button" class="btn-riveted" data-quote="${esc(p.name)}"><span class="dot"></span>Get a quote ↗</button>
          <a class="btn-paper" href="customise.html">Make it custom ↗</a>
        </div>
        <div class="checklist">
          <h2>Before you order</h2>
          <ul>
            <li>Confirm room dimensions and doorway/stair access.</li>
            <li>Review actual photos and material samples at the showroom.</li>
            <li>Approve final price, lead time and installation terms.</li>
          </ul>
        </div>
        <a href="index.html?category=${encodeURIComponent(p.categoryId)}#collection" style="font-weight:800;text-decoration:underline">← More in ${esc(p.category)}</a>
      </div>
    </div>`;

    detailHost.querySelectorAll('[data-photo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.photo);
        const main = $('#detailPhoto');
        if (main && gallery[idx]) {
          main.src = gallery[idx];
          main.alt = `${p.name}${isInspo ? ` — ${p.category} style inspiration view ${idx + 1}` : ` view ${idx + 1}`}`;
        }
        detailHost.querySelectorAll('[data-photo]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
      });
    });
  }

  /* ---------- Restrained Section Reveals (respects prefers-reduced-motion) ---------- */
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('.cat-lookbook-grid, .manifest-board, .flight-case, .service-card, .boarding-pass, .faq-list');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    targets.forEach((el) => {
      el.classList.add('reveal-ready');
      io.observe(el);
    });
  }
})();
