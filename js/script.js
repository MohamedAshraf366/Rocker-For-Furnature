(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const store = {
    get(key, fallback){
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(key, val){
      try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ }
    }
  };

  /* ---------- toasts ---------- */
  const toastStack = $('#toastStack');
  function showToast(message, type = 'success'){
    if (!toastStack) return;
    const el = document.createElement('div');
    el.className = `toast${type === 'error' ? ' error' : ''}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<i class="fa-solid ${type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i><span>${message}</span>`;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .3s ease, transform .3s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 300);
    }, 2400);
  }

  /* ---------- mobile nav ---------- */
  const navToggle   = $('#navToggle');
  const navClose    = $('#navClose');
  const primaryNav  = $('#primaryNav');
  const navBackdrop = $('#navBackdrop');

  function openNav(){
    primaryNav.classList.add('open');
    navBackdrop.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeNav(){
    primaryNav.classList.remove('open');
    navBackdrop.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  navToggle?.addEventListener('click', () => primaryNav.classList.contains('open') ? closeNav() : openNav());
  navClose?.addEventListener('click', closeNav);
  navBackdrop?.addEventListener('click', closeNav);

  /* dropdown (mobile accordion + desktop hover/click) */
  $$('.nav-item.drop').forEach(item => {
    const toggle = $('.drop-toggle', item);
    toggle?.addEventListener('click', (e) => {
      e.preventDefault();
      const isOpen = item.classList.contains('open');
      $$('.nav-item.drop').forEach(other => other !== item && other.classList.remove('open'));
      item.classList.toggle('open', !isOpen);
      toggle.setAttribute('aria-expanded', String(!isOpen));
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-item.drop')) {
      $$('.nav-item.drop').forEach(i => i.classList.remove('open'));
    }
  });

  /* ---------- search overlay ---------- */
  const searchOverlay = $('#searchOverlay');
  const searchToggle  = $('#searchToggle');
  const searchClose   = $('#searchClose');
  const searchInput   = $('#searchInput');
  const searchResults = $('#searchResults');
  const allProducts   = $$('.product-card');

  function openSearch(){
    searchOverlay.classList.add('open');
    searchOverlay.setAttribute('aria-hidden', 'false');
    setTimeout(() => searchInput?.focus(), 150);
  }
  function closeSearch(){
    searchOverlay.classList.remove('open');
    searchOverlay.setAttribute('aria-hidden', 'true');
    searchInput.value = '';
    searchResults.textContent = '';
  }
  searchToggle?.addEventListener('click', () => searchOverlay.classList.contains('open') ? closeSearch() : openSearch());
  searchClose?.addEventListener('click', closeSearch);
  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { searchResults.textContent = ''; return; }
    const matches = allProducts.filter(p => (p.dataset.name || '').toLowerCase().includes(q));
    searchResults.textContent = matches.length
      ? `${matches.length} result${matches.length > 1 ? 's' : ''}: ${matches.map(p => p.dataset.name).join(', ')}`
      : 'No products match your search.';
  });
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = searchInput.value.trim().toLowerCase();
      const first = allProducts.find(p => (p.dataset.name || '').toLowerCase().includes(q));
      if (first) { closeSearch(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
  });

  /* Escape key closes any open overlay */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeNav();
    closeSearch();
    closeCart();
    $$('.nav-item.drop').forEach(i => i.classList.remove('open'));
  });

  /* ---------- banner slider ---------- */
  const slides = $$('.banner-slide');
  const dots   = $$('.banner-dots button');
  let bannerIdx = 0, bannerTimer;
  function showSlide(i){
    slides.forEach((s, idx) => s.classList.toggle('active', idx === i));
    dots.forEach((d, idx) => d.classList.toggle('active', idx === i));
    bannerIdx = i;
  }
  function nextSlide(){ showSlide((bannerIdx + 1) % slides.length); }
  function startBanner(){ bannerTimer = setInterval(nextSlide, 5000); }
  dots.forEach((d, idx) => d.addEventListener('click', () => { showSlide(idx); clearInterval(bannerTimer); startBanner(); }));
  if (slides.length) { showSlide(0); startBanner(); }

  /* ---------- testimonial carousel ---------- */
  const tSlides = $$('.testimonial-slide');
  const tDots   = $$('.testimonial-dots button');
  let tIdx = 0, tTimer;
  function showTestimonial(i){
    tSlides.forEach((s, idx) => s.classList.toggle('active', idx === i));
    tDots.forEach((d, idx) => d.classList.toggle('active', idx === i));
    tIdx = i;
  }
  function nextTestimonial(){ showTestimonial((tIdx + 1) % tSlides.length); }
  function startTestimonials(){ tTimer = setInterval(nextTestimonial, 6000); }
  tDots.forEach((d, idx) => d.addEventListener('click', () => { showTestimonial(idx); clearInterval(tTimer); startTestimonials(); }));
  if (tSlides.length) { showTestimonial(0); startTestimonials(); }

  /* ---------- product category filter ---------- */
  const filterButtons = $$('.chair-type button');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.filter;
      allProducts.forEach(card => {
        const show = cat === 'all' || card.dataset.category === cat;
        card.style.display = show ? '' : 'none';
      });
    });
  });

  /* ---------- wishlist ---------- */
  let wishlist = new Set(store.get('lumiere-wishlist-pro3', []));
  function syncWishlistButtons(){
    $$('.wishlist-btn').forEach(btn => {
      const id = btn.dataset.id;
      btn.classList.toggle('active', wishlist.has(id));
      btn.querySelector('i')?.classList.toggle('fa-solid', wishlist.has(id));
      btn.querySelector('i')?.classList.toggle('fa-regular', !wishlist.has(id));
      btn.setAttribute('aria-pressed', String(wishlist.has(id)));
    });
  }
  $$('.wishlist-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const name = btn.dataset.name || 'Item';
      if (wishlist.has(id)) { wishlist.delete(id); showToast(`Removed "${name}" from wishlist`, 'info'); }
      else { wishlist.add(id); showToast(`Added "${name}" to wishlist ❤️`, 'success'); }
      store.set('lumiere-wishlist-pro3', Array.from(wishlist));
      syncWishlistButtons();
    });
  });
  syncWishlistButtons();

  /* ---------- cart ---------- */
  const cartDrawer   = $('#cartDrawer');
  const cartBackdrop = $('#cartBackdrop');
  const cartOpenBtns = $$('.cart-open');
  const cartCloseBtn = $('#cartClose');
  const cartItemsEl  = $('#cartItems');
  const cartCountEls = $$('.cart-count');
  const cartTotalEl  = $('#cartTotal');

  let cart = store.get('lumiere-cart-pro3', []); // [{id,name,price,image,qty}]

  function money(n){ return `$${n.toFixed(2)}`; }

  function renderCart(){
    const count = cart.reduce((sum, i) => sum + i.qty, 0);
    cartCountEls.forEach(el => { el.textContent = count; el.style.display = count ? 'flex' : 'none'; });

    if (!cart.length) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>
          <p>Your bag is empty.</p>
        </div>`;
      cartTotalEl.textContent = money(0);
      return;
    }

    cartItemsEl.innerHTML = cart.map(item => `
      <div class="cart-line" data-id="${item.id}">
        <img src="${item.image}" alt="">
        <div class="cart-line-info">
          <h5>${item.name}</h5>
          <span>${money(item.price)}</span>
          <div class="cart-line-controls">
            <div class="qty-control">
              <button type="button" class="qty-dec" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" class="qty-inc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="cart-line-remove" aria-label="Remove ${item.name} from cart">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    cartTotalEl.textContent = money(total);
  }

  function persistCart(){ store.set('lumiere-cart-pro3', cart); renderCart(); }

  function addToCart(id, name, price, image){
    const existing = cart.find(i => i.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id, name, price, image, qty: 1 });
    persistCart();
    showToast(`Added "${name}" to your bag ✓`, 'success');
    openCart();
  }

  function openCart(){
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart(){
    cartDrawer?.classList.remove('open');
    cartBackdrop?.classList.remove('open');
    cartDrawer?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  cartOpenBtns.forEach(b => b.addEventListener('click', openCart));
  cartCloseBtn?.addEventListener('click', closeCart);
  cartBackdrop?.addEventListener('click', closeCart);

  cartItemsEl?.addEventListener('click', (e) => {
    const line = e.target.closest('.cart-line');
    if (!line) return;
    const id = line.dataset.id;
    const item = cart.find(i => i.id === id);
    if (!item) return;
    if (e.target.closest('.qty-inc')) item.qty += 1;
    else if (e.target.closest('.qty-dec')) {
      item.qty -= 1;
      if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    } else if (e.target.closest('.cart-line-remove')) {
      cart = cart.filter(i => i.id !== id);
      showToast(`Removed "${item.name}" from bag`, 'info');
    } else { return; }
    persistCart();
  });

  $('#cartCheckout')?.addEventListener('click', () => {
    if (!cart.length) { showToast('Your bag is empty', 'error'); return; }
    showToast('This is a demo — checkout isn\u2019t wired up to a payment provider yet.', 'info');
  });

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (!addBtn) return;
    const card = addBtn.closest('[data-id]');
    if (!card) return;
    addToCart(card.dataset.id, card.dataset.name, parseFloat(card.dataset.price), card.dataset.image);
  });

  renderCart();

  /* ---------- newsletter ---------- */
  const newsletterForm = $('#newsletterForm');
  const newsletterMsg  = $('#newsletterMsg');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#newsletterEmail');
    const email = input.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    newsletterMsg.textContent = valid
      ? 'Thanks for subscribing! Check your inbox for a welcome offer.'
      : 'Please enter a valid email address.';
    newsletterMsg.style.color = valid ? '#C9E3B8' : '#F3B3AC';
    if (valid) input.value = '';
  });

  /* ---------- back to top ---------- */
  const toTop = $('#toTop');
  window.addEventListener('scroll', () => {
    toTop?.classList.toggle('show', window.scrollY > 500);
  }, { passive: true });
  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* close mobile nav when a real link is followed */
  $$('.nav-list a[href]').forEach(a => a.addEventListener('click', () => {
    if (window.innerWidth < 860) closeNav();
  }));
})();
