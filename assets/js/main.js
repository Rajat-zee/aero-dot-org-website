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
   * Also enhances .content blocks (.columns, h2, .photo-gallery__item) automatically.
   */
  function initReveals() {
    document.querySelectorAll('.content > .columns, .content > h2, .photo-gallery__item').forEach((el) => {
      if (!el.hasAttribute('data-reveal')) {
        el.setAttribute('data-reveal', '');
      }
      if (el.classList.contains('columns') && !el.hasAttribute('data-glow')) {
        el.setAttribute('data-glow', '');
      }
    });

    const targets = document.querySelectorAll('[data-reveal], [data-text-reveal]');
    if (!targets.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealEl = (el) => {
      const delay = Number(el.dataset.revealDelay || 0);
      if (delay > 0) {
        el.style.transitionDelay = `${delay}ms`;
      }
      el.classList.add('is-visible');
    };

    // Immediately reveal anything already in or above the viewport on load
    const vh = window.innerHeight || 900;
    const remaining = [];
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.98) {
        revealEl(el);
      } else {
        remaining.push(el);
      }
    });

    if (!remaining.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealEl(entry.target);
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    remaining.forEach((el) => observer.observe(el));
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
   * 5. Live Competition Countdown ([data-countdown="ISO_DATE"])
   */
  function initCountdowns() {
    const timers = document.querySelectorAll('[data-countdown]');
    if (!timers.length) return;

    timers.forEach((el) => {
      const targetTime = Date.parse(el.dataset.countdown || '');
      if (Number.isNaN(targetTime)) return;

      const daysEl = el.querySelector('[data-cd-days]');
      const hoursEl = el.querySelector('[data-cd-hours]');
      const minsEl = el.querySelector('[data-cd-mins]');
      const secsEl = el.querySelector('[data-cd-secs]');

      const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

      const update = () => {
        const diff = Math.max(0, targetTime - Date.now());
        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);

        if (daysEl) daysEl.textContent = String(days);
        if (hoursEl) hoursEl.textContent = pad(hours);
        if (minsEl) minsEl.textContent = pad(mins);
        if (secsEl) secsEl.textContent = pad(secs);
      };

      update();
      window.setInterval(update, 1000);
    });
  }

  /**
   * 6. Interactive 3-Class Aerospace Graphic Switcher ([data-class-switcher])
   */
  function initClassSwitcher() {
    const root = document.querySelector('[data-class-switcher]');
    if (!root) return;

    const tabs = root.querySelectorAll('[data-class-tab]');
    const panels = root.querySelectorAll('[data-class-panel]');
    const blueprint = root.querySelector('[data-blueprint]');

    const activate = (targetId) => {
      if (blueprint) {
        blueprint.setAttribute('data-active-class', targetId);
      }

      tabs.forEach((tab) => {
        const isMatch = tab.dataset.classTab === targetId;
        tab.classList.toggle('is-active', isMatch);
        tab.setAttribute('aria-selected', String(isMatch));
      });

      panels.forEach((panel) => {
        const isMatch = panel.dataset.classPanel === targetId;
        panel.classList.toggle('is-active', isMatch);
        panel.hidden = !isMatch;
      });
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => activate(tab.dataset.classTab));
    });
  }

  /**
   * 7. Evolution Timeline: Class Filter & Scroll-Driven Spine Progress
   */
  function initEvolutionTimeline() {
    const root = document.querySelector('[data-evo-timeline]');
    if (!root) return;

    // Class filter pills
    const filterBtns = root.querySelectorAll('[data-evo-filter]');
    const cards = root.querySelectorAll('[data-evo-class]');
    const seasons = root.querySelectorAll('[data-evo-season]');

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.evoFilter;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const match = selected === 'all' || card.dataset.evoClass === selected;
          card.hidden = !match;
        });

        seasons.forEach((season) => {
          const visibleCards = season.querySelectorAll('[data-evo-class]:not([hidden])');
          season.hidden = visibleCards.length === 0;
        });
      });
    });

    // Scroll-linked vertical spine fill
    const spine = root.querySelector('[data-evo-spine]');
    if (!spine || prefersReducedMotion) return;

    let ticking = false;
    const updateSpine = () => {
      ticking = false;
      const rect = spine.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = rect.height;
      if (total <= 0) return;

      const progress = Math.min(1, Math.max(0, (vh * 0.6 - rect.top) / total));
      spine.style.setProperty('--spine-progress', `${Math.round(progress * 1000) / 10}%`);
    };

    const requestTick = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateSpine);
      }
    };

    updateSpine();
    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
  }

  /**
   * 8. Scroll-Driven Engineering Lifecycle Graphic ([data-scroll-lifecycle])
   */
  function initScrollLifecycle() {
    const root = document.querySelector('[data-scroll-lifecycle]');
    if (!root) return;

    const stage = root.querySelector('[data-lifecycle-stage]');
    const steps = Array.from(root.querySelectorAll('[data-lifecycle-step]'));
    const hudStep = root.querySelector('[data-lifecycle-hud-step]');
    if (!stage || !steps.length) return;

    const setActive = (stepId) => {
      stage.setAttribute('data-active-step', stepId);
      if (hudStep) hudStep.textContent = `STAGE ${stepId} / 04`;
      steps.forEach((el) => {
        el.classList.toggle('is-active', el.dataset.lifecycleStep === stepId);
      });
    };

    const updateOnScroll = () => {
      const targetY = (window.innerHeight || 800) * 0.45;
      let bestStep = steps[0].dataset.lifecycleStep;
      let bestDist = Infinity;

      steps.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestStep = el.dataset.lifecycleStep;
        }
      });

      setActive(bestStep);
    };

    let ticking = false;
    const requestTick = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          ticking = false;
          updateOnScroll();
        });
      }
    };

    setActive(steps[0].dataset.lifecycleStep);
    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
  }

  /**
   * 9. Department Sub-Nav Scroll-Spy ([data-subnav-spy])
   */
  function initSubnavSpy() {
    const nav = document.querySelector('[data-subnav-spy]');
    if (!nav) return;

    const links = Array.from(nav.querySelectorAll('[data-subnav-link]'));
    const sections = links
      .map((link) => document.getElementById(link.dataset.subnavLink))
      .filter(Boolean);

    if (!sections.length) return;

    const setActive = (id) => {
      links.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.subnavLink === id);
      });
    };

    const updateActive = () => {
      const offset = 160;
      let currentId = sections[0].id;

      sections.forEach((sec) => {
        if (sec.getBoundingClientRect().top <= offset) {
          currentId = sec.id;
        }
      });

      setActive(currentId);
    };

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          ticking = false;
          updateActive();
        });
      }
    };

    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /**
   * 10. Animated Budget Breakdown Bars ([data-budget-bar])
   */
  function initBudgetBars() {
    const bars = document.querySelectorAll('[data-budget-bar]');
    if (!bars.length) return;

    const fillBar = (el) => {
      el.style.setProperty('--bar-width', `${el.dataset.budgetBar || 0}%`);
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      bars.forEach(fillBar);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          fillBar(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.25 }
    );

    bars.forEach((el) => observer.observe(el));
  }

  /**
   * 11. Lightweight GPU Parallax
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
    initCountdowns();
    initClassSwitcher();
    initEvolutionTimeline();
    initScrollLifecycle();
    initSubnavSpy();
    initBudgetBars();
    initParallax();
  });
})();
