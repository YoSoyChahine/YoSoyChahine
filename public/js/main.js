(() => {
  document.getElementById('year').textContent = new Date().getFullYear();

  // Theme
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
  }
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    setTheme(next);
  });

  // Header
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  // Mobile menu
  const menuToggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('nav');
  menuToggle.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));

  // Reveal
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = entry.target.dataset.delay || 0;
          setTimeout(() => entry.target.classList.add('visible'), Number(delay));
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  function observeReveals(rootEl = document) {
    rootEl.querySelectorAll('.reveal:not(.visible)').forEach((el) => revealObserver.observe(el));
  }
  observeReveals();

  // Counters
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        if (!target && target !== 0) return;
        const duration = 1100;
        const start = performance.now();
        function tick(now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        countObserver.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );
  function observeCounts() {
    document.querySelectorAll('[data-count]').forEach((el) => countObserver.observe(el));
  }

  // Helpers
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }
  function truncate(str, n) {
    if (!str) return '';
    return str.length <= n ? str : str.slice(0, n).trim() + '…';
  }

  const availLabels = {
    available: 'Disponible para proyectos',
    open: 'Abierto a propuestas',
    busy: 'Ocupado actualmente',
    not_looking: 'No buscando trabajo',
  };

  // Profile
  async function loadProfile() {
    try {
      const res = await fetch('/api/profile');
      if (!res.ok) throw new Error('profile');
      const p = await res.json();
      applyProfile(p);
    } catch {
      // defaults already in HTML
      observeCounts();
    }
  }

  function applyProfile(p) {
    const name = p.displayName || 'Imchahinee';
    document.getElementById('logo-name').textContent = name;
    document.getElementById('hero-name').textContent = name;
    document.getElementById('footer-name').textContent = name;
    document.title = name + ' — Portfolio';

    if (p.headline) document.getElementById('hero-headline').textContent = p.headline;
    if (p.shortBio) document.getElementById('hero-bio').textContent = p.shortBio;

    const dot = document.getElementById('avail-dot');
    if (p.availability) {
      dot.className = 'availability-dot ' + p.availability;
    }

    const meta = document.getElementById('hero-meta');
    const parts = [];
    if (p.location) parts.push(`<span>📍 ${escapeHtml(p.location)}</span>`);
    if (p.availability && availLabels[p.availability]) {
      parts.push(`<span>${escapeHtml(availLabels[p.availability])}</span>`);
    }
    meta.innerHTML = parts.join('');

    const about = document.getElementById('about-bio');
    about.textContent = p.longBio || p.shortBio || '';

    if (typeof p.yearsDev === 'number') {
      const el = document.getElementById('stat-dev');
      el.dataset.count = p.yearsDev;
      el.textContent = '0';
    }
    if (typeof p.yearsCommunity === 'number') {
      const el = document.getElementById('stat-com');
      el.dataset.count = p.yearsCommunity;
      el.textContent = '0';
    }
    if (typeof p.studiosCount === 'number') {
      const el = document.getElementById('stat-studios');
      el.dataset.count = p.studiosCount;
      el.textContent = '0';
    }
    observeCounts();

    // Experience
    const expList = document.getElementById('experience-list');
    if (p.experience && p.experience.length) {
      const sorted = [...p.experience].sort((a, b) => (a.order || 0) - (b.order || 0));
      expList.innerHTML = sorted
        .map(
          (e) => `
        <article class="timeline-item reveal">
          <div class="timeline-marker"></div>
          <div class="timeline-content">
            <h3>${escapeHtml(e.title)}</h3>
            <p class="timeline-meta">${escapeHtml(e.meta || '')}</p>
            <p>${escapeHtml(e.description || '')}</p>
          </div>
        </article>`
        )
        .join('');
      observeReveals(expList);
    }

    // Skills
    const skills = document.getElementById('skills-list');
    if (p.skills && p.skills.length) {
      skills.innerHTML = p.skills
        .map((s) => `<span class="skill-tag reveal">${escapeHtml(s)}</span>`)
        .join('');
      observeReveals(skills);
    }

    // Contact
    const contacts = [];
    if (p.email) {
      contacts.push({
        href: 'mailto:' + p.email,
        title: 'Email',
        sub: p.email,
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
      });
    }
    if (p.twitter) {
      contacts.push({
        href: p.twitter,
        title: 'Twitter / X',
        sub: p.twitter.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//, '@'),
        icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.828L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/></svg>',
      });
    }
    if (p.discordId) {
      contacts.push({
        href: 'https://discord.com/users/' + p.discordId,
        title: 'Discord',
        sub: 'Abrir perfil',
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.548-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
      });
    }
    if (p.github) {
      contacts.push({
        href: p.github,
        title: 'GitHub',
        sub: 'Ver perfil',
        icon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10z"/></svg>',
      });
    }

    const grid = document.getElementById('contact-grid');
    grid.innerHTML = contacts
      .map(
        (c) => `
      <a href="${escapeAttr(c.href)}" class="contact-card reveal" target="_blank" rel="noopener">
        <div class="contact-icon">${c.icon}</div>
        <div>
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.sub)}</p>
        </div>
      </a>`
      )
      .join('');
    observeReveals(grid);
  }

  // Projects
  const grid = document.getElementById('projects-grid');
  const fallback = document.getElementById('fallback-works');
  const modal = document.getElementById('project-modal');

  const categoryLabels = {
    bot: 'Bot de Discord',
    web: 'Web',
    mod: 'Mod',
    plugin: 'Plugin',
    community: 'Comunidad',
    otro: 'Proyecto',
  };

  async function loadProjects() {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error('API error');
      const projects = await res.json();

      if (!projects.length) {
        grid.innerHTML = '';
        fallback.hidden = false;
        observeReveals(fallback);
        return;
      }

      grid.innerHTML = projects
        .map((p) => {
          const cover = p.cover || (p.screenshots && p.screenshots[0]) || '';
          const hasDetail = cover || (p.screenshots && p.screenshots.length) || p.link || p.github || p.demo;
          return `
            <article class="work-card reveal ${hasDetail ? 'has-detail' : ''}" data-id="${p._id}">
              ${cover ? `<img class="work-cover" src="${escapeAttr(cover)}" alt="${escapeAttr(p.title)}" loading="lazy" />` : ''}
              <h3>${escapeHtml(p.title)}</h3>
              <p>${escapeHtml(truncate(p.description, 140))}</p>
              ${
                p.tags && p.tags.length
                  ? `<div class="work-meta">${p.tags
                      .slice(0, 4)
                      .map((t) => `<span class="work-tag">${escapeHtml(t)}</span>`)
                      .join('')}</div>`
                  : ''
              }
              ${
                p.link || p.github || p.demo
                  ? `<div class="work-links">
                      ${p.demo ? `<a href="${escapeAttr(p.demo)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Demo</a>` : ''}
                      ${p.github ? `<a href="${escapeAttr(p.github)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">GitHub</a>` : ''}
                      ${p.link ? `<a href="${escapeAttr(p.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Link</a>` : ''}
                    </div>`
                  : ''
              }
            </article>`;
        })
        .join('');

      observeReveals(grid);

      grid.querySelectorAll('.work-card.has-detail').forEach((card) => {
        card.addEventListener('click', () => {
          const project = projects.find((x) => x._id === card.dataset.id);
          if (project) openModal(project);
        });
      });
    } catch (err) {
      console.warn(err);
      grid.innerHTML = '';
      fallback.hidden = false;
      observeReveals(fallback);
    }
  }

  function openModal(p) {
    document.getElementById('modal-title').textContent = p.title;
    document.getElementById('modal-desc').textContent = p.description;
    document.getElementById('modal-category').textContent = categoryLabels[p.category] || p.category;

    document.getElementById('modal-tags').innerHTML = (p.tags || [])
      .map((t) => `<span class="work-tag">${escapeHtml(t)}</span>`)
      .join('');

    const gallery = document.getElementById('modal-gallery');
    const shots = p.screenshots && p.screenshots.length ? p.screenshots : p.cover ? [p.cover] : [];
    gallery.innerHTML = shots.map((src) => `<img src="${escapeAttr(src)}" alt="" />`).join('');
    gallery.style.display = shots.length ? 'flex' : 'none';

    const links = document.getElementById('modal-links');
    const parts = [];
    if (p.demo) parts.push(`<a href="${escapeAttr(p.demo)}" target="_blank" rel="noopener">Ver demo</a>`);
    if (p.github) parts.push(`<a href="${escapeAttr(p.github)}" target="_blank" rel="noopener">GitHub</a>`);
    if (p.link) parts.push(`<a href="${escapeAttr(p.link)}" target="_blank" rel="noopener">Enlace</a>`);
    links.innerHTML = parts.join('');

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  modal.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  loadProfile();
  loadProjects();
})();
