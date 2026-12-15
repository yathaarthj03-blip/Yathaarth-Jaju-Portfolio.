/* ==========================================================================
   YATHAARTH JAJU — REVAMPED PORTFOLIO INTERACTION & ANIMATION ENGINE
   1. Ultra-Smooth SaaS Intro (Continuous Spring Camera + Per-Glyph Settle + Tip %)
   2. Clean Fade-Out / Fade-In 4K Portrait Slideshow (Every 2.5s)
   3. Sequential Natural Bulb Flicker (Every 2.5s, 4 Non-Adjacent Letters, 0.2s Gap)
   4. Live Calendar-Accurate Age Counter Stepper (Born 4 May 2007, 6:30 PM IST)
   5. Magnetic Social Buttons & Rounded-Square "Book a call" CTA Feedback
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================================
     1. ULTRA-SMOOTH SAAS INTRO WITH CONTINUOUS CAMERA & MOVING % TIP
     ======================================================================== */
  const introEl = document.getElementById('saasIntro');
  const cameraEl = document.getElementById('introCamera');
  const wordmarkSvg = document.getElementById('introWordmark');
  const progressFill = document.getElementById('introProgressFill');
  const progressPct = document.getElementById('introProgressPct');

  const VIEWBOX_MIN_X = -20;
  const VIEWBOX_WIDTH = 1278;
  const VIEWBOX_CENTER_X = VIEWBOX_MIN_X + VIEWBOX_WIDTH / 2; // 619
  const THREE_LETTER_SPAN = 310;

  // Silky cinema motion curves
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
  const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const revealHero = () => {
    document.body.classList.remove('intro-active');
    document.body.classList.add('hero-revealed');
    startPortraitSlideshow();
    startNameFlicker();

    if (introEl) {
      introEl.classList.add('is-exiting');
      setTimeout(() => {
        introEl.classList.add('is-done');
      }, 980);
    }
  };

  function updateProgressIndicator(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    if (progressFill) {
      progressFill.style.width = `${clamped.toFixed(2)}%`;
    }
    if (progressPct) {
      progressPct.textContent = `${Math.round(clamped)}%`;
      const pctWidth = progressPct.offsetWidth || 26;
      const tipX = (clamped / 100) * window.innerWidth;
      const posX = Math.max(8, Math.min(window.innerWidth - pctWidth - 8, tipX - pctWidth));
      progressPct.style.transform = `translate3d(${posX.toFixed(1)}px, 0, 0)`;
    }
  }

  function runSaasIntro() {
    if (!introEl || !cameraEl || !wordmarkSvg) {
      revealHero();
      return;
    }

    const strokeEls = Array.from(wordmarkSvg.querySelectorAll('.reveal-stroke'));
    const glyphEls = Array.from(wordmarkSvg.querySelectorAll('.intro-glyph'));
    if (strokeEls.length === 0) {
      revealHero();
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      strokeEls.forEach((p) => {
        p.style.strokeDasharray = 'none';
        p.style.strokeDashoffset = '0';
      });
      updateProgressIndicator(100);
      setTimeout(revealHero, 380);
      return;
    }

    // Schedule overlapping liquid-smooth strokes + per-glyph settle times
    let cursorTime = 120;
    const glyphStartMap = new Map();

    const strokes = strokeEls.map((pathEl, idx) => {
      const length = pathEl.getTotalLength();
      const padLen = length + 6;
      pathEl.style.strokeDasharray = `${padLen}`;
      pathEl.style.strokeDashoffset = `${padLen}`;

      const glyphIdx = parseInt(pathEl.dataset.glyph || '0', 10);
      const order = parseInt(pathEl.dataset.order || '1', 10);

      // Generous fluid stroke duration (~420–480ms) with high overlap = liquid SaaS cadence
      const duration = glyphIdx === 0 ? 440 : Math.max(390, Math.min(480, length * 1.85));

      if (idx > 0) {
        if (glyphIdx === 0) {
          cursorTime += 110;
        } else if (glyphIdx === 1 && order === 1) {
          // Subtle beat after 'Y' emerges, then unbroken glide through the rest of the name
          cursorTime += 210;
        } else if (glyphIdx === 9 && order === 1) {
          // Smooth breath across the word space before 'Jaju'
          cursorTime += 175;
        } else if (order === 1) {
          cursorTime += 116;
        } else {
          cursorTime += 86;
        }
      }

      const startTime = cursorTime;
      const endTime = startTime + duration;
      if (!glyphStartMap.has(glyphIdx)) {
        glyphStartMap.set(glyphIdx, startTime);
      }

      return { el: pathEl, padLen, startTime, endTime };
    });

    // Initialize every glyph slightly lifted/offset for a buttery kinetic settle as its strokes draw
    const glyphs = glyphEls.map((el) => {
      const glyphIdx = parseInt(el.dataset.glyph || '0', 10);
      const startTime = glyphStartMap.get(glyphIdx) ?? 120;
      el.style.transform = 'translate3d(0, 12px, 0)';
      return { el, startTime, duration: 580 };
    });

    const lastStrokeEnd = strokes.reduce((max, s) => Math.max(max, s.endTime), 0);
    // Start the camera zoom-out gently 220ms before the final stroke settles so pan & zoom blend seamlessly
    const zoomStart = lastStrokeEnd - 220;
    const zoomDuration = 1180;
    const zoomEnd = zoomStart + zoomDuration;
    const finalHold = 460;
    const totalIntroTime = zoomEnd + finalHold;

    const CAMERA_START_X = 116;
    const CAMERA_END_X = 1110;

    const getCameraMetrics = () => {
      const rect = wordmarkSvg.getBoundingClientRect();
      const layoutWidth = wordmarkSvg.clientWidth || rect.width || window.innerWidth * 0.84;
      const layoutHeight = layoutWidth * (240 / VIEWBOX_WIDTH);
      const pxPerUnit = layoutWidth / VIEWBOX_WIDTH;
      const widthScale = window.innerWidth / (THREE_LETTER_SPAN * pxPerUnit);
      const heightScale = (window.innerHeight * 0.72) / layoutHeight;
      const zoomInScale = Math.max(2.4, Math.min(widthScale, heightScale, 5.2));
      return { pxPerUnit, zoomInScale };
    };

    let { pxPerUnit, zoomInScale } = getCameraMetrics();

    // Continuous damped camera state (zero velocity jumps between pan & zoom)
    let camFocusX = CAMERA_START_X;
    let camScale = zoomInScale;

    const applyCamera = (focusX, scale) => {
      const tx = -(focusX - VIEWBOX_CENTER_X) * pxPerUnit * scale;
      cameraEl.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
    };

    applyCamera(camFocusX, camScale);
    updateProgressIndicator(0);

    window.addEventListener(
      'resize',
      () => {
        if (!introEl.classList.contains('is-done')) {
          ({ pxPerUnit, zoomInScale } = getCameraMetrics());
        }
      },
      { passive: true }
    );

    let animStart = null;
    let lastTs = null;
    const panStart = strokes[1] ? strokes[1].startTime - 80 : 280;
    const panEnd = lastStrokeEnd - 120;

    const tick = (timestamp) => {
      if (animStart === null) {
        animStart = timestamp;
        lastTs = timestamp;
      }

      const elapsed = timestamp - animStart;
      const dt = Math.min((timestamp - lastTs) / 1000, 0.05);
      lastTs = timestamp;

      // 1. Silky progress bar + moving percentage tip
      const loadRaw = Math.min(elapsed / zoomEnd, 1);
      updateProgressIndicator(easeInOutSine(loadRaw) * 100);

      // 2. Overlapping fluid stroke reveals
      for (let i = 0; i < strokes.length; i++) {
        const s = strokes[i];
        if (elapsed >= s.endTime) {
          s.el.style.strokeDashoffset = '0';
        } else if (elapsed > s.startTime) {
          const p = (elapsed - s.startTime) / (s.endTime - s.startTime);
          s.el.style.strokeDashoffset = `${s.padLen * (1 - easeOutQuint(p))}`;
        }
      }

      // 3. Per-glyph silky micro-settle into baseline
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (elapsed >= g.startTime + g.duration) {
          g.el.style.transform = 'translate3d(0, 0, 0)';
        } else if (elapsed > g.startTime) {
          const p = (elapsed - g.startTime) / g.duration;
          const y = 12 * (1 - easeOutExpo(p));
          g.el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        }
      }

      // 4. Unified continuous camera pan + seamless curved zoom-out
      const panP = Math.max(0, Math.min(1, (elapsed - panStart) / (panEnd - panStart)));
      const baseFocusX = CAMERA_START_X + (CAMERA_END_X - CAMERA_START_X) * easeInOutSine(panP);

      const zoomP = Math.max(0, Math.min(1, (elapsed - zoomStart) / zoomDuration));
      const easedZoom = easeInOutCubic(zoomP);

      // Smoothly pull focusX toward VIEWBOX_CENTER_X and scale toward 1.0 as zoom progresses
      const targetFocusX = baseFocusX + (VIEWBOX_CENTER_X - baseFocusX) * easedZoom;
      const targetScale = zoomInScale + (1 - zoomInScale) * easedZoom;

      // Critically damped silky frame-rate-independent glide
      const damp = 1 - Math.exp(-10 * dt);
      camFocusX += (targetFocusX - camFocusX) * damp;
      camScale += (targetScale - camScale) * damp;

      applyCamera(camFocusX, camScale);

      if (elapsed < totalIntroTime) {
        requestAnimationFrame(tick);
      } else {
        applyCamera(VIEWBOX_CENTER_X, 1);
        updateProgressIndicator(100);
        revealHero();
      }
    };

    requestAnimationFrame(tick);
  }

  /* ========================================================================
     2. CLEAN FADE-OUT / FADE-IN 4K PORTRAIT SLIDESHOW (EVERY 2.5s)
        Smoothly fades out the current image before fading in the next so
        transitions feel natural without overlapping double limbs.
     ======================================================================== */
  let slideshowStarted = false;

  function startPortraitSlideshow() {
    if (slideshowStarted) return;
    slideshowStarted = true;

    const slides = Array.from(document.querySelectorAll('#heroSlideshow .hero-portrait-img'));
    if (slides.length < 2) return;

    let currentIndex = 0;

    setInterval(() => {
      const prevIdx = currentIndex;
      const nextIdx = (currentIndex + 1) % slides.length;

      // Fade out current portrait cleanly
      slides[prevIdx].classList.remove('active');

      // Fade in next portrait right as the outgoing one finishes fading out
      setTimeout(() => {
        slides[nextIdx].classList.add('active');
        currentIndex = nextIdx;
      }, 210);
    }, 2500);
  }

  /* ========================================================================
     3. SEQUENTIAL NATURAL BULB FLICKER ON "YATHAARTH JAJU"
        - Every 2.5 seconds: targets 4 random non-adjacent letters
        - Each letter flickers for 0.4s with a clean 0.2s gap before the next:
          L1: 0.0s -> 0.4s | gap 0.2s | L2: 0.6s -> 1.0s | gap 0.2s |
          L3: 1.2s -> 1.6s | gap 0.2s | L4: 1.8s -> 2.2s
        - Never selects adjacent letters (|idxA - idxB| === 1)
        - Rotates to fresh letters on consecutive iterations
     ======================================================================== */
  let flickerStarted = false;

  function startNameFlicker() {
    if (flickerStarted) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    flickerStarted = true;

    const charEls = Array.from(document.querySelectorAll('#heroName .name-char'));
    if (charEls.length === 0) return;

    const flickerClasses = ['is-flickering-a', 'is-flickering-b', 'is-flickering-c'];
    let prevPickedSet = new Set();

    const pickFourNonAdjacentChars = () => {
      const TARGET_COUNT = 4;

      const fresh = [];
      const recent = [];
      charEls.forEach((el) => {
        const idx = parseInt(el.dataset.idx, 10);
        if (prevPickedSet.has(idx)) {
          recent.push({ el, idx });
        } else {
          fresh.push({ el, idx });
        }
      });

      const shuffle = (arr) => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      };

      const candidates = [...shuffle(fresh), ...shuffle(recent)];
      const chosen = [];
      const chosenIdxs = [];

      for (const item of candidates) {
        if (chosen.length >= TARGET_COUNT) break;
        const isAdjacent = chosenIdxs.some((existing) => Math.abs(existing - item.idx) === 1);
        if (!isAdjacent) {
          chosen.push(item);
          chosenIdxs.push(item.idx);
        }
      }

      prevPickedSet = new Set(chosenIdxs);
      return chosen;
    };

    const FLICKER_DURATION_MS = 400;
    const GAP_BETWEEN_MS = 200;
    const STEP_OFFSET_MS = FLICKER_DURATION_MS + GAP_BETWEEN_MS; // 600ms between consecutive starts

    const runFlickerIteration = () => {
      const targets = pickFourNonAdjacentChars();

      targets.forEach((item, orderIdx) => {
        const startDelay = orderIdx * STEP_OFFSET_MS;
        const cls = flickerClasses[(orderIdx + Math.floor(Math.random() * flickerClasses.length)) % flickerClasses.length];

        setTimeout(() => {
          item.el.classList.remove('is-flickering-a', 'is-flickering-b', 'is-flickering-c');
          void item.el.offsetWidth;
          item.el.classList.add(cls);

          setTimeout(() => {
            item.el.classList.remove(cls);
          }, FLICKER_DURATION_MS + 20);
        }, startDelay);
      });
    };

    // Start first iteration 2.5s after hero reveals, then every 2.5s infinitely
    setInterval(runFlickerIteration, 2500);
  }

  /* ========================================================================
     4. LIVE CALENDAR-ACCURATE AGE COUNTER STEPPER
        Born: 4 May 2007 at 6:30 PM IST (UTC+05:30)
     ======================================================================== */
  const ageEls = {
    years: document.getElementById('ageYears'),
    months: document.getElementById('ageMonths'),
    days: document.getElementById('ageDays'),
    hours: document.getElementById('ageHours'),
    minutes: document.getElementById('ageMinutes'),
    seconds: document.getElementById('ageSeconds'),
  };

  const prevAgeValues = {};
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const BIRTH_IST = {
    year: 2007,
    month: 4, // May
    day: 4,
    hour: 18, // 6:30 PM
    minute: 30,
    second: 0,
  };

  function computeExactAgeIST(nowDate) {
    const istNow = new Date(nowDate.getTime() + IST_OFFSET_MS);

    let years = istNow.getUTCFullYear() - BIRTH_IST.year;
    let months = istNow.getUTCMonth() - BIRTH_IST.month;
    let days = istNow.getUTCDate() - BIRTH_IST.day;
    let hours = istNow.getUTCHours() - BIRTH_IST.hour;
    let minutes = istNow.getUTCMinutes() - BIRTH_IST.minute;
    let seconds = istNow.getUTCSeconds() - BIRTH_IST.second;

    if (seconds < 0) {
      seconds += 60;
      minutes -= 1;
    }
    if (minutes < 0) {
      minutes += 60;
      hours -= 1;
    }
    if (hours < 0) {
      hours += 24;
      days -= 1;
    }
    if (days < 0) {
      const daysInPrevMonth = new Date(
        Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), 0)
      ).getUTCDate();
      days += daysInPrevMonth;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    return {
      years: Math.max(0, years),
      months,
      days,
      hours,
      minutes,
      seconds,
    };
  }

  function updateAgeStepper(animateChanges = true) {
    const age = computeExactAgeIST(new Date());
    const pad2 = (n) => String(n).padStart(2, '0');

    Object.keys(ageEls).forEach((key) => {
      const el = ageEls[key];
      if (!el) return;

      const formatted = pad2(age[key]);
      if (prevAgeValues[key] !== formatted) {
        el.textContent = formatted;
        if (animateChanges && prevAgeValues[key] !== undefined) {
          el.classList.remove('is-ticking');
          void el.offsetWidth;
          el.classList.add('is-ticking');
        }
        prevAgeValues[key] = formatted;
      }
    });
  }

  updateAgeStepper(false);
  const scheduleNextAgeTick = () => {
    const msUntilNextSecond = 1000 - (Date.now() % 1000) + 12;
    setTimeout(() => {
      updateAgeStepper(true);
      scheduleNextAgeTick();
    }, msUntilNextSecond);
  };
  scheduleNextAgeTick();

  /* ========================================================================
     5. MAGNETIC HOVER ON LEFT SOCIAL BUTTONS
     ======================================================================== */
  const socialLinks = document.querySelectorAll('.social-sidebar a');
  const MAX_PULL = 5;

  socialLinks.forEach((link) => {
    link.addEventListener('mousemove', (e) => {
      const rect = link.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const pullX = Math.max(-MAX_PULL, Math.min(MAX_PULL, (dx / (rect.width / 2)) * MAX_PULL));
      const pullY = Math.max(-MAX_PULL, Math.min(MAX_PULL, (dy / (rect.height / 2)) * MAX_PULL));
      link.style.transform = `translate(${pullX}px, ${pullY}px) scale(1.14)`;
    });

    link.addEventListener('mouseleave', () => {
      link.style.transform = '';
    });
  });

  /* ========================================================================
     6. "BOOK A CALL" PLACEHOLDER CTA INTERACTION
     ======================================================================== */
  const bookCallBtn = document.getElementById('bookCallBtn');
  const bookCallToast = document.getElementById('bookCallToast');
  let toastTimeout = null;

  if (bookCallBtn && bookCallToast) {
    bookCallBtn.addEventListener('click', () => {
      bookCallToast.classList.add('is-visible');
      if (toastTimeout) clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        bookCallToast.classList.remove('is-visible');
      }, 2400);
    });
  }

  /* ========================================================================
     7. SCROLL REVEAL ENGINE (ABOUT CONTENT, 3D GALLERY WALL & FALLING FRAMES)
     ======================================================================== */
  const revealTargets = document.querySelectorAll('.reveal, .reveal-wall');
  if (revealTargets.length > 0) {
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('revealed');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.14,
          rootMargin: '0px 0px -8% 0px',
        }
      );

      revealTargets.forEach((el) => revealObserver.observe(el));
    } else {
      revealTargets.forEach((el) => el.classList.add('revealed'));
    }
  }

  /* ========================================================================
     8. EXACT ALIGNMENT: LAST HANGING FRAME ENDS WITH "SEE MY WORK" BUTTON BOTTOM
     ======================================================================== */
  const syncLastFrameToButton = () => {
    const gallery = document.getElementById('aboutGallery');
    const seeWorkBtn = document.querySelector('#about .btn-premium');
    const items = gallery ? gallery.querySelectorAll('.gallery-item') : null;
    if (!gallery || !seeWorkBtn || !items || items.length < 4) return;

    if (window.innerWidth <= 1080) {
      items[3].style.top = '';
      const w4 = items[3].querySelector('.hanging-wire');
      if (w4) w4.style.height = '';
      gallery.style.height = '';
      return;
    }

    // Measure exact settled layout offset ignoring pre-reveal translateY transform
    const getOffsetTopRelativeTo = (el, ancestor) => {
      let top = 0;
      let node = el;
      while (node && node !== ancestor) {
        top += node.offsetTop;
        node = node.offsetParent;
      }
      return top;
    };

    const aboutLayout = gallery.closest('.about-layout');
    const aboutSection = document.getElementById('about');
    const frame4Height = items[3].offsetHeight || 288;
    const frame2Bottom = items[1].offsetTop + (items[1].offsetHeight || 288);

    const btnBottomInLayout = getOffsetTopRelativeTo(seeWorkBtn, aboutLayout) + seeWorkBtn.offsetHeight;
    const galleryTopInLayout = getOffsetTopRelativeTo(gallery, aboutLayout);
    const targetBottom = btnBottomInLayout - galleryTopInLayout;

    // Keep at least a 56px vertical gap below Frame 2
    const desiredTop = Math.max(frame2Bottom + 56, Math.round(targetBottom - frame4Height));
    items[3].style.top = `${desiredTop}px`;
    gallery.style.height = `${desiredTop + frame4Height + 8}px`;

    // Wire attaches straight up to the top gallery rail (26px from top of #about)
    if (aboutSection) {
      const galleryTopInSection = getOffsetTopRelativeTo(gallery, aboutSection);
      const wireLen = Math.max(80, Math.round(galleryTopInSection + desiredTop - 26));
      const w4 = items[3].querySelector('.hanging-wire');
      if (w4) w4.style.height = `${wireLen}px`;
    }
  };

  // Run once fonts & layout settle, and on resize
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncLastFrameToButton);
  }
  setTimeout(syncLastFrameToButton, 120);
  window.addEventListener('resize', syncLastFrameToButton, { passive: true });

  /* ========================================================================
     9. HERO-ONLY INTRO GATING & DEBOUNCED SCROLL POSITION TRACKING
     ======================================================================== */
  let scrollSaveTimer = null;
  const saveScrollPosNow = () => {
    try {
      sessionStorage.setItem('yj_scroll_y', String(Math.round(window.scrollY)));
    } catch (e) {}
  };
  const saveScrollPosDebounced = () => {
    if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(saveScrollPosNow, 250);
  };
  window.addEventListener('scroll', saveScrollPosDebounced, { passive: true });
  window.addEventListener('beforeunload', saveScrollPosNow);
  window.addEventListener('pagehide', saveScrollPosNow);

  /* Pause offscreen Hero marquee animations when scrolled past Hero for silky scroll FPS */
  const heroSectionEl = document.getElementById('hero');
  if (heroSectionEl && 'IntersectionObserver' in window) {
    const heroVisObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          heroSectionEl.classList.toggle('is-offscreen', !entry.isIntersecting);
        });
      },
      { threshold: 0 }
    );
    heroVisObs.observe(heroSectionEl);
  }

  /* ========================================================================
     10. SELECTED WORKS — TRUE CURVE-FOLLOWING REALISTIC ROAD (STICKY CANVAS)
         Flows forward & retracts strictly along the curved road centerline
         (just like the reference video) using a viewport-sized sticky canvas
         for locked 60-120fps scrolling with zero lag.
     ======================================================================== */
  const worksSection = document.getElementById('works');
  const roadCanvas = document.getElementById('worksRoadCanvas');
  const roadCtx = roadCanvas ? roadCanvas.getContext('2d') : null;
  const workCards = Array.from(document.querySelectorAll('#worksList .work-card-box'));

  let roadPoints = []; // [{ x, y, len }]
  let roadTotalLen = 0;
  let roadStartY = 0;
  let roadEndY = 1000;
  let roadCurrentP = 0;
  let roadTargetP = 0;
  let roadLoopRunning = false;
  let canvasDpr = 1;

  // Evaluate a cubic Bézier point at parameter t in [0, 1]
  function evalCubic(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
    };
  }

  function resizeRoadCanvas() {
    if (!roadCanvas) return;
    canvasDpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = roadCanvas.clientWidth || window.innerWidth;
    const ch = roadCanvas.clientHeight || window.innerHeight;
    roadCanvas.width = Math.round(cw * canvasDpr);
    roadCanvas.height = Math.round(ch * canvasDpr);
  }

  function buildCurvingRoadPath() {
    if (!worksSection || !roadCanvas || !roadCtx || workCards.length === 0) return;

    resizeRoadCanvas();

    const W = Math.max(320, worksSection.offsetWidth);
    const H = Math.max(600, worksSection.offsetHeight);

    // Measure exact settled layout coordinates relative to #works (immune to pre-reveal translateY)
    const getPosInWorks = (el) => {
      let x = 0;
      let y = 0;
      let node = el;
      while (node && node !== worksSection) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent;
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };

    const isMobileRoad = window.innerWidth <= 768;

    const anchors = workCards.map((card, idx) => {
      const pos = getPosInWorks(card);
      const row = card.closest('.work-row');
      const isLeft = row ? row.classList.contains('work-row--left') : idx % 2 === 0;
      const cx = isLeft ? pos.x + pos.w * 0.44 : pos.x + pos.w * 0.56;
      const cy = pos.y + pos.h * 0.5;
      return { x: cx, y: cy, isLeft, top: pos.y, bottom: pos.y + pos.h };
    });

    const first = anchors[0];
    const last = anchors[anchors.length - 1];
    // Exit right at W * 0.52 and the exact bottom border H so it hands off seamlessly into #github-treasury!
    const endX = isMobileRoad ? W * 0.5 : W * 0.52;
    const endY = H;

    roadStartY = isMobileRoad ? Math.max(0, first.top - 24) : first.y;
    roadEndY = endY;

    // Build sweeping cubic Bézier segments curving generously behind each alternating card
    const segments = [];
    if (isMobileRoad) {
      // Mobile-only: road sweeps right -> left behind every card!
      const rx = W * 0.94;
      const lx = W * 0.06;
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        const cardH = Math.max(120, a.bottom - a.top);
        const yEntry = a.top + cardH * 0.24;
        const yExit = a.top + cardH * 0.78;

        // Sweep right -> left behind this card
        segments.push([
          { x: rx, y: yEntry },
          { x: W * 0.68, y: yEntry + cardH * 0.14 },
          { x: W * 0.32, y: yExit - cardH * 0.14 },
          { x: lx, y: yExit },
        ]);

        // Smoothly loop back to the right edge between cards so the next card also sweeps right -> left!
        if (i < anchors.length - 1) {
          const nextA = anchors[i + 1];
          const nextH = Math.max(120, nextA.bottom - nextA.top);
          const nextEntry = nextA.top + nextH * 0.24;
          const midY = (yExit + nextEntry) * 0.5;
          segments.push([
            { x: lx, y: yExit },
            { x: W * 0.18, y: midY },
            { x: W * 0.82, y: midY },
            { x: rx, y: nextEntry },
          ]);
        } else {
          // Final curve from left edge down to center exit into #github-treasury
          const exitDy = endY - yExit;
          segments.push([
            { x: lx, y: yExit },
            { x: W * 0.18, y: yExit + exitDy * 0.5 },
            { x: endX, y: endY - exitDy * 0.35 },
            { x: endX, y: endY },
          ]);
        }
      }
    } else {
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        const dy = b.y - a.y;
        const swingOutA = a.isLeft ? -Math.min(125, W * 0.09) : Math.min(125, W * 0.09);
        const swingOutB = b.isLeft ? -Math.min(125, W * 0.09) : Math.min(125, W * 0.09);

        segments.push([
          { x: a.x, y: a.y },
          { x: Math.max(52, Math.min(W - 52, a.x + swingOutA)), y: a.y + dy * 0.58 },
          { x: Math.max(52, Math.min(W - 52, b.x + swingOutB)), y: b.y - dy * 0.58 },
          { x: b.x, y: b.y },
        ]);
      }

      // Final exit curve to bottom of #works
      const exitDy = endY - last.y;
      const exitSwing = last.isLeft ? -Math.min(90, W * 0.065) : Math.min(90, W * 0.065);
      segments.push([
        { x: last.x, y: last.y },
        { x: Math.max(52, Math.min(W - 52, last.x + exitSwing)), y: last.y + exitDy * 0.55 },
        { x: endX, y: endY - exitDy * 0.32 },
        { x: endX, y: endY },
      ]);
    }

    // Pre-sample dense arc-length-parameterized points once for <0.5ms per-frame canvas stroking
    const STEPS_PER_SEG = 140;
    const pts = [];
    let accLen = 0;
    let prev = null;

    segments.forEach((seg, sIdx) => {
      const startStep = sIdx === 0 ? 0 : 1;
      for (let k = startStep; k <= STEPS_PER_SEG; k++) {
        const pt = evalCubic(seg[0], seg[1], seg[2], seg[3], k / STEPS_PER_SEG);
        if (prev) {
          accLen += Math.hypot(pt.x - prev.x, pt.y - prev.y);
        }
        pts.push({ x: pt.x, y: pt.y, len: accLen });
        prev = pt;
      }
    });

    roadPoints = pts;
    roadTotalLen = accLen;

    updateRoadTarget();
    roadCurrentP = roadTargetP;
    drawCurvingRoad();
  }

  function updateRoadTarget() {
    if (!worksSection || roadTotalLen <= 0) return;
    const rect = worksSection.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    // Active horizon line stays smoothly around 66% down the viewport as you scroll through #works
    const revealY = vh * 0.66 - rect.top;
    const span = Math.max(1, roadEndY - roadStartY);
    roadTargetP = Math.max(0, Math.min(1, (revealY - roadStartY) / span));
  }

  function drawCurvingRoad() {
    if (!roadCtx || !roadCanvas || !worksSection || roadPoints.length < 2) return;

    const cw = roadCanvas.width / canvasDpr;
    const ch = roadCanvas.height / canvasDpr;

    roadCtx.save();
    roadCtx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
    roadCtx.clearRect(0, 0, cw, ch);

    const drawLen = roadTotalLen * roadCurrentP;
    if (drawLen <= 2) {
      roadCtx.restore();
      return;
    }

    // Compute sticky canvas Y offset analytically from #works top (eliminates compositor sticky unstick jitter!)
    const worksRect = worksSection.getBoundingClientRect();
    const maxStickY = Math.max(0, worksSection.offsetHeight - ch);
    const offsetY = Math.max(0, Math.min(maxStickY, -worksRect.top));
    roadCtx.translate(0, -offsetY);

    // Binary search for the exact point along the arc-length up to drawLen
    let lo = 0;
    let hi = roadPoints.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (roadPoints[mid].len <= drawLen) lo = mid;
      else hi = mid - 1;
    }

    // Build exact sub-pixel curved path from start -> exact advancing tip along the curve
    const path = new Path2D();
    path.moveTo(roadPoints[0].x, roadPoints[0].y);
    for (let i = 1; i <= lo; i++) {
      path.lineTo(roadPoints[i].x, roadPoints[i].y);
    }
    if (lo < roadPoints.length - 1) {
      const a = roadPoints[lo];
      const b = roadPoints[lo + 1];
      const segSpan = Math.max(0.0001, b.len - a.len);
      const frac = (drawLen - a.len) / segSpan;
      path.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
    }

    roadCtx.lineJoin = 'round';

    // 0. Subtle soft ground shadow (flat vector, flush with advancing road tip)
    roadCtx.lineCap = 'butt';
    roadCtx.setLineDash([]);
    roadCtx.strokeStyle = 'rgba(17, 17, 19, 0.08)';
    roadCtx.lineWidth = 94;
    roadCtx.stroke(path);

    // 1. Outer black footpath kerb base
    roadCtx.lineCap = 'butt';
    roadCtx.strokeStyle = '#1D1D21';
    roadCtx.lineWidth = 82;
    roadCtx.stroke(path);

    // 2. Alternating yellow blocky footpath kerb segments
    roadCtx.strokeStyle = '#F2DC1B';
    roadCtx.lineWidth = 82;
    roadCtx.setLineDash([24, 24]);
    roadCtx.stroke(path);

    // 3. Dark asphalt shoulder edge
    roadCtx.setLineDash([]);
    roadCtx.strokeStyle = '#2B2B31';
    roadCtx.lineWidth = 66;
    roadCtx.stroke(path);

    // 4. Asphalt grey road middle
    roadCtx.strokeStyle = '#696B73';
    roadCtx.lineWidth = 60;
    roadCtx.stroke(path);

    // 5. Crisp white dashed center lane divider
    roadCtx.strokeStyle = '#FFFFFF';
    roadCtx.lineWidth = 3.8;
    roadCtx.setLineDash([24, 22]);
    roadCtx.stroke(path);

    roadCtx.restore();
  }

  let roadNeedsScrollPaint = false;

  function animateRoadLoop() {
    const diff = roadTargetP - roadCurrentP;
    if (Math.abs(diff) > 0.0006) {
      roadCurrentP += diff * 0.16;
      roadNeedsScrollPaint = false;
      drawCurvingRoad();
      requestAnimationFrame(animateRoadLoop);
    } else if (roadNeedsScrollPaint) {
      roadCurrentP = roadTargetP;
      roadNeedsScrollPaint = false;
      drawCurvingRoad();
      roadLoopRunning = false;
    } else {
      roadCurrentP = roadTargetP;
      drawCurvingRoad();
      roadLoopRunning = false;
    }
  }

  const onRoadScroll = () => {
    if (!worksSection) return;
    const rect = worksSection.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    // Skip expensive 2D road canvas redraws completely when #works is off-screen (eliminates backward-scroll lag!)
    if (rect.bottom < -120 || rect.top > vh + 120) return;

    updateRoadTarget();
    roadNeedsScrollPaint = true;
    // Strictly paint once per animation frame (never synchronously inside scroll) to prevent end-of-section jitter
    if (!roadLoopRunning) {
      roadLoopRunning = true;
      requestAnimationFrame(animateRoadLoop);
    }
  };

  window.addEventListener('scroll', onRoadScroll, { passive: true });
  window.addEventListener('resize', buildCurvingRoadPath, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => setTimeout(buildCurvingRoadPath, 80));
  }
  setTimeout(buildCurvingRoadPath, 160);
  window.addEventListener('load', buildCurvingRoadPath);

  /* ========================================================================
     11. VIDEO CARD CONTROLS (NATIVE HTML5 PLAYER FOR THINK WITH PRASHANT)
     ======================================================================== */
  const videoPlayer = document.getElementById('prashantVideoPlayer');
  const videoReloadBtn = document.getElementById('videoReloadBtn');
  const videoFullscreenBtn = document.getElementById('videoFullscreenBtn');

  if (videoReloadBtn && videoPlayer) {
    videoReloadBtn.addEventListener('click', () => {
      videoPlayer.currentTime = 0;
      videoPlayer.play().catch(() => {});
    });
  }

  if (videoFullscreenBtn && videoPlayer) {
    videoFullscreenBtn.addEventListener('click', () => {
      if (videoPlayer.requestFullscreen) {
        videoPlayer.requestFullscreen();
      } else if (videoPlayer.webkitRequestFullscreen) {
        videoPlayer.webkitRequestFullscreen();
      } else if (videoPlayer.webkitEnterFullscreen) {
        videoPlayer.webkitEnterFullscreen();
      }
    });
  }

  /* ========================================================================
     12. SILKY SMOOTH WHEEL SCROLL (DECREASED ANOTHER 20% -> 0.41x SPEED)
     ======================================================================== */
  (function initSlowSmoothScroll() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const SCROLL_MULTIPLIER = 0.41; // Additional 20% slower (0.51 * 0.80 = 0.408)
    const LERP_FACTOR = 0.20; // Silky smooth, unhurried editorial glide
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let isTicking = false;
    let isProgrammatic = false;

    const maxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stepScroll = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) > 0.5) {
        // Snappier upward responsiveness when scrolling backwards from bottom to top
        const factor = diff < 0 ? 0.28 : LERP_FACTOR;
        currentY += diff * factor;
        isProgrammatic = true;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        isProgrammatic = false;
        requestAnimationFrame(stepScroll);
      } else {
        currentY = targetY;
        isProgrammatic = true;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        isProgrammatic = false;
        isTicking = false;
      }
    };

    window.addEventListener(
      'wheel',
      (e) => {
        if (document.body.classList.contains('intro-active')) return;
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (e.target && e.target.closest && e.target.closest('iframe')) return;

        e.preventDefault();

        let delta = e.deltaY;
        if (e.deltaMode === 1) delta *= 36;
        else if (e.deltaMode === 2) delta *= window.innerHeight;

        if (!isTicking) {
          currentY = window.scrollY;
          targetY = window.scrollY;
        }

        targetY = Math.max(0, Math.min(maxScroll(), targetY + delta * SCROLL_MULTIPLIER));

        if (!isTicking) {
          isTicking = true;
          requestAnimationFrame(stepScroll);
        }
      },
      { passive: false }
    );

    // Smoothly handle anchor links (#works, #about, #hero) through the same scroll engine
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const destY = Math.max(0, Math.min(maxScroll(), target.getBoundingClientRect().top + window.scrollY));
        currentY = window.scrollY;
        targetY = destY;
        if (!isTicking) {
          isTicking = true;
          requestAnimationFrame(stepScroll);
        }
      });
    });

    window.addEventListener(
      'scroll',
      () => {
        if (!isProgrammatic && !isTicking) {
          currentY = window.scrollY;
          targetY = window.scrollY;
        }
      },
      { passive: true }
    );

    // Mobile-only touch scroll speed reduced by 15% (0.85x smooth inertia, skipping form inputs & video controls)
    const TOUCH_MULTIPLIER = 0.85;
    let touchLastY = 0;
    let touchActive = false;

    window.addEventListener(
      'touchstart',
      (e) => {
        if (window.innerWidth > 768 || e.touches.length !== 1) return;
        if (document.body.classList.contains('intro-active')) return;
        if (e.target && e.target.closest && e.target.closest('input, textarea, select, video, button, a')) {
          touchActive = false;
          return;
        }
        touchActive = true;
        touchLastY = e.touches[0].clientY;
        currentY = window.scrollY;
        targetY = window.scrollY;
      },
      { passive: true }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (!touchActive || window.innerWidth > 768 || e.touches.length !== 1) return;
        const currTouchY = e.touches[0].clientY;
        const delta = touchLastY - currTouchY;
        touchLastY = currTouchY;
        if (Math.abs(delta) < 0.5) return;

        e.preventDefault();
        targetY = Math.max(0, Math.min(maxScroll(), targetY + delta * TOUCH_MULTIPLIER));
        if (!isTicking) {
          isTicking = true;
          requestAnimationFrame(stepScroll);
        }
      },
      { passive: false }
    );

    window.addEventListener(
      'touchend',
      () => {
        touchActive = false;
      },
      { passive: true }
    );

    // Allow external keyboard driving (W / S inside GitHub City) to sync smoothly without fighting wheel inertia
    window.__syncSmoothScroll = (y) => {
      currentY = y;
      targetY = y;
      isTicking = false;
    };
  })();

  /* ========================================================================
     13. MOBILE-ONLY TOP-RIGHT MENU DROPDOWN (Hire me + Book a call)
     ======================================================================== */
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenuDropdown = document.getElementById('mobileMenuDropdown');
  const mobileBookCallBtn = document.getElementById('mobileBookCallBtn');

  if (mobileMenuBtn && mobileMenuDropdown) {
    const closeMobileMenu = () => {
      mobileMenuBtn.classList.remove('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
      mobileMenuDropdown.classList.remove('is-open');
      mobileMenuDropdown.setAttribute('aria-hidden', 'true');
    };

    mobileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !mobileMenuDropdown.classList.contains('is-open');
      mobileMenuBtn.classList.toggle('is-open', willOpen);
      mobileMenuBtn.setAttribute('aria-expanded', String(willOpen));
      mobileMenuDropdown.classList.toggle('is-open', willOpen);
      mobileMenuDropdown.setAttribute('aria-hidden', String(!willOpen));
    });

    document.addEventListener('click', (e) => {
      if (!mobileMenuDropdown.classList.contains('is-open')) return;
      if (!e.target.closest('#mobileMenuWrap')) closeMobileMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileMenu();
    });

    if (mobileBookCallBtn) {
      mobileBookCallBtn.addEventListener('click', () => {
        closeMobileMenu();
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          const y = contactEl.offsetTop;
          if (typeof window.__syncSmoothScroll === 'function') window.__syncSmoothScroll(y);
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      });
    }
  }

  if (window.__SKIP_INTRO__) {
    // Reloaded while on About / lower section -> skip intro completely
    if (introEl) introEl.classList.add('is-done');
    document.body.classList.remove('intro-active');
    document.body.classList.add('hero-revealed');
    startPortraitSlideshow();
    startNameFlicker();
    if (window.__RESTORE_SCROLL_Y__ && window.scrollY < 50) {
      window.scrollTo({ top: window.__RESTORE_SCROLL_Y__, behavior: 'instant' });
    }
  } else {
    // On Hero section -> play smooth SaaS intro
    runSaasIntro();
  }
});
