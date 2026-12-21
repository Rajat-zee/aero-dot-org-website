/**
 * uOttawa Aeronautics — Core UI & Motion Controller
 * Handles sticky/overlay header state, mobile navigation drawer,
 * IntersectionObserver reveals & counters, cursor glow, and GPU parallax.
 */
(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * 1. Header Scroll State & Mobile Drawer
   */
  function initHeader() {
    const header = document.querySelector('[data-header]');
    const toggle = document.querySelector('[data-nav-toggle]');
    const drawer = document.querySelector('[data-nav-drawer]');

    if (header) {
      const updateScrollState = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 24);
      };
      updateScrollState();
      window.addEventListener('scroll', updateScrollState, { passive: true });
    }

    if (toggle && drawer) {
      const setDrawerOpen = (isOpen) => {
        toggle.setAttribute('aria-expanded', String(isOpen));
        drawer.classList.toggle('is-open', isOpen);
        drawer.setAttribute('aria-hidden', String(!isOpen));
        document.body.classList.toggle('has-menu-active', isOpen);
      };

      toggle.addEventListener('click', () => {
        const isOpen = toggle.getAttribute('aria-expanded') === 'true';
        setDrawerOpen(!isOpen);
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
          setDrawerOpen(false);
          toggle.focus();
        }
      });

      drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setDrawerOpen(false));
      });
    }
  }

  /**
   * 2. Scroll-Triggered Reveal & Headline Clip-Reveal Animations
   */
  function initReveals() {
    const targets = document.querySelectorAll('[data-reveal], [data-text-reveal]');
    if (!targets.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = Number(el.dataset.revealDelay || 0);
          if (delay > 0) {
            el.style.transitionDelay = `${delay}ms`;
          }
          el.classList.add('is-visible');
          observer.unobserve(el);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -36px 0px',
      }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /**
   * 3. Animated Metric Counters ([data-count])
   */
  function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    const renderFinal = (el) => {
      const target = Number(el.dataset.count || 0);
      const suffix = el.dataset.suffix || '';
      el.textContent = `${target}${suffix}`;
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach(renderFinal);
      return;
    }

    const animateCounter = (el) => {
      const target = Number(el.dataset.count || 0);
      const suffix = el.dataset.suffix || '';
      const duration = 1100;
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        el.textContent = `${current}${suffix}`;
        if (progress < 1) {
          window.requestAnimationFrame(step);
        }
      };

      window.requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach((el) => observer.observe(el));
  }

  /**
   * 4. Cursor-Tracking Spotlight Glow ([data-glow])
   */
  function initCursorGlow() {
    if (prefersReducedMotion || window.matchMedia('(pointer: coarse)').matches) return;

    const glowItems = document.querySelectorAll('[data-glow]');
    if (!glowItems.length) return;

    glowItems.forEach((el) => {
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
        el.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
      });
    });
  }

  /**
   * 5. Lightweight GPU Parallax
   */
  function initParallax() {
    if (prefersReducedMotion) return;

    const layers = Array.from(document.querySelectorAll('[data-parallax]'));
    if (!layers.length) return;

    let ticking = false;

    const updateParallax = () => {
      ticking = false;
      const vh = window.innerHeight;

      layers.forEach((layer) => {
        const container = layer.parentElement;
        if (!container) return;

        const rect = container.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return;

        const speed = parseFloat(layer.dataset.parallax || '0.18');
        const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const offset = Math.round(progress * rect.height * speed * -10) / 10;

        layer.style.setProperty('--parallax-y', `${offset}px`);
      });
    };

    const requestTick = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeader();
    initReveals();
    initCounters();
    initCursorGlow();
    initParallax();
  });
})();
