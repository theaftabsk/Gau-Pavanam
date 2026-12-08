/**
 * Gau Pavanam — Interactive UI, Modals, Footer QR & Config Hydration
 */
(function () {
  const cfg = window.GAU_PAVANAM_CONFIG || {};

  function buildWhatsAppUrl(message) {
    const num = (cfg.whatsappNumber || '917416414358').replace(/[^\d]/g, '');
    const text = encodeURIComponent(
      message ||
        'Namaste Gau Pavanam! I visited your website and would like to buy/enquire about your incense products.'
    );
    return `https://wa.me/${num}?text=${text}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hydrateContactInfo() {
    const phoneDisplay = cfg.phoneDisplay || '+91 79810 14358';
    const telHref = `tel:${phoneDisplay.replace(/[^\d+]/g, '')}`;
    const email = cfg.email || 'info@gaupavanam.in';
    const waHref = buildWhatsAppUrl();

    document.querySelectorAll('[data-bind="top-notice"]').forEach((el) => {
      if (cfg.topNotice) el.textContent = cfg.topNotice;
    });
    document.querySelectorAll('[data-bind="tagline"]').forEach((el) => {
      if (cfg.tagline) el.textContent = cfg.tagline;
    });
    document.querySelectorAll('[data-bind="phone-text"]').forEach((el) => {
      el.textContent = phoneDisplay;
    });
    document.querySelectorAll('[data-bind="phone-link"]').forEach((el) => {
      el.setAttribute('href', telHref);
    });
    document.querySelectorAll('[data-bind="email-text"]').forEach((el) => {
      el.textContent = email;
    });
    document.querySelectorAll('[data-bind="email-link"]').forEach((el) => {
      el.setAttribute('href', `mailto:${email}`);
    });
    document.querySelectorAll('[data-bind="wa-link"]').forEach((el) => {
      el.setAttribute('href', waHref);
    });
    document.querySelectorAll('[data-bind="address-text"]').forEach((el) => {
      if (cfg.address) el.textContent = cfg.address;
    });
    document.querySelectorAll('[data-bind="year"]').forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function getLiveSiteUrl() {
    if (cfg.domainUrl) {
      return cfg.domainUrl;
    }
    const loc = window.location;
    if (
      loc &&
      (loc.protocol === 'https:' || loc.protocol === 'http:') &&
      loc.hostname &&
      loc.hostname !== 'localhost' &&
      loc.hostname !== '127.0.0.1'
    ) {
      return loc.origin;
    }
    return 'https://www.gaupavanam.in/';
  }

  function renderFooterQr() {
    const container = document.getElementById('footerQrCode');
    if (!container) return;
    const permanentUrl = cfg.domainUrl || 'https://www.gaupavanam.in/';
    // Use the verified permanent QR SVG asset, with live GauQR fallback if needed
    container.innerHTML = `<img src="qr-code/gau-pavanam-qr.svg" alt="Scan QR code to visit ${escapeHtml(permanentUrl)}" loading="lazy" />`;
  }

  function renderProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid || !Array.isArray(cfg.products)) return;
    const defaultShopUrl = cfg.shopUrl || 'https://shop.gaupavanam.in/';

    grid.innerHTML = cfg.products
      .map((item) => {
        const targetUrl = item.shopUrl || defaultShopUrl;
        const specsHtml = (item.specs || [])
          .slice(0, 3)
          .map((s) => `<span class="product-spec-pill">${escapeHtml(s)}</span>`)
          .join('');
        const badgeHtml = item.badge
          ? `<span class="product-badge">${escapeHtml(item.badge)}</span>`
          : '';
        return `
          <article class="product-card" data-category="${escapeHtml(item.category)}">
            <div class="product-glare" aria-hidden="true"></div>
            <a href="${escapeHtml(targetUrl)}" class="product-media" aria-label="Buy or view ${escapeHtml(item.name)} on Gau Pavanam Shop">
              <div class="product-media-inner">
                ${badgeHtml}
                <img src="${escapeHtml(item.image)}" alt="Gau Pavanam ${escapeHtml(item.name)}" loading="lazy" />
              </div>
            </a>
            <div class="product-body">
              <h3 class="product-title">${escapeHtml(item.name)}</h3>
              <p class="product-desc">${escapeHtml(item.shortDesc || item.description)}</p>
              <div class="product-specs-row">${specsHtml}</div>
              <div class="product-actions-row">
                <a href="${escapeHtml(targetUrl)}" class="btn btn-buy btn-sm">
                  Buy Now
                </a>
                <a href="${escapeHtml(targetUrl)}" class="btn btn-outline-brown btn-sm">
                  Details &rarr;
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function applyProductFilter(filter) {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach((b) => {
      const active = (b.getAttribute('data-filter') || 'all') === filter;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('.product-card').forEach((card) => {
      const cat = card.getAttribute('data-category');
      const show = filter === 'all' || cat === filter;
      card.classList.toggle('is-hidden', !show);
    });
  }

  function setupFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyProductFilter(btn.getAttribute('data-filter') || 'all');
      });
    });

    document.querySelectorAll('[data-filter-jump]').forEach((link) => {
      link.addEventListener('click', () => {
        const targetFilter = link.getAttribute('data-filter-jump') || 'all';
        applyProductFilter(targetFilter);
      });
    });

    // Apply ?category=... query parameter if present (e.g. products.html?category=agarbatti)
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category');
    if (initialCat) {
      applyProductFilter(initialCat);
    }
  }

  function setupProductModal() {
    const modal = document.getElementById('productModal');
    const closeBtn = document.getElementById('productModalClose');
    const grid = document.getElementById('productsGrid');
    if (!modal || !grid) return;

    const imgEl = document.getElementById('modalProductImg');
    const catEl = document.getElementById('modalProductCat');
    const titleEl = document.getElementById('modalProductTitle');
    const descEl = document.getElementById('modalProductDesc');
    const specsEl = document.getElementById('modalProductSpecs');
    const packEl = document.getElementById('modalPackNote');
    const waEl = document.getElementById('modalWaBtn');

    // Inject interactive Pack Quantity selector if not already present
    let qtyWrap = modal.querySelector('.modal-qty-wrap');
    if (!qtyWrap && waEl) {
      qtyWrap = document.createElement('div');
      qtyWrap.className = 'modal-qty-wrap';
      qtyWrap.innerHTML = `
        <span class="qty-label">Select Pack Quantity:</span>
        <div class="qty-pills">
          <button type="button" class="qty-pill is-active" data-qty="1 Pack">1 Pack</button>
          <button type="button" class="qty-pill" data-qty="3 Packs">3 Packs</button>
          <button type="button" class="qty-pill" data-qty="5 Packs">5 Packs</button>
          <button type="button" class="qty-pill" data-qty="12 Packs (Box / Wholesale)">12 Packs (Box)</button>
        </div>
      `;
      specsEl.insertAdjacentElement('afterend', qtyWrap);
    }

    let currentProduct = null;
    let selectedQty = '1 Pack';

    function updateModalWaHref() {
      if (!currentProduct || !waEl) return;
      waEl.href = buildWhatsAppUrl(
        `Namaste Gau Pavanam! I would like to buy "${currentProduct.name}" — Quantity: ${selectedQty}. Please share price & delivery details.`
      );
      waEl.textContent = `Order ${selectedQty} on WhatsApp \u2192`;
    }

    qtyWrap?.addEventListener('click', (e) => {
      const pill = e.target.closest('.qty-pill');
      if (!pill) return;
      selectedQty = pill.getAttribute('data-qty') || '1 Pack';
      qtyWrap.querySelectorAll('.qty-pill').forEach((p) => p.classList.toggle('is-active', p === pill));
      updateModalWaHref();
    });

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.view-product-btn');
      if (!btn) return;
      const item = (cfg.products || [])[Number(btn.getAttribute('data-index'))];
      if (!item) return;

      currentProduct = item;
      selectedQty = '1 Pack';
      qtyWrap?.querySelectorAll('.qty-pill').forEach((p, idx) => p.classList.toggle('is-active', idx === 0));

      imgEl.src = item.image;
      imgEl.alt = `Gau Pavanam ${item.name}`;
      catEl.textContent = item.categoryLabel;
      titleEl.textContent = item.name;
      descEl.textContent = item.description;
      packEl.textContent = item.packNote || '';
      specsEl.innerHTML = (item.specs || [])
        .map((s) => `<span class="spec-chip">${escapeHtml(s)}</span>`)
        .join('');
      updateModalWaHref();

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    });

    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  function setupGallery() {
    const grid = document.getElementById('galleryGrid');
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightboxImg');
    const lbCaption = document.getElementById('lightboxCaption');
    const lbClose = document.getElementById('lightboxClose');

    if (grid && Array.isArray(cfg.gallery)) {
      grid.innerHTML = cfg.gallery
        .map(
          (item, idx) => `
            <button type="button" class="gallery-item" data-index="${idx}" aria-label="View ${escapeHtml(item.title)}">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
              <span class="gallery-caption">${escapeHtml(item.title)}</span>
            </button>
          `
        )
        .join('');
    }

    function close() {
      if (!lightbox) return;
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    grid?.addEventListener('click', (e) => {
      const btn = e.target.closest('.gallery-item');
      if (!btn) return;
      const item = (cfg.gallery || [])[Number(btn.getAttribute('data-index'))];
      if (!item || !lightbox || !lbImg || !lbCaption) return;

      lbImg.src = item.image;
      lbImg.alt = item.title;
      lbCaption.textContent = `${item.title} — ${item.caption || ''}`;
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    });

    lbClose?.addEventListener('click', close);
    lightbox?.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  function setupAboutToggle() {
    const btn = document.getElementById('aboutReadMoreBtn');
    const box = document.getElementById('aboutMoreStory');
    if (!btn || !box) return;

    btn.addEventListener('click', () => {
      const open = box.classList.toggle('is-open');
      btn.textContent = open ? 'Show Less' : 'Read More \u2192';
    });
  }

  function setupEnquiryModal() {
    const openBtn = document.getElementById('openEnquiryBtn');
    const modal = document.getElementById('enquiryModal');
    const closeBtn = document.getElementById('enquiryModalClose');
    const form = document.getElementById('enquiryForm');
    const pageForm = document.getElementById('contactPageForm');

    function handleSubmit(e, prefix) {
      e.preventDefault();
      const name = (document.getElementById(`${prefix}Name`)?.value || '').trim();
      const phone = (document.getElementById(`${prefix}Phone`)?.value || '').trim();
      const product = (document.getElementById(`${prefix}Product`)?.value || 'General Enquiry').trim();
      const message = (document.getElementById(`${prefix}Message`)?.value || '').trim();

      const composed = [
        'Namaste Gau Pavanam!',
        name ? `Name: ${name}` : '',
        phone ? `Phone: ${phone}` : '',
        `Interested In: ${product}`,
        message ? `Message: ${message}` : ''
      ]
        .filter(Boolean)
        .join('\n');

      window.open(buildWhatsAppUrl(composed), '_blank', 'noopener,noreferrer');
    }

    pageForm?.addEventListener('submit', (e) => handleSubmit(e, 'contact'));

    if (!modal) return;

    function close() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    openBtn?.addEventListener('click', () => {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    });

    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });

    form?.addEventListener('submit', (e) => {
      handleSubmit(e, 'cust');
      close();
    });
  }

  function setupMobileMenu() {
    const toggle = document.getElementById('menuToggle');
    const drawer = document.getElementById('mobileNav');
    const closeBtn = document.getElementById('mobileNavClose');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    }

    toggle.addEventListener('click', () => {
      setOpen(!drawer.classList.contains('is-open'));
    });

    closeBtn?.addEventListener('click', () => setOpen(false));

    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  }

  function setupHeroSlider() {
    const slides = document.querySelectorAll('.hero-bg-photo');
    const dots = document.querySelectorAll('.hero-dot');
    const pillEl = document.getElementById('heroPill');
    const titleEl = document.getElementById('heroTitle');
    const descEl = document.getElementById('heroDesc');
    const heroEl = document.getElementById('home');
    if (!slides.length || !dots.length) return;

    const slideCopy = [
      {
        pill: 'Traditional Indian Fragrances',
        title: 'Experience the Essence of Tradition',
        desc: 'Gau Pavanam brings you a premium range of Agarbatti, Cup Dhoop, Dhoop Sticks and other incense products, crafted with natural and traditional ingredients.'
      },
      {
        pill: '100% Pure & Natural Packaging',
        title: 'Crafted for Peaceful Daily Rituals',
        desc: 'Explore our authentic Cow Dung Agarbatti, Sambrani Cup Dhoop, and Herbal Dhoop Sticks—handcrafted with devotion for homes and temples.'
      },
      {
        pill: 'Eco-Friendly & Charcoal-Free',
        title: 'Rooted in Sacred Vedic Heritage',
        desc: 'Blended with pure desi cow dung, sandalwood, tulsi, and natural botanical resins for a serene, chemical-free aroma every day.'
      }
    ];

    let current = 0;
    let timer = null;

    function goToSlide(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));

      const copy = slideCopy[current];
      if (copy && pillEl && titleEl && descEl) {
        pillEl.textContent = copy.pill;
        titleEl.textContent = copy.title;
        descEl.textContent = copy.desc;
      }
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(() => goToSlide(current + 1), 4500);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.getAttribute('data-slide') || 0);
        goToSlide(idx);
        startAuto();
      });
    });

    heroEl?.addEventListener('mouseenter', stopAuto);
    heroEl?.addEventListener('mouseleave', startAuto);

    startAuto();
  }

  function setupScrollSpy() {
    const hashLinks = Array.from(document.querySelectorAll('.nav-links > li > a')).filter((link) =>
      (link.getAttribute('href') || '').startsWith('#')
    );
    if (!hashLinks.length) return;

    const sections = ['home', 'products', 'about', 'gallery', 'contact']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length) return;

    function updateActive() {
      const y = window.scrollY + 140;
      let currentId = 'home';
      for (const sec of sections) {
        if (sec.offsetTop <= y) currentId = sec.id;
      }
      hashLinks.forEach((link) => {
        const href = link.getAttribute('href') || '';
        link.classList.toggle('is-active', href === `#${currentId}`);
      });
    }

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  function setup3DTilt() {
    if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
    const cards = document.querySelectorAll('.product-card');
    cards.forEach((card) => {
      const glare = card.querySelector('.product-glare');
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - y) * 10;
        const ry = (x - 0.5) * 10;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
        if (glare) {
          glare.style.background = `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(255,255,255,0.38), transparent 62%)`;
        }
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  function setupScrollReveal() {
    const targets = document.querySelectorAll(
      '.section-header, .feature-cell, .product-card, .why-item, .value-card, .gallery-item, .range-banner, .contact-info-card, .contact-panel, .qr-share-card'
    );
    if (!targets.length) return;
    if (!('IntersectionObserver' in window)) return;

    targets.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    targets.forEach((el) => io.observe(el));
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateContactInfo();
    renderFooterQr();
    renderProducts();
    setupFilters();
    setupProductModal();
    setupGallery();
    setupAboutToggle();
    setupEnquiryModal();
    setupMobileMenu();
    setupHeroSlider();
    setupScrollSpy();
    setup3DTilt();
    setupScrollReveal();
  });
})();
