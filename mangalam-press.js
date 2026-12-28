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

  /* ---------- Hero Interactive Draggable Lamp Pull Cord & Seated Reader ---------- */
  const lampBtn = $('#lampToggleBtn');
  const lampCord = $('#lampPullCord');
  const heroSection = $('.comic-hero');
  if (heroSection && (lampBtn || lampCord)) {
    const cordTag = lampCord?.querySelector('.cord-tag');
    const setLamp = (on, tugCord = false) => {
      heroSection.classList.toggle('lamp-on', on);
      if (lampBtn) {
        lampBtn.setAttribute('aria-pressed', String(on));
        lampBtn.textContent = on ? '✦ Lamp ON · Reading time!' : '○ Pull cord · Lamp OFF';
      }
      if (lampCord) {
        lampCord.setAttribute('aria-pressed', String(on));
        lampCord.setAttribute(
          'aria-label',
          on
            ? 'Pull the lamp cord to turn the lamp off and stand up from the chair'
            : 'Pull the lamp cord down to turn the lamp on and have a reader sit in the chair'
        );
        if (cordTag) cordTag.textContent = on ? 'ON' : 'Pull ↓';
        if (tugCord) {
          lampCord.classList.remove('is-pulled');
          void lampCord.offsetWidth;
          lampCord.classList.add('is-pulled');
        }
      }
    };
    const toggleLamp = (tug = true) => {
      setLamp(!heroSection.classList.contains('lamp-on'), tug);
    };

    lampBtn?.addEventListener('click', () => toggleLamp(true));

    if (lampCord) {
      let dragStartY = 0;
      let draggedPx = 0;
      let dragging = false;
      let suppressClick = false;

      lampCord.addEventListener('pointerdown', (e) => {
        if (e.button && e.button !== 0) return;
        dragging = true;
        dragStartY = e.clientY;
        draggedPx = 0;
        lampCord.classList.add('is-dragging');
        lampCord.setPointerCapture?.(e.pointerId);
      });

      lampCord.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        draggedPx = Math.max(0, Math.min(42, e.clientY - dragStartY));
        lampCord.style.setProperty('--pull-px', `${draggedPx}px`);
      });

      const releaseCord = (e) => {
        if (!dragging) return;
        dragging = false;
        lampCord.classList.remove('is-dragging');
        lampCord.style.setProperty('--pull-px', '0px');
        if (e && lampCord.hasPointerCapture?.(e.pointerId)) {
          lampCord.releasePointerCapture(e.pointerId);
        }
        if (draggedPx >= 16) {
          suppressClick = true;
          toggleLamp(true);
          setTimeout(() => { suppressClick = false; }, 120);
        }
      };

      lampCord.addEventListener('pointerup', releaseCord);
      lampCord.addEventListener('pointercancel', releaseCord);
      lampCord.addEventListener('click', () => {
        if (suppressClick) return;
        toggleLamp(true);
      });
    }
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
      const fd = new FormData($('#quoteForm'));
      const url = URL.createObjectURL(new Blob([quoteText()], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Mangalam-quote-request.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const st = $('#quoteStatus');
      if (st) st.textContent = 'Saving enquiry & downloading your request…';
      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fd.get('customer') || 'Website Enquiry',
          phone: '',
          email: '',
          interest: fd.get('product') || 'General enquiry',
          requirements: fd.get('requirements') || '',
          budgetText: fd.get('budget') || '',
          source: 'quote',
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (st) {
            st.textContent = res?.reference
              ? `Saved to showroom desk (${res.reference}) & downloaded! Our team can now review it in Admin CRM.`
              : 'Your quote request file downloaded. Share it with the showroom using your existing contact.';
          }
        })
        .catch(() => {
          if (st) st.textContent = 'Your quote request file downloaded. Share it with the showroom; nothing was sent automatically.';
        });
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
  const heroWaBtn = $('#heroWhatsappLink');
  if (heroWaBtn && /^[1-9]\d{9,14}$/.test(config.whatsappNumber || '')) {
    heroWaBtn.removeAttribute('data-quote');
    heroWaBtn.addEventListener('click', () => {
      const msg = 'Hi Mangalam Furniture, Shamli — I would like to enquire about furniture / interior work.';
      window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    });
  }

  /* ---------- Curated 8-Category × 5-Product Showcase (40 products, 5 consistent views each) ---------- */
  const FEATURED_CAT_IDS = ['living', 'bedroom', 'kitchen', 'wardrobes', 'dining', 'office', 'seating', 'interiors'];
  const CURATED_BY_CAT = {
    living: [
      { id: 'living-1', title: 'Forest Velvet Sofa Set', price: 42900, photo: 'assets/prod-sofa-forest-1.jpg', note: '2, 3 & 5-seater options · Custom fabrics' },
      { id: 'living-2', title: 'Curved Olive L-Shape Sofa', price: 58500, photo: 'assets/cat-living-1.jpg', note: 'Organic modular seating · Custom size' },
      { id: 'living-3', title: 'Classic Tufted Sofa', price: 36900, photo: 'assets/cat-living-3.jpg', note: 'Plush buttoned back · Multiple shades' },
      { id: 'living-4', title: 'Mustard Teak Frame Sofa', price: 44500, photo: 'assets/workshop-mustard.jpg', note: 'Solid teak joinery · Velvet upholstery' },
      { id: 'living-5', title: 'Complete Living Room Suite', price: 89000, photo: 'assets/cat-living-4.jpg', note: 'Coordinated sofa, chairs & centre table' },
    ],
    bedroom: [
      { id: 'bedroom-1', title: 'Fluted Teak King Bed', price: 54900, photo: 'assets/cat-bedroom-1.jpg', note: 'Wide wood headboard & floating side units' },
      { id: 'bedroom-2', title: 'Solid Wood Queen Bed', price: 41500, photo: 'assets/cat-bedroom-2.jpg', note: 'Warm timber platform · Custom storage' },
      { id: 'bedroom-3', title: 'Arched Upholstered Bed', price: 48900, photo: 'assets/cat-bedroom-3.jpg', note: 'Soft fabric headboard · Classic curve' },
      { id: 'bedroom-4', title: 'Tufted Storage Bed & Bench', price: 52000, photo: 'assets/cat-bedroom-4.jpg', note: 'Box/hydraulic storage options available' },
      { id: 'bedroom-5', title: 'Panelled Platform Bed Set', price: 46500, photo: 'assets/cat-bedding-1.jpg', note: 'Minimal low frame with wall panelling' },
    ],
    kitchen: [
      { id: 'kitchen-1', title: 'Sage L-Shape Kitchen', price: 145000, photo: 'assets/cat-kitchen-1.jpg', note: 'Open shelving & matte cabinetry' },
      { id: 'kitchen-2', title: 'White U-Shape Kitchen', price: 185000, photo: 'assets/cat-kitchen-2.jpg', note: 'High-utility wrap-around layout' },
      { id: 'kitchen-3', title: 'Bright Island Kitchen', price: 225000, photo: 'assets/cat-kitchen-3.jpg', note: 'Central prep island & tall pantry' },
      { id: 'kitchen-4', title: 'Charcoal Parallel Kitchen', price: 168000, photo: 'assets/cat-kitchen-4.jpg', note: 'Gloss shutters & marble counter pairing' },
      { id: 'kitchen-5', title: 'Custom Island Kitchen Plan', price: 195000, photo: 'assets/cutout-service-interiors.png', isCutout: true, note: 'Oak flutes, sage shutters & blueprint plan' },
    ],
    wardrobes: [
      { id: 'wardrobes-1', title: 'Hinged Ivory Wardrobe', price: 68000, photo: 'assets/cat-wardrobes-1.jpg', note: 'Floor-to-ceiling with wooden handles' },
      { id: 'wardrobes-2', title: 'Walk-in Closet Layout', price: 135000, photo: 'assets/cat-wardrobes-2.jpg', note: 'Open rails, drawers & custom lighting' },
      { id: 'wardrobes-3', title: 'Sliding Door Wardrobe', price: 79500, photo: 'assets/cat-wardrobes-3.jpg', note: 'Space-saving tracks · Custom interiors' },
      { id: 'wardrobes-4', title: 'Fluted Timber Wardrobe', price: 74900, photo: 'assets/cat-wardrobes-4.jpg', note: 'Warm vertical grain · Soft-close hinges' },
      { id: 'wardrobes-5', title: 'Wardrobe & Bench Set', price: 56000, photo: 'assets/cat-kids-1.jpg', note: 'Two-tone shutters with storage bench' },
    ],
    dining: [
      { id: 'dining-1', title: '6-Seater Teak & Cane Set', price: 49900, photo: 'assets/cat-dining-1.jpg', note: 'Sculpted pedestal base · Woven chairs' },
      { id: 'dining-2', title: '8-Seater Velvet Dining', price: 72500, photo: 'assets/cat-dining-2.jpg', note: 'Statement marble top & emerald chairs' },
      { id: 'dining-3', title: 'Round Dining Table Set', price: 42000, photo: 'assets/cat-dining-3.jpg', note: 'Intimate curved seating for 4 to 6' },
      { id: 'dining-4', title: 'Dining & Crockery Cabinet', price: 61500, photo: 'assets/cat-dining-4.jpg', note: 'Coordinated dining chairs & sideboard' },
      { id: 'dining-5', title: 'Cafe & Bistro Dining Set', price: 34900, photo: 'assets/cat-commercial-2.jpg', note: 'Commercial-ready solid timber & steel' },
    ],
    office: [
      { id: 'office-1', title: 'Solid Walnut Executive Desk', price: 28900, photo: 'assets/cat-office-1.jpg', note: 'Hand-finished desk with curved chair' },
      { id: 'office-2', title: 'Home Studio Workstation', price: 36500, photo: 'assets/cat-office-2.jpg', note: 'Wide dual-screen setup & open shelving' },
      { id: 'office-3', title: 'Modern Study Table', price: 14900, photo: 'assets/cat-office-3.jpg', note: 'Clean trestle frame · Compact rooms' },
      { id: 'office-4', title: 'Conference & Window Desk', price: 64000, photo: 'assets/cat-office-4.jpg', note: 'Long span office table · Custom wiring' },
      { id: 'office-5', title: 'Minimal Study Corner', price: 16500, photo: 'assets/cat-decor-4.jpg', note: 'Light matte finish for focused workspaces' },
    ],
    seating: [
      { id: 'seating-1', title: 'Boucle & Leather Accent Chair', price: 16900, photo: 'assets/cat-seating-1.jpg', note: 'Architectural curved arm · Statement piece' },
      { id: 'seating-2', title: 'Tufted Ivory Lounge Chair', price: 19500, photo: 'assets/cat-seating-2.jpg', note: 'Soft buttoned shell · Classic silhouette' },
      { id: 'seating-3', title: 'Mustard Reading Chair', price: 14500, photo: 'assets/cat-seating-3.jpg', note: 'Bold yellow upholstery · Corner accent' },
      { id: 'seating-4', title: 'Wood & Fabric Dining Chair', price: 7900, photo: 'assets/cat-seating-4.jpg', note: 'Ergonomic winged back · Custom fabric' },
      { id: 'seating-5', title: 'Bistro & Cafe Seating', price: 6500, photo: 'assets/cat-commercial-4.jpg', note: 'Durable curved-back cafe chairs' },
    ],
    interiors: [
      { id: 'interiors-1', title: 'Feature Wall Panelling', price: 48000, photo: 'assets/cat-interiors-1.jpg', note: 'Fluted timber & stone-look TV backdrop' },
      { id: 'interiors-2', title: 'Wooden Louver Wall', price: 54500, photo: 'assets/cat-interiors-2.jpg', note: 'Full-height vertical slats & arch niche' },
      { id: 'interiors-3', title: 'TV & Display Showcase', price: 39900, photo: 'assets/cat-interiors-3.jpg', note: 'Backlit shelving & concealed storage' },
      { id: 'interiors-4', title: 'False Ceiling & Cove Lights', price: 62000, photo: 'assets/cat-interiors-4.jpg', note: 'Coordinated ceiling & living finishes' },
      { id: 'interiors-5', title: 'Backlit Mirror Feature Wall', price: 29500, photo: 'assets/cat-decor-3.jpg', note: 'Warm architectural glow & custom paneling' },
    ],
  };
  let CURATED_LIST = FEATURED_CAT_IDS.flatMap((cid) => (CURATED_BY_CAT[cid] || []).map((item) => ({ ...item, categoryId: cid })));
  let CURATED_BY_ID = Object.fromEntries(CURATED_LIST.map((x) => [x.id, x]));
  let rerenderCategoryPage = null;
  let rerenderProductPage = null;
  const fmtINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  const applyStorefrontSettings = (s = {}) => {
    if (typeof s.whatsappNumber === 'string') config.whatsappNumber = s.whatsappNumber;
    if (typeof s.address === 'string') config.address = s.address;
    if (typeof s.hours === 'string') config.hours = s.hours;
    if ($('#businessDetails') && (config.address || config.hours)) {
      $('#businessDetails').textContent = [config.address, config.hours].filter(Boolean).join(' · ');
    }
    const validWa = /^[1-9]\d{9,14}$/.test(config.whatsappNumber || '');
    const waBtn = $('#whatsappQuote');
    if (waBtn && validWa) {
      waBtn.hidden = false;
      waBtn.onclick = () => {
        if ($('#quoteForm')?.reportValidity()) {
          window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(quoteText())}`, '_blank', 'noopener,noreferrer');
        }
      };
    }
    const heroWa = $('#heroWhatsappLink');
    if (heroWa && validWa && !heroWa.dataset.waBound) {
      heroWa.dataset.waBound = '1';
      heroWa.removeAttribute('data-quote');
      heroWa.addEventListener('click', () => {
        window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Hi Mangalam Furniture — I would like to enquire about furniture / interior work.')}`, '_blank', 'noopener,noreferrer');
      });
    }
  };

  const syncFromStorefrontApi = () => {
    fetch('/api/storefront')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.products) || !data.products.length) return;
        FEATURED_CAT_IDS.forEach((cid) => { CURATED_BY_CAT[cid] = []; });
        data.products.forEach((item) => {
          const cid = item.categoryId;
          if (!CURATED_BY_CAT[cid]) CURATED_BY_CAT[cid] = [];
          CURATED_BY_CAT[cid].push(item);
        });
        CURATED_LIST = FEATURED_CAT_IDS.flatMap((cid) => (CURATED_BY_CAT[cid] || []).map((item) => ({ ...item, categoryId: cid })));
        CURATED_BY_ID = Object.fromEntries(CURATED_LIST.map((x) => [x.id, x]));
        if (data.settings) applyStorefrontSettings(data.settings);
        if (typeof rerenderCategoryPage === 'function') rerenderCategoryPage();
        if (typeof rerenderProductPage === 'function') rerenderProductPage();
        if (typeof syncCartUI === 'function') syncCartUI();
      })
      .catch(() => {});
  };

  /* ---------- Persistent Cart (localStorage) + Slide-Over Drawer + Floating Pill ---------- */
  const CART_KEY = 'mangalam_cart_v1';
  const loadCart = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((x) => x && x.id && CURATED_BY_ID[x.id] && Number(x.qty) > 0) : [];
    } catch {
      return [];
    }
  };
  const saveCart = (items) => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {}
    syncCartUI();
  };
  const cartCount = (items = loadCart()) => items.reduce((s, x) => s + Number(x.qty || 0), 0);
  const cartTotal = (items = loadCart()) => items.reduce((s, x) => s + Number(x.qty || 0) * Number(CURATED_BY_ID[x.id]?.price || 0), 0);

  const addToCart = (id, qty = 1) => {
    if (!CURATED_BY_ID[id]) return;
    const items = loadCart();
    const existing = items.find((x) => x.id === id);
    if (existing) existing.qty = Math.min(20, Number(existing.qty) + qty);
    else items.push({ id, qty: Math.min(20, qty) });
    saveCart(items);
  };
  const updateCartQty = (id, delta) => {
    const items = loadCart()
      .map((x) => (x.id === id ? { ...x, qty: Number(x.qty) + delta } : x))
      .filter((x) => x.qty > 0);
    saveCart(items);
  };
  const removeCartItem = (id) => {
    saveCart(loadCart().filter((x) => x.id !== id));
  };

  let cartDrawer = null;
  let cartPill = null;
  const isCheckoutPage = Boolean($('#checkoutRoot'));
  const hasHeaderCart = Boolean($('.header-cart-btn'));
  const showEmptyPillOnPage = Boolean($('#catProductsGrid') || $('#productDetail'));

  const openCartDrawer = () => {
    if (isCheckoutPage) {
      $('#checkoutRoot')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    ensureCartUI();
    syncCartUI();
    if (cartDrawer && !cartDrawer.open) cartDrawer.showModal();
  };

  const ensureCartUI = () => {
    if (isCheckoutPage || cartDrawer) return;
    if (!hasHeaderCart) {
      cartPill = document.createElement('button');
      cartPill.type = 'button';
      cartPill.className = 'floating-cart-btn';
      cartPill.id = 'floatingCartBtn';
      cartPill.setAttribute('aria-label', 'Open shopping cart');
      cartPill.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6h15l-1.5 9h-12zM6 6L5 3H2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.4" fill="currentColor"/><circle cx="17.5" cy="19.5" r="1.4" fill="currentColor"/></svg><span>Cart</span><b id="floatingCartCount">0</b>`;
      document.body.appendChild(cartPill);
      cartPill.addEventListener('click', openCartDrawer);
    }

    cartDrawer = document.createElement('dialog');
    cartDrawer.id = 'cartDrawer';
    cartDrawer.className = 'cart-drawer';
    cartDrawer.setAttribute('aria-labelledby', 'cartDrawerTitle');
    cartDrawer.innerHTML = `
      <div class="cart-drawer-head">
        <div>
          <p class="eyebrow" style="margin:0 0 2px">Shopping cart</p>
          <h2 id="cartDrawerTitle">Your selected pieces</h2>
        </div>
        <button type="button" class="dialog-close" id="cartCloseBtn" aria-label="Close cart">×</button>
      </div>
      <div class="cart-drawer-items" id="cartDrawerItems"></div>
      <div class="cart-drawer-foot" id="cartDrawerFoot"></div>
    `;
    document.body.appendChild(cartDrawer);

    $('#cartCloseBtn')?.addEventListener('click', () => cartDrawer.close());
    cartDrawer.addEventListener('click', (e) => {
      if (e.target === cartDrawer) cartDrawer.close();
      const inc = e.target.closest('[data-cart-inc]');
      if (inc) updateCartQty(inc.dataset.cartInc, 1);
      const dec = e.target.closest('[data-cart-dec]');
      if (dec) updateCartQty(dec.dataset.cartDec, -1);
      const rem = e.target.closest('[data-cart-rem]');
      if (rem) removeCartItem(rem.dataset.cartRem);
    });
  };

  const syncCartUI = () => {
    const items = loadCart();
    const count = cartCount(items);
    const total = cartTotal(items);

    document.querySelectorAll('[data-cart-count]').forEach((badge) => {
      badge.textContent = String(count);
      badge.classList.toggle('is-empty', count === 0);
    });

    if (cartPill) {
      const badge = $('#floatingCartCount');
      if (badge) badge.textContent = String(count);
      cartPill.hidden = !showEmptyPillOnPage && count === 0;
    }

    const bodyEl = $('#cartDrawerItems');
    const footEl = $('#cartDrawerFoot');
    if (bodyEl && footEl) {
      if (!items.length) {
        bodyEl.innerHTML = `<div class="cart-empty"><p>Your cart is empty.</p><a class="btn-yellow" href="category.html?cat=living">Browse products →</a></div>`;
        footEl.innerHTML = '';
      } else {
        bodyEl.innerHTML = items.map((entry) => {
          const item = CURATED_BY_ID[entry.id];
          return `<div class="cart-row">
            <img src="${esc(item.photo)}" alt="${esc(item.title)}" width="76" height="58">
            <div class="cart-row-info">
              <strong>${esc(item.title)}</strong>
              <span class="cart-row-price">${fmtINR(item.price)} <small>Sample est.</small></span>
              <div class="cart-qty-bar">
                <button type="button" data-cart-dec="${esc(entry.id)}" aria-label="Decrease quantity of ${esc(item.title)}">−</button>
                <span>${entry.qty}</span>
                <button type="button" data-cart-inc="${esc(entry.id)}" aria-label="Increase quantity of ${esc(item.title)}">+</button>
                <button type="button" class="cart-rem-btn" data-cart-rem="${esc(entry.id)}" aria-label="Remove ${esc(item.title)}">Remove</button>
              </div>
            </div>
          </div>`;
        }).join('');
        footEl.innerHTML = `
          <div class="cart-subtotal-row">
            <span>Estimated subtotal</span>
            <strong>${fmtINR(total)}</strong>
          </div>
          <p class="cart-est-note">Sample pricing only — final quote &amp; delivery confirmed before payment.</p>
          <a class="btn-riveted cart-checkout-btn" href="checkout.html"><span class="dot" aria-hidden="true"></span><span>Proceed to Checkout ↗</span></a>
        `;
      }
    }

    if (isCheckoutPage) renderCheckoutPage();
  };

  document.addEventListener('click', (e) => {
    const cartOpenBtn = e.target.closest('[data-open-cart]');
    if (cartOpenBtn) {
      e.preventDefault();
      openCartDrawer();
      return;
    }
    const authOpenBtn = e.target.closest('[data-open-auth]');
    if (authOpenBtn) {
      e.preventDefault();
      openAccountDialog();
      return;
    }
    const addBtn = e.target.closest('[data-add-cart]');
    if (addBtn) {
      e.preventDefault();
      addToCart(addBtn.dataset.addCart, 1);
      const orig = addBtn.dataset.origLabel || addBtn.textContent;
      addBtn.dataset.origLabel = orig;
      addBtn.classList.add('is-added');
      addBtn.textContent = 'Added ✓';
      setTimeout(() => {
        addBtn.classList.remove('is-added');
        addBtn.textContent = orig;
      }, 1100);
      return;
    }
    const buyBtn = e.target.closest('[data-buy-now]');
    if (buyBtn) {
      e.preventDefault();
      addToCart(buyBtn.dataset.buyNow, 1);
      location.href = 'checkout.html';
    }
  });

  /* Consistent same-product 5-view gallery builder (zero random mixed products) */
  const MULTI_ANGLE_5 = {
    'living-1': {
      badge: 'Same sofa · 4 studio angles + detail',
      note: 'Illustrative 5-view preview of the exact same forest green velvet & teak sofa. Actual showroom photos, fabrics & dimensions are confirmed in your written quote.',
      views: [
        { src: 'assets/prod-sofa-forest-1.jpg', label: 'Front-left', alt: 'Forest green velvet & teak sofa — front-left angle', pos: '50% 50%', origin: '50% 50%', scale: 1 },
        { src: 'assets/prod-sofa-forest-2.jpg', label: 'Side angle', alt: 'Same sofa — front-right side profile', pos: '50% 50%', origin: '50% 50%', scale: 1 },
        { src: 'assets/prod-sofa-forest-3.jpg', label: 'Joinery', alt: 'Same sofa — velvet cushion piping & teak joinery', pos: '50% 50%', origin: '50% 50%', scale: 1 },
        { src: 'assets/prod-sofa-forest-4.jpg', label: 'Back view', alt: 'Same sofa — rear sculpted teak spindle backrest', pos: '50% 50%', origin: '50% 50%', scale: 1 },
        { src: 'assets/prod-sofa-forest-3.jpg', label: 'Close-up', alt: 'Same sofa — close-up velvet weave & wood finish', pos: '52% 52%', origin: '52% 52%', scale: 1.6 },
      ],
    },
  };

  /* ---------- Visual Furniture Catalogue (8 curated categories · 40 designs · sliding arch gallery) ---------- */
  const productGrid = $('#products');
  const strip = $('#categoryStrip');
  const archTrack = $('#archTrack');
  if ((productGrid || archTrack || strip) && categories.length && products.length) {
    const displayCategories = FEATURED_CAT_IDS
      .map((id) => categories.find((c) => c.id === id))
      .filter(Boolean);
    const activeCats = displayCategories.length ? displayCategories : categories;

    const tabLabels = {
      living: 'Living',
      bedroom: 'Bedroom',
      kitchen: 'Kitchen',
      wardrobes: 'Wardrobes',
      dining: 'Dining',
      office: 'Office & Study',
      seating: 'Chairs',
      interiors: 'Interiors',
    };
    const archLabels = {
      living: 'Living Room',
      bedroom: 'Bedroom',
      kitchen: 'Modular Kitchen',
      wardrobes: 'Modular Wardrobes',
      dining: 'Dining Room',
      office: 'Office & Study',
      seating: 'Chairs & Seating',
      interiors: 'Interior Solutions',
    };
    const archHeroImages = {
      living: 'assets/cat-living-2.jpg',
      bedroom: 'assets/cat-bedroom-1.jpg',
      kitchen: 'assets/cat-kitchen-1.jpg',
      wardrobes: 'assets/cat-wardrobes-1.jpg',
      dining: 'assets/cat-dining-1.jpg',
      office: 'assets/cat-office-1.jpg',
      seating: 'assets/cat-seating-3.jpg',
      interiors: 'assets/cat-interiors-2.jpg',
    };

    const archPrev = $('#archPrev');
    const archNext = $('#archNext');
    const archPager = $('#archPager');
    const countEl = $('#resultCount');
    const showMore = $('#showMore');

    const countByCat = (id) => (CURATED_BY_CAT[id] || []).length;
    const catMap = Object.fromEntries(activeCats.map((c) => [c.id, c]));
    const getCatImages = (id) => {
      const c = catMap[id];
      if (!c) return [];
      if (Array.isArray(c.images) && c.images.length) return c.images;
      return c.image ? [c.image] : [];
    };
    const getTabLabel = (c) => tabLabels[c.id] || c.name.replace(/ Furniture| Solutions/g, '');
    const getArchLabel = (c) => archLabels[c.id] || c.name.replace(/ Furniture| Solutions/g, '');

    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const createTabSlider = (barEl) => {
      if (!barEl) return null;
      barEl.classList.add('has-slider');
      const slider = document.createElement('span');
      slider.className = 'cat-tab-slider is-instant';
      slider.setAttribute('aria-hidden', 'true');
      barEl.prepend(slider);

      const move = (immediate = false, scrollActive = false) => {
        const activeTab = barEl.querySelector('.cat-tab.is-active');
        if (!activeTab) {
          slider.style.opacity = '0';
          return;
        }
        slider.style.opacity = '1';
        const instant = immediate || prefersReducedMotion();
        slider.classList.toggle('is-instant', instant);
        slider.style.width = `${activeTab.offsetWidth}px`;
        slider.style.transform = `translate3d(${activeTab.offsetLeft}px, 0, 0)`;
        if (instant) {
          // Force reflow so subsequent click transitions animate cleanly
          void slider.offsetWidth;
          slider.classList.remove('is-instant');
        }
        if (scrollActive && barEl.scrollWidth > barEl.clientWidth + 2) {
          const targetLeft = activeTab.offsetLeft - (barEl.clientWidth - activeTab.offsetWidth) / 2;
          const maxLeft = Math.max(0, barEl.scrollWidth - barEl.clientWidth);
          barEl.scrollTo({
            left: Math.max(0, Math.min(maxLeft, targetLeft)),
            behavior: instant ? 'auto' : 'smooth',
          });
        }
      };

      window.addEventListener('resize', () => move(true, false), { passive: true });
      document.fonts?.ready?.then(() => move(true, false)).catch(() => {});
      return { move };
    };

    /* Top underline tab bar: ALL 40 + 8 exact categories (5 each) */
    let stripSlider = null;
    if (strip) {
      strip.innerHTML =
        `<button type="button" class="cat-tab is-active" role="tab" aria-selected="true" data-cat-pill="all">All</button>` +
        activeCats.map((c) => `<button type="button" class="cat-tab" role="tab" aria-selected="false" data-cat-pill="${esc(c.id)}">${esc(getTabLabel(c))}</button>`).join('');
      stripSlider = createTabSlider(strip);
    }

    /* Horizontal sliding arch-card track — clicking opens that category's 5-product gallery page */
    if (archTrack) {
      archTrack.innerHTML = activeCats.map((c) => {
        const imgs = getCatImages(c.id);
        const heroSrc = archHeroImages[c.id] || imgs[0] || '';
        const count = countByCat(c.id);
        return `<a class="arch-card" href="category.html?cat=${encodeURIComponent(c.id)}" data-cat-card="${esc(c.id)}" aria-label="Open ${esc(c.name)} (${count} designs, 5 views each)">
          <span class="arch-frame">
            ${heroSrc
              ? `<img src="${esc(heroSrc)}" alt="${esc(c.name)} style preview" loading="lazy" width="480" height="600" draggable="false">`
              : catIcon(c.id)}
          </span>
          <span class="arch-title">${esc(getArchLabel(c))}</span>
          <span class="arch-meta">${count} designs · 5 views each</span>
        </a>`;
      }).join('');
    }

    /* Carousel sliding controls, pagination dots, and desktop mouse drag */
    let archPageCount = 1;
    let suppressArchClick = false;

    const getStepPx = () => {
      if (!archTrack) return 260;
      const firstCard = archTrack.querySelector('.arch-card');
      const gap = parseFloat(getComputedStyle(archTrack).gap || '20') || 20;
      const cardW = firstCard ? firstCard.getBoundingClientRect().width + gap : 260;
      return Math.max(cardW, archTrack.clientWidth * 0.9);
    };

    const syncArchPager = () => {
      if (!archTrack) return;
      const maxScroll = Math.max(0, archTrack.scrollWidth - archTrack.clientWidth);
      if (archPrev) archPrev.disabled = archTrack.scrollLeft <= 2;
      if (archNext) archNext.disabled = maxScroll <= 2 || archTrack.scrollLeft >= maxScroll - 2;

      if (!archPager) return;
      const step = getStepPx();
      const needed = maxScroll <= 4 ? 1 : Math.max(2, Math.ceil(maxScroll / step) + 1);
      if (needed !== archPageCount || archPager.children.length !== needed) {
        archPageCount = needed;
        archPager.hidden = needed <= 1;
        archPager.innerHTML = Array.from({ length: needed }, (_, i) =>
          `<button type="button" class="arch-dot${i === 0 ? ' is-active' : ''}" data-arch-page="${i}" aria-label="Go to slide ${i + 1} of ${needed}" aria-current="${i === 0 ? 'true' : 'false'}"></button>`
        ).join('');
      }
      const ratio = maxScroll <= 0 ? 0 : Math.min(1, Math.max(0, archTrack.scrollLeft / maxScroll));
      const activeIdx = needed <= 1 ? 0 : Math.round(ratio * (needed - 1));
      archPager.querySelectorAll('.arch-dot').forEach((dot, i) => {
        const isOn = i === activeIdx;
        dot.classList.toggle('is-active', isOn);
        dot.setAttribute('aria-current', isOn ? 'true' : 'false');
      });
    };

    const scrollCardIntoTrack = (catId) => {
      if (!archTrack) return;
      if (catId === 'all') {
        archTrack.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      const card = archTrack.querySelector(`.arch-card[data-cat-card="${catId}"]`);
      if (!card) return;
      const targetLeft = card.offsetLeft - (archTrack.clientWidth - card.offsetWidth) / 2;
      const maxScroll = Math.max(0, archTrack.scrollWidth - archTrack.clientWidth);
      archTrack.scrollTo({ left: Math.max(0, Math.min(maxScroll, targetLeft)), behavior: 'smooth' });
    };

    if (archTrack) {
      archPrev?.addEventListener('click', () => {
        archTrack.scrollBy({ left: -getStepPx(), behavior: 'smooth' });
      });
      archNext?.addEventListener('click', () => {
        archTrack.scrollBy({ left: getStepPx(), behavior: 'smooth' });
      });
      archPager?.addEventListener('click', (e) => {
        const dot = e.target.closest('[data-arch-page]');
        if (!dot) return;
        const idx = Number(dot.dataset.archPage);
        const maxScroll = Math.max(0, archTrack.scrollWidth - archTrack.clientWidth);
        const target = archPageCount <= 1 ? 0 : (idx / (archPageCount - 1)) * maxScroll;
        archTrack.scrollTo({ left: target, behavior: 'smooth' });
      });

      let scrollTick = false;
      archTrack.addEventListener('scroll', () => {
        if (scrollTick) return;
        scrollTick = true;
        requestAnimationFrame(() => {
          syncArchPager();
          scrollTick = false;
        });
      }, { passive: true });
      window.addEventListener('resize', () => requestAnimationFrame(syncArchPager));

      // Smooth mouse drag-to-slide (touch keeps native momentum scroll)
      let dragging = false;
      let startX = 0;
      let startScroll = 0;
      let moved = 0;
      archTrack.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        dragging = true;
        moved = 0;
        startX = e.clientX;
        startScroll = archTrack.scrollLeft;
        archTrack.classList.add('is-dragging');
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        if (moved >= 5) {
          archTrack.scrollLeft = startScroll - dx;
        }
      });
      window.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        archTrack.classList.remove('is-dragging');
        if (moved >= 6) {
          suppressArchClick = true;
          setTimeout(() => { suppressArchClick = false; }, 120);
        }
      });
      archTrack.addEventListener('click', (e) => {
        if (suppressArchClick) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);

      archTrack.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          archTrack.scrollBy({ left: getStepPx() * 0.6, behavior: 'smooth' });
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          archTrack.scrollBy({ left: -getStepPx() * 0.6, behavior: 'smooth' });
        }
      });
    }

    let limit = 12;
    let activeCat = 'all';
    const initialCat = new URLSearchParams(location.search).get('category');
    if (activeCats.some((c) => c.id === initialCat)) {
      activeCat = initialCat;
    }

    const syncUrl = () => {
      const url = new URL(location.href);
      if (activeCat === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', activeCat);
      history.replaceState(null, '', url);
    };

    const syncPills = (immediate = false) => {
      document.querySelectorAll('[data-cat-pill]').forEach((btn) => {
        const active = btn.dataset.catPill === activeCat;
        btn.classList.toggle('is-active', active);
        if (btn.classList.contains('cat-tab')) {
          btn.setAttribute('aria-selected', String(active));
        }
      });
      document.querySelectorAll('[data-cat-card]').forEach((card) => {
        card.classList.toggle('is-active', card.dataset.catCard === activeCat);
      });
      stripSlider?.move(immediate, !immediate);
    };

    const render = (immediate = false) => {
      if (countEl) {
        const catObj = activeCats.find((c) => c.id === activeCat);
        countEl.textContent = catObj ? `5 designs · ${catObj.name}` : `40 curated designs across 8 categories`;
      }
      syncPills(immediate);
    };

    const setCategory = (nextCat, shouldScrollPage = false) => {
      activeCat = activeCats.some((c) => c.id === nextCat) ? nextCat : 'all';
      limit = 12;
      syncUrl();
      render();
      scrollCardIntoTrack(activeCat);
      if (shouldScrollPage) {
        $('#collection')?.scrollIntoView({ behavior: 'smooth' });
      }
    };

    showMore?.addEventListener('click', () => {
      const prev = limit;
      limit += 12;
      render();
      productGrid?.children[prev]?.querySelector('a')?.focus({ preventScroll: true });
    });

    document.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-cat-pill]');
      if (pill) {
        const clickedInCollection = Boolean(pill.closest('#collection'));
        setCategory(pill.dataset.catPill, !clickedInCollection);
      }
      const jump = e.target.closest('[data-jump-cat]');
      if (jump) {
        e.preventDefault();
        setCategory(jump.dataset.jumpCat, true);
      }
    });

    render(true);
    requestAnimationFrame(() => {
      stripSlider?.move(true, false);
      if (activeCat !== 'all') scrollCardIntoTrack(activeCat);
      syncArchPager();
    });
  }

  /* ---------- Category Collection Page (category.html — ALL 40 + 8 categories, smooth switching) ---------- */
  const catGrid = $('#catProductsGrid');
  if (catGrid && categories.length) {
    const ALL_TAB_ORDER = ['all', ...FEATURED_CAT_IDS];
    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reqCat = new URLSearchParams(location.search).get('cat') || 'living';
    let currentCatId = ALL_TAB_ORDER.includes(reqCat) ? reqCat : 'living';
    let switchToken = 0;
    let exitTimer = null;

    const tabNames = {
      all: 'All',
      living: 'Living',
      bedroom: 'Bedroom',
      kitchen: 'Kitchen',
      wardrobes: 'Wardrobes',
      dining: 'Dining',
      office: 'Office & Study',
      seating: 'Chairs',
      interiors: 'Interiors',
    };

    const headCopy = $('#catPageTitle')?.parentElement || null;
    if (headCopy) headCopy.classList.add('cat-page-head-copy');

    const catPageTabs = $('#catPageTabs');
    let pageSlider = null;
    if (catPageTabs) {
      catPageTabs.classList.add('has-slider');
      catPageTabs.innerHTML =
        `<span class="cat-tab-slider is-instant" aria-hidden="true"></span>` +
        ALL_TAB_ORDER.map((cid) => {
          const active = cid === currentCatId;
          return `<a class="cat-tab${active ? ' is-active' : ''}" role="tab" data-cat-tab="${esc(cid)}" aria-selected="${active}" href="category.html?cat=${encodeURIComponent(cid)}">${esc(tabNames[cid] || cid)}</a>`;
        }).join('');

      const sliderEl = catPageTabs.querySelector('.cat-tab-slider');
      const moveSlider = (immediate = false, scrollActive = false) => {
        const activeTab = catPageTabs.querySelector('.cat-tab.is-active');
        if (!activeTab || !sliderEl) return;
        const instant = immediate || prefersReducedMotion();
        sliderEl.classList.toggle('is-instant', instant);
        sliderEl.style.width = `${activeTab.offsetWidth}px`;
        sliderEl.style.transform = `translate3d(${activeTab.offsetLeft}px, 0, 0)`;
        if (instant) {
          void sliderEl.offsetWidth;
          sliderEl.classList.remove('is-instant');
        }
        if (scrollActive && catPageTabs.scrollWidth > catPageTabs.clientWidth + 2) {
          const targetLeft = activeTab.offsetLeft - (catPageTabs.clientWidth - activeTab.offsetWidth) / 2;
          const maxLeft = Math.max(0, catPageTabs.scrollWidth - catPageTabs.clientWidth);
          catPageTabs.scrollTo({
            left: Math.max(0, Math.min(maxLeft, targetLeft)),
            behavior: instant ? 'auto' : 'smooth',
          });
        }
      };
      pageSlider = { move: moveSlider };
      window.addEventListener('resize', () => moveSlider(true, false), { passive: true });
      document.fonts?.ready?.then(() => moveSlider(true, false)).catch(() => {});
    }

    const getItemsForCat = (cid) => (cid === 'all' ? CURATED_LIST : (CURATED_BY_CAT[cid] || []));

    const renderCategoryContent = (cid, dir = 1, animate = false) => {
      const isAll = cid === 'all';
      const catObj = isAll ? null : categories.find((c) => c.id === cid);
      const items = getItemsForCat(cid);
      const catTitle = isAll ? 'All Products' : (catObj ? catObj.name : 'Category Collection');
      document.title = isAll
        ? `All Products (${items.length} Designs) | Mangalam Furnitures`
        : `${catTitle} (5 Designs) | Mangalam Furnitures`;
      if ($('#catCrumb')) $('#catCrumb').textContent = catTitle;
      if ($('#catPageTitle')) {
        if (isAll) {
          $('#catPageTitle').innerHTML = `All <span style="color:var(--red)">Products.</span>`;
        } else {
          const parts = catTitle.split(' ');
          const last = parts.pop();
          $('#catPageTitle').innerHTML = `${esc(parts.join(' '))} <span style="color:var(--red)">${esc(last)}.</span>`;
        }
      }
      if ($('#catPageDesc')) {
        $('#catPageDesc').textContent = isAll
          ? `Browse all ${items.length} curated designs across 8 categories — switch tabs above to filter smoothly by room.`
          : `${catObj?.description || ''} Showing 5 curated designs — each with 5 consistent views of the same piece.`;
      }

      catGrid.style.setProperty('--cat-dir', String(dir));
      catGrid.classList.remove('is-entering', 'is-exiting');
      catGrid.innerHTML = items.map((item, idx) => `
        <article class="cat-prod-card" style="--i:${Math.min(idx, 8)}">
          <a class="cat-prod-media${item.isCutout ? ' is-cutout' : ''}" href="product.html?id=${encodeURIComponent(item.id)}" aria-label="View 5 images of ${esc(item.title)}">
            <img src="${esc(item.photo)}" alt="${esc(item.title)} — ${esc(catTitle)}" loading="${idx < (isAll ? 6 : 5) ? 'eager' : 'lazy'}" width="640" height="480">
          </a>
          <div class="cat-prod-body">
            <h2><a href="product.html?id=${encodeURIComponent(item.id)}">${esc(item.title)}</a></h2>
            <p class="cat-prod-note">${esc(item.note)}</p>
            <div class="price-row">
              <strong>${fmtINR(item.price)}</strong>
            </div>
            <div class="buy-actions-grid">
              <button type="button" class="btn-yellow btn-cart-add" data-add-cart="${esc(item.id)}" aria-label="Add ${esc(item.title)} to cart">Add to Cart</button>
              <button type="button" class="btn-riveted btn-buy-now" data-buy-now="${esc(item.id)}" aria-label="Buy ${esc(item.title)} now"><span>Buy Now ↗</span></button>
            </div>
            <a class="cat-prod-viewlink" href="product.html?id=${encodeURIComponent(item.id)}">View 5 images &amp; details →</a>
          </div>
        </article>
      `).join('');

      if (animate && !prefersReducedMotion()) {
        // Trigger fresh staggered entrance keyframes
        void catGrid.offsetWidth;
        catGrid.classList.add('is-entering');
      }
      if (headCopy) headCopy.classList.remove('is-swapping');
    };

    const switchCategoryPage = (nextCid, pushUrl = true) => {
      if (!ALL_TAB_ORDER.includes(nextCid) || nextCid === currentCatId) return;
      const prevIdx = ALL_TAB_ORDER.indexOf(currentCatId);
      const nextIdx = ALL_TAB_ORDER.indexOf(nextCid);
      const dir = nextIdx >= prevIdx ? 1 : -1;
      currentCatId = nextCid;
      const token = ++switchToken;

      if (catPageTabs) {
        catPageTabs.querySelectorAll('.cat-tab').forEach((tab) => {
          const active = tab.dataset.catTab === currentCatId;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        });
      }
      pageSlider?.move(false, true);

      if (pushUrl) {
        const url = new URL(location.href);
        url.searchParams.set('cat', currentCatId);
        history.pushState({ cat: currentCatId }, '', url);
      }

      // Warm up first batch of next category's photos while exiting
      getItemsForCat(currentCatId).slice(0, 9).forEach((item) => {
        const img = new Image();
        img.src = item.photo;
      });

      clearTimeout(exitTimer);
      if (prefersReducedMotion()) {
        renderCategoryContent(currentCatId, dir, false);
        return;
      }

      catGrid.style.setProperty('--cat-dir', String(dir));
      catGrid.classList.remove('is-entering');
      catGrid.classList.add('is-exiting');
      if (headCopy) headCopy.classList.add('is-swapping');

      exitTimer = setTimeout(() => {
        if (token !== switchToken) return;
        renderCategoryContent(currentCatId, dir, true);
      }, 150);
    };

    catPageTabs?.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-cat-tab]');
      if (!tab || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      switchCategoryPage(tab.dataset.catTab, true);
    });

    window.addEventListener('popstate', () => {
      const cid = new URLSearchParams(location.search).get('cat') || 'living';
      switchCategoryPage(ALL_TAB_ORDER.includes(cid) ? cid : 'living', false);
    });

    rerenderCategoryPage = () => renderCategoryContent(currentCatId, 1, false);
    renderCategoryContent(currentCatId, 1, true);
    requestAnimationFrame(() => pageSlider?.move(true, true));
  }

  /* ---------- Product Detail Page (5 consistent views per product — supports Admin products too) ---------- */
  const detailHost = $('#productDetail');
  if (detailHost && products.length) {
    const prodPageId = new URLSearchParams(location.search).get('id');
    const renderProductDetail = () => {
      const id = prodPageId;
      const curated = CURATED_BY_ID[id] || null;
      const p = products.find((x) => x.id === id) || (curated ? {
        id: curated.id,
        name: curated.title,
        categoryId: curated.categoryId,
        category: categories.find((c) => c.id === curated.categoryId)?.name || curated.categoryId,
        price: curated.price,
        dimensions: curated.dimensions,
        material: curated.material,
        finish: curated.finish,
        description: curated.description || curated.note,
      } : null);
      if (!p) {
        detailHost.innerHTML = `<section class="manifest-board" style="margin-bottom:50px"><h1>Product not found</h1><p>This product link may belong to the previous catalogue.</p><a class="btn-yellow" href="category.html?cat=all">Browse all products →</a></section>`;
        return;
      }
      const displayName = curated?.title || p.name;
      const samplePrice = curated?.price ?? p.price;
      document.title = `${displayName} | Mangalam Furnitures`;
      if ($('#crumb')) $('#crumb').textContent = displayName;

      const specs = [
        ['Dimensions (L × W × H)', curated?.dimensions || p.dimensions || 'Confirm for your selected design'],
        ['Material', curated?.material || p.material || 'To be confirmed in your quote'],
        ['Finish', curated?.finish || p.finish || 'To be confirmed in your quote'],
        ['Availability', curated?.stockStatus || 'Made to order'],
        ['Available colours', Array.isArray(p.colours) && p.colours.length ? p.colours.join(', ') : 'Ask for current samples'],
        ['Price', samplePrice == null ? 'Get a quote' : `${fmtINR(samplePrice)} (Sample est. — confirm in quote)`],
      ];

      const catObj = categories.find((c) => c.id === p.categoryId);
      const hasOwnPhotos = Array.isArray(p.images) && p.images.length > 0;
      const adminImgs = Array.isArray(curated?.images) ? curated.images.filter(Boolean) : [];
      const catImgs = catObj && Array.isArray(catObj.images) ? catObj.images : catObj?.image ? [catObj.image] : [];
      const catSiblings = products.filter((x) => x.categoryId === p.categoryId);
      const prodIdx = Math.max(0, catSiblings.findIndex((x) => x.id === p.id));
      const singlePieceSrc = curated?.photo || adminImgs[0] || (catImgs.length ? catImgs[prodIdx % catImgs.length] : '');
      const isCutoutPiece = Boolean(curated?.isCutout);

      let views = [];
      let badgeText = '';
      let noteText = '';
      if (hasOwnPhotos) {
        views = p.images.map((src, i) => ({ src, label: `View 0${i + 1}`, alt: `${displayName} view ${i + 1}`, pos: '50% 50%', origin: '50% 50%', scale: 1 }));
        noteText = 'Confirm finish, fabric and sizing in your written quote.';
      } else if (adminImgs.length >= 2) {
        views = adminImgs.slice(0, 5).map((src, i) => ({ src, label: `View 0${i + 1}`, alt: `${displayName} — view ${i + 1}`, pos: '50% 50%', origin: '50% 50%', scale: 1 }));
        while (views.length < 5) {
          const z = views.length === 4 ? 1.6 : 1.35;
          views.push({ src: adminImgs[0], label: 'Close-up', alt: `${displayName} — surface detail`, pos: '52% 52%', origin: '52% 52%', scale: z });
        }
        noteText = 'Illustrative preview. Actual showroom photos, fabrics & dimensions are confirmed in your written quote.';
      } else if (MULTI_ANGLE_5[p.id] && (!curated?.photo || curated.photo === MULTI_ANGLE_5[p.id].views[0].src)) {
        views = MULTI_ANGLE_5[p.id].views;
        badgeText = MULTI_ANGLE_5[p.id].badge;
        noteText = MULTI_ANGLE_5[p.id].note;
      } else if (singlePieceSrc) {
        views = [
          { src: singlePieceSrc, label: 'Full view', alt: `${displayName} — full view (illustrative)`, pos: '50% 50%', origin: '50% 50%', scale: 1 },
          { src: singlePieceSrc, label: 'Centre', alt: `${displayName} — close-up centre detail (illustrative)`, pos: '50% 48%', origin: '50% 48%', scale: 1.65 },
          { src: singlePieceSrc, label: 'Left view', alt: `${displayName} — left framing & silhouette (illustrative)`, pos: '22% 54%', origin: '18% 55%', scale: 1.5 },
          { src: singlePieceSrc, label: 'Right view', alt: `${displayName} — right corner & finish (illustrative)`, pos: '78% 54%', origin: '82% 55%', scale: 1.5 },
          { src: singlePieceSrc, label: 'Close-up', alt: `${displayName} — material & surface close-up (illustrative)`, pos: '52% 60%', origin: '52% 60%', scale: 1.95 },
        ];
        badgeText = 'Same piece · 5 views';
        noteText = 'All 5 views show the same illustrative piece (no random mixed products). Actual showroom photos & samples are shared with your written quote.';
      }

      const visual = views.length
        ? `<div class="detail-photo-frame${isCutoutPiece ? ' is-cutout' : ''}">
             <img class="detail-photo" id="detailPhoto" src="${esc(views[0].src)}" alt="${esc(views[0].alt)}" style="object-position:${views[0].pos};transform-origin:${views[0].origin};transform:scale(${views[0].scale})" width="800" height="600">
           </div>
           <div class="gallery-thumbs gallery-thumbs--5" role="group" aria-label="Same product 5 views">
             ${views.map((v, i) => `<button type="button" data-photo="${i}" aria-pressed="${i === 0}" aria-label="${esc(v.label)} (${i + 1} of ${views.length})">
               <span class="thumb-crop${isCutoutPiece ? ' is-cutout' : ''}"><img src="${esc(v.src)}" alt="" style="object-position:${v.pos};transform-origin:${v.origin};transform:scale(${v.scale})" width="200" height="150"></span>
               <span class="thumb-label">${esc(v.label)}</span>
             </button>`).join('')}
           </div>
           <p class="detail-gallery-note">${esc(noteText)}</p>`
        : `${catIcon(p.categoryId)}
           <h3 class="cond" style="font-size:24px;margin:0 0 6px">${esc(p.category)}</h3>
           <p style="margin:0 0 6px;max-width:34ch">Actual product photos will be shared with your written quote.</p>
           <span style="font-size:12px;color:#5d5649;font-weight:700">Category illustration · Not a product photograph</span>`;

      const backHref = FEATURED_CAT_IDS.includes(p.categoryId)
        ? `category.html?cat=${encodeURIComponent(p.categoryId)}`
        : `category.html?cat=all`;

      detailHost.innerHTML = `<div class="detail-layout">
        <div class="detail-visual">${visual}</div>
        <div class="detail-info">
          <p class="eyebrow">${esc(p.category)}</p>
          <h1>${esc(displayName)}</h1>
          ${samplePrice != null ? `<div class="detail-price-box"><strong>${fmtINR(samplePrice)}</strong><span>Sample estimate · Final price confirmed in quote</span></div>` : ''}
          <p style="font-size:15.5px;color:#3f3a31">${esc(curated?.description || (curated?.note ? curated.note + ' — share your measurements, preferred materials and finish to discuss a custom quote with Mangalam Furnitures.' : p.description))}</p>
          <dl class="specs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <div class="detail-buy-row">
            ${curated ? `<button type="button" class="btn-riveted" data-buy-now="${esc(p.id)}"><span class="dot"></span><span>Buy Now ↗</span></button>
            <button type="button" class="btn-yellow btn-cart-add" data-add-cart="${esc(p.id)}">Add to Cart</button>` : `<button type="button" class="btn-riveted" data-quote="${esc(displayName)}"><span class="dot"></span>Get a quote ↗</button>`}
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
          <a href="${backHref}" style="font-weight:800;text-decoration:underline">← More in ${esc(p.category)}</a>
        </div>
      </div>`;

      detailHost.querySelectorAll('[data-photo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.photo);
          const v = views[idx];
          const main = $('#detailPhoto');
          if (main && v) {
            main.src = v.src;
            main.alt = v.alt;
            main.style.objectPosition = v.pos;
            main.style.transformOrigin = v.origin;
            main.style.transform = `scale(${v.scale})`;
          }
          detailHost.querySelectorAll('[data-photo]').forEach((b) => {
            b.setAttribute('aria-pressed', String(b === btn));
          });
        });
      });
    };

    rerenderProductPage = renderProductDetail;
    renderProductDetail();
  }

  /* ---------- Hero Mode Switch (Showroom Film | Lamp Room) + Promo Video ---------- */
  const promoVideo = $('#promoVideo');
  const heroModeBtns = document.querySelectorAll('[data-hero-mode]');
  const heroFilmPanel = $('#film');
  const heroRoomPanel = $('#heroRoomPanel');
  let heroMode = 'film';
  let userPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let inView = true;

  if (heroModeBtns.length && heroFilmPanel && heroRoomPanel && heroSection) {
    const setHeroMode = (mode) => {
      heroMode = mode === 'room' ? 'room' : 'film';
      const isRoom = heroMode === 'room';
      heroSection.classList.toggle('mode-room', isRoom);
      heroSection.classList.toggle('mode-film', !isRoom);
      heroFilmPanel.hidden = isRoom;
      heroRoomPanel.hidden = !isRoom;
      heroModeBtns.forEach((b) => {
        const active = b.dataset.heroMode === heroMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (promoVideo) {
        if (isRoom) {
          promoVideo.pause();
        } else if (inView && !userPaused && !document.hidden) {
          promoVideo.play().catch(() => {});
        }
      }
    };
    heroModeBtns.forEach((b) => {
      b.addEventListener('click', () => setHeroMode(b.dataset.heroMode));
    });
    setHeroMode('film');
  }

  if (promoVideo) {
    const mobileMq = window.matchMedia('(max-width: 720px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const soundOverlay = $('#promoSoundOverlay');
    const ratioBadge = $('#promoRatioBadge');
    let heroUserMuted = false;
    let awaitingUnlock = false;
    let justUnlocked = false;

    const heroSpkOn = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm11.5 3a3.5 3.5 0 0 0-2-3.16v6.32A3.5 3.5 0 0 0 15.5 12z" fill="currentColor"/></svg>';
    const heroSpkOff = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm10.6 3l2.7-2.7-1.4-1.4L13.2 10.6 10.5 7.9 9.1 9.3l2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z" fill="currentColor"/></svg>';

    const syncButtons = () => {
      const audible = !promoVideo.muted && !promoVideo.paused;
      if (soundOverlay) {
        soundOverlay.hidden = false;
        soundOverlay.classList.toggle('is-muted', !audible);
        soundOverlay.setAttribute('aria-pressed', String(audible));
        soundOverlay.setAttribute('aria-label', audible ? 'Mute showroom film sound' : 'Turn showroom film sound on');
        soundOverlay.innerHTML = audible
          ? `${heroSpkOn}<span class="promo-sound-label">${mobileMq.matches ? 'Mute' : 'Sound ON · Mute'}</span>`
          : `${heroSpkOff}<span class="promo-sound-label">${awaitingUnlock && !heroUserMuted ? 'Sound OFF · Tap ON' : (mobileMq.matches ? 'Sound ON' : 'Sound OFF · Turn ON')}</span>`;
      }
    };

    const detachUnlock = () => {
      document.removeEventListener('click', unlockHeroAudio, true);
      document.removeEventListener('pointerup', unlockHeroAudio, true);
      document.removeEventListener('touchend', unlockHeroAudio, true);
      document.removeEventListener('keydown', unlockHeroAudio, true);
    };

    const unlockHeroAudio = (e) => {
      if (e?.target?.closest?.('#promoSoundOverlay, .factory-card, .factory-mute-btn')) return;
      if (heroUserMuted || !awaitingUnlock) {
        detachUnlock();
        return;
      }
      if (e?.target === promoVideo) {
        justUnlocked = true;
        setTimeout(() => { justUnlocked = false; }, 260);
      }
      promoVideo.volume = 1;
      promoVideo.muted = false;
      if (inView && heroMode === 'film' && !document.hidden) {
        const p = promoVideo.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            awaitingUnlock = false;
            detachUnlock();
            syncButtons();
          }).catch(() => {
            // Gesture not yet accepted by browser — keep listeners armed and keep playing muted
            promoVideo.muted = true;
            promoVideo.play().catch(() => {});
            syncButtons();
          });
          return;
        }
      }
      awaitingUnlock = false;
      detachUnlock();
      syncButtons();
    };

    const attachUnlock = () => {
      if (awaitingUnlock) return;
      awaitingUnlock = true;
      document.addEventListener('click', unlockHeroAudio, true);
      document.addEventListener('pointerup', unlockHeroAudio, true);
      document.addEventListener('touchend', unlockHeroAudio, true);
      document.addEventListener('keydown', unlockHeroAudio, true);
    };

    const tryPlayHero = () => {
      if (reducedMotion || heroMode !== 'film' || document.hidden || !inView) return;
      promoVideo.volume = 1;
      promoVideo.muted = heroUserMuted;
      const p = promoVideo.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!promoVideo.muted) {
            awaitingUnlock = false;
            detachUnlock();
          }
          syncButtons();
        }).catch(() => {
          // Browser blocked unmuted autoplay before first gesture — keep video moving muted and auto-unmute on first interaction
          if (!heroUserMuted) {
            promoVideo.muted = true;
            attachUnlock();
            promoVideo.play().catch(() => {});
          }
          syncButtons();
        });
      }
    };

    const applyVariant = () => {
      const isMobile = mobileMq.matches;
      const nextSrc = isMobile ? promoVideo.dataset.srcMobile : promoVideo.dataset.srcDesktop;
      const nextPoster = isMobile ? promoVideo.dataset.posterMobile : promoVideo.dataset.posterDesktop;
      if (ratioBadge) ratioBadge.textContent = isMobile ? '1:1 Square' : '16:9 Widescreen';
      if (promoVideo.poster !== nextPoster && nextPoster) promoVideo.poster = nextPoster;
      if (promoVideo.getAttribute('src') === nextSrc) {
        syncButtons();
        return;
      }

      const wasTime = Number.isFinite(promoVideo.currentTime) ? promoVideo.currentTime : 0;
      promoVideo.setAttribute('src', nextSrc);
      promoVideo.load();
      if (wasTime > 0.2) {
        promoVideo.addEventListener('loadedmetadata', () => {
          promoVideo.currentTime = Math.min(wasTime, Math.max(0, promoVideo.duration - 0.1));
        }, { once: true });
      }
      tryPlayHero();
    };

    applyVariant();
    mobileMq.addEventListener?.('change', applyVariant);

    const togglePlay = () => {
      if (justUnlocked) return;
      if (promoVideo.paused) {
        userPaused = false;
        tryPlayHero();
      } else {
        userPaused = true;
        promoVideo.pause();
      }
    };

    const toggleSound = () => {
      if (promoVideo.muted || awaitingUnlock) {
        // Turning hero sound ON mutes any audible factory reel
        document.querySelectorAll('.factory-video').forEach((fv) => { fv.muted = true; });
        document.querySelectorAll('.factory-card').forEach((fc) => fc.classList.remove('is-audible'));
        document.querySelectorAll('.factory-mute-btn').forEach((mb) => {
          mb.setAttribute('aria-pressed', 'false');
        });
        heroUserMuted = false;
        awaitingUnlock = false;
        detachUnlock();
        promoVideo.muted = false;
        userPaused = false;
        promoVideo.play().catch(() => {});
      } else {
        heroUserMuted = true;
        awaitingUnlock = false;
        detachUnlock();
        promoVideo.muted = true;
      }
      syncButtons();
    };

    promoVideo.addEventListener('click', togglePlay);
    soundOverlay?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSound();
    });

    promoVideo.addEventListener('play', syncButtons);
    promoVideo.addEventListener('pause', syncButtons);
    promoVideo.addEventListener('volumechange', syncButtons);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) promoVideo.pause();
      else if (inView && !userPaused && heroMode === 'film') tryPlayHero();
    });

    if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          inView = e.isIntersecting;
          if (inView && !userPaused && heroMode === 'film' && !document.hidden) {
            tryPlayHero();
          } else if (!inView && !promoVideo.paused) {
            promoVideo.pause();
          }
        });
      }, { threshold: 0.25 });
      vio.observe(promoVideo);
    }

    // Helper so factory reels can cleanly mute hero audio without stopping hero video
    window.__muteMangalamHero = () => {
      heroUserMuted = true;
      awaitingUnlock = false;
      detachUnlock();
      promoVideo.muted = true;
      syncButtons();
    };

    syncButtons();
  }

  /* ---------- Factory Tour Vertical Reels (Always playing & looping muted; tap any reel for sound) ---------- */
  const factoryCards = Array.from(document.querySelectorAll('.factory-card'));
  if (factoryCards.length) {
    const speakerOnSvg = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm11.5 3a3.5 3.5 0 0 0-2-3.16v6.32A3.5 3.5 0 0 0 15.5 12z" fill="currentColor"/></svg>';
    const speakerOffSvg = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm10.6 3l2.7-2.7-1.4-1.4L13.2 10.6 10.5 7.9 9.1 9.3l2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z" fill="currentColor"/></svg>';

    const syncMuteUI = (card, audible) => {
      const muteBtn = card.querySelector('.factory-mute-btn');
      card.classList.toggle('is-audible', audible);
      if (muteBtn) {
        muteBtn.setAttribute('aria-pressed', String(audible));
        muteBtn.setAttribute('aria-label', audible ? 'Mute reel sound' : 'Turn reel sound on');
        muteBtn.innerHTML = audible ? speakerOnSvg : speakerOffSvg;
      }
    };

    const muteOtherReels = (currentVideo) => {
      factoryCards.forEach((other) => {
        const v = other.querySelector('.factory-video');
        if (v && v !== currentVideo) {
          v.muted = true;
          syncMuteUI(other, false);
        }
      });
    };

    const ensureAllPlaying = () => {
      factoryCards.forEach((card) => {
        const v = card.querySelector('.factory-video');
        if (v && v.paused && !document.hidden) {
          v.play().catch(() => {});
        }
      });
    };

    factoryCards.forEach((card) => {
      const video = card.querySelector('.factory-video');
      const muteBtn = card.querySelector('.factory-mute-btn');
      if (!video) return;

      video.muted = true;
      video.loop = true;
      video.play().catch(() => {});

      const toggleSound = (e) => {
        if (e) e.stopPropagation();
        if (video.paused) video.play().catch(() => {});
        if (video.muted) {
          muteOtherReels(video);
          if (typeof window.__muteMangalamHero === 'function') window.__muteMangalamHero();
          video.muted = false;
          syncMuteUI(card, true);
        } else {
          video.muted = true;
          syncMuteUI(card, false);
        }
      };

      video.addEventListener('click', toggleSound);
      muteBtn?.addEventListener('click', toggleSound);
      video.addEventListener('volumechange', () => {
        syncMuteUI(card, !video.muted);
      });
      syncMuteUI(card, !video.muted);
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) ensureAllPlaying();
    });
    if ('IntersectionObserver' in window) {
      const fio = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) ensureAllPlaying();
        });
      }, { threshold: 0.05 });
      const fg = $('#factory');
      if (fg) fio.observe(fg);
    }
  }

  /* ---------- Checkout Page (checkout.html) ---------- */
  function renderCheckoutPage() {
    const root = $('#checkoutRoot');
    if (!root) return;
    const items = loadCart();
    if (!items.length) {
      root.innerHTML = `<div class="checkout-empty">
        <h2>Your cart is empty.</h2>
        <p>Pick any design from our 8 categories to add it to your cart or place a quick order request.</p>
        <a class="btn-yellow" href="category.html?cat=living">Browse Living Room →</a>
      </div>`;
      return;
    }
    const subtotal = cartTotal(items);
    const hasWa = /^[1-9]\d{9,14}$/.test(config.whatsappNumber || '');
    root.innerHTML = `<div class="checkout-grid">
      <section class="checkout-items-col" aria-label="Cart items">
        <h2>Items (${cartCount(items)})</h2>
        <div class="checkout-list">
          ${items.map((entry) => {
            const it = CURATED_BY_ID[entry.id];
            return `<article class="checkout-item">
              <img src="${esc(it.photo)}" alt="${esc(it.title)}" width="120" height="90">
              <div class="checkout-item-info">
                <h3><a href="product.html?id=${encodeURIComponent(entry.id)}">${esc(it.title)}</a></h3>
                <p>${esc(it.note)}</p>
                <div class="checkout-item-bottom">
                  <div class="cart-qty-bar">
                    <button type="button" data-co-dec="${esc(entry.id)}" aria-label="Decrease quantity">−</button>
                    <span>${entry.qty}</span>
                    <button type="button" data-co-inc="${esc(entry.id)}" aria-label="Increase quantity">+</button>
                    <button type="button" class="cart-rem-btn" data-co-rem="${esc(entry.id)}">Remove</button>
                  </div>
                  <strong>${fmtINR(it.price * entry.qty)}</strong>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>

      <aside class="checkout-summary-col" aria-label="Order summary and details">
        <div class="checkout-summary-card">
          <h2>Order summary</h2>
          <div class="cart-subtotal-row">
            <span>Subtotal (${cartCount(items)} item${cartCount(items) === 1 ? '' : 's'})</span>
            <strong>${fmtINR(subtotal)}</strong>
          </div>
          <p class="cart-est-note">Sample estimate only. Delivery, installation and final custom pricing are confirmed in your written quote before payment.</p>
          <form id="checkoutForm" class="checkout-form">
            <label>Full name *
              <input name="name" required maxlength="100" autocomplete="name" placeholder="Your name">
            </label>
            <label>Phone / WhatsApp number *
              <input name="phone" required maxlength="20" autocomplete="tel" placeholder="+91 98XXXXXXXX">
            </label>
            <label>Delivery city &amp; address *
              <textarea name="address" rows="3" required maxlength="500" placeholder="House / street / city / pincode"></textarea>
            </label>
            <label>Size, fabric or notes (optional)
              <textarea name="notes" rows="2" maxlength="1000" placeholder="Any colour, size or custom requirement"></textarea>
            </label>
            <button type="submit" class="btn-riveted checkout-submit-btn"><span class="dot" aria-hidden="true"></span><span>Place Order Request ↓</span></button>
            ${hasWa ? `<button type="button" class="btn-yellow checkout-wa-btn" id="checkoutWaBtn">Send Order on WhatsApp ↗</button>` : ''}
            <p id="checkoutStatus" class="checkout-status" role="status"></p>
          </form>
        </div>
      </aside>
    </div>`;

    root.querySelectorAll('[data-co-inc]').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.coInc, 1)));
    root.querySelectorAll('[data-co-dec]').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.coDec, -1)));
    root.querySelectorAll('[data-co-rem]').forEach((b) => b.addEventListener('click', () => removeCartItem(b.dataset.coRem)));

    const buildSummaryText = (formEl) => {
      const fd = new FormData(formEl);
      const lines = [
        'MANGALAM FURNITURES — ORDER REQUEST (SAMPLE PRICES)',
        '',
        ...items.map((e, i) => {
          const it = CURATED_BY_ID[e.id];
          return `${i + 1}. ${it.title} × ${e.qty} — ${fmtINR(it.price * e.qty)} (est.)`;
        }),
        `Estimated Subtotal: ${fmtINR(subtotal)}`,
        '',
        `Name: ${fd.get('name') || ''}`,
        `Phone: ${fd.get('phone') || ''}`,
        `Address: ${fd.get('address') || ''}`,
        `Notes: ${fd.get('notes') || 'None'}`,
        '',
        'Online payment is not active yet. Please confirm actual photos, finish, dimensions, stock, delivery & final price.',
      ];
      return lines.join('\n');
    };

    const form = $('#checkoutForm');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const st = $('#checkoutStatus');
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      const txt = buildSummaryText(form);
      const url = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Mangalam-order-request.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: fd.get('name'),
            phone: fd.get('phone'),
            address: fd.get('address'),
            notes: fd.get('notes'),
            items: items.map((x) => ({ id: x.id, qty: x.qty })),
          }),
        });
        const out = await res.json().catch(() => ({}));
        if (st) {
          st.textContent = res.ok && out.id
            ? `Order request ${out.id} saved to showroom desk & downloaded! Our team will confirm final availability & pricing.`
            : 'Order request downloaded! Share it with the showroom to confirm availability & final pricing before payment.';
        }
      } catch {
        if (st) st.textContent = 'Order request downloaded! Share it with the showroom to confirm availability & final pricing before payment.';
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    $('#checkoutWaBtn')?.addEventListener('click', () => {
      if (form && form.reportValidity()) {
        window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(buildSummaryText(form))}`, '_blank', 'noopener,noreferrer');
      }
    });

    prefillCheckoutFromCustomer();
  }

  /* ---------- Customer Sign In / Account (reuses /api/customer/* Supabase Auth) ---------- */
  let currentCustomer = null;
  let accountDialog = null;
  let registerMode = false;

  const prefillCheckoutFromCustomer = () => {
    if (!currentCustomer) return;
    const form = $('#checkoutForm');
    if (!form) return;
    if (form.elements.name && !form.elements.name.value) form.elements.name.value = currentCustomer.name || '';
    if (form.elements.phone && !form.elements.phone.value) form.elements.phone.value = currentCustomer.phone || '';
  };

  const syncAuthUI = () => {
    const firstName = currentCustomer?.name ? String(currentCustomer.name).trim().split(/\s+/)[0] : '';
    document.querySelectorAll('[data-open-auth]').forEach((btn) => {
      btn.classList.toggle('is-signed-in', Boolean(currentCustomer));
      btn.setAttribute(
        'aria-label',
        currentCustomer ? `Account: ${currentCustomer.name || currentCustomer.email}` : 'Sign in to your Mangalam account'
      );
    });
    document.querySelectorAll('[data-auth-label]').forEach((el) => {
      el.textContent = currentCustomer ? `${firstName || 'Account'} ▾` : 'Sign in';
    });
    prefillCheckoutFromCustomer();
    if (accountDialog) renderAccountDialog();
  };

  const renderAccountDialog = () => {
    if (!accountDialog) return;
    const signedOutView = $('#accSignedOutView');
    const signedInView = $('#accSignedInView');
    const title = $('#accDialogTitle');
    const intro = $('#accDialogIntro');
    const err = $('#accError');
    if (currentCustomer) {
      if (title) title.textContent = 'Your account';
      if (intro) intro.textContent = 'Signed in to your Mangalam Furnitures customer account.';
      if (signedOutView) signedOutView.hidden = true;
      if (signedInView) {
        signedInView.hidden = false;
        $('#accProfileName').textContent = currentCustomer.name || 'Customer';
        $('#accProfileEmail').textContent = currentCustomer.email || '';
        const phoneEl = $('#accProfilePhone');
        if (phoneEl) {
          phoneEl.textContent = currentCustomer.phone || '';
          phoneEl.hidden = !currentCustomer.phone;
        }
      }
      return;
    }
    if (signedOutView) signedOutView.hidden = false;
    if (signedInView) signedInView.hidden = true;
    if (title) title.textContent = registerMode ? 'Create account' : 'Sign in';
    if (intro) {
      intro.textContent = registerMode
        ? 'Create an account to save your details across the store and Custom Studio.'
        : 'Sign in with the same account you use for the Custom Design Studio.';
    }
    const form = $('#accForm');
    if (form) {
      form.elements.name.parentElement.hidden = !registerMode;
      form.elements.phone.parentElement.hidden = !registerMode;
      form.elements.name.required = registerMode;
      form.elements.phone.required = registerMode;
      form.elements.password.autocomplete = registerMode ? 'new-password' : 'current-password';
    }
    const submitBtn = $('#accSubmitBtn');
    if (submitBtn) submitBtn.textContent = registerMode ? 'Create account →' : 'Sign in →';
    const switchBtn = $('#accSwitchBtn');
    if (switchBtn) switchBtn.textContent = registerMode ? 'Already have an account? Sign in' : 'New here? Create an account';
    if (err) {
      err.textContent = '';
      err.classList.remove('is-info');
    }
  };

  const ensureAuthUI = () => {
    if (accountDialog || !document.querySelector('[data-open-auth]')) return;
    accountDialog = document.createElement('dialog');
    accountDialog.id = 'accountDialog';
    accountDialog.setAttribute('aria-labelledby', 'accDialogTitle');
    accountDialog.innerHTML = `
      <div class="quote-dialog-brand">
        <img src="assets/mangalam-crest-a.png" alt="" width="44" height="37">
        <p class="eyebrow">Mangalam · Customer Account</p>
      </div>
      <button type="button" class="dialog-close" id="accCloseBtn" aria-label="Close account dialog">×</button>
      <h2 id="accDialogTitle">Sign in</h2>
      <p class="account-intro" id="accDialogIntro"></p>

      <div id="accSignedOutView">
        <form id="accForm" class="account-form">
          <label hidden>Full name
            <input name="name" autocomplete="name" maxlength="100" placeholder="Your full name">
          </label>
          <label hidden>Mobile number
            <input name="phone" type="tel" autocomplete="tel" pattern="[6-9][0-9]{9}" title="Enter a 10 digit Indian mobile number" placeholder="10-digit mobile number">
          </label>
          <label>Email address
            <input name="email" type="email" autocomplete="email" required maxlength="150" placeholder="you@example.com">
          </label>
          <label>Password
            <input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="200" required placeholder="At least 8 characters">
          </label>
          <button type="submit" class="btn-riveted account-submit-btn" id="accSubmitBtn">Sign in →</button>
          <p class="account-error" id="accError" role="alert"></p>
        </form>
        <button type="button" class="account-switch-btn" id="accSwitchBtn">New here? Create an account</button>
        <p class="account-note">Used to save your project details for Custom Studio &amp; showroom quotes.</p>
      </div>

      <div id="accSignedInView" hidden>
        <div class="account-profile-card">
          <strong id="accProfileName">Customer</strong>
          <span id="accProfileEmail"></span>
          <span id="accProfilePhone" hidden></span>
        </div>
        <div class="account-signedin-actions">
          <button type="button" class="btn-yellow" id="accOpenCartBtn">Open shopping cart</button>
          <a class="btn-paper" href="customise.html">Open Custom Studio ↗</a>
          <button type="button" class="btn-riveted" id="accSignOutBtn">Sign out</button>
        </div>
      </div>
    `;
    document.body.appendChild(accountDialog);

    $('#accCloseBtn')?.addEventListener('click', () => accountDialog.close());
    accountDialog.addEventListener('click', (e) => {
      if (e.target === accountDialog) accountDialog.close();
    });
    $('#accSwitchBtn')?.addEventListener('click', () => {
      registerMode = !registerMode;
      renderAccountDialog();
    });
    $('#accOpenCartBtn')?.addEventListener('click', () => {
      accountDialog.close();
      openCartDrawer();
    });
    $('#accSignOutBtn')?.addEventListener('click', async () => {
      try {
        await fetch('/api/customer/logout', { method: 'POST' });
      } catch {}
      currentCustomer = null;
      registerMode = false;
      syncAuthUI();
      accountDialog.close();
    });
    $('#accForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const err = $('#accError');
      const submitBtn = $('#accSubmitBtn');
      const data = Object.fromEntries(new FormData(form));
      submitBtn.disabled = true;
      submitBtn.textContent = 'Please wait…';
      if (err) {
        err.textContent = '';
        err.classList.remove('is-info');
      }
      try {
        const res = await fetch('/api/customer/' + (registerMode ? 'register' : 'login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) throw Error(result.error || 'Could not sign in. Please try again.');
        if (result.needsConfirmation) {
          if (err) {
            err.classList.add('is-info');
            err.textContent = result.message || 'Check your email to confirm your account, then sign in.';
          }
          submitBtn.textContent = registerMode ? 'Create account →' : 'Sign in →';
          return;
        }
        currentCustomer = result.customer || null;
        form.reset();
        syncAuthUI();
      } catch (error) {
        if (err) err.textContent = error.message || 'Could not connect. Please try again.';
        submitBtn.textContent = registerMode ? 'Create account →' : 'Sign in →';
      } finally {
        submitBtn.disabled = false;
      }
    });
  };

  function openAccountDialog() {
    ensureAuthUI();
    if (!currentCustomer) registerMode = false;
    renderAccountDialog();
    if (accountDialog && !accountDialog.open) accountDialog.showModal();
  }

  if (document.querySelector('[data-open-auth]')) {
    ensureAuthUI();
    fetch('/api/customer/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        currentCustomer = res?.customer || null;
        syncAuthUI();
      })
      .catch(() => {});
  }

  ensureCartUI();
  syncCartUI();
  syncFromStorefrontApi();

  /* ---------- Restrained Section Reveals (respects prefers-reduced-motion) ---------- */
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('.cat-lookbook-grid, .manifest-board, .factory-card, .flight-case, .service-card, .boarding-pass, .faq-list');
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
