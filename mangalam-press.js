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

  /* ---------- Curated 8-Category × 5-Product Showcase (40 products, 4 studio angles each) ---------- */
  const FEATURED_CAT_IDS = ['living', 'bedroom', 'kitchen', 'wardrobes', 'dining', 'office', 'seating', 'interiors'];
  const CURATED_BY_CAT = {
    living: [
      {
        "id": "living-1",
        "title": "Aarav 3-Seater Contemporary Fabric Sofa",
        "price": 35900,
        "photo": "assets/catalogue/living/aarav-3-seater-fabric-sofa/01-hero.webp",
        "images": [
          "assets/catalogue/living/aarav-3-seater-fabric-sofa/01-hero.webp",
          "assets/catalogue/living/aarav-3-seater-fabric-sofa/02-front.webp",
          "assets/catalogue/living/aarav-3-seater-fabric-sofa/03-side.webp",
          "assets/catalogue/living/aarav-3-seater-fabric-sofa/04-detail.webp"
        ],
        "note": "Sofa Sets (2, 3 and 5 Seater) · Warm Beige & more",
        "description": "Low-profile modern 3-seater sofa crafted for Indian living rooms with breathable warm beige linen-weave upholstery, high-density pocket-spring cushions, solid ash tapered legs, and four coordinated accent pillows.",
        "material": "Kiln-dried Solid Pine & Neem Wood Frame, High-Density 40D Foam, Linen-Weave Performance Fabric, Solid Ash Legs",
        "finish": "Natural Matte Walnut Leg Polish, Stain-Resistant Textured Fabric",
        "dimensions": "84 L × 34 W × 33 H in (213 × 86 × 84 cm)",
        "colours": [
          "Warm Beige",
          "Slate Grey",
          "Olive Green",
          "Terracotta Clay"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "living-2",
        "title": "Vihaan L-Shape Lounge Sectional Sofa",
        "price": 55900,
        "photo": "assets/catalogue/living/vihaan-l-shape-sectional-sofa/01-hero.webp",
        "images": [
          "assets/catalogue/living/vihaan-l-shape-sectional-sofa/01-hero.webp",
          "assets/catalogue/living/vihaan-l-shape-sectional-sofa/02-front.webp",
          "assets/catalogue/living/vihaan-l-shape-sectional-sofa/03-side.webp",
          "assets/catalogue/living/vihaan-l-shape-sectional-sofa/04-detail.webp"
        ],
        "note": "L Shape Sofa · Dove Grey & more",
        "description": "Spacious 5-to-6-seater right-aligned L-shaped sectional sofa designed for apartment corners and open-plan halls. Soft dove-grey chenille upholstery with wide cushioned armrests, deep lounger chaise, and sturdy recessed black plinth legs.",
        "material": "Seasoned Hardwood Frame, HR Foam + Feather-Touch Fiber Backrest, Performance Chenille Fabric",
        "finish": "Matte Woven Chenille, Recessed Ebony Wooden Legs",
        "dimensions": "102 L × 64 W (chaise) × 33 H in (259 × 163 × 84 cm)",
        "colours": [
          "Dove Grey",
          "Warm Oatmeal",
          "Charcoal Blue",
          "Sand Taupe"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "living-3",
        "title": "Nivaan Convertible Pull-Out Sofa Cum Bed",
        "price": 38900,
        "photo": "assets/catalogue/living/nivaan-pull-out-sofa-cum-bed/01-hero.webp",
        "images": [
          "assets/catalogue/living/nivaan-pull-out-sofa-cum-bed/01-hero.webp",
          "assets/catalogue/living/nivaan-pull-out-sofa-cum-bed/02-front.webp",
          "assets/catalogue/living/nivaan-pull-out-sofa-cum-bed/03-side.webp",
          "assets/catalogue/living/nivaan-pull-out-sofa-cum-bed/04-detail.webp"
        ],
        "note": "Sofa Cum Bed · Slate Blue & more",
        "description": "Dual-purpose compact 3-seater sofa that smoothly converts into a comfortable double guest bed using a heavy-duty metal pull-out trundle mechanism. Framed with warm honey Sheesham wooden side arms for enduring Indian elegance.",
        "material": "Solid Sheesham Wood Armrests & Base Frame, Steel Pull-Out Mechanism, Breathable Cotton-Linen Fabric",
        "finish": "Honey Teak Matte Wood Polish, Textured Slate-Blue Fabric",
        "dimensions": "76 L × 36 W (sofa) / 72 W (bed) × 32 H in (193 × 91/183 × 81 cm)",
        "colours": [
          "Slate Blue",
          "Muted Sage",
          "Warm Charcoal",
          "Oat Beige"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "living-4",
        "title": "Kabir Travertine & Fluted Walnut Nested Coffee Table Set",
        "price": 21900,
        "photo": "assets/catalogue/living/kabir-nested-travertine-coffee-table/01-hero.webp",
        "images": [
          "assets/catalogue/living/kabir-nested-travertine-coffee-table/01-hero.webp",
          "assets/catalogue/living/kabir-nested-travertine-coffee-table/02-front.webp",
          "assets/catalogue/living/kabir-nested-travertine-coffee-table/03-side.webp",
          "assets/catalogue/living/kabir-nested-travertine-coffee-table/04-detail.webp"
        ],
        "note": "Centre Tables / Coffee Tables · Beige Travertine / Walnut & more",
        "description": "Sculptural round nested coffee table duo combining honed beige travertine-finish sintered stone tops with curved fluted walnut-wood drum bases. Slides partially together to conserve floor space or separates for effortless hosting.",
        "material": "Sintered Travertine-Look Stone Top, Bent Fluted Ash/Walnut Veneer over BWP Ply Drum Base",
        "finish": "Matte Honed Beige Stone, Warm Natural Walnut Wood Polish",
        "dimensions": "Large: 34 Dia × 16 H in | Small: 24 Dia × 13 H in (86×41 cm | 61×33 cm)",
        "colours": [
          "Beige Travertine / Walnut",
          "White Marble / Smoked Oak",
          "Matte Black / Honey Teak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "living-5",
        "title": "Ishaan Fluted Sheesham TV Unit & Media Console",
        "price": 25900,
        "photo": "assets/catalogue/living/ishaan-fluted-sheesham-tv-unit/01-hero.webp",
        "images": [
          "assets/catalogue/living/ishaan-fluted-sheesham-tv-unit/01-hero.webp",
          "assets/catalogue/living/ishaan-fluted-sheesham-tv-unit/02-front.webp",
          "assets/catalogue/living/ishaan-fluted-sheesham-tv-unit/03-side.webp",
          "assets/catalogue/living/ishaan-fluted-sheesham-tv-unit/04-detail.webp"
        ],
        "note": "TV Units and TV Cabinets · Warm Walnut & more",
        "description": "Streamlined 6-foot media console handcrafted from solid Sheesham wood featuring rounded vertical fluted tambour shutters, two soft-close drawers with brushed brass knobs, concealed rear cable routing, and sleek tapered metal-tipped legs.",
        "material": "Solid Sheesham Wood Frame & Fluted Shutters, Brass Hardware, Matte Black Steel Legs",
        "finish": "Warm Walnut Satin PU Finish, Brushed Antique Brass",
        "dimensions": "72 L × 17 W × 20 H in (183 × 43 × 51 cm)",
        "colours": [
          "Warm Walnut",
          "Honey Teak",
          "Dark Espresso",
          "Natural Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    bedroom: [
      {
        "id": "bedroom-1",
        "title": "Reyaansh King Size Hydraulic Storage Bed",
        "price": 48500,
        "photo": "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/01-hero.webp",
        "images": [
          "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/01-hero.webp",
          "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/02-front.webp",
          "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/03-side.webp",
          "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/04-detail.webp"
        ],
        "note": "King Size Beds / Hydraulic Storage Beds · Warm Walnut & more",
        "description": "Heavy-duty Indian king-size bed engineered with dual gas-lift hydraulic pumps for effortless under-bed access. Showcases rich warm walnut Sheesham grain, gently angled slatted headboard with recessed accent groove, and smooth chamfered corners.",
        "material": "Solid Sheesham Wood & Marine-Grade Ply Base, 150 kg German-Style Gas Hydraulic Lift Mechanism",
        "finish": "Warm Walnut Natural Satin Polish",
        "dimensions": "82 L × 76 W × 42 H in | Mattress: 78 × 72 in (208 × 193 × 107 cm)",
        "colours": [
          "Warm Walnut",
          "Honey Oak",
          "Classic Teak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "bedroom-2",
        "title": "Ananya Upholstered Boucle Queen Platform Bed",
        "price": 41900,
        "photo": "assets/catalogue/bedroom/ananya-upholstered-boucle-queen-bed/01-hero.webp",
        "images": [
          "assets/catalogue/bedroom/ananya-upholstered-boucle-queen-bed/01-hero.webp",
          "assets/catalogue/bedroom/ananya-upholstered-boucle-queen-bed/02-front.webp",
          "assets/catalogue/bedroom/ananya-upholstered-boucle-queen-bed/03-side.webp",
          "assets/catalogue/bedroom/ananya-upholstered-boucle-queen-bed/04-detail.webp"
        ],
        "note": "Queen Size Beds / Upholstered Beds · Oatmeal Cream & more",
        "description": "Boutique-hotel inspired upholstered queen bed wrapped in soft cream oatmeal boucle fabric with dramatic rounded vertical channel tufting on a tall cushioned headboard and gently padded perimeter rails atop low solid oak tapered legs.",
        "material": "Solid Hardwood Internal Structure, High-Density Foam Padding, Textured Boucle Fabric, Solid Oak Legs",
        "finish": "Cream Oatmeal Woven Boucle, Natural Matte Oak Legs",
        "dimensions": "84 L × 66 W × 48 H in | Mattress: 78 × 60 in (213 × 168 × 122 cm)",
        "colours": [
          "Oatmeal Cream",
          "Warm Taupe",
          "Dusty Sage",
          "Dove Grey"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "bedroom-3",
        "title": "Samar Box Storage Solid Wood Bed with Side Drawers",
        "price": 43500,
        "photo": "assets/catalogue/bedroom/samar-box-storage-brass-inlay-bed/01-hero.webp",
        "images": [
          "assets/catalogue/bedroom/samar-box-storage-brass-inlay-bed/01-hero.webp",
          "assets/catalogue/bedroom/samar-box-storage-brass-inlay-bed/02-front.webp",
          "assets/catalogue/bedroom/samar-box-storage-brass-inlay-bed/03-side.webp",
          "assets/catalogue/bedroom/samar-box-storage-brass-inlay-bed/04-detail.webp"
        ],
        "note": "Box Storage Beds · Rich Teak & more",
        "description": "Crafted from solid teak-toned Sheesham wood featuring an understated geometric chevron brass inlay across the headboard and smooth ball-bearing side pull-out box drawers for effortless everyday linen and clothing storage.",
        "material": "Solid Sheesham Wood, Brushed Brass Inlay Strips, Soft-Close Telescopic Drawer Channels",
        "finish": "Rich Teak Satin Polish, Antique Brushed Brass",
        "dimensions": "82 L × 75 W × 40 H in | Mattress: 78 × 72 in (208 × 191 × 102 cm)",
        "colours": [
          "Rich Teak",
          "Warm Walnut",
          "Dark Espresso"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "bedroom-4",
        "title": "Mira Rattan Cane & Walnut Bedside Table",
        "price": 8490,
        "photo": "assets/catalogue/bedroom/mira-fluted-cane-bedside-table/01-hero.webp",
        "images": [
          "assets/catalogue/bedroom/mira-fluted-cane-bedside-table/01-hero.webp",
          "assets/catalogue/bedroom/mira-fluted-cane-bedside-table/02-front.webp",
          "assets/catalogue/bedroom/mira-fluted-cane-bedside-table/03-side.webp",
          "assets/catalogue/bedroom/mira-fluted-cane-bedside-table/04-detail.webp"
        ],
        "note": "Bedside Tables · Walnut / Natural Cane & more",
        "description": "Compact two-drawer nightstand uniting rich warm walnut wood with airy handwoven hexagonal rattan cane paneling on the upper drawer, finished with turned antique brass knobs and mid-century splayed solid wood legs.",
        "material": "Solid Mango/Sheesham Wood Frame, Natural Rattan Cane Webbing, Antique Brass Knobs",
        "finish": "Natural Matte Walnut Polish, Clear-Coated Cane",
        "dimensions": "20 L × 16 W × 22 H in (51 × 41 × 56 cm)",
        "colours": [
          "Walnut / Natural Cane",
          "Honey Oak / Natural Cane",
          "Matte Black / Natural Cane"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "bedroom-5",
        "title": "Kavya Arched Mirror Dressing Table with Stool",
        "price": 19500,
        "photo": "assets/catalogue/bedroom/kavya-arched-vanity-dressing-table/01-hero.webp",
        "images": [
          "assets/catalogue/bedroom/kavya-arched-vanity-dressing-table/01-hero.webp",
          "assets/catalogue/bedroom/kavya-arched-vanity-dressing-table/02-front.webp",
          "assets/catalogue/bedroom/kavya-arched-vanity-dressing-table/03-side.webp",
          "assets/catalogue/bedroom/kavya-arched-vanity-dressing-table/04-detail.webp"
        ],
        "note": "Dressing Tables · Warm Oak / Cream & more",
        "description": "Refined compact bedroom vanity showcasing a tall arched brass-bezel mirror, warm oak fluted-front organizer drawers with soft velvet divider trays, curved side edges, and a matching cream boucle cushioned dressing stool that tucks neatly underneath.",
        "material": "HDHMR / Solid Oak Veneer Frame, 5 mm Copper-Free Mirror, Brushed Brass Rim, Boucle Stool",
        "finish": "Natural Matte Warm Oak, Satin Brushed Brass",
        "dimensions": "36 L × 17 W × 66 H in (table height 30 in) (91 × 43 × 168 cm)",
        "colours": [
          "Warm Oak / Cream",
          "Walnut / Beige",
          "Matte Ivory / Brass"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    kitchen: [
      {
        "id": "kitchen-1",
        "title": "Verma Heritage L-Shape Modular Kitchen",
        "price": 189000,
        "photo": "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/01-hero.webp",
        "images": [
          "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/01-hero.webp",
          "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/02-front.webp",
          "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/03-side.webp",
          "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/04-detail.webp"
        ],
        "note": "L Shape Kitchen · Sage Green / Warm Oak & more",
        "description": "India's bestselling 2BHK/3BHK L-shaped kitchen layout balancing an ergonomic work triangle with effortless elegance. Features handleless J-pull matte sage-green lower cabinets, warm fluted oak overhead shutters, crisp white quartz worktop, and tandem drawer organizers.",
        "material": "BWR Marine Plywood Carcass, HDHMR Shutters, 18 mm Engineered Quartz Top, Hettich/Hafele Soft-Close",
        "finish": "Super-Matte Anti-Fingerprint Sage Green Laminate & Warm Oak Veneer",
        "dimensions": "10 ft × 8 ft Standard L-Run (Customisable to site)",
        "colours": [
          "Sage Green / Warm Oak",
          "Olive / Ivory",
          "Dusty Blue / Walnut"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "kitchen-2",
        "title": "Aurelia U-Shape Luxury Acrylic Modular Kitchen",
        "price": 295000,
        "photo": "assets/catalogue/kitchen/aurelia-u-shape-luxury-acrylic-kitchen/01-hero.webp",
        "images": [
          "assets/catalogue/kitchen/aurelia-u-shape-luxury-acrylic-kitchen/01-hero.webp",
          "assets/catalogue/kitchen/aurelia-u-shape-luxury-acrylic-kitchen/02-front.webp",
          "assets/catalogue/kitchen/aurelia-u-shape-luxury-acrylic-kitchen/03-side.webp",
          "assets/catalogue/kitchen/aurelia-u-shape-luxury-acrylic-kitchen/04-detail.webp"
        ],
        "note": "U Shape Kitchen · Champagne / Smoked Walnut & more",
        "description": "Generous U-shaped modular kitchen engineered for independent homes and joint families needing maximum countertop prep space. Pairs high-gloss champagne taupe acrylic uppers with rich smoked charcoal-walnut lowers, tall oven tower, and white veined quartz wrap-around counters.",
        "material": "HDHMR / BWP Ply Carcass, 1.5 mm High-Gloss German Acrylic Shutters, Calacatta Quartz",
        "finish": "Champagne Taupe Gloss Acrylic & Matte Smoked Walnut Woodgrain",
        "dimensions": "12 ft × 10 ft U-Layout (Customisable)",
        "colours": [
          "Champagne / Smoked Walnut",
          "Pearl White / Charcoal",
          "Cashmere / Teak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "kitchen-3",
        "title": "Solace Compact Straight-Line Modular Kitchen",
        "price": 128000,
        "photo": "assets/catalogue/kitchen/solace-compact-straight-kitchen/01-hero.webp",
        "images": [
          "assets/catalogue/kitchen/solace-compact-straight-kitchen/01-hero.webp",
          "assets/catalogue/kitchen/solace-compact-straight-kitchen/02-front.webp",
          "assets/catalogue/kitchen/solace-compact-straight-kitchen/03-side.webp",
          "assets/catalogue/kitchen/solace-compact-straight-kitchen/04-detail.webp"
        ],
        "note": "Straight Kitchen · Ivory / Terracotta-Oak & more",
        "description": "Smart single-wall modular kitchen designed for sleek studio flats and compact Indian builder floors. Features warm terracotta-teak base cabinets, airy matte ivory upper shutters, concealed hood fascia, pull-out bottle rack, and brushed brass faucet accents.",
        "material": "BWR Marine Ply Carcass, Zero-Bubble Matte Laminate HDHMR Shutters, Engineered White Quartz",
        "finish": "Matte Ivory Upper & Warm Muted Terracotta-Oak Lower",
        "dimensions": "10 ft Linear Run × 2 ft Depth (Customisable)",
        "colours": [
          "Ivory / Terracotta-Oak",
          "Beige / Walnut",
          "Soft Grey / Honey Teak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "kitchen-4",
        "title": "Zenith Parallel Galley Modular Kitchen",
        "price": 225000,
        "photo": "assets/catalogue/kitchen/zenith-parallel-fluted-glass-kitchen/01-hero.webp",
        "images": [
          "assets/catalogue/kitchen/zenith-parallel-fluted-glass-kitchen/01-hero.webp",
          "assets/catalogue/kitchen/zenith-parallel-fluted-glass-kitchen/02-front.webp",
          "assets/catalogue/kitchen/zenith-parallel-fluted-glass-kitchen/03-side.webp",
          "assets/catalogue/kitchen/zenith-parallel-fluted-glass-kitchen/04-detail.webp"
        ],
        "note": "Parallel Kitchen · Slate Navy / White & more",
        "description": "High-efficiency twin-counter parallel kitchen cleanly separating wet washing and dry cooking zones. Elevated with deep slate-navy matte base cabinets, backlit ribbed fluted-glass overhead shutters in matte-black aluminium frames, and pure white quartz worktops.",
        "material": "BWP Waterproof Ply, Fluted Toughened Glass with Aluminium Profile, HDHMR Matte PU Shutters",
        "finish": "Matte Slate Navy & Warm White Quartz, Backlit Ribbed Glass",
        "dimensions": "11 ft × 8 ft Twin Parallel Runs (4 ft Clear Aisle)",
        "colours": [
          "Slate Navy / White",
          "Forest Green / Oak",
          "Charcoal / Greige"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "kitchen-5",
        "title": "Imperial Island Modular Kitchen with Breakfast Counter",
        "price": 465000,
        "photo": "assets/catalogue/kitchen/imperial-island-modular-kitchen/01-hero.webp",
        "images": [
          "assets/catalogue/kitchen/imperial-island-modular-kitchen/01-hero.webp",
          "assets/catalogue/kitchen/imperial-island-modular-kitchen/02-front.webp",
          "assets/catalogue/kitchen/imperial-island-modular-kitchen/03-side.webp",
          "assets/catalogue/kitchen/imperial-island-modular-kitchen/04-detail.webp"
        ],
        "note": "Island Kitchen · Warm Walnut / White Quartz & more",
        "description": "Architectural showpiece kitchen designed for luxury villas and open-plan living-dining halls. Anchored by a monolithic waterfall white Calacatta quartz island with fluted walnut front panel, three upholstered counter stools, and a floor-to-ceiling warm walnut tall cabinetry wall.",
        "material": "Marine BWP Ply, Natural Walnut Veneer with Matte PU, Bookmatched Calacatta Quartz Waterfall",
        "finish": "Satin Warm Walnut Veneer, Veined White Quartz, Brushed Brass Accents",
        "dimensions": "14 ft × 12 ft | Island: 7 ft × 3 ft (Customisable)",
        "colours": [
          "Warm Walnut / White Quartz",
          "Smoked Oak / Grey Marble",
          "Cashmere / Travertine"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    wardrobes: [
      {
        "id": "wardrobes-1",
        "title": "Aaradhya 2-Door Sliding Mirror & Walnut Wardrobe",
        "price": 64900,
        "photo": "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/01-hero.webp",
        "images": [
          "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/01-hero.webp",
          "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/02-front.webp",
          "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/03-side.webp",
          "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/04-detail.webp"
        ],
        "note": "Sliding Door Wardrobe / Mirror Wardrobe · Walnut / Mirror & more",
        "description": "Space-saving floor-to-ceiling 2-door sliding wardrobe eliminating swing clearance in urban bedrooms. Combines a warm horizontal-grain matte walnut sliding panel with a champagne-bronze aluminium framed full-length dressing mirror panel.",
        "material": "BWR Ply / HDHMR Carcass, 5 mm Tempered Mirror, Soft-Close Aluminium Sliding Tracks",
        "finish": "Matte Warm Walnut Laminate & Champagne Bronze Anodized Frame",
        "dimensions": "72 L × 24 W × 84 H in (6 ft × 2 ft × 7 ft; loft optional to 9 ft)",
        "colours": [
          "Walnut / Mirror",
          "Ivory / Mirror",
          "Smoked Oak / Tinted Mirror"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "wardrobes-2",
        "title": "Eshan 4-Door Hinged Matte Wardrobe with Loft",
        "price": 82500,
        "photo": "assets/catalogue/wardrobes/eshan-4-door-hinged-loft-wardrobe/01-hero.webp",
        "images": [
          "assets/catalogue/wardrobes/eshan-4-door-hinged-loft-wardrobe/01-hero.webp",
          "assets/catalogue/wardrobes/eshan-4-door-hinged-loft-wardrobe/02-front.webp",
          "assets/catalogue/wardrobes/eshan-4-door-hinged-loft-wardrobe/03-side.webp",
          "assets/catalogue/wardrobes/eshan-4-door-hinged-loft-wardrobe/04-detail.webp"
        ],
        "note": "Hinged Door Wardrobe / Loft Wardrobe · Cashmere Greige / Oak & more",
        "description": "Floor-to-ceiling 4-door hinged wardrobe topped with matching seamless overhead loft cabinets. Finished in calming anti-fingerprint cashmere greige matte laminate accented by elongated integrated warm oak recessed handles.",
        "material": "HDHMR Shutters, BWR Ply Internal Carcass, Soft-Close Concealed Hinges",
        "finish": "Super-Matte Cashmere Greige & Warm Natural Oak Handles",
        "dimensions": "84 L × 24 W × 96 H in (7 ft × 2 ft × 8 ft incl. loft)",
        "colours": [
          "Cashmere Greige / Oak",
          "Pearl White / Walnut",
          "Sage Mist / Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "wardrobes-3",
        "title": "Celeste Bronze Tinted Glass-Door Display Wardrobe",
        "price": 108000,
        "photo": "assets/catalogue/wardrobes/celeste-bronze-glass-door-wardrobe/01-hero.webp",
        "images": [
          "assets/catalogue/wardrobes/celeste-bronze-glass-door-wardrobe/01-hero.webp",
          "assets/catalogue/wardrobes/celeste-bronze-glass-door-wardrobe/02-front.webp",
          "assets/catalogue/wardrobes/celeste-bronze-glass-door-wardrobe/03-side.webp",
          "assets/catalogue/wardrobes/celeste-bronze-glass-door-wardrobe/04-detail.webp"
        ],
        "note": "Glass Door Wardrobe · Bronze Glass / Black Frame & more",
        "description": "Boutique-luxury 3-door hinged display wardrobe featuring translucent smoky bronze toughened glass framed in ultra-slim matte-black aluminium profiles. Integrated vertical warm LED interior lighting reveals dark walnut shelves, hanging rails, and sleek organizers.",
        "material": "Anodized Aluminium Frame, 6 mm Tinted Bronze Toughened Glass, Walnut Veneer HDHMR Interior",
        "finish": "Smoky Bronze Glass, Matte Black Aluminium, Warm 3000K Internal LED",
        "dimensions": "72 L × 24 W × 84 H in (6 ft × 2 ft × 7 ft)",
        "colours": [
          "Bronze Glass / Black Frame",
          "Smoky Grey Glass / Champagne Frame",
          "Fluted Clear / Black"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "wardrobes-4",
        "title": "Veda Fluted Oak & Champagne Gold Wardrobe",
        "price": 88500,
        "photo": "assets/catalogue/wardrobes/veda-fluted-oak-champagne-wardrobe/01-hero.webp",
        "images": [
          "assets/catalogue/wardrobes/veda-fluted-oak-champagne-wardrobe/01-hero.webp",
          "assets/catalogue/wardrobes/veda-fluted-oak-champagne-wardrobe/02-front.webp",
          "assets/catalogue/wardrobes/veda-fluted-oak-champagne-wardrobe/03-side.webp",
          "assets/catalogue/wardrobes/veda-fluted-oak-champagne-wardrobe/04-detail.webp"
        ],
        "note": "Fluted Wardrobe · Warm Oak / Champagne & more",
        "description": "Statement 3-door modern bedroom wardrobe wrapped in finely machined vertical fluted oak wood slats contrasted with a sleek recessed matte ivory center band and tall brushed champagne-gold tubular bar handles.",
        "material": "CNC-Machined Fluted Oak Veneer HDHMR, Solid Brass-Plated Long Handles, Soft-Close Hardware",
        "finish": "Natural Warm Matte Fluted Oak, Matte Ivory Center Trim, Champagne Gold",
        "dimensions": "72 L × 24 W × 84 H in (6 ft × 2 ft × 7 ft)",
        "colours": [
          "Warm Oak / Champagne",
          "Rich Walnut / Brass",
          "Espresso / Matte Black"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "wardrobes-5",
        "title": "Monarch L-Corner Walk-In Open Wardrobe System",
        "price": 168000,
        "photo": "assets/catalogue/wardrobes/monarch-l-corner-walk-in-wardrobe/01-hero.webp",
        "images": [
          "assets/catalogue/wardrobes/monarch-l-corner-walk-in-wardrobe/01-hero.webp",
          "assets/catalogue/wardrobes/monarch-l-corner-walk-in-wardrobe/02-front.webp",
          "assets/catalogue/wardrobes/monarch-l-corner-walk-in-wardrobe/03-side.webp",
          "assets/catalogue/wardrobes/monarch-l-corner-walk-in-wardrobe/04-detail.webp"
        ],
        "note": "Walk-in Wardrobe / Open Wardrobe · Smoked Walnut & more",
        "description": "Modular boutique open walk-in closet unit crafted in dark smoked walnut veneer. Configured with illuminated double hanging bays, adjustable fold shelves, glass-top pull-out jewelry drawer, dedicated shoe tiers, and sleek trouser organizer.",
        "material": "BWR Ply & Smoked Walnut Veneer, Matte Black Steel Rails, Tempered Clear Glass Tray",
        "finish": "Smoked Dark Walnut Matte PU, Warm Recessed Shelf LEDs",
        "dimensions": "84 L × 60 W (return) × 84 H in (Customisable to room)",
        "colours": [
          "Smoked Walnut",
          "Natural Oak",
          "Charcoal Linen Laminate"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    dining: [
      {
        "id": "dining-1",
        "title": "Aaravya 6-Seater Sintered Stone Dining Set",
        "price": 92500,
        "photo": "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/01-hero.webp",
        "images": [
          "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/01-hero.webp",
          "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/02-front.webp",
          "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/03-side.webp",
          "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/04-detail.webp"
        ],
        "note": "4, 6 and 8 Seater Dining Sets · White Stone / Taupe Chairs & more",
        "description": "Showstopping contemporary 6-seater dining set combining a heat- and stain-resistant white matte sintered stone tabletop over dual fluted dark walnut pedestal legs, accompanied by six curved-back upholstered warm taupe dining chairs.",
        "material": "15 mm Matte Sintered Stone Top, Fluted Solid Walnut Pedestal, Performance Fabric Chairs",
        "finish": "Honed Veined White Stone, Rich Dark Walnut Matte PU, Warm Taupe Fabric",
        "dimensions": "Table: 72 L × 36 W × 30 H in | Chair: 19 L × 21 W × 32 H in",
        "colours": [
          "White Stone / Taupe Chairs",
          "Grey Stone / Charcoal",
          "Travertine / Ivory"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "dining-2",
        "title": "Taksh 4-Seater Solid Sheesham & Cane Dining Set",
        "price": 42900,
        "photo": "assets/catalogue/dining/taksh-4-seater-sheesham-cane-dining-set/01-hero.webp",
        "images": [
          "assets/catalogue/dining/taksh-4-seater-sheesham-cane-dining-set/01-hero.webp",
          "assets/catalogue/dining/taksh-4-seater-sheesham-cane-dining-set/02-front.webp",
          "assets/catalogue/dining/taksh-4-seater-sheesham-cane-dining-set/03-side.webp",
          "assets/catalogue/dining/taksh-4-seater-sheesham-cane-dining-set/04-detail.webp"
        ],
        "note": "4, 6 and 8 Seater Dining Sets · Honey Teak & more",
        "description": "Compact warm dining ensemble built for modern urban apartments. Features a chamfered solid honey-teak Sheesham tabletop on flared legs paired with four breathable woven rattan cane-back wooden chairs with removable ivory linen seat cushions.",
        "material": "100% Solid Sheesham Wood, Natural Rattan Cane Backrest, Ivory Cotton-Linen Cushions",
        "finish": "Natural Honey Teak Matte Wood Polish",
        "dimensions": "Table: 48 L × 34 W × 30 H in | Chair: 18 L × 19 W × 33 H in",
        "colours": [
          "Honey Teak",
          "Warm Walnut",
          "Natural Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "dining-3",
        "title": "Navya 8-Seater Live-Edge Royal Teak Dining Table",
        "price": 74900,
        "photo": "assets/catalogue/dining/navya-8-seater-live-edge-teak-dining-table/01-hero.webp",
        "images": [
          "assets/catalogue/dining/navya-8-seater-live-edge-teak-dining-table/01-hero.webp",
          "assets/catalogue/dining/navya-8-seater-live-edge-teak-dining-table/02-front.webp",
          "assets/catalogue/dining/navya-8-seater-live-edge-teak-dining-table/03-side.webp",
          "assets/catalogue/dining/navya-8-seater-live-edge-teak-dining-table/04-detail.webp"
        ],
        "note": "Dining Tables · Natural Teak / Black Steel & more",
        "description": "Statement architectural 8-seater dining table milled from solid seasoned teak planks showcasing subtle organic live-edge contours, rich matte timber grain, and sculptural matte-black powder-coated steel trestle legs with brass tie-rod accents.",
        "material": "Solid Seasoned Teak Wood Slab (40 mm thick), Powder-Coated Heavy Gauge Steel Base",
        "finish": "Natural Raw Matte Teak Oil, Textured Matte Black Steel",
        "dimensions": "96 L × 40 W × 30 H in (244 × 102 × 76 cm)",
        "colours": [
          "Natural Teak / Black Steel",
          "Walnut Teak / Bronze Base"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "dining-4",
        "title": "Vesper Fluted Walnut & Brass Home Bar Cabinet",
        "price": 38500,
        "photo": "assets/catalogue/dining/vesper-fluted-walnut-bar-cabinet/01-hero.webp",
        "images": [
          "assets/catalogue/dining/vesper-fluted-walnut-bar-cabinet/01-hero.webp",
          "assets/catalogue/dining/vesper-fluted-walnut-bar-cabinet/02-front.webp",
          "assets/catalogue/dining/vesper-fluted-walnut-bar-cabinet/03-side.webp",
          "assets/catalogue/dining/vesper-fluted-walnut-bar-cabinet/04-detail.webp"
        ],
        "note": "Bar Cabinets · Dark Walnut / Brass & more",
        "description": "Compact luxury home bar cabinet styled with curved fluted dark walnut tambour doors, brushed brass frame legs, and a white veined marble top serving ledge. Opens to reveal diamond wine-bottle cubbies, hanging stemware rails, and warm internal lighting.",
        "material": "Walnut Veneer over BWR Ply, Natural White Marble Top Ledge, Brushed Brass Steel Base",
        "finish": "Rich Dark Walnut Satin PU, Honed White Marble, Antique Brushed Brass",
        "dimensions": "36 L × 18 W × 54 H in (91 × 46 × 137 cm)",
        "colours": [
          "Dark Walnut / Brass",
          "Natural Oak / Brass",
          "Matte Black / Gold"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "dining-5",
        "title": "Riva Crockery Display Unit & Sideboard Buffet",
        "price": 49500,
        "photo": "assets/catalogue/dining/riva-crockery-display-buffet-unit/01-hero.webp",
        "images": [
          "assets/catalogue/dining/riva-crockery-display-buffet-unit/01-hero.webp",
          "assets/catalogue/dining/riva-crockery-display-buffet-unit/02-front.webp",
          "assets/catalogue/dining/riva-crockery-display-buffet-unit/03-side.webp",
          "assets/catalogue/dining/riva-crockery-display-buffet-unit/04-detail.webp"
        ],
        "note": "Crockery Units / Buffet Cabinets · Warm Oak / Ivory & more",
        "description": "Dual-zone dining storage uniting a warm oak 3-door lower buffet sideboard with an upper tall twin fluted-glass display hutch illuminated by subtle warm strip LEDs—ideal for showcasing fine dinnerware while hiding everyday serveware.",
        "material": "BWR Ply & Warm Oak Veneer, Ribbed Fluted Toughened Glass, Brushed Brass Pulls",
        "finish": "Natural Warm Oak & Soft Matte Ivory Interior",
        "dimensions": "48 L × 18 W × 76 H in (122 × 46 × 193 cm)",
        "colours": [
          "Warm Oak / Ivory",
          "Walnut / Bronze Glass",
          "Teak / Clear Glass"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    office: [
      {
        "id": "office-1",
        "title": "Apex Walnut & Matte-Black Executive Director Desk",
        "price": 44900,
        "photo": "assets/catalogue/office/apex-walnut-executive-director-desk/01-hero.webp",
        "images": [
          "assets/catalogue/office/apex-walnut-executive-director-desk/01-hero.webp",
          "assets/catalogue/office/apex-walnut-executive-director-desk/02-front.webp",
          "assets/catalogue/office/apex-walnut-executive-director-desk/03-side.webp",
          "assets/catalogue/office/apex-walnut-executive-director-desk/04-detail.webp"
        ],
        "note": "Executive Desks / Office Tables · Smoked Walnut / Black & more",
        "description": "Commanding 6-foot director desk crafted in rich smoked walnut veneer with chamfered edges, integrated dark charcoal leatherette writing pad, fluted modesty front panel, concealed flip-top wire-management box, and side 3-drawer lockable credenza pedestal.",
        "material": "BWR Ply & Smoked Walnut Veneer, Powder-Coated Steel Frame, PU Leatherette Pad",
        "finish": "Rich Smoked Walnut Satin PU, Matte Black Powder Coat",
        "dimensions": "72 L × 34 W × 30 H in (183 × 86 × 76 cm)",
        "colours": [
          "Smoked Walnut / Black",
          "Warm Teak / Charcoal",
          "Dark Espresso / Brass"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "office-2",
        "title": "ErgoPro High-Back Mesh Ergonomic Office Chair",
        "price": 15500,
        "photo": "assets/catalogue/office/ergopro-high-back-mesh-office-chair/01-hero.webp",
        "images": [
          "assets/catalogue/office/ergopro-high-back-mesh-office-chair/01-hero.webp",
          "assets/catalogue/office/ergopro-high-back-mesh-office-chair/02-front.webp",
          "assets/catalogue/office/ergopro-high-back-mesh-office-chair/03-side.webp",
          "assets/catalogue/office/ergopro-high-back-mesh-office-chair/04-detail.webp"
        ],
        "note": "Office Chairs · Charcoal Black & more",
        "description": "All-day posture-support ergonomic chair tailored for corporate executives and hybrid home offices. Features breathable charcoal elastic mesh, adaptive dynamic lumbar cushion, adjustable headrest, 3D PU armrests, multi-lock synchro-tilt, and polished aluminium caster base.",
        "material": "Breathable Korean Mesh, Molded Cold-Cure Foam Seat, Die-Cast Aluminium 5-Star Base",
        "finish": "Matte Charcoal Black & Brushed Silver Aluminium",
        "dimensions": "26 L × 26 W × 46–50 H in (Adjustable Seat: 18–22 in)",
        "colours": [
          "Charcoal Black",
          "Slate Grey",
          "Space Black / Chrome"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "office-3",
        "title": "Scholar Compact Solid Oak Study Table with Hutch",
        "price": 17500,
        "photo": "assets/catalogue/office/scholar-compact-oak-study-table-hutch/01-hero.webp",
        "images": [
          "assets/catalogue/office/scholar-compact-oak-study-table-hutch/01-hero.webp",
          "assets/catalogue/office/scholar-compact-oak-study-table-hutch/02-front.webp",
          "assets/catalogue/office/scholar-compact-oak-study-table-hutch/03-side.webp",
          "assets/catalogue/office/scholar-compact-oak-study-table-hutch/04-detail.webp"
        ],
        "note": "Study Tables · Natural Oak & more",
        "description": "Clutter-free 4-foot Scandinavian-Indian study desk built for students and home offices. Offers two under-desk stationery drawers, a raised minimalist rear desktop hutch shelf with brass retaining bar, smooth chamfered edges, and integrated cable port.",
        "material": "Solid White Oak / Ash Wood Frame, Soft-Close Drawers, Brushed Brass Bar Accent",
        "finish": "Clear Matte Natural Oak Polish",
        "dimensions": "48 L × 24 W × 38 H in (Desk Surface: 30 in) (122 × 61 × 97 cm)",
        "colours": [
          "Natural Oak",
          "Honey Teak",
          "Warm Walnut"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "office-4",
        "title": "Atlas Modular 5-Tier Arched Open Bookshelf",
        "price": 19900,
        "photo": "assets/catalogue/office/atlas-modular-arched-bookshelf/01-hero.webp",
        "images": [
          "assets/catalogue/office/atlas-modular-arched-bookshelf/01-hero.webp",
          "assets/catalogue/office/atlas-modular-arched-bookshelf/02-front.webp",
          "assets/catalogue/office/atlas-modular-arched-bookshelf/03-side.webp",
          "assets/catalogue/office/atlas-modular-arched-bookshelf/04-detail.webp"
        ],
        "note": "Bookshelves · Walnut / Matte Black & more",
        "description": "Architectural arched-crown tall bookshelf pairing rich warm walnut shelves with a slender matte-black steel frame and two lower closed fluted wooden drawers—striking the ideal balance between open display and concealed office/home storage.",
        "material": "Solid Walnut / Veneered HDHMR Shelves, Matte Black Powder-Coated Steel Frame",
        "finish": "Warm Natural Walnut Matte PU, Fine-Textured Matte Black Steel",
        "dimensions": "36 L × 14 W × 76 H in (91 × 36 × 193 cm)",
        "colours": [
          "Walnut / Matte Black",
          "Natural Oak / Brushed Brass",
          "Espresso / Black"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "office-5",
        "title": "Crest Modern Curved Reception Desk",
        "price": 61500,
        "photo": "assets/catalogue/office/crest-modern-curved-reception-desk/01-hero.webp",
        "images": [
          "assets/catalogue/office/crest-modern-curved-reception-desk/01-hero.webp",
          "assets/catalogue/office/crest-modern-curved-reception-desk/02-front.webp",
          "assets/catalogue/office/crest-modern-curved-reception-desk/03-side.webp",
          "assets/catalogue/office/crest-modern-curved-reception-desk/04-detail.webp"
        ],
        "note": "Reception Desks · White / Walnut & more",
        "description": "Welcoming 6-foot commercial reception counter tailored for boutiques, clinics, hotels, and corporate offices. Contrasts seamless crisp matte-white curved Corian paneling with warm vertical walnut wood slat accents and a soft recessed warm LED toe-kick glow.",
        "material": "BWR Ply, Seamless White Acrylic/Corian Solid Surface, Vertical Walnut Wood Slats",
        "finish": "Matte Pure White Solid Surface, Satin Warm Walnut, 3000K LED Cove Base",
        "dimensions": "72 L × 28 W × 42 H in (Inner Worktop: 30 in) (183 × 71 × 107 cm)",
        "colours": [
          "White / Walnut",
          "White / Light Oak",
          "Charcoal / Teak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    seating: [
      {
        "id": "seating-1",
        "title": "Sora Velvet Scalloped Accent Armchair",
        "price": 14500,
        "photo": "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/01-hero.webp",
        "images": [
          "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/01-hero.webp",
          "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/02-front.webp",
          "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/03-side.webp",
          "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/04-detail.webp"
        ],
        "note": "Accent Chairs · Olive Green & more",
        "description": "Statement living-room or bedroom corner armchair upholstered in plush matte olive-green velvet. Sculpted enveloping barrel backrest with subtle vertical channel stitching pairs effortlessly with slim tapered brushed antique-brass steel legs.",
        "material": "Kiln-Dried Frame, 40D Comfort Foam, Stain-Resistant Matte Velvet, Brushed Brass Steel Legs",
        "finish": "Deep Olive Matte Velvet, Satin Antique Brass",
        "dimensions": "30 L × 29 W × 32 H in (Seat Height: 18 in)",
        "colours": [
          "Olive Green",
          "Terracotta Rust",
          "Oatmeal Cream",
          "Midnight Teal"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "seating-2",
        "title": "Terra Mid-Century Walnut & Tan Leather Lounge Chair",
        "price": 24900,
        "photo": "assets/catalogue/seating/terra-walnut-leather-lounge-chair/01-hero.webp",
        "images": [
          "assets/catalogue/seating/terra-walnut-leather-lounge-chair/01-hero.webp",
          "assets/catalogue/seating/terra-walnut-leather-lounge-chair/02-front.webp",
          "assets/catalogue/seating/terra-walnut-leather-lounge-chair/03-side.webp",
          "assets/catalogue/seating/terra-walnut-leather-lounge-chair/04-detail.webp"
        ],
        "note": "Lounge Chairs · Cognac Tan / Walnut & more",
        "description": "Iconic wide low-slung lounge chair handcrafted with a sculpted solid walnut bent-wood frame cradling rich cognac-tan button-tufted leatherette seat and backrest cushions—an effortless reading or living-room focal point.",
        "material": "Solid Walnut Wood Frame, Top-Grain Look Matte Tan Leatherette, High-Density Foam",
        "finish": "Natural Satin Walnut Wood, Pull-Up Cognac Tan Leather",
        "dimensions": "29 L × 32 W × 30 H in (Seat Height: 16 in)",
        "colours": [
          "Cognac Tan / Walnut",
          "Espresso Brown / Teak",
          "Charcoal / Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "seating-3",
        "title": "Aangan Classic Sheesham Rocking Chair",
        "price": 19500,
        "photo": "assets/catalogue/seating/aangan-sheesham-rocking-chair/01-hero.webp",
        "images": [
          "assets/catalogue/seating/aangan-sheesham-rocking-chair/01-hero.webp",
          "assets/catalogue/seating/aangan-sheesham-rocking-chair/02-front.webp",
          "assets/catalogue/seating/aangan-sheesham-rocking-chair/03-side.webp",
          "assets/catalogue/seating/aangan-sheesham-rocking-chair/04-detail.webp"
        ],
        "note": "Rocking Chairs · Honey Walnut / Cream & more",
        "description": "Timeless Indian verandah and living-room rocking chair turned from solid Sheesham wood. Features an ergonomic high slatted spindle backrest, smooth curved armrests, sturdy rockers, and a removable tie-on cream cotton-linen cushion set.",
        "material": "100% Solid Seasoned Sheesham Wood, Removable Cotton-Linen Cushions with Zippers",
        "finish": "Warm Honey Walnut Satin Polish",
        "dimensions": "26 L × 37 W × 40 H in (102 cm tall)",
        "colours": [
          "Honey Walnut / Cream",
          "Rich Teak / Beige",
          "Dark Espresso / Grey"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "seating-4",
        "title": "Malabar Rattan Cane & Teak Armchair",
        "price": 15500,
        "photo": "assets/catalogue/seating/malabar-rattan-cane-teak-armchair/01-hero.webp",
        "images": [
          "assets/catalogue/seating/malabar-rattan-cane-teak-armchair/01-hero.webp",
          "assets/catalogue/seating/malabar-rattan-cane-teak-armchair/02-front.webp",
          "assets/catalogue/seating/malabar-rattan-cane-teak-armchair/03-side.webp",
          "assets/catalogue/seating/malabar-rattan-cane-teak-armchair/04-detail.webp"
        ],
        "note": "Rattan Cane Chairs · Natural Teak / Cane & more",
        "description": "Airy tropical-modern accent chair honoring Indian cane craftsmanship. Built on a geometric solid golden teak wood frame wrapped with handwoven hexagonal natural rattan cane on the angled backrest and wide side panels, paired with an oatmeal linen seat cushion.",
        "material": "Solid Seasoned Teak Wood, Handwoven Natural Rattan Cane Webbing, Oatmeal Linen Cushion",
        "finish": "Clear Matte Natural Teak Oil, Natural Sealed Cane",
        "dimensions": "26 L × 29 W × 31 H in (Seat Height: 17 in)",
        "colours": [
          "Natural Teak / Cane",
          "Walnut / Cane",
          "Matte Black / Cane"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "seating-5",
        "title": "Bistro Swivel Counter Bar Stool",
        "price": 8200,
        "photo": "assets/catalogue/seating/bistro-swivel-counter-bar-stool/01-hero.webp",
        "images": [
          "assets/catalogue/seating/bistro-swivel-counter-bar-stool/01-hero.webp",
          "assets/catalogue/seating/bistro-swivel-counter-bar-stool/02-front.webp",
          "assets/catalogue/seating/bistro-swivel-counter-bar-stool/03-side.webp",
          "assets/catalogue/seating/bistro-swivel-counter-bar-stool/04-detail.webp"
        ],
        "note": "Bar Stools · Saddle Brown / Walnut & more",
        "description": "Versatile height-adjustable swivel bar stool suited for kitchen islands and home bars. Combines a contoured saddle-brown PU leather low-back seat with a sleek matte-black gas-lift column, circular footrest ring, and wide anti-tip weighted base.",
        "material": "Matte Saddle-Brown PU Leather, Molded Bentwood Trim Shell, Powder-Coated Steel Pedestal",
        "finish": "Saddle Brown Stitched Leatherette, Warm Walnut Shell, Matte Black Steel",
        "dimensions": "18 L × 19 W × 34–42 H in (Seat Adjusts: 24–32 in)",
        "colours": [
          "Saddle Brown / Walnut",
          "Charcoal / Black",
          "Olive Tan / Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
    interiors: [
      {
        "id": "interiors-1",
        "title": "Aura Fluted Walnut WPC Wall Panelling System",
        "price": 42500,
        "photo": "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/01-hero.webp",
        "images": [
          "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/01-hero.webp",
          "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/02-front.webp",
          "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/03-side.webp",
          "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/04-detail.webp"
        ],
        "note": "Wall Panelling / Wooden Louvers · Warm Walnut & more",
        "description": "Termite-proof architectural WPC wooden louver wall panelling paired with a smooth matte travertine accent section and recessed vertical 3000K warm LED strip. Instantly elevates TV accent walls, master bed backdrops, and foyers.",
        "material": "High-Density Water/Termite-Proof WPC Louvers & Fluted Charcoal / Veneer Sheet",
        "finish": "Natural Warm Walnut Woodgrain Matte Finish, Recessed LED Channel",
        "dimensions": "Standard Panel: 9.5 ft H × 6.3 in W (Custom Wall Coverage)",
        "colours": [
          "Warm Walnut",
          "Honey Teak",
          "Smoked Charcoal",
          "Natural Oak"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "interiors-2",
        "title": "Kalpana CNC Wooden & Brass Decorative Partition",
        "price": 38900,
        "photo": "assets/catalogue/interiors/kalpana-cnc-wooden-brass-partition/01-hero.webp",
        "images": [
          "assets/catalogue/interiors/kalpana-cnc-wooden-brass-partition/01-hero.webp",
          "assets/catalogue/interiors/kalpana-cnc-wooden-brass-partition/02-front.webp",
          "assets/catalogue/interiors/kalpana-cnc-wooden-brass-partition/03-side.webp",
          "assets/catalogue/interiors/kalpana-cnc-wooden-brass-partition/04-detail.webp"
        ],
        "note": "Decorative Partitions · Warm Teak / Brass & more",
        "description": "Airy floor-to-ceiling hall divider designed to subtly zone foyers, living areas, and dining spaces without blocking natural daylight or Vastu flow. Unites slim vertical solid teak rafters with a laser-cut brass-trimmed geometric jali inset panel.",
        "material": "Solid Teak / HDHMR Rafters, Precision CNC-Cut Jali Core, Brushed Brass Edge Trim",
        "finish": "Satin Warm Teak Polish, Matte Brushed Brass",
        "dimensions": "4 ft W × 9 ft H × 3 in D (Custom Site Height)",
        "colours": [
          "Warm Teak / Brass",
          "Walnut / Matte Black",
          "Ivory / Gold"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "interiors-3",
        "title": "Lumina Modern Layered Cove False Ceiling Design",
        "price": 24900,
        "photo": "assets/catalogue/interiors/lumina-layered-cove-false-ceiling/01-hero.webp",
        "images": [
          "assets/catalogue/interiors/lumina-layered-cove-false-ceiling/01-hero.webp",
          "assets/catalogue/interiors/lumina-layered-cove-false-ceiling/02-front.webp",
          "assets/catalogue/interiors/lumina-layered-cove-false-ceiling/03-side.webp",
          "assets/catalogue/interiors/lumina-layered-cove-false-ceiling/04-detail.webp"
        ],
        "note": "False Ceiling · Pure White / Warm Teak & more",
        "description": "Sleek architectural gypsum false ceiling engineered for modern Indian living and dining halls. Replaces bulky POP with crisp recessed 3000K perimeter cove lighting, slim black magnetic track LEDs, warm teak slat centerpiece strip, and integrated fan mount.",
        "material": "Saint-Gobain / Equivalent Moisture-Resistant Gypsum Board, GI Grid, WPC Wooden Accent Band",
        "finish": "Smooth Matte Architectural White & Warm Teak Slats, 3000K Warm Cove LEDs",
        "dimensions": "Custom Room Area (Shown: 16 ft × 12 ft Living Zone)",
        "colours": [
          "Pure White / Warm Teak",
          "Ivory / Walnut",
          "Minimal Monochrome White"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "interiors-4",
        "title": "Devotion Backlit Corian & Teak Mandir Unit",
        "price": 46900,
        "photo": "assets/catalogue/interiors/devotion-backlit-corian-teak-mandir/01-hero.webp",
        "images": [
          "assets/catalogue/interiors/devotion-backlit-corian-teak-mandir/01-hero.webp",
          "assets/catalogue/interiors/devotion-backlit-corian-teak-mandir/02-front.webp",
          "assets/catalogue/interiors/devotion-backlit-corian-teak-mandir/03-side.webp",
          "assets/catalogue/interiors/devotion-backlit-corian-teak-mandir/04-detail.webp"
        ],
        "note": "Mandir Units · Warm Teak / White Corian & more",
        "description": "Serene contemporary home temple crafted for Indian apartments and bungalows. Pairs solid teak wood base storage drawers and pull-out pooja thali tray with an arched white Corian backlit Om CNC jali backdrop, fluted glass side borders, and tiny brass bells.",
        "material": "Solid Teak / HDHMR Base, Translucent Backlit White Corian Jali, Brushed Brass Bells & Trim",
        "finish": "Warm Teak Satin Finish, Glowing Matte White Corian, 2700K Warm Halo LED",
        "dimensions": "36 L × 18 W × 72 H in (91 × 46 × 183 cm)",
        "colours": [
          "Warm Teak / White Corian",
          "Walnut / Ivory",
          "Pure White / Antique Gold"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      },
      {
        "id": "interiors-5",
        "title": "Veda Foyer Louvered Shoe Cabinet with Bench",
        "price": 31500,
        "photo": "assets/catalogue/interiors/veda-foyer-louvered-shoe-cabinet-bench/01-hero.webp",
        "images": [
          "assets/catalogue/interiors/veda-foyer-louvered-shoe-cabinet-bench/01-hero.webp",
          "assets/catalogue/interiors/veda-foyer-louvered-shoe-cabinet-bench/02-front.webp",
          "assets/catalogue/interiors/veda-foyer-louvered-shoe-cabinet-bench/03-side.webp",
          "assets/catalogue/interiors/veda-foyer-louvered-shoe-cabinet-bench/04-detail.webp"
        ],
        "note": "Shoe Cabinets · Warm Oak / Ivory & more",
        "description": "Thoughtful Indian entryway unit integrating ventilated horizontal louvered shoe-cabinet shutters (holds 16–20 pairs), a cushioned oatmeal seating bench for effortless wear, vertical oak slatted backing, concealed brass coat hooks, and floating display ledge.",
        "material": "BWR Ply & Warm Oak Laminate/Veneer, Solid Wood Louvers, Oatmeal Linen Seat Cushion",
        "finish": "Matte Warm Oak & Soft Ivory Cream, Brushed Brass Hooks",
        "dimensions": "54 L × 15 W × 78 H in (Bench: 18 H in) (137 × 38 × 198 cm)",
        "colours": [
          "Warm Oak / Ivory",
          "Walnut / Beige",
          "Honey Teak / Grey"
        ],
        "stockStatus": "Made to order",
        "isCutout": false
      }
    ],
  };
  let CURATED_LIST = FEATURED_CAT_IDS.flatMap((cid) => (CURATED_BY_CAT[cid] || []).map((item) => ({ ...item, categoryId: cid })));
  let CURATED_BY_ID = Object.fromEntries(CURATED_LIST.map((x) => [x.id, x]));
  let rerenderCategoryPage = null;
  let rerenderProductPage = null;
  const fmtINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  const applyStorefrontSettings = (s = {}) => {
    if (typeof s.whatsappNumber === 'string' && /^[1-9]\d{9,14}$/.test(s.whatsappNumber.replace(/\D+/g, ''))) {
      config.whatsappNumber = s.whatsappNumber.replace(/\D+/g, '');
    }
    if (typeof s.address === 'string' && s.address.trim()) config.address = s.address;
    if (typeof s.hours === 'string' && s.hours.trim()) config.hours = s.hours;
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
      heroWa.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent('Hi Mangalam Furniture — I would like to enquire about furniture / interior work.')}`, '_blank', 'noopener,noreferrer');
      });
    }
  };
  applyStorefrontSettings(config);

  const isQuoteOnly = (item) => Boolean(!item || item.quoteOnly || item.price == null || Number(item.price) <= 0);

  const syncFromStorefrontApi = () => {
    fetch('/api/storefront')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.products) || !data.products.length) return;
        FEATURED_CAT_IDS.forEach((cid) => { CURATED_BY_CAT[cid] = []; });
        data.products.forEach((item) => {
          const cid = item.categoryId;
          if (!CURATED_BY_CAT[cid]) CURATED_BY_CAT[cid] = [];
          CURATED_BY_CAT[cid].push({ ...item, quoteOnly: Boolean(item.quoteOnly || item.price == null || Number(item.price) <= 0) });
        });
        CURATED_LIST = FEATURED_CAT_IDS.flatMap((cid) => (CURATED_BY_CAT[cid] || []).map((item) => ({ ...item, categoryId: cid })));
        CURATED_BY_ID = Object.fromEntries(CURATED_LIST.map((x) => [x.id, x]));
        document.querySelectorAll('.arch-card[data-cat-card]').forEach((card) => {
          const cid = card.dataset.catCard;
          const cnt = (CURATED_BY_CAT[cid] || []).length;
          const meta = card.querySelector('.arch-meta');
          if (meta) meta.textContent = `${cnt} designs`;
          const cname = categories.find((c) => c.id === cid)?.name || cid;
          card.setAttribute('aria-label', `Open ${cname} (${cnt} designs)`);
        });
        if (data.settings) applyStorefrontSettings(data.settings);
        if (typeof rerenderCategoryPage === 'function') rerenderCategoryPage();
        if (typeof rerenderProductPage === 'function') rerenderProductPage();
        if (typeof syncCartUI === 'function') syncCartUI();
      })
      .catch(() => {});
  };

  /* ---------- Clean Slug URL Helpers ---------- */
  const CAT_URL_SLUGS = new Set(['living', 'bedroom', 'kitchen', 'wardrobes', 'dining', 'office', 'seating', 'interiors']);
  const assetUrl = (src) => {
    const s = String(src || '').trim();
    if (!s) return '';
    return /^(https?:|data:|\/)/i.test(s) ? s : '/' + s;
  };
  const getProductSlug = (item) => {
    const m = String(item?.photo || '').match(/catalogue\/[^/]+\/([^/]+)\//i);
    if (m) return m[1].toLowerCase();
    const fallback = String(item?.title || item?.name || item?.id || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return fallback || String(item?.id || 'item');
  };
  const categoryUrl = (catId) => (!catId || catId === 'all' ? '/catalogue' : `/${encodeURIComponent(catId)}`);
  const productUrl = (item) => {
    const cat = CAT_URL_SLUGS.has(item?.categoryId) ? item.categoryId : 'catalogue';
    return `/${cat}/${encodeURIComponent(getProductSlug(item))}`;
  };
  const readCatFromLocation = () => {
    const seg = location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (seg === 'catalogue') return 'all';
    if (CAT_URL_SLUGS.has(seg)) return seg;
    return new URLSearchParams(location.search).get('cat') || 'living';
  };
  const resolveProductFromLocation = () => {
    const m = location.pathname.match(/^\/(living|bedroom|kitchen|wardrobes|dining|office|seating|interiors|catalogue)\/([a-z0-9-]+)\/?$/i);
    if (m) {
      const slug = decodeURIComponent(m[2]).toLowerCase();
      const bySlug = CURATED_LIST.find((x) => getProductSlug(x) === slug || x.id.toLowerCase() === slug)
        || products.find((x) => getProductSlug(x) === slug || String(x.id).toLowerCase() === slug);
      if (bySlug) return bySlug.id;
    }
    return new URLSearchParams(location.search).get('id');
  };

  /* ---------- Persistent Cart (localStorage) + Slide-Over Drawer + Floating Pill ---------- */
  const CART_KEY = 'mangalam_cart_v1';
  const loadCart = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((x) => x && x.id && CURATED_BY_ID[x.id] && !isQuoteOnly(CURATED_BY_ID[x.id]) && Number(x.qty) > 0) : [];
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
    const item = CURATED_BY_ID[id];
    if (!item || isQuoteOnly(item)) return false;
    const items = loadCart();
    const existing = items.find((x) => x.id === id);
    if (existing) existing.qty = Math.min(20, Number(existing.qty) + qty);
    else items.push({ id, qty: Math.min(20, qty) });
    saveCart(items);
    return true;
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
        bodyEl.innerHTML = `<div class="cart-empty"><p>Your cart is empty.</p><a class="btn-yellow" href="/living">Browse products →</a></div>`;
        footEl.innerHTML = '';
      } else {
        bodyEl.innerHTML = items.map((entry) => {
          const item = CURATED_BY_ID[entry.id];
          return `<div class="cart-row">
            <img src="${esc(assetUrl(item.photo))}" alt="${esc(item.title)}" width="76" height="58">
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
          <a class="btn-riveted cart-checkout-btn" href="/checkout"><span class="dot" aria-hidden="true"></span><span>Proceed to Checkout ↗</span></a>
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
      if (addToCart(buyBtn.dataset.buyNow, 1)) location.href = '/checkout';
    }
  });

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
      living: "assets/catalogue/living/aarav-3-seater-fabric-sofa/01-hero.webp",
      bedroom: "assets/catalogue/bedroom/reyaansh-king-hydraulic-storage-bed/01-hero.webp",
      kitchen: "assets/catalogue/kitchen/verma-l-shape-sage-oak-kitchen/01-hero.webp",
      wardrobes: "assets/catalogue/wardrobes/aaradhya-sliding-mirror-walnut-wardrobe/01-hero.webp",
      dining: "assets/catalogue/dining/aaravya-6-seater-sintered-stone-dining-set/01-hero.webp",
      office: "assets/catalogue/office/apex-walnut-executive-director-desk/01-hero.webp",
      seating: "assets/catalogue/seating/sora-velvet-scalloped-accent-chair/01-hero.webp",
      interiors: "assets/catalogue/interiors/aura-fluted-walnut-wpc-wall-panelling/01-hero.webp",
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
        return `<a class="arch-card" href="${categoryUrl(c.id)}" data-cat-card="${esc(c.id)}" aria-label="Open ${esc(c.name)} (${count} designs)">
          <span class="arch-frame">
            ${heroSrc
              ? `<img src="${esc(assetUrl(heroSrc))}" alt="${esc(c.name)} style preview" loading="lazy" width="480" height="600" draggable="false">`
              : catIcon(c.id)}
          </span>
          <span class="arch-title">${esc(getArchLabel(c))}</span>
          <span class="arch-meta">${count} designs</span>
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
        countEl.textContent = catObj ? `${countByCat(catObj.id)} designs · ${catObj.name}` : `${CURATED_LIST.length} curated designs across ${displayCategories.length} categories`;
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
    const reqCat = readCatFromLocation();
    let currentCatId = ALL_TAB_ORDER.includes(reqCat) ? reqCat : 'living';
    if (location.pathname.replace(/\/+$/, '') === '/category' || new URLSearchParams(location.search).has('cat')) {
      history.replaceState({ cat: currentCatId }, '', categoryUrl(currentCatId));
    }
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
          return `<a class="cat-tab${active ? ' is-active' : ''}" role="tab" data-cat-tab="${esc(cid)}" aria-selected="${active}" href="${categoryUrl(cid)}">${esc(tabNames[cid] || cid)}</a>`;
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
        : `${catTitle} (${items.length} Designs) | Mangalam Furnitures`;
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
          : `${catObj?.description || ''} Showing ${items.length} designs.`;
      }

      catGrid.style.setProperty('--cat-dir', String(dir));
      catGrid.classList.remove('is-entering', 'is-exiting');
      catGrid.innerHTML = items.map((item, idx) => {
        const quoteItem = isQuoteOnly(item);
        return `
        <article class="cat-prod-card" style="--i:${Math.min(idx, 8)}">
          <a class="cat-prod-media${item.isCutout ? ' is-cutout' : ''}" href="${productUrl(item)}" aria-label="View details for ${esc(item.title)}">
            <img src="${esc(assetUrl(item.photo))}" alt="${esc(item.title)} — ${esc(catTitle)}" loading="${idx < 6 ? 'eager' : 'lazy'}" width="640" height="480">
          </a>
          <div class="cat-prod-body">
            <h2><a href="${productUrl(item)}">${esc(item.title)}</a></h2>
            <p class="cat-prod-note">${esc(item.note)}</p>
            <div class="price-row">
              <strong>${quoteItem ? 'Quote on request' : fmtINR(item.price) + ' · estimate'}</strong>
            </div>
            ${quoteItem
              ? `<div class="buy-actions-grid buy-actions-grid--single">
                  <button type="button" class="btn-yellow btn-quote-only" data-quote="${esc(item.title)}" aria-label="Request a quote for ${esc(item.title)}">Request a quote ↗</button>
                </div>`
              : `<div class="buy-actions-grid">
                  <button type="button" class="btn-yellow btn-cart-add" data-add-cart="${esc(item.id)}" aria-label="Add ${esc(item.title)} to cart">Add to Cart</button>
                  <button type="button" class="btn-riveted btn-buy-now" data-buy-now="${esc(item.id)}" aria-label="Buy ${esc(item.title)} now"><span>Buy Now ↗</span></button>
                </div>`}
            <a class="cat-prod-viewlink" href="${productUrl(item)}">View details →</a>
          </div>
        </article>`;
      }).join('');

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
        history.pushState({ cat: currentCatId }, '', categoryUrl(currentCatId));
      }

      // Warm up first batch of next category's photos while exiting
      getItemsForCat(currentCatId).slice(0, 9).forEach((item) => {
        const img = new Image();
        img.src = assetUrl(item.photo);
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
      const cid = readCatFromLocation();
      switchCategoryPage(ALL_TAB_ORDER.includes(cid) ? cid : 'living', false);
    });

    rerenderCategoryPage = () => renderCategoryContent(currentCatId, 1, false);
    renderCategoryContent(currentCatId, 1, true);
    requestAnimationFrame(() => pageSlider?.move(true, true));
  }

  /* ---------- Product Detail Page (5 consistent views per product — supports Admin products too) ---------- */
  const detailHost = $('#productDetail');
  if (detailHost && products.length) {
    const renderProductDetail = () => {
      const id = resolveProductFromLocation();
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
        detailHost.innerHTML = `<section class="manifest-board" style="margin-bottom:50px"><h1>Product not found</h1><p>This product link may belong to the previous catalogue.</p><a class="btn-yellow" href="/catalogue">Browse all products →</a></section>`;
        return;
      }
      const canonical = productUrl(curated || p);
      if (location.pathname !== canonical || location.search) {
        history.replaceState(null, '', canonical);
      }
      const displayName = curated?.title || p.name;
      const samplePrice = curated?.price ?? p.price;
      document.title = `${displayName} | Mangalam Furnitures`;
      if ($('#crumb')) $('#crumb').textContent = displayName;

      const record = curated || p;
      const quoteItem = !curated || isQuoteOnly(record);
      const specs = [
        ['Dimensions', record.dimensions], ['Material', record.material],
        ['Finish', record.finish], ['Availability', record.stockStatus],
        ['Colours', Array.isArray(record.colours) && record.colours.join(', ')]
      ].filter(([,value]) => value);
      const sources = [...new Set([record.photo, ...(Array.isArray(record.images) ? record.images : [])].filter(Boolean).map(assetUrl))];
      const visual = sources.length ? `
        <button type="button" class="mf-expand" aria-label="Enlarge product image">
          <img id="detailPhoto" src="${esc(sources[0])}" alt="${esc(displayName)}" fetchpriority="high">
          <span>Enlarge ＋</span>
        </button>
        <div class="mf-strip">${sources.length > 1 ? sources.map((src,i)=>`
          <button type="button" data-photo="${i}" aria-label="View photo ${i+1}" aria-pressed="${!i}"><img src="${esc(src)}" alt=""></button>`).join('') : ''}</div>
        <small role="status" hidden></small>
        <dialog class="mf-light" aria-label="Product photograph"><form method="dialog"><button aria-label="Close photo">Close ×</button></form><img alt="${esc(displayName)}"></dialog>`
        : '<p>Ask the showroom for photos of this design.</p>';

      const backHref = FEATURED_CAT_IDS.includes(p.categoryId)
        ? categoryUrl(p.categoryId)
        : '/catalogue';

      detailHost.innerHTML = `<div class="detail-layout">
        <div class="detail-visual">${visual}</div>
        <div class="detail-info">
          <p class="eyebrow">${esc(p.category)}</p>
          <h1>${esc(displayName)}</h1>
          ${quoteItem
            ? `<div class="detail-price-box"><strong>Quote on request</strong><span>Confirmed after showroom review</span></div>`
            : (samplePrice != null ? `<div class="detail-price-box"><strong>${fmtINR(samplePrice)}</strong><span>Sample estimate · Final price confirmed in quote</span></div>` : '')}
          <p class="mf-note">${esc(record.note || record.description || '')}</p>
          <div class="detail-buy-row">
            ${!quoteItem
              ? `<button type="button" class="btn-riveted" data-buy-now="${esc(p.id)}"><span class="dot"></span><span>Buy Now ↗</span></button>
                 <button type="button" class="btn-yellow btn-cart-add" data-add-cart="${esc(p.id)}">Add to Cart</button>`
              : `<button type="button" class="btn-riveted mf-quote-primary" data-quote="${esc(displayName)}"><span class="dot"></span><span>Request a quote ↗</span></button>`}
          </div>
          <div class="mf-links">
            ${!quoteItem ? `<button type="button" data-quote="${esc(displayName)}">Request a quote</button>` : ''}
            <a href="/customise">Customise ↗</a>
          </div>
          <div class="mf-facts">
            ${record.note && record.description ? `<p>${esc(record.description)}</p>` : ''}
            <dl class="specs">${specs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <p>Ask for exact dimensions, materials and finish options with your quote.</p>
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

      const photo = $('#detailPhoto');
      if (!photo) return;
      const modal = detailHost.querySelector('.mf-light');
      const expand = detailHost.querySelector('.mf-expand');
      const status = detailHost.querySelector('small');
      const buttons = [...detailHost.querySelectorAll('[data-photo]')];
      const check = () => {
        expand.disabled = !photo.naturalWidth;
        status.textContent = expand.disabled ? 'Photo unavailable. Request showroom photos.' : '';
        status.hidden = !expand.disabled;
      };
      photo.onload = photo.onerror = check;
      if (photo.complete) check();
      expand.onclick = () => {
        if (expand.disabled) return;
        modal.querySelector('img').src = photo.src;
        modal.showModal();
      };
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.close();
      });
      let current = 0;
      function select(i) {
        current = (i + sources.length) % sources.length;
        photo.src = sources[current];
        photo.alt = displayName + ' — photo ' + (current+1);
        if (modal.open) modal.querySelector('img').src = sources[current];
        buttons.forEach((b,j)=>b.setAttribute('aria-pressed', String(j===current)));
      }
      buttons.forEach((btn,i)=>btn.onclick=()=>select(i));
      const visualBox = detailHost.querySelector('.detail-visual');
      visualBox?.addEventListener('keydown', (e) => {
        if (sources.length < 2) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          select(current + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          select(current - 1);
        }
      });
      let start;
      expand.addEventListener('touchstart',e=>{start=e.touches[0]}, {passive:true});
      expand.addEventListener('touchend',e=>{
        if (!start || sources.length < 2) return;
        const end=e.changedTouches[0], dx=end.clientX-start.clientX;
        if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)) {
          if(e.cancelable) e.preventDefault();
          select(current+(dx<0?1:-1));
        }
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
        <a class="btn-yellow" href="/living">Browse Living Room →</a>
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
              <img src="${esc(assetUrl(it.photo))}" alt="${esc(it.title)}" width="120" height="90">
              <div class="checkout-item-info">
                <h3><a href="${productUrl(it)}">${esc(it.title)}</a></h3>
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
          <a class="btn-paper" href="/customise">Open Custom Studio ↗</a>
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
