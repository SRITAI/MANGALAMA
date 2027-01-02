(() => {
  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  const rawSeg = cleanPath.split('/').pop() || '';
  const path = rawSeg.replace(/\.html$/i, '') || 'index';
  const catSegs = new Set(['catalogue', 'living', 'bedroom', 'kitchen', 'wardrobes', 'dining', 'office', 'seating', 'interiors']);
  const isHome = path === 'index';
  const isProduct = path === 'product' || /^\/(living|bedroom|kitchen|wardrobes|dining|office|seating|interiors|catalogue)\/[a-z0-9-]+$/i.test(cleanPath);
  const isCategory = path === 'category' || catSegs.has(path);
  const isCheckout = path === 'checkout';
  const isStudio = path === 'customise';

  if (isStudio) {
    document.body.classList.add('mg-studio-page');
  }

  const icons = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
    custom: '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M2 7V2h5M30 17v5h-5" fill="none" stroke="#cb3829" stroke-width="2" stroke-linecap="square"/><path d="M8.5 11.5V7a2.2 2.2 0 0 1 2.2-2.2h10.6A2.2 2.2 0 0 1 23.5 7v4.5" fill="#cb3829" stroke="#1d1d1a" stroke-width="1.9" stroke-linejoin="round"/><circle cx="13" cy="8.5" r="0.9" fill="#f9f2dc"/><circle cx="19" cy="8.5" r="0.9" fill="#f9f2dc"/><path d="M5.5 12.2a2 2 0 0 1 4 0v1.9h13v-1.9a2 2 0 0 1 4 0V18H5.5z" fill="#f9f2dc" stroke="#1d1d1a" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.5 18l-1.2 3M22.5 18l1.2 3" fill="none" stroke="#1d1d1a" stroke-width="2" stroke-linecap="round"/><path d="M11 21.5h10" fill="none" stroke="#1d1d1a" stroke-width="1.3" stroke-dasharray="2 1.8"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18.5" cy="17" r="1.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.5-8.5-9A5 5 0 0 1 12 6.8 5 5 0 0 1 20.5 11C19 15.5 12 20 12 20z"/></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.2A7 7 0 0 0 5 9.8C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/></svg>',
  };

  function getCounts() {
    let bagCount = 0;
    let savedCount = 0;
    try {
      const bag = JSON.parse(localStorage.getItem('manglam-bag') || '{}');
      if (bag && typeof bag === 'object') {
        bagCount = Object.values(bag).reduce((sum, n) => sum + (Number(n) > 0 ? Number(n) : 0), 0);
      }
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem('manglam-saved') || '[]');
      if (Array.isArray(saved)) savedCount = saved.length;
    } catch {}
    return { bagCount, savedCount };
  }

  function updateBadges() {
    const { bagCount, savedCount } = getCounts();
    document.querySelectorAll('[data-mg-bag-badge]').forEach((el) => {
      el.textContent = bagCount > 99 ? '99+' : String(bagCount);
      el.hidden = bagCount <= 0;
    });
    document.querySelectorAll('[data-mg-saved-badge]').forEach((el) => {
      el.textContent = savedCount > 99 ? '99+' : String(savedCount);
      el.hidden = savedCount <= 0;
    });
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'mg-sheet-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');

  const sheet = document.createElement('aside');
  sheet.className = 'mg-sheet';
  sheet.id = 'mgOptionsSheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'All Mangalam Furniture options');
  sheet.setAttribute('aria-hidden', 'true');

  sheet.innerHTML = `
    <div class="mg-sheet-handle" aria-hidden="true"></div>
    <div class="mg-sheet-head">
      <div>
        <small>Mangalam Mobile Menu</small>
        <strong>All Options</strong>
      </div>
      <button type="button" class="mg-sheet-close" aria-label="Close options">×</button>
    </div>
    <div class="mg-sheet-body">
      <a class="mg-sheet-cta" href="/customise">
        <div>
          <small>Made For Your Home</small>
          <b>Custom Furniture Studio</b>
          <span>Share a photo, pick size, wood, fabric & get a quote</span>
        </div>
        <i aria-hidden="true">↗</i>
      </a>

      <div>
        <div class="mg-sheet-group-title">Quick Actions</div>
        <div class="mg-quick-grid">
          <button type="button" class="mg-tile" data-mg-action="search">
            ${icons.search}<span>Search</span>
          </button>
          <button type="button" class="mg-tile" data-mg-action="saved">
            ${icons.heart}<span>Saved</span>
            <span class="mg-tile-badge" data-mg-saved-badge hidden>0</span>
          </button>
          <a class="mg-tile" href="/checkout">
            ${icons.bag}<span>My Bag</span>
            <span class="mg-tile-badge" data-mg-bag-badge hidden>0</span>
          </a>
          <button type="button" class="mg-tile" data-mg-action="visit">
            ${icons.store}<span>Store</span>
          </button>
        </div>
      </div>

      ${isStudio ? `
      <div>
        <div class="mg-sheet-group-title">Design Studio Controls</div>
        <div class="mg-list-grid">
          <button type="button" class="mg-list-btn" data-mg-action="studio-brief">Review & Send Brief <span>→</span></button>
          <button type="button" class="mg-list-btn" data-mg-action="studio-new">New Furniture Brief <span>＋</span></button>
          <button type="button" class="mg-list-btn" data-mg-action="studio-attach">Add Reference Photo <span>＋</span></button>
        </div>
      </div>` : ''}

      <div>
        <div class="mg-sheet-group-title">Shop By Room</div>
        <div class="mg-room-chips">
          <button type="button" class="mg-chip" data-mg-category="All">All 140 Pieces</button>
          <button type="button" class="mg-chip" data-mg-category="Living">Living</button>
          <button type="button" class="mg-chip" data-mg-category="Bedroom">Bedroom</button>
          <button type="button" class="mg-chip" data-mg-category="Dining">Dining</button>
          <button type="button" class="mg-chip" data-mg-category="Workspace">Workspace</button>
        </div>
      </div>

      <div>
        <div class="mg-sheet-group-title">Explore Everything</div>
        <div class="mg-list-grid">
          <a class="mg-list-btn" href="${isHome ? '#rooms' : '/#rooms'}">Categories <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#collection' : '/#collection'}">Full Collection <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#playroom' : '/#playroom'}">Workshop Play <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#videos' : '/#videos'}">Factory Videos <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#roomJournal' : '/#roomJournal'}">Room Ideas <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#whyManglam' : '/#whyManglam'}">Why Mangalam <span>↗</span></a>
          <a class="mg-list-btn" href="${isHome ? '#story' : '/#story'}">Our Story <span>↗</span></a>
          <button type="button" class="mg-list-btn" data-mg-action="care">Furniture Care <span>↗</span></button>
        </div>
      </div>
    </div>
  `;

  function openSheet() {
    updateBadges();
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('mg-sheet-open');
  }

  function closeSheet() {
    backdrop.classList.remove('is-open');
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('mg-sheet-open');
  }

  if (!isStudio) {
    const dock = document.createElement('div');
    dock.className = 'mg-dock';
    dock.setAttribute('role', 'navigation');
    dock.setAttribute('aria-label', 'Mobile quick navigation');
    dock.innerHTML = `
      <a class="mg-dock-item${isHome ? ' is-active' : ''}" href="${isHome ? '#' : '/'}">
        ${icons.home}<span>Home</span>
      </a>
      <a class="mg-dock-item${isProduct ? ' is-active' : ''}" href="${isHome ? '#collection' : '/#collection'}">
        ${icons.shop}<span>Shop</span>
      </a>
      <a class="mg-dock-item mg-dock-item--custom" href="/customise" aria-label="Custom Furniture Studio">
        ${icons.custom}<span>Custom</span>
      </a>
      <a class="mg-dock-item${isCheckout ? ' is-active' : ''}" href="/checkout">
        ${icons.bag}<span>Bag</span>
        <span class="mg-badge" data-mg-bag-badge hidden>0</span>
      </a>
      <button type="button" class="mg-dock-item" data-mg-open aria-haspopup="dialog" aria-controls="mgOptionsSheet">
        ${icons.more}<span>All</span>
      </button>
    `;
    document.body.append(dock);
    dock.querySelector('[data-mg-open]').addEventListener('click', openSheet);
  } else {
    const studioHeader = document.querySelector('.studio-header');
    if (studioHeader) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'mg-studio-more';
      moreBtn.setAttribute('aria-label', 'All options and studio controls');
      moreBtn.setAttribute('aria-haspopup', 'dialog');
      moreBtn.setAttribute('aria-controls', 'mgOptionsSheet');
      moreBtn.innerHTML = icons.more;
      moreBtn.addEventListener('click', openSheet);
      studioHeader.append(moreBtn);
    }
  }

  document.body.append(backdrop, sheet);

  backdrop.addEventListener('click', closeSheet);
  sheet.querySelector('.mg-sheet-close').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet();
  });

  // Close sheet when tapping an internal anchor link
  sheet.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', closeSheet);
  });

  // Room filter chips
  sheet.querySelectorAll('[data-mg-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.mgCategory;
      closeSheet();
      if (isHome) {
        const filterBtn = document.querySelector(`.filters [data-filter="${category}"]`);
        if (filterBtn) filterBtn.click();
        document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        location.href = `/?category=${encodeURIComponent(category)}#collection`;
      }
    });
  });

  // Action buttons wired to existing site controls
  sheet.querySelectorAll('[data-mg-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.mgAction;
      closeSheet();
      if (action === 'search') {
        if (isHome && document.getElementById('searchButton')) {
          document.getElementById('searchButton').click();
        } else {
          location.href = '/#collection';
        }
      } else if (action === 'saved') {
        if (isHome && document.getElementById('savedButton')) {
          document.getElementById('savedButton').click();
        } else {
          location.href = '/#collection';
        }
      } else if (action === 'visit') {
        if (isHome) {
          document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' });
          document.getElementById('visitButton')?.click();
        } else {
          location.href = '/#visit';
        }
      } else if (action === 'care') {
        if (isHome && document.getElementById('careButton')) {
          document.getElementById('careButton').click();
        } else {
          location.href = '/#story';
        }
      } else if (action === 'studio-brief') {
        document.getElementById('reviewBrief')?.click();
      } else if (action === 'studio-new') {
        document.getElementById('newBrief')?.click();
      } else if (action === 'studio-attach') {
        document.getElementById('attachButton')?.click();
      }
    });
  });

  // Keep live bag/saved counts synced across clicks, changes, and tabs
  updateBadges();
  document.addEventListener('click', () => setTimeout(updateBadges, 60), true);
  window.addEventListener('storage', updateBadges);
  window.addEventListener('pageshow', updateBadges);
})();
