// "What is Truth?" — app logic

(function () {
  'use strict';

  const app = document.getElementById('app');
  const topTitle = document.getElementById('topTitle');
  const backBtn = document.getElementById('backBtn');
  const menuBtn = document.getElementById('menuBtn');
  const sideMenu = document.getElementById('sideMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const closeMenu = document.getElementById('closeMenu');
  const menuList = document.getElementById('menuList');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const lbCounter = document.getElementById('lbCounter');

  let currentGallery = [];
  let currentIndex = 0;

  // Flatten for chapter lookup and next/prev.
  const allChapters = [];
  APP_CONTENT.sections.forEach((s) => {
    s.chapters.forEach((c) => {
      allChapters.push({ section: s, chapter: c });
    });
  });

  function encode(str) {
    return str.replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  // Render **bold** → <strong>, preserve newlines via CSS white-space.
  function renderBody(text) {
    const escaped = encode(text);
    return escaped.replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>');
  }

  // Resolve images for a chapter.
  function resolveImages(chapter) {
    // Explicit images list takes priority.
    if (chapter.images && chapter.images.length) {
      return chapter.images.slice();
    }
    // Gallery from manifest.
    if (chapter.gallery) {
      const files = (IMAGE_MANIFEST[chapter.gallery] || []).slice();
      if (chapter.galleryRange) {
        const [start, end] = chapter.galleryRange;
        // galleryRange is 1-based inclusive index into manifest
        const startIdx = Math.max(0, start - 1);
        const endIdx = Math.min(files.length, end);
        return files.slice(startIdx, endIdx).map((f) => chapter.gallery + '/' + f);
      }
      return files.map((f) => chapter.gallery + '/' + f);
    }
    return [];
  }

  // Views
  function renderHome() {
    topTitle.textContent = 'What is Truth?';
    backBtn.hidden = true;
    const html = `
      <div class="hero">
        <div class="hero-kicker">Is the Bible Real?</div>
        <h2>What <em>is</em> Truth?</h2>
        <p>${encode(APP_CONTENT.tagline)}</p>
        <div class="scroll-hint">Begin</div>
      </div>
      <div class="section-list">
        ${APP_CONTENT.sections.map((s, i) => {
          const hasImg = !!s.heroImage;
          const bgStyle = hasImg ? `style="--card-bg: url('${encode(s.heroImage)}')"` : '';
          return `
            <a class="section-card ${hasImg ? '' : 'no-image'}" href="#/section/${s.id}" ${bgStyle}>
              <div class="sc-inner">
                <div class="sc-num">Part ${String(i + 1).padStart(2, '0')}</div>
                <div class="sc-title">${encode(s.title)}</div>
                <div class="sc-meta">${s.chapters.length} chapter${s.chapters.length === 1 ? '' : 's'}</div>
              </div>
            </a>
          `;
        }).join('')}
      </div>
    `;
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function renderSection(sectionId) {
    const section = APP_CONTENT.sections.find((s) => s.id === sectionId);
    if (!section) { location.hash = '#/'; return; }
    topTitle.textContent = section.title;
    backBtn.hidden = false;
    const idx = APP_CONTENT.sections.findIndex((s) => s.id === sectionId);
    const hasImg = !!section.heroImage;
    const html = `
      <div class="section-hero ${hasImg ? '' : 'no-image'}" ${hasImg ? `style="--card-bg: url('${encode(section.heroImage)}')"` : ''}>
        <div class="sh-inner">
          <div class="sh-kicker">Part ${String(idx + 1).padStart(2, '0')}</div>
          <h2>${encode(section.title)}</h2>
          <div class="sh-meta">${section.chapters.length} chapter${section.chapters.length === 1 ? '' : 's'}</div>
        </div>
      </div>
      <div class="chapter-list">
        ${section.chapters.map((c, i) => `
          <a class="chapter-card" href="#/chapter/${c.id}">
            <div class="ch-num">${i + 1}</div>
            <div class="ch-title">${encode(c.title)}</div>
            <div class="ch-arrow">›</div>
          </a>
        `).join('')}
      </div>
    `;
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function renderChapter(chapterId) {
    const idx = allChapters.findIndex((x) => x.chapter.id === chapterId);
    if (idx < 0) { location.hash = '#/'; return; }
    const { section, chapter } = allChapters[idx];
    topTitle.textContent = chapter.title;
    backBtn.hidden = false;

    const images = resolveImages(chapter);
    const links = chapter.links || [];

    const prev = idx > 0 ? allChapters[idx - 1] : null;
    const next = idx < allChapters.length - 1 ? allChapters[idx + 1] : null;

    // Chapter position within its section
    const chapterIdx = section.chapters.findIndex((c) => c.id === chapter.id);
    const chapterPos = `${chapterIdx + 1} of ${section.chapters.length}`;

    // Featured (lead) image = first image if any
    const leadImg = images.length ? images[0] : null;
    const restImgs = images.length > 1 ? images.slice(1) : [];

    const html = `
      <article class="chapter">
        ${leadImg ? `
          <div class="chapter-lead" data-src="images/${encode(leadImg)}" data-index="0">
            <img src="images/${encode(leadImg)}" alt="" loading="eager">
          </div>
        ` : ''}
        <div class="ch-meta-row">
          <div class="ch-section">${encode(section.title)}</div>
          <div class="ch-position">Chapter ${chapterPos}</div>
        </div>
        <h2>${encode(chapter.title)}</h2>
        <div class="body">${renderBody(chapter.body)}</div>
        ${restImgs.length ? `
          <div class="gallery">
            <h3>Photos</h3>
            <div class="gallery-grid" data-gallery='${JSON.stringify(images.map((p) => 'images/' + p))}'>
              ${restImgs.map((p, i) => `
                <img src="images/${encode(p)}" alt="" loading="lazy" data-index="${i + 1}">
              `).join('')}
            </div>
          </div>
        ` : ''}
        ${links.length ? `
          <div class="links-block">
            <h3>Links</h3>
            <ul>
              ${links.map((l) => `<li><a href="${encode(l.url)}" target="_blank" rel="noopener">${encode(l.text)} ↗</a></li>`).join('')}
            </ul>
          </div>
        ` : ''}
        <nav class="chapter-nav">
          ${prev ? `<a class="prev" href="#/chapter/${prev.chapter.id}"><span class="arrow">← PREV</span>${encode(prev.chapter.title)}</a>` : '<span style="flex:1"></span>'}
          ${next ? `<a class="next" href="#/chapter/${next.chapter.id}"><span class="arrow">NEXT →</span>${encode(next.chapter.title)}</a>` : '<span style="flex:1"></span>'}
        </nav>
      </article>
    `;
    app.innerHTML = html;

    // Wire up gallery
    const grid = app.querySelector('.gallery-grid');
    const fullGallery = images.map((p) => 'images/' + p);
    if (grid) {
      grid.addEventListener('click', (e) => {
        const img = e.target.closest('img');
        if (!img) return;
        openLightbox(fullGallery, parseInt(img.dataset.index, 10));
      });
    }
    // Wire up lead image (opens lightbox starting at index 0)
    const lead = app.querySelector('.chapter-lead');
    if (lead) {
      lead.addEventListener('click', () => openLightbox(fullGallery, 0));
    }

    window.scrollTo(0, 0);
  }

  // Lightbox
  function openLightbox(images, index) {
    currentGallery = images;
    currentIndex = index;
    showLbImg();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function showLbImg() {
    lbImg.src = currentGallery[currentIndex];
    lbCounter.textContent = `${currentIndex + 1} / ${currentGallery.length}`;
    lbPrev.style.visibility = currentIndex === 0 ? 'hidden' : 'visible';
    lbNext.style.visibility = currentIndex === currentGallery.length - 1 ? 'hidden' : 'visible';
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lbImg.src = '';
    document.body.style.overflow = '';
  }
  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', () => {
    if (currentIndex > 0) { currentIndex--; showLbImg(); }
  });
  lbNext.addEventListener('click', () => {
    if (currentIndex < currentGallery.length - 1) { currentIndex++; showLbImg(); }
  });
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft' && currentIndex > 0) { currentIndex--; showLbImg(); }
    else if (e.key === 'ArrowRight' && currentIndex < currentGallery.length - 1) { currentIndex++; showLbImg(); }
  });

  // Swipe support for lightbox
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) < 40) return;
    if (dx > 0 && currentIndex > 0) { currentIndex--; showLbImg(); }
    else if (dx < 0 && currentIndex < currentGallery.length - 1) { currentIndex++; showLbImg(); }
  });

  // Side menu
  function buildMenu() {
    menuList.innerHTML = `
      <a href="#/">🏠 Home</a>
      ${APP_CONTENT.sections.map((s) => `<a href="#/section/${s.id}">${encode(s.title)}</a>`).join('')}
    `;
    menuList.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') toggleMenu(false);
    });
  }
  function toggleMenu(open) {
    sideMenu.classList.toggle('open', open);
    sideMenu.setAttribute('aria-hidden', !open);
    menuOverlay.hidden = !open;
  }
  menuBtn.addEventListener('click', () => toggleMenu(true));
  closeMenu.addEventListener('click', () => toggleMenu(false));
  menuOverlay.addEventListener('click', () => toggleMenu(false));
  backBtn.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.hash = '#/';
  });

  // Router
  function route() {
    const hash = location.hash || '#/';
    const parts = hash.replace(/^#\//, '').split('/');
    if (parts[0] === 'section' && parts[1] !== undefined) {
      renderSection(parseInt(parts[1], 10));
    } else if (parts[0] === 'chapter' && parts[1] !== undefined) {
      renderChapter(parseInt(parts[1], 10));
    } else {
      renderHome();
    }
  }

  window.addEventListener('hashchange', route);
  buildMenu();
  route();
})();
