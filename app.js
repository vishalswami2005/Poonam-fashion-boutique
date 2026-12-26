/* ==========================================================================
   Poonam Fashion Boutique — Interactive Storefront Logic
   Filtering | Sliding Indicator | Swatches | Search | Quick View | Cart Drawer
   Wishlist | WhatsApp Checkout | Persistent localStorage
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_CART = 'poonam_boutique_cart_v1';
  const STORAGE_WISHLIST = 'poonam_boutique_wishlist_v1';

  const state = {
    activeCategory: 'all',
    sortBy: 'featured',
    cart: loadJSON(STORAGE_CART, []),
    wishlist: loadJSON(STORAGE_WISHLIST, []),
    activeProduct: null,
    activeSize: null,
    activeSwatch: null,
  };

  function loadJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function formatINR(amount) {
    return `₹${Number(amount).toLocaleString('en-IN')}`;
  }

  function findProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  /* ------------------------------------------------------------------------
     Toast Notifications
     ------------------------------------------------------------------------ */
  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `<span class="toast__dot"></span><span>${message}</span>`;
    container.appendChild(toast);
    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      window.setTimeout(() => toast.remove(), 320);
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     Render Categories Grid
     ------------------------------------------------------------------------ */
  function renderCategories() {
    const grid = document.getElementById('categoriesGrid');
    if (!grid) return;

    grid.innerHTML = CATEGORIES.map(
      (cat, idx) => `
      <a href="#collections" class="category-card tilt-card" data-category-jump="${cat.id}" data-reveal="curtain" data-stagger="${(idx % 3) + 1}" data-cursor="Explore">
        <img class="category-card__img" src="${cat.image}" alt="${cat.title}" loading="lazy" />
        <div class="category-card__overlay">
          <span class="category-card__meta">${cat.count} · ${cat.meta}</span>
          <h3 class="category-card__title">${cat.title}</h3>
          <span class="category-card__cta">
            Shop Edit
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
          </span>
        </div>
      </a>`
    ).join('');

    grid.querySelectorAll('[data-category-jump]').forEach((card) => {
      card.addEventListener('click', () => {
        const catId = card.getAttribute('data-category-jump');
        setCategory(catId);
      });
    });

    if (window.PoonamMotion) {
      window.PoonamMotion.observeNewReveals(grid);
      window.PoonamMotion.initTiltCards(grid);
    }
  }

  /* ------------------------------------------------------------------------
     Render Products Grid with Filter + Sort
     ------------------------------------------------------------------------ */
  function getFilteredProducts() {
    const list =
      state.activeCategory === 'all'
        ? [...PRODUCTS]
        : PRODUCTS.filter((p) => p.category === state.activeCategory);

    switch (state.sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
    return list;
  }

  function renderProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const list = getFilteredProducts();

    grid.innerHTML = list
      .map((p, idx) => {
        const wished = state.wishlist.includes(p.id);
        const badgeClass =
          p.badgeType === 'festive'
            ? 'product-card__badge product-card__badge--festive'
            : p.badgeType === 'sale'
            ? 'product-card__badge product-card__badge--sale'
            : 'product-card__badge';

        return `
        <article class="product-card is-entering" style="animation-delay:${idx * 55}ms" data-product-id="${p.id}">
          <div class="product-card__media" data-cursor="View">
            <img class="product-card__img" src="${p.image}" alt="${p.name}" loading="lazy" data-open-qv="${p.id}" />
            <div class="product-card__tint" aria-hidden="true"></div>
            ${p.badge ? `<span class="${badgeClass}">${p.badge}</span>` : ''}
            <button type="button" class="product-card__wishlist ${wished ? 'is-active' : ''}" aria-label="${wished ? 'Remove from wishlist' : 'Add to wishlist'}" data-wishlist-btn="${p.id}">
              <svg viewBox="0 0 24 24" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </button>
            <div class="product-card__quick-bar">
              <button type="button" class="quick-add-btn" data-quick-add="${p.id}">+ Quick Add</button>
              <button type="button" class="quick-view-btn" data-open-qv="${p.id}">View</button>
            </div>
          </div>
          <div class="product-card__body">
            <span class="product-card__category">${p.categoryLabel}</span>
            <h3 class="product-card__title" data-open-qv="${p.id}">${p.name}</h3>
            <div class="product-card__footer">
              <div class="product-price">
                <span class="product-price__current">${formatINR(p.price)}</span>
                ${p.comparePrice ? `<span class="product-price__compare">${formatINR(p.comparePrice)}</span>` : ''}
              </div>
              <div class="swatches" role="group" aria-label="Color variants">
                ${p.swatches
                  .map(
                    (sw, sIdx) => `
                  <button type="button" class="swatch ${sIdx === 0 ? 'is-active' : ''}" style="background-color:${sw.hex}" title="${sw.name}" aria-label="${sw.name}" data-swatch-tint="${sw.tint || ''}" data-swatch-name="${sw.name}"></button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </article>`;
      })
      .join('');

    // Bind product card actions
    grid.querySelectorAll('[data-open-qv]').forEach((el) => {
      el.addEventListener('click', () => openQuickView(el.getAttribute('data-open-qv')));
    });

    grid.querySelectorAll('[data-quick-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const product = findProduct(btn.getAttribute('data-quick-add'));
        if (!product) return;
        const card = btn.closest('.product-card');
        const activeSw = card?.querySelector('.swatch.is-active');
        const swatchName = activeSw?.getAttribute('data-swatch-name') || product.swatches[0].name;
        addToCart(product.id, product.sizes[0], swatchName);
      });
    });

    grid.querySelectorAll('[data-wishlist-btn]').forEach((btn) => {
      btn.addEventListener('click', () => toggleWishlist(btn.getAttribute('data-wishlist-btn'), btn));
    });

    grid.querySelectorAll('.swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        const group = sw.closest('.swatches');
        group.querySelectorAll('.swatch').forEach((s) => s.classList.remove('is-active'));
        sw.classList.add('is-active');
        const tint = sw.getAttribute('data-swatch-tint');
        const tintLayer = sw.closest('.product-card')?.querySelector('.product-card__tint');
        if (tintLayer) {
          if (tint) {
            tintLayer.style.backgroundColor = tint;
            tintLayer.style.opacity = '0.42';
          } else {
            tintLayer.style.opacity = '0';
          }
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Sliding Pill Indicator for Filter Tabs
     ------------------------------------------------------------------------ */
  function updateFilterIndicator() {
    const tabsWrap = document.getElementById('filterTabs');
    const indicator = document.getElementById('filterIndicator');
    const activeTab = tabsWrap?.querySelector('.filter-tab.is-active');
    if (!tabsWrap || !indicator || !activeTab) return;

    indicator.style.width = `${activeTab.offsetWidth}px`;
    indicator.style.height = `${activeTab.offsetHeight}px`;
    indicator.style.transform = `translate3d(${activeTab.offsetLeft}px, ${activeTab.offsetTop}px, 0)`;
  }

  function setCategory(category) {
    state.activeCategory = category;
    let activeTab = null;
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      const isMatch = tab.getAttribute('data-filter') === category;
      tab.classList.toggle('is-active', isMatch);
      tab.setAttribute('aria-pressed', String(isMatch));
      if (isMatch) activeTab = tab;
    });
    if (activeTab && window.innerWidth <= 768) {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    updateFilterIndicator();
    renderProducts();
  }

  function initFilters() {
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => setCategory(tab.getAttribute('data-filter')));
    });

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderProducts();
      });
    }

    window.addEventListener('resize', updateFilterIndicator, { passive: true });
    window.addEventListener('orientationchange', () => window.setTimeout(updateFilterIndicator, 150), { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateFilterIndicator);
    }
    window.setTimeout(updateFilterIndicator, 140);
  }

  /* ------------------------------------------------------------------------
     Render Lookbook Runway Slides
     ------------------------------------------------------------------------ */
  function renderLookbook() {
    const track = document.getElementById('lookbookTrack');
    if (!track) return;

    track.innerHTML = LOOKBOOK_SLIDES.map(
      (slide) => `
      <div class="lookbook-slide" data-cursor="Drag">
        <div class="lookbook-slide__media">
          <img class="lookbook-slide__img" src="${slide.image}" alt="${slide.title}" loading="lazy" />
          <span class="lookbook-slide__num">${slide.num}</span>
        </div>
        <div class="lookbook-slide__caption">
          <div>
            <h3 class="lookbook-slide__title">${slide.title}</h3>
            <p class="lookbook-slide__sub">${slide.subtitle}</p>
          </div>
          <button type="button" class="lookbook-slide__shop" data-open-qv="${slide.productId}">Shop Look</button>
        </div>
      </div>`
    ).join('');

    track.querySelectorAll('[data-open-qv]').forEach((btn) => {
      btn.addEventListener('click', () => openQuickView(btn.getAttribute('data-open-qv')));
    });
  }

  /* ------------------------------------------------------------------------
     Backdrop & Overlay Management
     ------------------------------------------------------------------------ */
  const backdrop = document.getElementById('backdrop');
  const cartDrawer = document.getElementById('cartDrawer');
  const wishlistDrawer = document.getElementById('wishlistDrawer');
  const mobileNav = document.getElementById('mobileNav');
  const quickViewModal = document.getElementById('quickViewModal');
  const searchOverlay = document.getElementById('searchOverlay');

  function closeAllOverlays() {
    [cartDrawer, wishlistDrawer, mobileNav, quickViewModal, searchOverlay, backdrop].forEach((el) => {
      if (el) el.classList.remove('is-open');
    });
    document.body.classList.remove('no-scroll');
  }

  function openOverlay(el) {
    closeAllOverlays();
    if (!el) return;
    el.classList.add('is-open');
    if (backdrop) backdrop.classList.add('is-open');
    document.body.classList.add('no-scroll');
  }

  /* ------------------------------------------------------------------------
     Shopping Bag (Cart) Logic
     ------------------------------------------------------------------------ */
  function bumpBadge(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('is-bump');
    void el.offsetWidth;
    el.classList.add('is-bump');
  }

  function addToCart(productId, size, swatch) {
    const product = findProduct(productId);
    if (!product) return;

    const existing = state.cart.find(
      (item) => item.id === productId && item.size === size && item.swatch === swatch
    );

    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        id: productId,
        size: size || product.sizes[0],
        swatch: swatch || product.swatches[0].name,
        qty: 1,
      });
    }

    saveJSON(STORAGE_CART, state.cart);
    updateCartUI();
    bumpBadge('cartCount');
    showToast(`Added ${product.name} to your bag`);
  }

  function updateCartQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveJSON(STORAGE_CART, state.cart);
    updateCartUI();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveJSON(STORAGE_CART, state.cart);
    updateCartUI();
  }

  function updateCartUI() {
    const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = state.cart.reduce((sum, i) => {
      const p = findProduct(i.id);
      return sum + (p ? p.price * i.qty : 0);
    }, 0);

    const badge = document.getElementById('cartCount');
    if (badge) {
      badge.textContent = totalQty;
      badge.classList.toggle('is-empty', totalQty === 0);
    }

    const body = document.getElementById('cartBody');
    const subtotalEl = document.getElementById('cartSubtotal');
    const shippingText = document.getElementById('shippingText');
    const shippingFill = document.getElementById('shippingFill');
    const whatsappBtn = document.getElementById('whatsappCheckoutBtn');

    if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);

    const threshold = STORE_CONFIG.freeShippingThreshold;
    if (shippingText && shippingFill) {
      const pct = Math.min(100, (subtotal / threshold) * 100);
      shippingFill.style.width = `${pct}%`;
      if (subtotal === 0) {
        shippingText.textContent = `Complimentary shipping on orders above ${formatINR(threshold)}`;
      } else if (subtotal < threshold) {
        shippingText.textContent = `Add ${formatINR(threshold - subtotal)} more for complimentary shipping`;
      } else {
        shippingText.textContent = 'You have unlocked complimentary shipping across India.';
      }
    }

    if (body) {
      if (state.cart.length === 0) {
        body.innerHTML = `
          <div class="empty-state">
            <h4>Your bag is empty</h4>
            <p>Explore our festive salwar sets, cotton churidars, and modern co-ords to begin curating your look.</p>
          </div>`;
      } else {
        body.innerHTML = state.cart
          .map((item, idx) => {
            const p = findProduct(item.id);
            if (!p) return '';
            return `
            <div class="cart-item">
              <img class="cart-item__img" src="${p.image}" alt="${p.name}" />
              <div>
                <h4 class="cart-item__title">${p.name}</h4>
                <p class="cart-item__meta">${item.swatch} · Size ${item.size} · ${formatINR(p.price)}</p>
                <div class="cart-item__controls">
                  <div class="qty-stepper">
                    <button type="button" aria-label="Decrease quantity" data-qty-dec="${idx}">−</button>
                    <span>${item.qty}</span>
                    <button type="button" aria-label="Increase quantity" data-qty-inc="${idx}">+</button>
                  </div>
                  <button type="button" class="remove-btn" data-remove-idx="${idx}">Remove</button>
                </div>
              </div>
            </div>`;
          })
          .join('');

        body.querySelectorAll('[data-qty-dec]').forEach((b) =>
          b.addEventListener('click', () => updateCartQty(Number(b.getAttribute('data-qty-dec')), -1))
        );
        body.querySelectorAll('[data-qty-inc]').forEach((b) =>
          b.addEventListener('click', () => updateCartQty(Number(b.getAttribute('data-qty-inc')), 1))
        );
        body.querySelectorAll('[data-remove-idx]').forEach((b) =>
          b.addEventListener('click', () => removeCartItem(Number(b.getAttribute('data-remove-idx'))))
        );
      }
    }

    if (whatsappBtn) {
      whatsappBtn.disabled = state.cart.length === 0;
      whatsappBtn.style.opacity = state.cart.length === 0 ? '0.55' : '1';
      whatsappBtn.style.pointerEvents = state.cart.length === 0 ? 'none' : 'auto';
    }
  }

  function checkoutViaWhatsApp() {
    if (!state.cart.length) return;
    const lines = [`Hello ${STORE_CONFIG.name}! I would like to place an order:`, ''];
    let total = 0;

    state.cart.forEach((item, i) => {
      const p = findProduct(item.id);
      if (!p) return;
      const lineTotal = p.price * item.qty;
      total += lineTotal;
      lines.push(`${i + 1}. ${p.name} (${item.swatch}, Size ${item.size}) × ${item.qty} = ${formatINR(lineTotal)}`);
    });

    lines.push('', `Estimated Subtotal: ${formatINR(total)}`);
    const url = `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  }

  /* ------------------------------------------------------------------------
     Wishlist Logic
     ------------------------------------------------------------------------ */
  function toggleWishlist(productId, btnEl) {
    const idx = state.wishlist.indexOf(productId);
    const p = findProduct(productId);
    if (idx === -1) {
      state.wishlist.push(productId);
      if (p) showToast(`Saved ${p.name} to wishlist`);
    } else {
      state.wishlist.splice(idx, 1);
    }

    saveJSON(STORAGE_WISHLIST, state.wishlist);
    updateWishlistUI();

    if (btnEl) {
      const active = state.wishlist.includes(productId);
      btnEl.classList.toggle('is-active', active);
      btnEl.classList.remove('is-pop');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-pop');
      const svg = btnEl.querySelector('svg');
      if (svg) svg.setAttribute('fill', active ? 'currentColor' : 'none');
    } else {
      renderProducts();
    }
    bumpBadge('wishlistCount');
  }

  function updateWishlistUI() {
    const badge = document.getElementById('wishlistCount');
    if (badge) {
      badge.textContent = state.wishlist.length;
      badge.classList.toggle('is-empty', state.wishlist.length === 0);
    }

    const body = document.getElementById('wishlistBody');
    if (!body) return;

    if (!state.wishlist.length) {
      body.innerHTML = `
        <div class="empty-state">
          <h4>No saved pieces yet</h4>
          <p>Tap the heart icon on any piece you love to keep it handy here.</p>
        </div>`;
      return;
    }

    body.innerHTML = state.wishlist
      .map((id) => {
        const p = findProduct(id);
        if (!p) return '';
        return `
        <div class="cart-item">
          <img class="cart-item__img" src="${p.image}" alt="${p.name}" />
          <div>
            <h4 class="cart-item__title">${p.name}</h4>
            <p class="cart-item__meta">${p.categoryLabel} · ${formatINR(p.price)}</p>
            <div class="cart-item__controls">
              <button type="button" class="btn btn--primary" style="padding:0.48rem 1rem;font-size:0.66rem;" data-move-to-bag="${p.id}">Move to Bag</button>
              <button type="button" class="remove-btn" data-remove-wish="${p.id}">Remove</button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    body.querySelectorAll('[data-move-to-bag]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-move-to-bag');
        const p = findProduct(id);
        if (p) addToCart(p.id, p.sizes[0], p.swatches[0].name);
      })
    );

    body.querySelectorAll('[data-remove-wish]').forEach((b) =>
      b.addEventListener('click', () => {
        toggleWishlist(b.getAttribute('data-remove-wish'));
        renderProducts();
      })
    );
  }

  /* ------------------------------------------------------------------------
     Quick View Modal
     ------------------------------------------------------------------------ */
  function openQuickView(productId) {
    const p = findProduct(productId);
    if (!p) return;

    state.activeProduct = p;
    state.activeSize = p.sizes[0];
    state.activeSwatch = p.swatches[0].name;

    document.getElementById('qvImg').src = p.image;
    document.getElementById('qvImg').alt = p.name;
    document.getElementById('qvCategory').textContent = p.categoryLabel;
    document.getElementById('qvTitle').textContent = p.name;
    document.getElementById('qvPrice').textContent = formatINR(p.price);
    document.getElementById('qvCompare').textContent = p.comparePrice ? formatINR(p.comparePrice) : '';
    document.getElementById('qvDesc').textContent = p.description;
    document.getElementById('qvFabric').textContent = p.fabric;
    document.getElementById('qvFit').textContent = p.fit;
    document.getElementById('qvCare').textContent = p.care;

    const sizesWrap = document.getElementById('qvSizes');
    sizesWrap.innerHTML = p.sizes
      .map(
        (s, idx) =>
          `<button type="button" class="size-btn ${idx === 0 ? 'is-active' : ''}" data-qv-size="${s}">${s}</button>`
      )
      .join('');

    sizesWrap.querySelectorAll('[data-qv-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sizesWrap.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.activeSize = btn.getAttribute('data-qv-size');
      });
    });

    const swWrap = document.getElementById('qvSwatches');
    document.getElementById('qvColorLabel').textContent = state.activeSwatch;
    swWrap.innerHTML = p.swatches
      .map(
        (sw, idx) =>
          `<button type="button" class="swatch ${idx === 0 ? 'is-active' : ''}" style="background-color:${sw.hex};width:22px;height:22px;" title="${sw.name}" data-qv-sw="${sw.name}"></button>`
      )
      .join('');

    swWrap.querySelectorAll('[data-qv-sw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        swWrap.querySelectorAll('.swatch').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.activeSwatch = btn.getAttribute('data-qv-sw');
        document.getElementById('qvColorLabel').textContent = state.activeSwatch;
      });
    });

    openOverlay(quickViewModal);
  }

  /* ------------------------------------------------------------------------
     Instant Search Overlay
     ------------------------------------------------------------------------ */
  function renderSearchResults(query) {
    const results = document.getElementById('searchResults');
    if (!results) return;

    const q = query.trim().toLowerCase();
    const matches = q
      ? PRODUCTS.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q) ||
            p.fabric.toLowerCase().includes(q)
        )
      : PRODUCTS.slice(0, 4);

    if (!matches.length) {
      results.innerHTML = `<p style="color:var(--ink-secondary);padding:1rem 0;">No pieces matched “${query}”. Try searching for salwar, cotton, linen, or dupatta.</p>`;
      return;
    }

    results.innerHTML = matches
      .map(
        (p) => `
      <button type="button" class="search-result-card" data-search-qv="${p.id}">
        <img src="${p.image}" alt="${p.name}" />
        <div>
          <strong style="display:block;font-family:var(--font-display);font-size:1.1rem;font-weight:500;">${p.name}</strong>
          <span style="font-size:0.76rem;color:var(--ink-muted);">${p.categoryLabel} · ${formatINR(p.price)}</span>
        </div>
      </button>`
      )
      .join('');

    results.querySelectorAll('[data-search-qv]').forEach((btn) => {
      btn.addEventListener('click', () => openQuickView(btn.getAttribute('data-search-qv')));
    });
  }

  /* ------------------------------------------------------------------------
     Apply Editable Store Details to Footer
     ------------------------------------------------------------------------ */
  function hydrateStoreInfo() {
    const phoneEl = document.getElementById('storePhone');
    const emailEl = document.getElementById('storeEmail');
    const addressEl = document.getElementById('storeAddress');
    const igEl = document.getElementById('storeInstagram');
    const ytEl = document.getElementById('storeYoutube');
    const yearEl = document.getElementById('currentYear');

    if (phoneEl) phoneEl.textContent = STORE_CONFIG.phoneDisplay;
    if (emailEl) {
      emailEl.textContent = STORE_CONFIG.email;
      emailEl.href = `mailto:${STORE_CONFIG.email}`;
    }
    if (addressEl) addressEl.textContent = STORE_CONFIG.address;
    if (igEl) igEl.href = STORE_CONFIG.instagramUrl;
    if (ytEl) ytEl.href = STORE_CONFIG.youtubeUrl;
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  /* ------------------------------------------------------------------------
     Global Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.getElementById('openCartBtn')?.addEventListener('click', () => openOverlay(cartDrawer));
    document.getElementById('openWishlistBtn')?.addEventListener('click', () => openOverlay(wishlistDrawer));
    document.getElementById('openMobileMenuBtn')?.addEventListener('click', () => openOverlay(mobileNav));
    document.getElementById('openSearchBtn')?.addEventListener('click', () => {
      openOverlay(searchOverlay);
      renderSearchResults('');
      window.setTimeout(() => document.getElementById('searchInput')?.focus(), 200);
    });

    document.querySelectorAll('[data-close-overlay]').forEach((btn) => {
      btn.addEventListener('click', closeAllOverlays);
    });

    if (backdrop) backdrop.addEventListener('click', closeAllOverlays);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllOverlays();
    });

    document.getElementById('searchInput')?.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });

    document.getElementById('qvAddToBag')?.addEventListener('click', () => {
      if (!state.activeProduct) return;
      addToCart(state.activeProduct.id, state.activeSize, state.activeSwatch);
      closeAllOverlays();
      window.setTimeout(() => openOverlay(cartDrawer), 180);
    });

    document.getElementById('whatsappCheckoutBtn')?.addEventListener('click', checkoutViaWhatsApp);

    document.querySelectorAll('.mobile-nav__links a').forEach((link) => {
      link.addEventListener('click', closeAllOverlays);
    });

    document.getElementById('newsletterForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletterEmail');
      if (!input || !input.value.trim()) return;
      showToast('Welcome to Poonam Fashion Boutique — check your inbox soon.');
      input.value = '';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateStoreInfo();
    renderCategories();
    renderProducts();
    renderLookbook();
    initFilters();
    updateCartUI();
    updateWishlistUI();
    bindEvents();
  });
})();
