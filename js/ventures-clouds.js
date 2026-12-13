/* ==========================================================================
   VENTURES & VISIONS — 3D VOLUMETRIC CLOUD FLYTHROUGH + SPLIT REVEAL ENGINE
   1. Seamless transition from exhaust smoke -> sunlit Blender-style 3D cumulus clouds
   2. Scroll-driven forward flight through layered volumetric clouds
   3. Three sequential 3D zoom-through titles flying past the camera:
      - "A look at the ideas, ventures, and / visions I'm bringing to life."
      - Techuilla Agency (Logo + Techuilla [black] / Agency [#FD6301])
      - Paradigm Foundation (Logo + Paradigm [#77613E] / Foundation [dark])
   4. Clouds part smoothly from the center into two halves (left & right)
   5. Split showcase glides in from 70% -> 100% (Techuilla L->R, Paradigm R->L)
   ========================================================================== */

import * as THREE from './vendor/three.module.min.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/* --------------------------------------------------------------------------
   PROCEDURAL BLENDER-LIT VOLUMETRIC CUMULUS CLOUD PUFF GENERATOR
   Sculpts directional upper-left warm golden sunlight (#FFF6EA) + soft
   cool powder-blue/lavender shadowed undersides (#B4C7DA) matching reference.
   -------------------------------------------------------------------------- */
function createCumulusPuffTexture(seed = 1) {
  const S = 384;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  let rng = seed * 7919 + 1337;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return rng / 2147483647;
  };

  // Sculpted cauliflower cluster of overlapping cumulus lobes (strictly inside safe radius!)
  // Bottom-right cool shadowed belly paints first -> warm sunlit upper-left cauliflower crowns last!
  const lobes = [];

  // 1. Core body puffs (establish thick puffy cumulus silhouette)
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + rand() * 0.42;
    const dist = (i < 4 ? 0.05 + rand() * 0.05 : 0.12 + rand() * 0.11) * S;
    const cx = S * 0.5 + Math.cos(ang) * dist;
    const cy = S * 0.52 + Math.sin(ang) * dist * 0.72;
    const r = (0.105 + rand() * 0.045) * S;
    const nx = (cx - S * 0.5) / (S * 0.26);
    const ny = (cy - S * 0.5) / (S * 0.26);
    const sunDot = clamp(0.54 - nx * 0.44 - ny * 0.52, 0, 1);
    lobes.push({ cx, cy, r, sunDot, detail: false });
  }

  // 2. Smaller crisp cauliflower billow bumps around the crests & edges (Blender volumetric detail!)
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + rand() * 0.35;
    const dist = (0.13 + rand() * 0.13) * S;
    const cx = S * 0.5 + Math.cos(ang) * dist;
    const cy = S * 0.5 + Math.sin(ang) * dist * 0.76;
    const r = (0.055 + rand() * 0.045) * S;
    const nx = (cx - S * 0.5) / (S * 0.26);
    const ny = (cy - S * 0.5) / (S * 0.26);
    const sunDot = clamp(0.58 - nx * 0.48 - ny * 0.56, 0, 1);
    lobes.push({ cx, cy, r, sunDot, detail: true });
  }

  // Paint shadowed undersides first, bright sunlit cauliflower crests last
  lobes.sort((a, b) => a.sunDot - b.sunDot);

  ctx.filter = 'blur(1.6px)';

  lobes.forEach((lb) => {
    // Richer Blender cumulus contrast: cool powder-blue shadow (#9CB3CA) -> warm golden-cream (#FFF9F1)
    const litR = Math.round(lerp(168, 255, lb.sunDot));
    const litG = Math.round(lerp(187, 249, lb.sunDot));
    const litB = Math.round(lerp(209, 240, lb.sunDot));

    const shdR = Math.round(lerp(144, 242, lb.sunDot));
    const shdG = Math.round(lerp(166, 233, lb.sunDot));
    const shdB = Math.round(lerp(192, 224, lb.sunDot));

    // Directional sun highlight offset sharply toward upper-left inside each puffy lobe
    const hx = lb.cx - lb.r * 0.30;
    const hy = lb.cy - lb.r * 0.32;
    const g = ctx.createRadialGradient(hx, hy, lb.r * 0.04, lb.cx, lb.cy, lb.r);
    const peakA = lb.detail ? lerp(0.76, 0.96, lb.sunDot) : lerp(0.72, 0.92, lb.sunDot);
    const midA = lb.detail ? lerp(0.58, 0.78, lb.sunDot) : lerp(0.55, 0.72, lb.sunDot);
    g.addColorStop(0.0, `rgba(${litR}, ${litG}, ${litB}, ${peakA.toFixed(2)})`);
    g.addColorStop(0.58, `rgba(${shdR}, ${shdG}, ${shdB}, ${midA.toFixed(2)})`);
    g.addColorStop(0.86, `rgba(${shdR}, ${shdG}, ${shdB}, ${(midA * 0.28).toFixed(2)})`);
    g.addColorStop(1.0, `rgba(${shdR}, ${shdG}, ${shdB}, 0)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lb.cx, lb.cy, lb.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warm golden-peach sun scatter sheen on the upper-left cumulus crown
  const rim = ctx.createRadialGradient(S * 0.38, S * 0.36, 4, S * 0.42, S * 0.40, S * 0.24);
  rim.addColorStop(0, 'rgba(255, 242, 220, 0.68)');
  rim.addColorStop(0.55, 'rgba(255, 232, 206, 0.24)');
  rim.addColorStop(1, 'rgba(255, 232, 206, 0)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(S * 0.42, S * 0.40, S * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // STRICT circular radial alpha feather mask so alpha is GUARANTEED 0.0 before canvas border (ZERO quad seams!)
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.30, S * 0.5, S * 0.5, S * 0.46);
  mask.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  mask.addColorStop(0.68, 'rgba(255, 255, 255, 1)');
  mask.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, S, S);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

document.addEventListener('DOMContentLoaded', () => {
  const section = document.getElementById('ventures-clouds');
  const stage = document.getElementById('venturesStage');
  const canvas = document.getElementById('cloudsWebGL');

  const titleIntroEl = document.getElementById('cloudTitleIntro');
  const titleTechuillaEl = document.getElementById('cloudTitleTechuilla');
  const titleParadigmEl = document.getElementById('cloudTitleParadigm');

  const splitShowcaseEl = document.getElementById('venturesSplitShowcase');
  const splitLeftEl = document.getElementById('ventureLeftHalf');
  const splitRightEl = document.getElementById('ventureRightHalf');
  const splitCrossEl = document.getElementById('ventureCenterCross');
  const splitDividerEl = document.getElementById('ventureCenterDivider');

  if (!section || !stage || !canvas) return;

  /* ========================================================================
     1. THREE.JS VOLUMETRIC CUMULUS CLOUD WORLD (LEFT & RIGHT PARTING HALVES)
     ======================================================================== */
  let renderer, scene, camera;
  let leftCloudGroup, rightCloudGroup;
  const cloudPuffs = []; // { sprite, side, baseX, baseY, baseZ, baseScale, rotSpeed, bobPhase, baseOpacity }
  const TUNNEL_DEPTH = 135;

  let isInViewport = false;
  let sectionProgress = 0;
  let targetProgress = 0;
  let rafId = null;
  const clock = new THREE.Clock();

  function initCloudWorld() {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(stage.clientWidth || window.innerWidth, stage.clientHeight || window.innerHeight, false);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xeaeff5, 0.0072);

    camera = new THREE.PerspectiveCamera(
      52,
      (stage.clientWidth || window.innerWidth) / (stage.clientHeight || window.innerHeight),
      0.2,
      260
    );
    camera.position.set(0, 1.0, 12);

    leftCloudGroup = new THREE.Group();
    rightCloudGroup = new THREE.Group();
    scene.add(leftCloudGroup, rightCloudGroup);

    // 4 sculpted Blender-style cumulus puff textures for lush non-repeating volumetric variety
    const puffTextures = [
      createCumulusPuffTexture(11),
      createCumulusPuffTexture(29),
      createCumulusPuffTexture(47),
      createCumulusPuffTexture(73),
    ];

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    // Populate 84 sculpted cumulus clouds (optimized fill-rate for silky 60fps forward & backward scroll!)
    const TOTAL_PUFFS = 84;
    for (let i = 0; i < TOTAL_PUFFS; i++) {
      const side = i % 2 === 0 ? -1 : 1; // -1 = Left half, +1 = Right half
      const layer = i % 5; // 0,1 = lush lower sea of clouds, 2,3 = towering flanking walls, 4 = high wisps

      let bx, by, sc, op;
      if (layer === 0 || layer === 1) {
        // Lush dense billowing cumulus sea below (matching the sunlit cloud deck in the reference!)
        bx = side * (1.4 + rand() * 25.0);
        by = -9.6 + rand() * 7.2;
        sc = 11.5 + rand() * 10.5;
        op = 0.90 + rand() * 0.09;
      } else if (layer === 2 || layer === 3) {
        // Towering sculpted cumulus cloud banks rising cleanly on the left & right flanks
        bx = side * (6.8 + rand() * 22.0);
        by = -2.2 + rand() * 11.5;
        sc = 11.0 + rand() * 10.0;
        op = 0.86 + rand() * 0.12;
      } else {
        // Soft sunlit upper-sky cumulus wisps framing the top corners (leaves center crystal clear!)
        bx = side * (3.6 + rand() * 18.0);
        by = 4.5 + rand() * 7.5;
        sc = 9.5 + rand() * 8.5;
        op = 0.58 + rand() * 0.24;
      }

      const bz = 4 - (i / TOTAL_PUFFS) * TUNNEL_DEPTH - rand() * 4.0;

      const mat = new THREE.SpriteMaterial({
        map: puffTextures[i % puffTextures.length],
        transparent: true,
        opacity: op,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(bx, by, bz);
      sp.scale.set(sc * (1.12 + rand() * 0.24), sc * (0.86 + rand() * 0.18), 1);

      if (side === -1) leftCloudGroup.add(sp);
      else rightCloudGroup.add(sp);

      cloudPuffs.push({
        sprite: sp,
        side,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        baseScaleX: sp.scale.x,
        baseScaleY: sp.scale.y,
        baseOpacity: op,
        bobPhase: rand() * Math.PI * 2,
        bobSpeed: 0.28 + rand() * 0.35,
      });
    }
  }

  function resizeCloudCanvas() {
    if (!renderer || !camera) return;
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ========================================================================
     2. HELPER: 3D ZOOM-IN & FLY-OUT-OF-FRAME TITLE CHOREOGRAPHY
        Pure GPU transform + opacity (ZERO per-frame CSS filter:blur lag!)
     ======================================================================== */
  function apply3DFlyThroughTitle(el, p, tStart, tPeakIn, tZoomStart, tEnd) {
    if (!el) return;
    if (p <= tStart - 0.01 || p >= tEnd + 0.01) {
      if (el.style.visibility !== 'hidden') {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
      }
      return;
    }

    if (el.style.visibility !== 'visible') {
      el.style.visibility = 'visible';
    }

    // Phase 1: Smooth fade-in emerging from the clouds ahead
    const fadeIn = smoothstep(tStart, tPeakIn, p);
    // Phase 2: Gentle steady approach during reading window
    const holdT = clamp((p - tPeakIn) / Math.max(0.001, tZoomStart - tPeakIn), 0, 1);
    // Phase 3: Dramatic 3D zoom-in flying right past the camera out of frame!
    const zoomOut = smoothstep(tZoomStart, tEnd, p);
    const zoomCurve = Math.pow(zoomOut, 2.25);

    const scale = lerp(0.74, 1.0, fadeIn) + holdT * 0.14 + zoomCurve * 3.85;
    const tz = lerp(-260, 0, fadeIn) + holdT * 55 + zoomCurve * 440;

    // Keep text crisp & solid while zooming toward the viewer, dissolving only as it passes the lens
    const exitAlpha = 1 - smoothstep(0.62, 0.98, zoomOut);
    const opacity = clamp(fadeIn * exitAlpha, 0, 1);

    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(0, 0, ${tz.toFixed(1)}px) scale(${scale.toFixed(4)})`;
  }

  /* ========================================================================
     3. MASTER SCROLL TIMELINE & CLOUD RENDER LOOP
     ======================================================================== */
  function updateVenturesTimeline(dt, elapsed) {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 900;

    // Seamless -100vh handoff from #github-treasury exhaust smoke!
    // While rect.top > 1, user is still inside #github-treasury's smoke climax -> keep stage hidden & GPU idle!
    if (rect.top > 1 || rect.bottom <= 0) {
      if (stage.style.opacity !== '0') {
        stage.style.opacity = '0';
        stage.style.pointerEvents = 'none';
      }
      sectionProgress = rect.top > 1 ? 0 : 1;
      targetProgress = sectionProgress;
      return;
    }

    // Active inside #ventures-clouds: immediately visible at top:0 with ZERO scroll seam!
    if (stage.style.opacity !== '1') {
      stage.style.opacity = '1';
      stage.style.pointerEvents = 'auto';
    }

    const scrollable = Math.max(1, section.offsetHeight - vh);
    targetProgress = clamp(-rect.top / scrollable, 0, 1);

    // Responsive damping (snaps cleanly on small deltas so backward scroll never lags!)
    const diff = targetProgress - sectionProgress;
    if (Math.abs(diff) < 0.0005) {
      sectionProgress = targetProgress;
    } else {
      sectionProgress += diff * Math.min(1, dt * 18);
    }
    const P = sectionProgress;

    /* ---- A. FORWARD 3D CLOUD FLIGHT + 2-HALF CENTER PARTING ---- */
    // Fly smoothly forward through the 3D volumetric cloud sea during Stages 1-3 (P: 0 -> 0.74)
    const flightDist = P * 165 + elapsed * 1.4;
    // Separate 3D clouds cleanly from the middle into left & right halves after Paradigm exits (P: 0.72 -> 0.95)
    const partT = smoothstep(0.72, 0.95, P);
    const partEase = Math.pow(partT, 1.55);

    if (leftCloudGroup && rightCloudGroup) {
      leftCloudGroup.position.x = -partEase * 44;
      rightCloudGroup.position.x = partEase * 44;
      // Subtle gentle vertical lift as the clouds open out of frame
      leftCloudGroup.position.y = partEase * 3.5;
      rightCloudGroup.position.y = partEase * 3.5;
    }

    // Smooth entry bloom right out of the exhaust smoke mist (P: 0 -> 0.035) + exit fade (P: 0.84 -> 0.98)
    const cloudSmokeBloom = lerp(0.38, 1.0, smoothstep(0.0, 0.035, P));
    const cloudFadeOut = (1 - smoothstep(0.84, 0.98, P)) * cloudSmokeBloom;
    const span = TUNNEL_DEPTH;
    const minZ = 14 - span;

    for (let i = 0; i < cloudPuffs.length; i++) {
      const cp = cloudPuffs[i];
      // O(1) modulo Z-wrap (zero while-loop overhead in either forward or backward scroll!)
      const rel = (((cp.baseZ + flightDist - minZ) % span) + span) % span;
      const z = minZ + rel;

      const bobY = Math.sin(elapsed * cp.bobSpeed + cp.bobPhase) * 0.45;
      cp.sprite.position.set(cp.baseX, cp.baseY + bobY, z);

      // Softly fade clouds right as they brush past the camera lens (no harsh pop!) & at far horizon
      const nearFade = 1 - smoothstep(4.5, 12.5, z);
      const farFade = smoothstep(minZ, minZ + 24, z);
      cp.sprite.material.opacity = cp.baseOpacity * nearFade * farFade * cloudFadeOut;
    }

    // Gentle cinematic camera sway while flying through the clouds, settling dead-center for split reveal
    const swayAmt = 1 - partT;
    camera.position.x = Math.sin(elapsed * 0.35) * 0.45 * swayAmt;
    camera.position.y = 0.8 + Math.cos(elapsed * 0.28) * 0.28 * swayAmt;
    camera.lookAt(0, 0.4, -30);

    // Smoothly brighten sky background from warm sunlit cloud atmosphere -> crisp clean editorial white as clouds part
    const whiteCanvasT = smoothstep(0.74, 0.94, P);
    stage.style.setProperty('--cloud-sky-opacity', String((1 - whiteCanvasT).toFixed(3)));

    if (renderer && scene && camera) {
      canvas.style.opacity = String(cloudFadeOut.toFixed(3));
      if (cloudFadeOut > 0.01) {
        renderer.render(scene, camera);
      }
    }

    /* ---- B. THREE SEQUENTIAL 3D FLY-THROUGH TITLES ---- */
    // 1. "A look at the ideas, ventures, and / visions I'm bringing to life."
    apply3DFlyThroughTitle(titleIntroEl, P, 0.025, 0.095, 0.175, 0.265);

    // 2. Techuilla Agency (Logo + Techuilla [black] / Agency [#FD6301])
    apply3DFlyThroughTitle(titleTechuillaEl, P, 0.255, 0.325, 0.405, 0.495);

    // 3. Paradigm Foundation (Logo + Paradigm [#77613E] / Foundation [dark])
    apply3DFlyThroughTitle(titleParadigmEl, P, 0.485, 0.555, 0.635, 0.725);

    /* ---- C. SPLIT VENTURES REVEAL (70% ALREADY INSIDE -> 100% ON SCROLL!) ---- */
    // As the 3D clouds part from the center (P: 0.72 -> 0.96), Techuilla advances left->right
    // and Paradigm advances right->left, starting already 70% inside (-30% / +30%) -> 0%!
    const splitVis = smoothstep(0.72, 0.80, P);
    const slideT = smoothstep(0.72, 0.96, P);

    if (splitShowcaseEl) {
      splitShowcaseEl.style.opacity = splitVis.toFixed(3);
      splitShowcaseEl.style.pointerEvents = splitVis > 0.5 ? 'auto' : 'none';
    }
    if (splitLeftEl) {
      // Already 70% inside at start (-28% offset), gliding smoothly left -> right into 0%!
      const txL = lerp(-28, 0, slideT);
      splitLeftEl.style.transform = `translate3d(${txL.toFixed(2)}%, 0, 0)`;
    }
    if (splitRightEl) {
      // Already 70% inside at start (+28% offset), gliding smoothly right -> left into 0%!
      const txR = lerp(28, 0, slideT);
      splitRightEl.style.transform = `translate3d(${txR.toFixed(2)}%, 0, 0)`;
    }
    if (splitCrossEl) {
      const crossT = smoothstep(0.78, 0.95, P);
      const sc = lerp(0.55, 1.0, crossT);
      const rot = lerp(-16, 0, crossT);
      splitCrossEl.style.opacity = crossT.toFixed(3);
      splitCrossEl.style.transform = `scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
    }
    if (splitDividerEl) {
      splitDividerEl.style.transform = `scaleY(${smoothstep(0.78, 0.96, P).toFixed(3)})`;
      splitDividerEl.style.opacity = smoothstep(0.78, 0.94, P).toFixed(3);
    }
  }

  function tick() {
    if (!isInViewport) {
      rafId = null;
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    updateVenturesTimeline(dt, clock.elapsedTime);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!rafId && isInViewport) {
      clock.getDelta();
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('resize', resizeCloudCanvas, { passive: true });

  const visObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          resizeCloudCanvas();
          startLoop();
        }
      });
    },
    { rootMargin: '260px 0px' }
  );
  visObs.observe(section);

  initCloudWorld();
  resizeCloudCanvas();
  updateVenturesTimeline(0.016, 0);
  if (isInViewport) startLoop();
});
