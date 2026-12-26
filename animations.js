/* ==========================================================================
   Poonam Fashion Boutique — Animations & Motion Choreography
   Inspired by Dribbble Web Animation Showcases
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Editorial Curtain Preloader
     ------------------------------------------------------------------------ */
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    const bar = document.getElementById('preloaderBar');
    const count = document.getElementById('preloaderCount');

    const finish = () => {
      document.body.classList.add('is-ready');
      if (preloader) {
        preloader.classList.add('is-done');
        preloader.setAttribute('aria-hidden', 'true');
        window.setTimeout(() => preloader.remove(), 1200);
      }
    };

    if (!preloader || prefersReducedMotion) {
      finish();
      return;
    }

    let progress = 0;
    const step = () => {
      progress = Math.min(100, progress + Math.floor(Math.random() * 16) + 9);
      if (bar) bar.style.transform = `scaleX(${progress / 100})`;
      if (count) count.textContent = `${String(progress).padStart(2, '0')}%`;

      if (progress < 100) {
        window.setTimeout(step, 55);
      } else {
        window.setTimeout(finish, 260);
      }
    };

    // Start promptly so visitors are never blocked waiting on slow assets
    window.setTimeout(step, 80);
    // Hard safety cap so the curtain always lifts even if a tab is throttled
    window.setTimeout(() => {
      if (!document.body.classList.contains('is-ready')) finish();
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     2. Adaptive Sticky Header & Scroll Progress Hairline
     ------------------------------------------------------------------------ */
  function syncAnnouncementHeight() {
    const bar = document.getElementById('announcementBar');
    if (!bar) return;
    const h = Math.ceil(bar.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--announcement-h', `${h}px`);
  }

  function initScrollChrome() {
    const header = document.getElementById('siteHeader');
    const progressBar = document.getElementById('scrollProgressBar');
    const heroMedia = document.querySelector('.hero__media');
    const watermark = document.querySelector('.lookbook-watermark');

    syncAnnouncementHeight();
    window.addEventListener('resize', syncAnnouncementHeight, { passive: true });
    window.addEventListener('orientationchange', () => window.setTimeout(syncAnnouncementHeight, 120), { passive: true });

    let ticking = false;

    const update = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

      if (header) {
        header.classList.toggle('is-scrolled', scrollY > 48);
      }

      if (progressBar && maxScroll > 0) {
        const pct = Math.min(1, Math.max(0, scrollY / maxScroll));
        progressBar.style.transform = `scaleX(${pct})`;
      }

      if (!prefersReducedMotion) {
        if (heroMedia && scrollY < window.innerHeight * 1.3) {
          const offset = scrollY * 0.16;
          heroMedia.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        }

        if (watermark) {
          const rect = watermark.parentElement.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
            const shift = (progress - 0.5) * 180;
            watermark.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
          }
        }
      }

      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );

    update();
  }

  /* ------------------------------------------------------------------------
     3. IntersectionObserver Scroll Reveals (Curtain / Fade / Slide / Scale)
     ------------------------------------------------------------------------ */
  let revealObserver = null;

  function initScrollReveals() {
    const elements = document.querySelectorAll('[data-reveal]');
    if (!elements.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -48px 0px',
      }
    );

    elements.forEach((el) => revealObserver.observe(el));
  }

  function observeNewReveals(container) {
    if (!container) return;
    const targets = container.querySelectorAll('[data-reveal]:not(.is-visible)');
    targets.forEach((el) => {
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        el.classList.add('is-visible');
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Custom Magnetic Morphing Cursor (Pointer Devices Only)
     ------------------------------------------------------------------------ */
  function initCustomCursor() {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer || prefersReducedMotion) return;

    const ring = document.createElement('div');
    ring.className = 'custom-cursor';
    ring.innerHTML = '<span class="custom-cursor__label"></span>';
    const label = ring.querySelector('.custom-cursor__label');

    const dot = document.createElement('div');
    dot.className = 'custom-cursor-dot';

    document.body.appendChild(ring);
    document.body.appendChild(dot);
    document.body.classList.add('has-cursor');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.left = `${mouseX}px`;
      dot.style.top = `${mouseY}px`;
    });

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ring.style.left = `${ringX.toFixed(1)}px`;
      ring.style.top = `${ringY.toFixed(1)}px`;
      window.requestAnimationFrame(animateRing);
    };
    window.requestAnimationFrame(animateRing);

    document.addEventListener('mouseover', (e) => {
      const labeled = e.target.closest('[data-cursor]');
      if (labeled) {
        label.textContent = labeled.getAttribute('data-cursor');
        ring.classList.add('is-label');
        ring.classList.remove('is-link');
        return;
      }
      const interactive = e.target.closest('a, button, select, input, .product-card');
      if (interactive) {
        ring.classList.add('is-link');
        ring.classList.remove('is-label');
        return;
      }
      ring.classList.remove('is-link', 'is-label');
    });

    document.addEventListener('mouseleave', () => {
      ring.style.opacity = '0';
      dot.style.opacity = '0';
    });

    document.addEventListener('mouseenter', () => {
      ring.style.opacity = '1';
      dot.style.opacity = '1';
    });
  }

  /* ------------------------------------------------------------------------
     5. Magnetic Button Pull Effect
     ------------------------------------------------------------------------ */
  function initMagneticButtons() {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer || prefersReducedMotion) return;

    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate3d(${(x * 0.22).toFixed(1)}px, ${(y * 0.28).toFixed(1)}px, 0)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. 3D Subtle Tilt + Radial Sheen on Editorial Cards
     ------------------------------------------------------------------------ */
  function initTiltCards(scope = document) {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer || prefersReducedMotion) return;

    scope.querySelectorAll('.tilt-card').forEach((card) => {
      if (card.dataset.tiltBound === '1') return;
      card.dataset.tiltBound = '1';

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotX = (0.5 - py) * 7;
        const rotY = (px - 0.5) * 7;

        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
        card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Animated Number Counters (Brand Story Stats)
     ------------------------------------------------------------------------ */
  function initCounters() {
    const counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    const runCounter = (el) => {
      const target = Number(el.getAttribute('data-counter'));
      const suffix = el.getAttribute('data-suffix') || '';
      if (Number.isNaN(target)) return;

      if (prefersReducedMotion) {
        el.textContent = `${target.toLocaleString('en-IN')}${suffix}`;
        return;
      }

      const duration = 1400;
      const start = performance.now();

      const tick = (now) => {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.floor(target * eased).toLocaleString('en-IN')}${suffix}`;
        if (t < 1) {
          window.requestAnimationFrame(tick);
        } else {
          el.textContent = `${target.toLocaleString('en-IN')}${suffix}`;
        }
      };

      window.requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(runCounter);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach((c) => observer.observe(c));
  }

  /* ------------------------------------------------------------------------
     8. Draggable Horizontal Lookbook Runway
     ------------------------------------------------------------------------ */
  function initLookbookDrag() {
    const wrapper = document.getElementById('lookbookWrapper');
    const prevBtn = document.getElementById('lookbookPrev');
    const nextBtn = document.getElementById('lookbookNext');
    if (!wrapper) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    wrapper.addEventListener('pointerdown', (e) => {
      // Let touch devices use smooth native momentum scrolling instead of JS drag
      if (e.pointerType !== 'mouse' || e.target.closest('a, button')) return;
      isDown = true;
      startX = e.pageX - wrapper.offsetLeft;
      scrollLeft = wrapper.scrollLeft;
      wrapper.classList.add('is-dragging');
    });

    const stopDrag = () => {
      isDown = false;
      wrapper.classList.remove('is-dragging');
    };

    wrapper.addEventListener('pointerup', stopDrag);
    wrapper.addEventListener('pointerleave', stopDrag);

    wrapper.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - wrapper.offsetLeft;
      const walk = (x - startX) * 1.4;
      wrapper.scrollLeft = scrollLeft - walk;
    });

    const scrollAmount = () => Math.min(440, wrapper.clientWidth * 0.8);
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        wrapper.scrollBy({ left: -scrollAmount(), behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        wrapper.scrollBy({ left: scrollAmount(), behavior: 'smooth' });
      });
    }
  }

  // Expose minimal API for dynamic renders inside app.js
  window.PoonamMotion = {
    observeNewReveals,
    initTiltCards,
  };

  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initScrollChrome();
    initScrollReveals();
    initCustomCursor();
    initMagneticButtons();
    initTiltCards();
    initCounters();
    initLookbookDrag();
  });
})();
