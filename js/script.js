document.addEventListener('DOMContentLoaded', () => {

  /* Preloader: hide on window 'load', with a 2.5s fallback in case some
     asset (e.g. a slow CDN) never fires the load event. */
  const preloader = document.getElementById('preloader');
  window.addEventListener('load', () => {
    setTimeout(() => preloader.classList.add('hidden'), 400);
  });
  setTimeout(() => preloader && preloader.classList.add('hidden'), 2500);

  /* Page-flip sound: a short burst of filtered noise synthesized with the Web
     Audio API (no audio file to host/license). Browsers block AudioContext
     until a user gesture, which is fine here - it's only ever triggered by
     a click/keypress on a nav control. */
  let audioCtx = null;
  function playFlipSound() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const duration = 0.22;
      const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * duration, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = 0.6;

      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter).connect(gain).connect(audioCtx.destination);
      noise.start(now);
      noise.stop(now + duration);
    } catch (e) {
      /* Web Audio unsupported/blocked - flipping still works without sound */
    }
  }

  /* =========================================================================
     Book page-flip navigation
     -------------------------------------------------------------------------
     "state" = how many sheets are currently flipped (0..total). A sheet with
     dataset index < state has been flipped onto the left stack; the rest sit
     unflipped on the right stack. CSS (.sheet.flipped) does the actual 3D
     rotation - this just toggles that class and keeps z-index/UI in sync.
     ========================================================================= */
  const sheets = Array.from(document.querySelectorAll('.sheet'));
  const total = sheets.length; // number of sheets => states 0..total
  const dots = Array.from(document.querySelectorAll('.page-dots .dot'));
  const prevBtn = document.getElementById('prevPage');
  const nextBtn = document.getElementById('nextPage');
  let state = 0; // number of sheets currently flipped

  // Stacking order: unflipped sheets sit highest the closer they are to the
  // top of the right-hand pile (smaller index = on top); flipped sheets sit
  // highest the closer they are to the top of the left-hand pile (larger
  // index = flipped most recently = on top).
  function updateZIndex() {
    sheets.forEach((sheet) => {
      const idx = +sheet.dataset.sheet;
      const flipped = sheet.classList.contains('flipped');
      sheet.style.zIndex = flipped ? (total + idx) : (total - idx);
    });
  }

  function applyState() {
    sheets.forEach((sheet) => {
      const idx = +sheet.dataset.sheet;
      sheet.classList.toggle('flipped', idx < state);
    });
    updateZIndex();
    dots.forEach((dot) => dot.classList.toggle('active', +dot.dataset.state === state));
  }

  function goToState(target) {
    target = Math.max(0, Math.min(total, target));
    if (target === state) return;
    state = target;
    playFlipSound();
    applyState();
  }

  applyState();

  /* =========================================================================
     Mobile single-page flip
     -------------------------------------------------------------------------
     Below 760px a two-page spread has no room to breathe, but the user still
     wants an actual page-turning book - just one full-width face at a time
     instead of a left+right spread. chapterOrder flattens every face (cover,
     about, education, ... closing) into the order they'd be read in; mobileIndex
     is "how many of those faces have been flipped past", mirroring desktop's
     state/applyState but at single-page granularity. The matching CSS
     (@media max-width:760px) makes every .page an absolutely-positioned,
     full-bleed card so this stacking/rotation actually reads as one page at
     a time rather than a spread. */
  const isMobileLayout = () => window.matchMedia('(max-width:760px)').matches;
  const chapterOrder = [
    'page-cover', 'page-about', 'page-education', 'page-experience',
    'page-services', 'page-certifications', 'page-skills', 'page-portfolio',
    'page-contact', 'page-closing',
  ];
  const chapterTargets = {
    0: 'page-cover',
    1: 'page-about',
    2: 'page-services',
    3: 'page-certifications',
    4: 'page-contact',
  };
  let mobileIndex = 0;

  function applyMobileFlip() {
    const n = chapterOrder.length;
    chapterOrder.forEach((id, k) => {
      const el = document.getElementById(id);
      if (!el) return;
      const flipped = k < mobileIndex;
      el.classList.toggle('mobile-flipped', flipped);
      el.style.zIndex = flipped ? String(n + k) : String(n - k);
    });
    let activeDot = null, activeIdx = -1;
    dots.forEach((dot) => {
      const idx = chapterOrder.indexOf(chapterTargets[dot.dataset.state]);
      if (idx !== -1 && idx <= mobileIndex && idx > activeIdx) { activeIdx = idx; activeDot = dot; }
    });
    dots.forEach((dot) => dot.classList.toggle('active', dot === activeDot));
  }
  applyMobileFlip();

  function goToMobileIndex(idx) {
    idx = Math.max(0, Math.min(chapterOrder.length - 1, idx));
    if (idx === mobileIndex) return;
    mobileIndex = idx;
    playFlipSound();
    applyMobileFlip();
  }
  function advanceMobile(direction) { goToMobileIndex(mobileIndex + direction); }

  function goToChapter(target) {
    if (isMobileLayout()) {
      goToMobileIndex(chapterOrder.indexOf(chapterTargets[target]));
    } else {
      goToState(target);
    }
  }

  // Three equivalent ways to turn pages: fixed prev/next buttons, the top
  // nav dots (jump straight to a chapter), and the corner-btn on each page.
  // Each branches between the desktop spread-flip and the mobile single-page
  // flip depending on viewport.
  prevBtn.addEventListener('click', () => (isMobileLayout() ? advanceMobile(-1) : goToState(state - 1)));
  nextBtn.addEventListener('click', () => (isMobileLayout() ? advanceMobile(1) : goToState(state + 1)));
  dots.forEach((dot) => dot.addEventListener('click', () => goToChapter(+dot.dataset.state)));
  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      goToChapter(+el.dataset.goto);
    });
  });
  document.querySelectorAll('[data-next]').forEach((el) => el.addEventListener('click', () => (isMobileLayout() ? advanceMobile(1) : goToState(state + 1))));
  document.querySelectorAll('[data-prev]').forEach((el) => el.addEventListener('click', () => (isMobileLayout() ? advanceMobile(-1) : goToState(state - 1))));

  /* Swipe navigation (mobile only): swipe left = flip to next page, swipe
     right = flip to previous page. Only fires on a clearly horizontal swipe
     (so vertical scrolling inside a tall page, e.g. the certifications list,
     is untouched), and is ignored when it starts on a form control or while
     a modal is open. */
  let touchStartX = 0, touchStartY = 0, touchActive = false;
  document.addEventListener('touchstart', (e) => {
    if (!isMobileLayout() || document.querySelector('.cert-modal.open')) { touchActive = false; return; }
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON'
        || e.target.closest('.cert-item, .video-item, .contact-form')) { touchActive = false; return; }
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchActive = true;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!touchActive) return;
    touchActive = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      advanceMobile(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Keep mobile/desktop flip state in sync when the viewport crosses the
  // 760px breakpoint (e.g. rotating a tablet, or resizing a browser window).
  window.addEventListener('resize', () => {
    if (isMobileLayout()) applyMobileFlip();
    else applyState();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goToState(state + 1);
    if (e.key === 'ArrowLeft') goToState(state - 1);
  });

  /* Mobile nav toggle */
  const hamburger = document.getElementById('hamburger');
  const pageDots = document.getElementById('pageDots');
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    pageDots.classList.toggle('open');
  });
  dots.forEach((dot) => dot.addEventListener('click', () => {
    hamburger.classList.remove('active');
    pageDots.classList.remove('open');
  }));

  /* Typing effect: rotates through the cover's "I build ___" phrases */
  const typedEl = document.getElementById('typedText');
  const phrases = ['Data-Driven Solutions', 'Machine Learning Models', 'Immersive Games', 'Smart IoT Systems'];
  let phraseIndex = 0, charIndex = 0, deleting = false;

  function typeLoop() {
    const phrase = phrases[phraseIndex];
    if (!deleting) {
      charIndex++;
      typedEl.textContent = phrase.slice(0, charIndex);
      if (charIndex === phrase.length) {
        deleting = true;
        setTimeout(typeLoop, 1500);
        return;
      }
    } else {
      charIndex--;
      typedEl.textContent = phrase.slice(0, charIndex);
      if (charIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
      }
    }
    setTimeout(typeLoop, deleting ? 50 : 90);
  }
  if (typedEl) typeLoop();

  /* Certificate viewer: clicking a .cert-item opens a modal showing a
     rendered image of that certificate (not the source PDF) plus the "about
     this certification" blurb, both read from the item's data-* attributes.
     Using an image instead of an embedded PDF means there's no native PDF
     toolbar/download button; right-click is also disabled on the image as
     an extra (best-effort, not bulletproof) deterrent against saving it. */
  const certModal = document.getElementById('certModal');
  const certModalTitle = document.getElementById('certModalTitle');
  const certModalAbout = document.getElementById('certModalAbout');
  const certModalImg = document.getElementById('certModalImg');
  const certModalBack = document.getElementById('certModalBack');

  certModalImg.addEventListener('contextmenu', (e) => e.preventDefault());

  function openCertModal(item) {
    certModalTitle.textContent = item.dataset.title;
    certModalAbout.textContent = item.dataset.about;
    certModalImg.src = item.dataset.img;
    certModal.classList.add('open');
  }

  function closeCertModal() {
    certModal.classList.remove('open');
    certModalImg.src = '';
  }

  document.querySelectorAll('.cert-item').forEach((item) => {
    item.addEventListener('click', () => openCertModal(item));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCertModal(item);
      }
    });
  });
  certModalBack.addEventListener('click', closeCertModal);
  certModal.addEventListener('click', (e) => {
    if (e.target === certModal) closeCertModal();
  });

  /* Video viewer: clicking a .video-item (currently just the 2D Side-Scroller
     Game card) opens a modal with that gameplay clip. controlsList="nodownload"
     (set in the HTML) hides the native download button, and right-click is
     disabled on the player - the same best-effort "view, don't save" approach
     used for the certificate images above. */
  const videoModal = document.getElementById('videoModal');
  const videoModalTitle = document.getElementById('videoModalTitle');
  const videoModalPlayer = document.getElementById('videoModalPlayer');
  const videoModalBack = document.getElementById('videoModalBack');

  videoModalPlayer.addEventListener('contextmenu', (e) => e.preventDefault());

  function openVideoModal(item) {
    videoModalTitle.textContent = item.dataset.videoTitle;
    videoModalPlayer.src = item.dataset.video;
    videoModal.classList.add('open');
    videoModalPlayer.play().catch(() => {});
  }

  function closeVideoModal() {
    videoModal.classList.remove('open');
    videoModalPlayer.pause();
    videoModalPlayer.src = '';
  }

  document.querySelectorAll('.video-item').forEach((item) => {
    item.addEventListener('click', () => openVideoModal(item));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openVideoModal(item);
      }
    });
  });
  videoModalBack.addEventListener('click', closeVideoModal);
  videoModal.addEventListener('click', (e) => {
    if (e.target === videoModal) closeVideoModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCertModal();
      closeVideoModal();
    }
  });

  /* Portfolio filter: shows/hides cards by matching data-filter to data-category */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const portfolioCards = document.querySelectorAll('.portfolio-card');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      portfolioCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.style.display = show ? '' : 'none';
      });
    });
  });

  /* 3D Tilt effect on portfolio cards */
  document.querySelectorAll('.portfolio-card.tilt').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rotateX = ((y / rect.height) - 0.5) * -10;
      const rotateY = ((x / rect.width) - 0.5) * 10;
      card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(600px) rotateX(0) rotateY(0) translateY(0)';
    });
  });

  /* Contact form (front-end only) */
  const form = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    formStatus.textContent = 'Thanks! Message noted (demo form).';
    form.reset();
    setTimeout(() => formStatus.textContent = '', 6000);
  });
});
