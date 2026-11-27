(() => {
  'use strict';

  const menuToggle = document.querySelector('.menu-toggle');
  const siteNav = document.querySelector('#site-nav');
  const siteHeader = document.querySelector('.site-header');
  const scrollProgress = document.querySelector('.scroll-progress span');
  const year = document.querySelector('#current-year');
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const serviceCards = [...document.querySelectorAll('.service-card[data-category]')];
  const filterStatus = document.querySelector('#service-filter-status');
  const copyButtons = [...document.querySelectorAll('[data-copy]')];
  const copyFeedback = document.querySelector('#copy-feedback');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Current year in the footer.
  if (year) year.textContent = String(new Date().getFullYear());

  // Mobile navigation: close after selection, outside click, Escape or desktop resize.
  const closeMenu = ({ returnFocus = false } = {}) => {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    siteNav.classList.remove('is-open');
    if (returnFocus) menuToggle.focus();
  };

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Открыть меню' : 'Закрыть меню');
      siteNav.classList.toggle('is-open', !isOpen);
    });

    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => closeMenu());
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu({ returnFocus: true });
      }
    });

    document.addEventListener('pointerdown', (event) => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen && !siteNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeMenu();
    }, { passive: true });
  }

  // Service filters: buttons remain keyboard accessible and announce the result count.
  const pluralizeServices = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return 'направлений';
    if (last === 1) return 'направление';
    if (last >= 2 && last <= 4) return 'направления';
    return 'направлений';
  };

  const applyServiceFilter = (filter) => {
    let visibleCount = 0;
    serviceCards.forEach((card) => {
      const shouldShow = filter === 'all' || card.dataset.category === filter;
      card.hidden = !shouldShow;
      if (shouldShow) visibleCount += 1;
    });

    filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === filter;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    if (filterStatus) {
      filterStatus.textContent = filter === 'all'
        ? `Показаны все ${visibleCount} ${pluralizeServices(visibleCount)}`
        : `Показано ${visibleCount} ${pluralizeServices(visibleCount)}`;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => applyServiceFilter(button.dataset.filter || 'all'));
  });
  applyServiceFilter('all');

  // Address copy. Clipboard API is preferred; a small fallback supports older browsers and local previews.
  const fallbackCopy = (text) => {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    field.style.pointerEvents = 'none';
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
    field.remove();
    return copied;
  };

  copyButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const text = button.dataset.copy;
      if (!text) return;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {
          copied = fallbackCopy(text);
        }
      } else {
        copied = fallbackCopy(text);
      }

      if (copyFeedback) {
        copyFeedback.textContent = copied
          ? 'Адрес скопирован. Можно вставить его в карты или сообщение.'
          : 'Не удалось скопировать автоматически. Адрес: ' + text;
      }
      button.classList.toggle('is-copied', copied);
      button.setAttribute('aria-label', copied ? 'Адрес скопирован' : 'Скопировать адрес');
      const copyLabel = button.querySelector('.copy-label');
      if (copyLabel) copyLabel.textContent = copied ? 'Адрес скопирован' : 'Скопируйте адрес вручную';

      window.clearTimeout(button.copyResetTimer);
      button.copyResetTimer = window.setTimeout(() => {
        if (copyLabel) copyLabel.textContent = 'Скопировать адрес';
        button.classList.remove('is-copied');
        button.setAttribute('aria-label', 'Скопировать адрес');
      }, 2600);
    });
  });

  // Header depth on scroll, scheduled once per animation frame.
  if (siteHeader) {
    let ticking = false;
    const updateHeader = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
      if (scrollProgress) {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        scrollProgress.style.transform = `scaleX(${progress})`;
      }
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });
    updateHeader();
  }

  // Highlight the navigation item for the section currently in view.
  if ('IntersectionObserver' in window && siteNav) {
    const navLinks = [...siteNav.querySelectorAll('a[href^="#"]')];
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-34% 0px -56% 0px', threshold: 0 });

    sections.forEach((section) => sectionObserver.observe(section));
  }

  // Reveal cards only when motion is allowed; without JS, content is visible by default.
  if ('IntersectionObserver' in window && !motionQuery.matches) {
    const revealItems = document.querySelectorAll(
      '.service-card, .benefit-row, .visit-tip, .process-step, .review-card, .faq-item, .contact-detail-block'
    );

    revealItems.forEach((item) => item.classList.add('reveal-ready'));
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });

    revealItems.forEach((item) => revealObserver.observe(item));
  }
})();
