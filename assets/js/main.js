(() => {
  document.documentElement.classList.add('js');
  // File previews cannot reliably honour native downloads; retain the view links.
  if (window.location.protocol === 'file:') {
    document.querySelectorAll('a[download]').forEach(link => link.remove());
  }
  const config = window.SITE_CONFIG || {};

  // Theme
  const root = document.documentElement;
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const updateLabel = () => {
      const label = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-label', window.SITE_I18N?.text(label) || label);
    };
    updateLabel();
    document.addEventListener('site:language', updateLabel);
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      root.style.colorScheme = next;
      try { localStorage.setItem('theme', next); } catch {}
      updateLabel();
    });
  });

  // Mobile navigation
  const navToggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (navToggle && nav) {
    const closeNavigation = () => {
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', window.SITE_I18N?.text('Open navigation') || 'Open navigation');
    };

    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      const label = open ? 'Close navigation' : 'Open navigation';
      navToggle.setAttribute('aria-label', window.SITE_I18N?.text(label) || label);
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeNavigation();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNavigation();
        navToggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !navToggle.contains(event.target)) closeNavigation();
    });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', closeNavigation);
    document.addEventListener('site:language', () => {
      const label = nav.classList.contains('is-open') ? 'Close navigation' : 'Open navigation';
      navToggle.setAttribute('aria-label', window.SITE_I18N.text(label));
    });
  }

  // Quietly strengthen orientation on long pages.
  const header = document.querySelector('[data-site-header]') || document.querySelector('.site-header');
  const progress = document.querySelector('[data-scroll-progress]');
  const updateScrollState = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-scrolled', scrollTop > 24);
    if (progress) {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${distance > 0 ? Math.min(scrollTop / distance, 1) : 0})`;
    }
  };
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });

  // Populate contact / social links from one config file.
  const mapping = {
    email: config.email ? `mailto:${config.email}` : '',
    linkedin: config.linkedin,
    github: config.github,
    orcid: config.orcid,
    scholar: config.scholar,
    cv: config.cvPdf
  };

  Object.entries(mapping).forEach(([key, href]) => {
    document.querySelectorAll(`[data-link="${key}"]`).forEach((el) => {
      if (href) {
        el.href = href;
        el.classList.remove('is-hidden');
      } else {
        el.classList.add('is-hidden');
      }
    });
  });

  document.querySelectorAll('[data-email-text]').forEach((el) => {
    if (config.email) el.textContent = config.email;
  });

  // Footer year
  document.querySelectorAll('[data-current-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // Footer "Last updated": one date in site-config.js, written as "3 December, 2026",
  // "3 de dezembro de 2026" or "3 de diciembre de 2026" to match the page language.
  const updated = /^(\d{4})-(\d{2})-(\d{2})$/.exec(config.lastUpdated || '');
  const updatedSlots = document.querySelectorAll('[data-last-updated]');
  if (updated && updatedSlots.length) {
    const date = new Date(Date.UTC(+updated[1], +updated[2] - 1, +updated[3]));
    const formatDate = () => {
      const language = window.SITE_I18N?.language || 'en';
      const locale = { en: 'en-GB', pt: 'pt-BR', es: 'es' }[language] || 'en-GB';
      const parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(date);
      const part = type => parts.find(item => item.type === type).value;
      return language === 'en' ? `${part('day')} ${part('month')}, ${part('year')}` : parts.map(item => item.value).join('');
    };
    const render = () => updatedSlots.forEach((slot) => {
      const time = slot.querySelector('time');
      time.dateTime = config.lastUpdated;
      time.textContent = formatDate();
      slot.hidden = false;
    });
    render();
    document.addEventListener('site:language', render);
  }

  // Reveal motion, respecting reduced motion.
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const items = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((item) => { item.classList.add('reveal-ready'); observer.observe(item); });
  }
})();
