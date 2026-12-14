/* ==========================================================================
   TESTIMONIALS ORBITAL CAROUSEL (4s Left->Right Auto-Rotate + Liquid Wave)
   & CREATIVE CONTACT COLLABORATION STUDIO
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================================
     1. TESTIMONIALS ORBITAL CAROUSEL + CURVED LIQUID WAVE BACKGROUND WIPE
     ======================================================================== */
  const TESTIMONIALS = [
    {
      name: 'Ritesh Safariya',
      role: 'Owner | Rama Hair Clinic',
      review: 'Smart, on-time n organised guy, I highly recommend him for work. Good luck buddy!',
      stars: 5,
      image: 'assets/testimonial_ritesh.jpg?v=2',
      imgPos: '50% 22%',
      imgFit: 'cover',
      bg: '#CBE7FA',          // Sky blue
      ink: '#0F2940',
      subInk: '#274E70',
      quoteAccent: '#136099',
      watermark: 'RAMA',
      darkTheme: false,
      cardBg: '#EBF6FE',
    },
    {
      name: 'Anurag Tiwari',
      role: 'Founder | AY Media',
      review:
        'Working with Yathaarth was a great experience. His video editing skills and creative direction brought a fresh perspective to our content. He has a strong eye for detail, understands the vision, and knows how to turn ideas into engaging visuals. Highly professional, creative, and reliable. Would definitely recommend working with him!',
      stars: 5,
      image: 'assets/testimonial_anurag.jpg',
      imgPos: '50% 50%',
      imgFit: 'contain',
      bg: '#EDE2D0',          // Beige
      ink: '#2A2016',
      subInk: '#5E4B37',
      quoteAccent: '#A56D2B',
      watermark: 'AY MEDIA',
      darkTheme: false,
      cardBg: '#E7E3D9',
    },
    {
      name: 'Drashti Zatakia',
      role: 'Founder | Health Streak',
      review:
        'Working with Yathaarth was a seamless experience. He understood my vision from the start and translated it into a website that was exactly what I needed. Every detail was thoughtfully executed, and the final result exceeded my expectations. I truly appreciate his professionalism, creativity, and attention to detail. Highly recommended.',
      stars: 5,
      image: 'assets/testimonial_drashti.jpg',
      imgPos: '50% 18%',
      imgFit: 'cover',
      bg: '#9ED4B2',          // Richer, slightly darker sage-emerald green
      ink: '#0D2919',
      subInk: '#1D4B31',
      quoteAccent: '#115E35',
      watermark: 'HEALTH STREAK',
      darkTheme: false,
      cardBg: '#CBEAD6',
    },
    {
      name: 'Dr Kushal Gangwani',
      role: 'Owner | Oramax Dental Clinic',
      review:
        "Had a wonderful experience working with Yathaarth on my dental clinic's website. He understood exactly what I wanted, delivered a clean and professional design, and made the entire process smooth and hassle-free. His attention to detail and technical expertise really stood out. Highly recommended!",
      stars: 5,
      image: 'assets/testimonial_kushal.png',
      imgPos: '50% 12%',
      imgFit: 'contain',
      bg: '#1D4E8F',          // Rich Blue
      ink: '#FFFFFF',
      subInk: '#CEE2FF',
      quoteAccent: '#7CC4FA',
      watermark: 'ORAMAX',
      darkTheme: true,
      cardBg: '#275CA3',
    },
    {
      name: 'Ayush Arya',
      role: 'Founder | Ayush Media',
      review:
        'Great experience working with Techuilla! They understood my requirements, maintained excellent communication, and delivered a professional website. Their dedication and expertise made the entire process smooth and hassle-free. Highly recommended for website development services!',
      stars: 5,
      image: 'assets/testimonial_ayush.jpg',
      imgPos: '50% 24%',
      imgFit: 'cover',
      bg: '#DFE2E6',          // Grey
      ink: '#1C1F26',
      subInk: '#4A515E',
      quoteAccent: '#3D4452',
      watermark: 'AYUSH MEDIA',
      darkTheme: false,
      cardBg: '#EFF1F4',
    },
  ];

  const section = document.getElementById('testimonials');
  const bgBase = document.getElementById('tBgBase');
  const waveLayer = document.getElementById('tWaveLayer');
  const wavePath = document.getElementById('tWavePath');
  const watermarkEl = document.getElementById('tWatermark');
  const orbitCardsEl = document.getElementById('tOrbitCards');
  const contentPanel = document.getElementById('tContentPanel');
  const starsEl = document.getElementById('tStars');
  const nameEl = document.getElementById('tClientName');
  const roleEl = document.getElementById('tClientRole');
  const quoteEl = document.getElementById('tQuoteText');
  const dotsEl = document.getElementById('tDots');
  const prevBtn = document.getElementById('tPrevBtn');
  const nextBtn = document.getElementById('tNextBtn');
  const brandMarkEl = document.querySelector('.hero-brand-mark');

  if (section && orbitCardsEl) {
    const N = TESTIMONIALS.length;
    let activeIdx = 0;
    let isHovered = false;
    let isSectionVisible = false;
    let autoTimer = null;
    let waveRaf = null;

    // Render 5 golden stars helper
    function renderStars(count) {
      if (!starsEl) return;
      starsEl.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const span = document.createElement('span');
        span.className = 't-star';
        span.style.setProperty('--star-i', String(i));
        span.innerHTML =
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
          '<path d="M12 2.2l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.1l-5.84 3.08 1.12-6.5-4.73-4.61 6.53-.95L12 2.2z"/>' +
          '</svg>';
        starsEl.appendChild(span);
      }
    }

    // Build orbital portrait cards & bottom progress dots
    const cardEls = [];
    const dotEls = [];

    TESTIMONIALS.forEach((item, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 't-orbit-card';
      card.setAttribute('aria-label', `View testimonial from ${item.name}`);
      card.style.setProperty('--card-bg', item.cardBg);

      const frame = document.createElement('div');
      frame.className = 't-card-frame';

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = `${item.name} — ${item.role}`;
      img.loading = 'eager';
      img.style.objectFit = item.imgFit;
      img.style.objectPosition = item.imgPos;

      frame.appendChild(img);
      card.appendChild(frame);

      card.addEventListener('click', () => {
        if (idx === activeIdx) return;
        const diff = ((idx - activeIdx) % N + N) % N;
        // Pick shortest direction for the liquid wave wipe
        const dir = diff <= N / 2 ? 1 : -1;
        goToSlide(idx, dir);
        restartAutoCycle();
      });

      orbitCardsEl.appendChild(card);
      cardEls.push(card);

      if (dotsEl) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 't-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Testimonial ${idx + 1}: ${item.name}`);
        dot.addEventListener('click', () => {
          if (idx === activeIdx) return;
          const dir = idx > activeIdx ? 1 : -1;
          goToSlide(idx, dir);
          restartAutoCycle();
        });
        dotsEl.appendChild(dot);
        dotEls.push(dot);
      }
    });

    function syncBrandMarkTheme() {
      if (!brandMarkEl || !isSectionVisible) return;
      brandMarkEl.classList.toggle('is-on-dark', Boolean(TESTIMONIALS[activeIdx].darkTheme));
    }

    // Curved organic liquid-wave SVG sweep (matching OffSip reference screen recording!)
    function animateLiquidWave(newBg, dir = 1) {
      if (!wavePath || !waveLayer || !bgBase) return;
      if (waveRaf) cancelAnimationFrame(waveRaf);

      wavePath.setAttribute('fill', newBg);
      waveLayer.style.opacity = '1';

      const duration = 740;
      const startTime = performance.now();
      const W = 1440;
      const H = 900;

      // dir > 0 => wave sweeps Left -> Right (matching left-to-right carousel motion!)
      // dir < 0 => wave sweeps Right -> Left
      function frame(now) {
        const rawT = Math.min(1, (now - startTime) / duration);
        // Smooth expo-out curve
        const t = 1 - Math.pow(1 - rawT, 3.2);
        const bulge = Math.sin(rawT * Math.PI) * 340;

        let d;
        if (dir >= 0) {
          // Sweep from left edge (0) to right edge (W) with an organic curved S-wave crest!
          const leadX = t * (W + 260) - 80;
          const c1x = leadX + bulge * 0.95;
          const c2x = leadX - bulge * 0.55;
          d = `M 0,0 L ${leadX.toFixed(1)},0 C ${c1x.toFixed(1)},${(H * 0.32).toFixed(1)} ${c2x.toFixed(1)},${(H * 0.68).toFixed(1)} ${leadX.toFixed(1)},${H} L 0,${H} Z`;
        } else {
          // Sweep from right edge (W) to left edge (0)
          const leadX = W - t * (W + 260) + 80;
          const c1x = leadX - bulge * 0.95;
          const c2x = leadX + bulge * 0.55;
          d = `M ${W},0 L ${leadX.toFixed(1)},0 C ${c1x.toFixed(1)},${(H * 0.32).toFixed(1)} ${c2x.toFixed(1)},${(H * 0.68).toFixed(1)} ${leadX.toFixed(1)},${H} L ${W},${H} Z`;
        }

        wavePath.setAttribute('d', d);

        if (rawT < 1) {
          waveRaf = requestAnimationFrame(frame);
        } else {
          bgBase.style.backgroundColor = newBg;
          waveLayer.style.opacity = '0';
          waveRaf = null;
        }
      }

      waveRaf = requestAnimationFrame(frame);
    }

    function applyThemeVars(item) {
      section.style.setProperty('--t-ink', item.ink);
      section.style.setProperty('--t-sub-ink', item.subInk);
      section.style.setProperty('--t-quote-accent', item.quoteAccent);
      section.classList.toggle('is-dark-theme', Boolean(item.darkTheme));
      syncBrandMarkTheme();
    }

    function updateOrbitPositions() {
      for (let i = 0; i < N; i++) {
        // Next numbered testimonial sits on the LEFT (-1) so advancing 1->2->3->4->5 glides LEFT -> RIGHT!
        let diff = (i - activeIdx + N) % N;
        if (diff > Math.floor(N / 2)) diff -= N;
        const slot = -diff;

        const card = cardEls[i];
        card.dataset.slot = String(slot);
        card.setAttribute('aria-current', slot === 0 ? 'true' : 'false');
        card.tabIndex = Math.abs(slot) <= 1 ? 0 : -1;
      }

      dotEls.forEach((dot, idx) => {
        const isCurrent = idx === activeIdx;
        dot.classList.toggle('is-active', isCurrent);
        dot.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      });
    }

    function goToSlide(nextIdx, dir = 1, instant = false) {
      activeIdx = ((nextIdx % N) + N) % N;
      const item = TESTIMONIALS[activeIdx];

      updateOrbitPositions();
      applyThemeVars(item);

      if (instant) {
        if (bgBase) bgBase.style.backgroundColor = item.bg;
        if (waveLayer) waveLayer.style.opacity = '0';
      } else {
        animateLiquidWave(item.bg, dir);
      }

      // Smooth watermark swap
      if (watermarkEl) {
        if (instant) {
          watermarkEl.textContent = item.watermark;
        } else {
          watermarkEl.classList.add('is-swapping');
          setTimeout(() => {
            watermarkEl.textContent = item.watermark;
            watermarkEl.classList.remove('is-swapping');
          }, 210);
        }
      }

      // Smooth text content transition
      if (contentPanel && !instant) {
        contentPanel.classList.add('is-swapping');
        setTimeout(() => {
          renderStars(item.stars);
          if (nameEl) nameEl.textContent = item.name;
          if (roleEl) roleEl.textContent = item.role;
          if (quoteEl) quoteEl.textContent = item.review;
          contentPanel.classList.remove('is-swapping');
        }, 200);
      } else {
        renderStars(item.stars);
        if (nameEl) nameEl.textContent = item.name;
        if (roleEl) roleEl.textContent = item.role;
        if (quoteEl) quoteEl.textContent = item.review;
      }
    }

    // Left -> Right auto-advance every 4 seconds in exact numbered order (1 -> 2 -> 3 -> 4 -> 5)!
    function stepLeftToRight() {
      goToSlide(activeIdx + 1, 1);
    }

    function stepRightToLeft() {
      goToSlide(activeIdx - 1, -1);
    }

    function restartAutoCycle() {
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = setInterval(() => {
        if (!isHovered && !document.hidden) {
          stepLeftToRight();
        }
      }, 4000); // Exact 4s iteration delay
    }

    // Left arrow moves the carousel toward the LEFT; Right arrow moves the carousel toward the RIGHT!
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        stepLeftToRight();
        restartAutoCycle();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        stepRightToLeft();
        restartAutoCycle();
      });
    }

    section.addEventListener('mouseenter', () => {
      isHovered = true;
    });
    section.addEventListener('mouseleave', () => {
      isHovered = false;
    });

    // Track visibility so brand mark adapts seamlessly on Dr. Kushal's deep blue slide
    // and ALWAYS clears when scrolling into #ventures-clouds or #contact!
    const tObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isSectionVisible = entry.isIntersecting;
          if (isSectionVisible) {
            syncBrandMarkTheme();
          } else if (brandMarkEl) {
            brandMarkEl.classList.remove('is-on-dark');
          }
        });
      },
      { threshold: 0.35 }
    );
    tObs.observe(section);

    // Initialize slide 0 (Ritesh Safariya — Sky Blue)
    goToSlide(0, 1, true);
    restartAutoCycle();
  }

  /* ========================================================================
     2. CONTACT SECTION — LIVE IST CLOCK, COPY EMAIL, SERVICE PILLS & FORM
     ======================================================================== */
  // Live India (IST) Clock
  const clockEl = document.getElementById('contactLiveClock');
  if (clockEl) {
    const updateClock = () => {
      try {
        const fmt = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        });
        clockEl.textContent = `${fmt.format(new Date())} IST`;
      } catch {
        clockEl.textContent = 'India (IST)';
      }
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  // One-Click Copy Email
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyText = document.getElementById('copyEmailText');
  if (copyBtn && copyText) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('yathaarthj03@gmail.com');
        copyText.textContent = 'Copied ✓';
        copyBtn.classList.add('is-copied');
      } catch {
        copyText.textContent = 'yathaarthj03@gmail.com';
      }
      setTimeout(() => {
        copyText.textContent = 'Copy';
        copyBtn.classList.remove('is-copied');
      }, 2200);
    });
  }

  // Multi-Select Service Pills
  const pillsWrap = document.getElementById('contactServicePills');
  if (pillsWrap) {
    pillsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.service-pill');
      if (!btn) return;
      btn.classList.toggle('is-active');
    });
  }

  // Project Brief Form -> Pre-filled Mailto + Instant Status Feedback
  const briefForm = document.getElementById('contactBriefForm');
  const formStatus = document.getElementById('contactFormStatus');
  if (briefForm) {
    briefForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = (document.getElementById('contactName')?.value || '').trim();
      const emailVal = (document.getElementById('contactEmail')?.value || '').trim();
      const msgVal = (document.getElementById('contactMessage')?.value || '').trim();

      if (!nameVal || !emailVal || !msgVal) {
        if (formStatus) {
          formStatus.textContent = 'Please fill in your name, email, and project vision.';
          formStatus.classList.add('is-error');
        }
        return;
      }

      const selectedServices = Array.from(document.querySelectorAll('#contactServicePills .service-pill.is-active'))
        .map((b) => b.dataset.service)
        .filter(Boolean);
      const scopeLine = selectedServices.length ? selectedServices.join(', ') : 'General Inquiry';

      const subject = encodeURIComponent(`Project Inquiry (${scopeLine}) — ${nameVal}`);
      const body = encodeURIComponent(
        `Hi Yathaarth,\n\nName: ${nameVal}\nEmail: ${emailVal}\nInterested in: ${scopeLine}\n\nProject Vision:\n${msgVal}\n`
      );

      if (formStatus) {
        formStatus.classList.remove('is-error');
        formStatus.textContent = 'Opening your email client with your brief…';
      }

      window.location.href = `mailto:yathaarthj03@gmail.com?subject=${subject}&body=${body}`;
    });
  }

  // Back to Top Button
  const topBtn = document.getElementById('backToTopBtn');
  if (topBtn) {
    topBtn.addEventListener('click', () => {
      if (typeof window.__syncSmoothScroll === 'function') {
        window.__syncSmoothScroll(0);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Smoothly scroll to Contact when clicking the top-right "Book a call" button
  const bookCallBtn = document.getElementById('bookCallBtn');
  const contactSection = document.getElementById('contact');
  if (bookCallBtn && contactSection) {
    bookCallBtn.addEventListener('click', () => {
      const targetY = contactSection.offsetTop;
      if (typeof window.__syncSmoothScroll === 'function') {
        window.__syncSmoothScroll(targetY);
      }
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
  }
});
