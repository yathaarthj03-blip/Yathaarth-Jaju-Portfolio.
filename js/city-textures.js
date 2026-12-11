/* ==========================================================================
   PROCEDURAL PBR MATERIAL & TEXTURE GENERATOR (THREE.JS NIGHTTIME CITY)
   Generates crisp Blender-style brick, plaster, glass, wet asphalt puddle
   roughness, glowing night shopfronts, PARKING signage, and smoke textures
   entirely on offscreen Canvas2D (<35ms startup, zero heavy file downloads).
   ========================================================================== */

import * as THREE from './vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function finalizeTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   INTERIOR ROOM PAINTERS — WARM AMBER/BROWN CORPORATE OFFICES & COZY CAFES
   Draws subtle, readable warm-lit interiors visible INSIDE glass windows
   (desks, chairs, hanging pendant lamps, seated silhouettes, espresso bars)
   without harsh flat-white glare.
   -------------------------------------------------------------------------- */
function paintWarmOfficeWindow(a, e, x, y, w, h, variant = 0) {
  // Warm amber-brown depth backdrop (walnut wood & warm indirect ceiling bounce)
  const bgA = a.createLinearGradient(x, y, x, y + h);
  bgA.addColorStop(0, '#5E3B1B');
  bgA.addColorStop(0.42, '#9A652E');
  bgA.addColorStop(0.82, '#6A411C');
  bgA.addColorStop(1, '#3A2310');
  a.fillStyle = bgA;
  a.fillRect(x, y, w, h);

  const bgE = e.createLinearGradient(x, y, x, y + h);
  bgE.addColorStop(0, '#4E2F12');
  bgE.addColorStop(0.38, '#8E5A22');
  bgE.addColorStop(0.85, '#593412');
  bgE.addColorStop(1, '#261408');
  e.fillStyle = bgE;
  e.fillRect(x + 1, y + 1, w - 2, h - 2);

  // Subtle architectural recessed warm-yellow ceiling light strips
  const lamps = variant % 2 === 0 ? [0.28, 0.72] : [0.5];
  lamps.forEach((lx) => {
    const px = x + w * lx;
    const py = y + h * 0.14;
    const rad = e.createRadialGradient(px, py, 1, px, py + h * 0.25, w * 0.42);
    rad.addColorStop(0, 'rgba(252, 206, 112, 0.92)');
    rad.addColorStop(0.45, 'rgba(218, 146, 54, 0.42)');
    rad.addColorStop(1, 'rgba(120, 68, 22, 0)');
    a.fillStyle = rad;
    a.fillRect(x, y, w, h);
    e.fillStyle = rad;
    e.fillRect(x + 1, y + 1, w - 2, h - 2);

    a.fillStyle = '#FFE4A3';
    a.fillRect(px - w * 0.12, y + 3, w * 0.24, 3);
    e.fillStyle = '#FFD478';
    e.fillRect(px - w * 0.12, y + 3, w * 0.24, 3);
  });

  // Premium office interior architecture: wooden vertical slat accent + glass partition
  a.fillStyle = 'rgba(42, 22, 10, 0.36)';
  a.fillRect(x + w * 0.08, y, 2, h);
  a.fillRect(x + w * 0.16, y, 2, h);

  // Sleek corporate desk & ergonomic chair silhouettes inside the room
  const deskY = y + h * 0.72;
  const drawSil = (ctx, col) => {
    ctx.fillStyle = col;
    // Executive desk top + slim steel legs
    ctx.fillRect(x + w * 0.16, deskY, w * 0.68, Math.max(3, h * 0.07));
    ctx.fillRect(x + w * 0.20, deskY, 2.5, h * 0.28);
    ctx.fillRect(x + w * 0.78, deskY, 2.5, h * 0.28);

    // Slim monitor / laptop silhouette on desk
    ctx.fillRect(x + w * 0.42, deskY - h * 0.16, w * 0.18, h * 0.14);
    ctx.fillRect(x + w * 0.49, deskY - h * 0.03, w * 0.04, h * 0.04);

    // Ergonomic high-back office chair(s)
    ctx.fillRect(x + w * 0.24, deskY - h * 0.18, w * 0.09, h * 0.26);
    ctx.fillRect(x + w * 0.68, deskY - h * 0.15, w * 0.09, h * 0.24);

    // Subtle seated or standing professional silhouette
    if (variant % 3 !== 2) {
      const sx = variant % 2 === 0 ? x + w * 0.31 : x + w * 0.69;
      const headR = Math.max(2.6, Math.min(w, h) * 0.08);
      ctx.beginPath();
      ctx.arc(sx, deskY - h * 0.25, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(sx - headR * 1.45, deskY - h * 0.17, headR * 2.9, h * 0.20, 3);
      ctx.fill();
    }
  };
  drawSil(a, 'rgba(22, 13, 8, 0.76)');
  drawSil(e, 'rgba(10, 5, 2, 0.82)');

  // Subtle screen glow on desk
  e.fillStyle = 'rgba(245, 212, 155, 0.55)';
  e.fillRect(x + w * 0.44, deskY - h * 0.14, w * 0.14, h * 0.09);

  // Subtle architectural window mullion & soft top glass reflection
  a.fillStyle = 'rgba(16, 22, 18, 0.34)';
  a.fillRect(x + w * 0.5 - 1.5, y, 3, h);
  e.fillStyle = 'rgba(0, 0, 0, 0.45)';
  e.fillRect(x + w * 0.5 - 1.5, y, 3, h);
}

function paintWarmCafeOrLobbyStorefront(a, e, x, y, w, h, isCafe = true) {
  // Deep cozy espresso-amber interior wall gradient
  const bgA = a.createLinearGradient(x, y, x, y + h);
  bgA.addColorStop(0, '#361E0D');
  bgA.addColorStop(0.35, '#8A5524');
  bgA.addColorStop(0.76, '#A86B2F');
  bgA.addColorStop(1, '#422510');
  a.fillStyle = bgA;
  a.fillRect(x, y, w, h);

  const bgE = e.createLinearGradient(x, y, x, y + h);
  bgE.addColorStop(0, '#2B1608');
  bgE.addColorStop(0.38, '#7A4718');
  bgE.addColorStop(0.78, '#8E5620');
  bgE.addColorStop(1, '#2E1809');
  e.fillStyle = bgE;
  e.fillRect(x + 2, y + 2, w - 4, h - 4);

  if (isCafe) {
    // Hanging warm golden pendant lamps over café tables
    [0.24, 0.52, 0.80].forEach((lx) => {
      const px = x + w * lx;
      const py = y + h * 0.26;
      // Cord
      a.fillStyle = '#19100A';
      a.fillRect(px - 1, y, 2, h * 0.24);
      // Warm amber-yellow light cone bathing the tables below
      const cone = e.createRadialGradient(px, py + 4, 2, px, py + h * 0.34, w * 0.24);
      cone.addColorStop(0, 'rgba(255, 214, 122, 0.95)');
      cone.addColorStop(0.45, 'rgba(224, 146, 52, 0.48)');
      cone.addColorStop(1, 'rgba(110, 58, 16, 0)');
      a.fillStyle = cone;
      a.fillRect(x, y, w, h);
      e.fillStyle = cone;
      e.fillRect(x + 2, y + 2, w - 4, h - 4);
      // Pendant shade + glowing warm bulb
      a.fillStyle = '#2A180D';
      a.beginPath();
      a.arc(px, py, 6, Math.PI, 0);
      a.fill();
      e.fillStyle = '#FFE299';
      e.beginPath();
      e.arc(px, py + 2, 3.8, 0, Math.PI * 2);
      e.fill();
    });

    // Warm wood shelves / back espresso counter bar
    a.fillStyle = 'rgba(42, 22, 10, 0.52)';
    a.fillRect(x + 6, y + h * 0.44, w - 12, 4);
    a.fillRect(x + 6, y + h * 0.58, w - 12, 4);

    // Cozy café tables, chairs, and subtle seated patrons chatting over coffee!
    const drawCafeScene = (ctx, col) => {
      ctx.fillStyle = col;
      [0.24, 0.56, 0.84].forEach((tx, idx) => {
        const cx = x + w * tx;
        const tableY = y + h * 0.72;
        // Bistro table top + center pedestal leg
        ctx.fillRect(cx - 18, tableY, 36, 4.5);
        ctx.fillRect(cx - 2.5, tableY, 5, h * 0.28);
        // Tiny warm coffee cup silhouettes on table
        ctx.fillRect(cx - 9, tableY - 4, 4, 4);
        ctx.fillRect(cx + 5, tableY - 4, 4, 4);
        // Left & right café chairs
        ctx.fillRect(cx - 26, tableY - 12, 4, 34);
        ctx.fillRect(cx - 26, tableY + 5, 11, 3.5);
        ctx.fillRect(cx + 22, tableY - 12, 4, 34);
        ctx.fillRect(cx + 15, tableY + 5, 11, 3.5);
        // Seated people silhouettes at tables!
        const drawPatron = (px) => {
          ctx.beginPath();
          ctx.arc(px, tableY - 21, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(px - 7, tableY - 14, 14, 18, 4);
          ctx.fill();
        };
        drawPatron(cx - 16);
        if (idx !== 2) drawPatron(cx + 16);
      });
    };
    drawCafeScene(a, 'rgba(20, 11, 6, 0.82)');
    drawCafeScene(e, 'rgba(8, 4, 1, 0.86)');
  } else {
    // Premium Corporate Lobby / Executive Studio Ground Floor
    [0.25, 0.50, 0.75].forEach((lx) => {
      const px = x + w * lx;
      const glow = e.createRadialGradient(px, y + 10, 2, px, y + h * 0.42, w * 0.28);
      glow.addColorStop(0, 'rgba(250, 206, 122, 0.88)');
      glow.addColorStop(0.5, 'rgba(208, 140, 56, 0.38)');
      glow.addColorStop(1, 'rgba(90, 50, 18, 0)');
      a.fillStyle = glow;
      a.fillRect(x, y, w, h);
      e.fillStyle = glow;
      e.fillRect(x + 2, y + 2, w - 4, h - 4);
      e.fillStyle = '#FFE4A0';
      e.fillRect(px - 16, y + 4, 32, 3);
    });

    const drawOfficeLobby = (ctx, col) => {
      ctx.fillStyle = col;
      // Sleek architectural reception / conference table + chairs + monitors + professionals
      const ty = y + h * 0.70;
      ctx.fillRect(x + w * 0.14, ty, w * 0.72, 5.5);
      ctx.fillRect(x + w * 0.18, ty, 4, h * 0.30);
      ctx.fillRect(x + w * 0.78, ty, 4, h * 0.30);

      // Dual workstation monitors
      ctx.fillRect(x + w * 0.34, ty - 14, 16, 11);
      ctx.fillRect(x + w * 0.56, ty - 14, 16, 11);

      // Chairs & 2 professionals inside the office
      [0.25, 0.48, 0.72].forEach((pxf, i) => {
        const px = x + w * pxf;
        ctx.fillRect(px - 6, ty - 12, 12, 24);
        if (i !== 1) {
          ctx.beginPath();
          ctx.arc(px, ty - 23, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(px - 8, ty - 16, 16, 18, 4);
          ctx.fill();
        }
      });
    };
    drawOfficeLobby(a, 'rgba(20, 12, 7, 0.80)');
    drawOfficeLobby(e, 'rgba(8, 4, 2, 0.85)');
  }

  // Crisp storefront glass mullions (adds architectural glass reflection framing)
  [0.33, 0.67].forEach((mx) => {
    a.fillStyle = 'rgba(16, 22, 18, 0.55)';
    a.fillRect(x + w * mx - 2, y, 4, h);
    e.fillStyle = 'rgba(0, 0, 0, 0.72)';
    e.fillRect(x + w * mx - 2, y, 4, h);
  });
}

/* --------------------------------------------------------------------------
   1. PRISTINE LIGHT-GREEN BUILDING (HIGH PERFORMANCE GITHUB COMMITS)
      Clean modern light-green plaster & glass, decorative cornice accent,
      warm amber-brown corporate office interiors & street-level cafes.
   -------------------------------------------------------------------------- */
export function createBrightGreenFacadeMaterial(seed = 1) {
  const W = 512;
  const H = 512;
  const albedo = makeCanvas(W, H);
  const emissive = makeCanvas(W, H);
  const bump = makeCanvas(W, H);

  const a = albedo.ctx;
  const e = emissive.ctx;
  const b = bump.ctx;

  // Clean fresh light-green painted architectural surface
  const baseGrad = a.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, '#5BE27B');
  baseGrad.addColorStop(0.65, '#42C863');
  baseGrad.addColorStop(1, '#31A850');
  a.fillStyle = baseGrad;
  a.fillRect(0, 0, W, H);

  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);

  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);

  // Subtle clean modern stone/plaster architectural panel seams
  a.strokeStyle = 'rgba(255,255,255,0.14)';
  a.lineWidth = 2;
  b.strokeStyle = '#606060';
  b.lineWidth = 2;
  for (let y = 64; y < H; y += 64) {
    a.beginPath(); a.moveTo(0, y); a.lineTo(W, y); a.stroke();
    b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke();
  }

  // Decorative bright architectural trim bands (subtle green LED cornice)
  a.fillStyle = '#A8FFBA';
  a.fillRect(0, 8, W, 6);
  e.fillStyle = '#5FE080';
  e.fillRect(0, 9, W, 4);

  // Upper floor windows (4 cols x 4 rows) — warm amber-brown corporate office interiors!
  const cols = 4;
  const rows = 4;
  const padX = 26;
  const gapX = 20;
  const winW = (W - padX * 2 - gapX * (cols - 1)) / cols;
  const winH = 58;

  let rng = seed * 9301 + 49297;
  const nextRand = () => {
    rng = (rng * 9301 + 49297) % 233280;
    return rng / 233280;
  };

  for (let r = 0; r < rows; r++) {
    const wy = 32 + r * 86;
    for (let c = 0; c < cols; c++) {
      const wx = padX + c * (winW + gapX);

      // Crisp dark bronze architectural window frame
      a.fillStyle = '#1B2E21';
      a.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);
      b.fillStyle = '#303030';
      b.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);

      // High-performance buildings have ~76% warm lit corporate offices with visible interiors!
      const litRoll = nextRand();
      if (litRoll > 0.24) {
        paintWarmOfficeWindow(a, e, wx, wy, winW, winH, r * 4 + c + seed);
      } else {
        a.fillStyle = '#132118';
        a.fillRect(wx, wy, winW, winH);
      }

      // Crisp stone sill
      a.fillStyle = '#8CF2A3';
      a.fillRect(wx - 5, wy + winH + 2, winW + 10, 4);
      b.fillStyle = '#C8C8C8';
      b.fillRect(wx - 5, wy + winH + 2, winW + 10, 4);
    }
  }

  // Ground-floor warm glass Café or Premium Corporate Lobby showcase storefronts!
  const shopY = 388;
  const shopH = 108;
  const isCafe = seed % 2 === 1;
  for (let s = 0; s < 2; s++) {
    const sx = 24 + s * 238;
    const sw = 224;
    a.fillStyle = '#182A1E';
    a.fillRect(sx - 5, shopY - 5, sw + 10, shopH + 10);

    paintWarmCafeOrLobbyStorefront(a, e, sx, shopY, sw, shopH, isCafe || s === 0);

    // Subtle warm-amber / green architectural fascia trim above storefront
    a.fillStyle = isCafe ? '#E8B86A' : '#7DFF9B';
    a.fillRect(sx, shopY - 14, sw, 5);
    e.fillStyle = isCafe ? '#C78B36' : '#58DB7A';
    e.fillRect(sx, shopY - 14, sw, 5);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(albedo.canvas, { srgb: true }),
    emissiveMap: finalizeTexture(emissive.canvas, { srgb: true }),
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.94, // Restrained warm interior glow (rich inside, gentle spill outside!)
    bumpMap: finalizeTexture(bump.canvas, { srgb: false }),
    bumpScale: 0.14,
    roughness: 0.56,
    metalness: 0.12,
  });
}

/* --------------------------------------------------------------------------
   2. MEDIUM EMERALD-GREEN BUILDING (MODERATE GITHUB ACTIVITY)
      Warm brown/yellow lit office & café interiors visible behind glass.
   -------------------------------------------------------------------------- */
export function createMidGreenFacadeMaterial(seed = 7) {
  const W = 512;
  const H = 512;
  const albedo = makeCanvas(W, H);
  const emissive = makeCanvas(W, H);
  const bump = makeCanvas(W, H);

  const a = albedo.ctx;
  const e = emissive.ctx;
  const b = bump.ctx;

  const grad = a.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2B8E4A');
  grad.addColorStop(1, '#1E6B36');
  a.fillStyle = grad;
  a.fillRect(0, 0, W, H);

  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);

  let rng = seed * 48271;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return rng / 2147483647;
  };
  for (let i = 0; i < 650; i++) {
    const x = rand() * W;
    const y = rand() * H;
    a.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    a.fillRect(x, y, 4 + rand() * 8, 4 + rand() * 8);
  }

  const cols = 4;
  const rows = 4;
  const padX = 26;
  const gapX = 20;
  const winW = (W - padX * 2 - gapX * (cols - 1)) / cols;
  const winH = 56;

  for (let r = 0; r < rows; r++) {
    const wy = 32 + r * 86;
    for (let c = 0; c < cols; c++) {
      const wx = padX + c * (winW + gapX);
      a.fillStyle = '#142419';
      a.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);
      b.fillStyle = '#383838';
      b.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);

      if (rand() > 0.44) {
        paintWarmOfficeWindow(a, e, wx, wy, winW, winH, r * 3 + c + seed);
      } else {
        a.fillStyle = '#111D15';
        a.fillRect(wx, wy, winW, winH);
      }
    }
  }

  // Warm cozy café or studio storefront on ground floor
  a.fillStyle = '#122117';
  a.fillRect(30, 392, 212, 102);
  paintWarmCafeOrLobbyStorefront(a, e, 36, 398, 200, 90, seed % 2 === 0);

  a.fillStyle = '#122117';
  a.fillRect(272, 392, 208, 102);
  paintWarmCafeOrLobbyStorefront(a, e, 278, 398, 196, 90, seed % 2 !== 0);

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(albedo.canvas, { srgb: true }),
    emissiveMap: finalizeTexture(emissive.canvas, { srgb: true }),
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.84,
    bumpMap: finalizeTexture(bump.canvas, { srgb: false }),
    bumpScale: 0.2,
    roughness: 0.7,
    metalness: 0.08,
  });
}

/* --------------------------------------------------------------------------
   3. WEATHERED DARK-GREEN DERELICT BUILDING (LOW PERFORMANCE GITHUB COMMITS)
      Under-maintained dark-green peeling paint, exposed terracotta/red-brown
      bricks underneath broken plaster patches, cracks, grime streaks, dark
      broken windows, and high-relief brick bump map.
   -------------------------------------------------------------------------- */
export function createDarkDerelictFacadeMaterial(seed = 19) {
  const W = 512;
  const H = 512;
  const albedo = makeCanvas(W, H);
  const emissive = makeCanvas(W, H);
  const bump = makeCanvas(W, H);

  const a = albedo.ctx;
  const e = emissive.ctx;
  const b = bump.ctx;

  let rng = seed * 31337 + 17;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return rng / 2147483647;
  };

  // Base exposed raw weathered brick wall underneath everything
  a.fillStyle = '#4B2A20';
  a.fillRect(0, 0, W, H);
  b.fillStyle = '#383838';
  b.fillRect(0, 0, W, H);

  const brickH = 16;
  const brickW = 36;
  for (let row = 0; row < H / brickH; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < W / brickW + 1; col++) {
      const bx = col * brickW + offset;
      const by = row * brickH;
      const shade = 0.78 + rand() * 0.42;
      const rCol = Math.min(255, Math.round(118 * shade));
      const gCol = Math.min(255, Math.round(58 * shade));
      const bCol = Math.min(255, Math.round(42 * shade));
      a.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      a.fillRect(bx + 2, by + 2, brickW - 3, brickH - 3);

      const bv = Math.round(135 + rand() * 55);
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(bx + 2, by + 2, brickW - 3, brickH - 3);
    }
  }

  // Paint weathered dark-green plaster OVER the bricks, leaving ragged chipped holes exposing raw bricks!
  const plasterMask = makeCanvas(W, H);
  const pm = plasterMask.ctx;
  pm.fillStyle = '#FFFFFF';
  pm.fillRect(0, 0, W, H);

  // Carve 7-10 irregular broken plaster patches revealing bricks underneath
  pm.globalCompositeOperation = 'destination-out';
  const patchCount = 8;
  for (let p = 0; p < patchCount; p++) {
    const px = 30 + rand() * (W - 60);
    const py = 30 + rand() * (H - 60);
    const blobs = 6 + Math.floor(rand() * 6);
    for (let k = 0; k < blobs; k++) {
      const rx = 18 + rand() * 34;
      const ry = 14 + rand() * 28;
      pm.beginPath();
      pm.ellipse(
        px + (rand() - 0.5) * 65,
        py + (rand() - 0.5) * 55,
        rx,
        ry,
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      pm.fill();
    }
  }

  // Prepare dark-green under-maintained painted plaster layer
  const plasterLayer = makeCanvas(W, H);
  const pl = plasterLayer.ctx;
  const dGrad = pl.createLinearGradient(0, 0, 0, H);
  dGrad.addColorStop(0, '#1B462C');
  dGrad.addColorStop(0.55, '#153823');
  dGrad.addColorStop(1, '#0F2719');
  pl.fillStyle = dGrad;
  pl.fillRect(0, 0, W, H);

  // Damp grime stains, peeling paint blotches, vertical water streaks
  for (let s = 0; s < 38; s++) {
    const sx = rand() * W;
    const sy = rand() * H;
    pl.fillStyle = rand() > 0.4 ? 'rgba(8, 16, 10, 0.34)' : 'rgba(54, 82, 58, 0.16)';
    pl.fillRect(sx, sy, 8 + rand() * 28, 30 + rand() * 110);
  }

  // Mask plaster layer by broken-wall holes and composite onto exposed brick base
  pl.globalCompositeOperation = 'destination-in';
  pl.drawImage(plasterMask.canvas, 0, 0);
  a.drawImage(plasterLayer.canvas, 0, 0);

  // Raise bump where plaster remains so broken brick edges have real 3D relief
  const plasterBump = makeCanvas(W, H);
  plasterBump.ctx.fillStyle = '#DCDCDC';
  plasterBump.ctx.fillRect(0, 0, W, H);
  plasterBump.ctx.globalCompositeOperation = 'destination-in';
  plasterBump.ctx.drawImage(plasterMask.canvas, 0, 0);
  b.drawImage(plasterBump.canvas, 0, 0);

  // Wall cracks across dark-green plaster
  a.strokeStyle = 'rgba(10, 14, 11, 0.72)';
  a.lineWidth = 2;
  b.strokeStyle = '#181818';
  b.lineWidth = 2.5;
  for (let cr = 0; cr < 7; cr++) {
    let cx = rand() * W;
    let cy = rand() * H;
    a.beginPath(); a.moveTo(cx, cy);
    b.beginPath(); b.moveTo(cx, cy);
    for (let st = 0; st < 7; st++) {
      cx += (rand() - 0.5) * 34;
      cy += 12 + rand() * 26;
      a.lineTo(cx, cy);
      b.lineTo(cx, cy);
    }
    a.stroke();
    b.stroke();
  }

  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);

  // Dark neglected / mostly unlit windows (only ~12% dim flickering room)
  const cols = 4;
  const rows = 4;
  const padX = 28;
  const gapX = 24;
  const winW = (W - padX * 2 - gapX * (cols - 1)) / cols;
  const winH = 54;

  for (let r = 0; r < rows; r++) {
    const wy = 34 + r * 86;
    for (let c = 0; c < cols; c++) {
      const wx = padX + c * (winW + gapX);
      a.fillStyle = '#0B120E';
      a.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);
      b.fillStyle = '#222222';
      b.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);

      if (rand() > 0.89) {
        // Rare dim yellowish lonely room
        a.fillStyle = '#8F7645';
        a.fillRect(wx, wy, winW, winH);
        e.fillStyle = '#6E582D';
        e.fillRect(wx + 2, wy + 2, winW - 4, winH - 4);
      } else {
        a.fillStyle = '#090D0B';
        a.fillRect(wx, wy, winW, winH);
        // Occasional boarded-up wooden plank across neglected window
        if (rand() > 0.68) {
          a.fillStyle = '#3E2D1E';
          a.save();
          a.translate(wx + winW / 2, wy + winH / 2);
          a.rotate((rand() - 0.5) * 0.25);
          a.fillRect(-winW * 0.56, -6, winW * 1.12, 11);
          a.restore();
        }
      }
    }
  }

  // Dark shuttered derelict ground-floor doors/windows
  a.fillStyle = '#0B0F0C';
  a.fillRect(32, 396, 195, 100);
  a.fillRect(280, 396, 195, 100);
  // Subtle painted cobweb wisps in the upper corners of dark storefronts
  a.strokeStyle = 'rgba(210, 220, 212, 0.28)';
  a.lineWidth = 1.2;
  [32, 280].forEach((sx) => {
    for (let ang = 0; ang <= Math.PI / 2; ang += Math.PI / 10) {
      a.beginPath();
      a.moveTo(sx, 396);
      a.lineTo(sx + Math.cos(ang) * 44, 396 + Math.sin(ang) * 44);
      a.stroke();
    }
    for (let rad = 12; rad <= 36; rad += 11) {
      a.beginPath();
      a.arc(sx, 396, rad, 0, Math.PI / 2);
      a.stroke();
    }
  });

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(albedo.canvas, { srgb: true }),
    emissiveMap: finalizeTexture(emissive.canvas, { srgb: true }),
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.75,
    bumpMap: finalizeTexture(bump.canvas, { srgb: false }),
    bumpScale: 0.34,
    roughness: 0.88,
    metalness: 0.04,
  });
}

/* --------------------------------------------------------------------------
   4. WET NIGHT ASPHALT ROAD (DOUBLE YELLOW LINES, WHITE DASHES, PUDDLE GLOSS)
      Matches Reference Image 3: damp glossy night street catching every light!
   -------------------------------------------------------------------------- */
export function createWetAsphaltMaterial(repeatY = 14) {
  const W = 512;
  const H = 512;
  const albedo = makeCanvas(W, H);
  const rough = makeCanvas(W, H);
  const bump = makeCanvas(W, H);

  const a = albedo.ctx;
  const r = rough.ctx;
  const b = bump.ctx;

  // Deep wet charcoal asphalt base
  a.fillStyle = '#1B1C20';
  a.fillRect(0, 0, W, H);

  // Base damp roughness (~0.32 -> value 82), with glossy mirror puddles (~0.07 -> value 18)!
  r.fillStyle = 'rgb(88, 88, 88)';
  r.fillRect(0, 0, W, H);

  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);

  // Fine asphalt aggregate grain
  let rng = 7771;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return rng / 2147483647;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const v = 22 + Math.floor(rand() * 20);
    a.fillStyle = `rgb(${v},${v},${v + 2})`;
    a.fillRect(x, y, 2, 2);

    const bv = 100 + Math.floor(rand() * 55);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x, y, 2, 2);
  }

  // Glossy wet rain puddles across the road (low roughness = specular double reflections!)
  for (let p = 0; p < 22; p++) {
    const px = rand() * W;
    const py = rand() * H;
    const rx = 38 + rand() * 88;
    const ry = 55 + rand() * 120;
    const rg = r.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    rg.addColorStop(0, 'rgba(14, 14, 14, 0.92)');
    rg.addColorStop(0.55, 'rgba(32, 32, 32, 0.65)');
    rg.addColorStop(1, 'rgba(88, 88, 88, 0)');
    r.fillStyle = rg;
    r.beginPath();
    r.ellipse(px, py, rx, ry, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
    r.fill();

    // Slightly darker wet tint on puddles
    a.fillStyle = 'rgba(6, 7, 10, 0.25)';
    a.beginPath();
    a.ellipse(px, py, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
    a.fill();
  }

  // Crisp double yellow center road lines (just like Reference Image 3!)
  a.fillStyle = '#D6A526';
  a.fillRect(W * 0.5 - 10, 0, 5, H);
  a.fillRect(W * 0.5 + 5, 0, 5, H);

  // White dashed lane dividers (left & right lanes)
  a.fillStyle = 'rgba(235, 236, 240, 0.85)';
  for (let y = 24; y < H; y += 128) {
    a.fillRect(W * 0.26, y, 6, 62);
    a.fillRect(W * 0.74 - 6, y, 6, 62);
  }

  // Crisp outer white road edge lines
  a.fillStyle = 'rgba(225, 226, 230, 0.75)';
  a.fillRect(24, 0, 6, H);
  a.fillRect(W - 30, 0, 6, H);

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(albedo.canvas, { srgb: true, repeatX: 1, repeatY, anisotropy: 8 }),
    roughnessMap: finalizeTexture(rough.canvas, { srgb: false, repeatX: 1, repeatY }),
    bumpMap: finalizeTexture(bump.canvas, { srgb: false, repeatX: 1, repeatY }),
    bumpScale: 0.05,
    roughness: 0.68,
    metalness: 0.28,
  });
}

/* --------------------------------------------------------------------------
   5. CONCRETE SIDEWALK SLABS
   -------------------------------------------------------------------------- */
export function createSidewalkMaterial(repeatY = 26) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#303136';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle weathered concrete slabs
  ctx.strokeStyle = 'rgba(12, 13, 16, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 124);
  ctx.strokeRect(2, 130, 252, 124);

  for (let i = 0; i < 800; i++) {
    const v = 38 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(canvas, { srgb: true, repeatX: 1, repeatY }),
    roughness: 0.55,
    metalness: 0.1,
  });
}

/* --------------------------------------------------------------------------
   6. "PARKING" FRONT WALL SIGNAGE TEXTURE
   -------------------------------------------------------------------------- */
export function createParkingWallMaterial() {
  const W = 1024;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);
  const em = makeCanvas(W, H);
  const e = em.ctx;

  // Weathered architectural dark concrete parking wall
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#26282E');
  g.addColorStop(1, '#1A1C21');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  e.fillStyle = '#000000';
  e.fillRect(0, 0, W, H);

  // Concrete panel seams
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  for (let x = 128; x < W; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }

  // Yellow & black hazard safety bumper stripe near bottom of parking wall
  const stripeY = 408;
  const stripeH = 38;
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, stripeY, W, stripeH);
  ctx.fillStyle = '#E8C526';
  for (let sx = -40; sx < W + 40; sx += 52) {
    ctx.beginPath();
    ctx.moveTo(sx, stripeY + stripeH);
    ctx.lineTo(sx + 24, stripeY + stripeH);
    ctx.lineTo(sx + 44, stripeY);
    ctx.lineTo(sx + 20, stripeY);
    ctx.closePath();
    ctx.fill();
  }

  // Bold illuminated architectural "PARKING" stencil sign framed cleanly above the right parking bay
  const signCX = 610;
  const signW = 390;
  const signH = 118;
  const signX = signCX - signW / 2;
  const signY = 236;

  ctx.fillStyle = 'rgba(12, 14, 18, 0.72)';
  ctx.fillRect(signX, signY, signW, signH);
  ctx.strokeStyle = '#F2DC1B';
  ctx.lineWidth = 4;
  ctx.strokeRect(signX, signY, signW, signH);

  e.strokeStyle = '#D4BE1A';
  e.lineWidth = 3.5;
  e.strokeRect(signX, signY, signW, signH);

  ctx.font = 'bold 84px Impact, "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F5F3EB';
  ctx.fillText('PARKING', signCX, signY + signH / 2 + 3);

  e.font = 'bold 84px Impact, "Arial Narrow", sans-serif';
  e.textAlign = 'center';
  e.textBaseline = 'middle';
  e.fillStyle = '#DFDCB8';
  e.fillText('PARKING', signCX, signY + signH / 2 + 3);

  return new THREE.MeshStandardMaterial({
    map: finalizeTexture(canvas, { srgb: true }),
    emissiveMap: finalizeTexture(em.canvas, { srgb: true }),
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.72,
    roughness: 0.78,
    metalness: 0.1,
  });
}

/* --------------------------------------------------------------------------
   7. SOFT RADIAL GLOW SPRITE (WET ROAD REFLECTIONS & SMOKE PUFFS)
   -------------------------------------------------------------------------- */
export function createSoftGlowTexture(innerHex = '#FFFFFF', midHex = 'rgba(255,255,255,0.35)') {
  const { canvas, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.38, midHex);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   8. MIDNIGHT-TEAL URBAN NIGHT SKY GRADIENT (MATCHING REF IMAGE 3!)
   -------------------------------------------------------------------------- */
export function createNightSkyGradientTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#020b12');
  g.addColorStop(0.32, '#051d2b');
  g.addColorStop(0.54, '#0b354b');
  g.addColorStop(0.68, '#134d68');
  g.addColorStop(0.80, '#0d3448');
  g.addColorStop(1.0, '#051018');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle soft nocturnal cloud bands in deep cyan-teal (adds photographic atmospheric depth!)
  for (let i = 0; i < 16; i++) {
    const cx = (i * 83) % 512;
    const cy = 170 + ((i * 47) % 165);
    const rx = 90 + (i % 4) * 42;
    const ry = 22 + (i % 3) * 14;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, 'rgba(34, 114, 146, 0.14)');
    cg.addColorStop(1, 'rgba(10, 42, 60, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   9. WARM GOLDEN-AMBER STREETLAMP STARBURST FLARE (MATCHING REF IMAGE 3!)
   -------------------------------------------------------------------------- */
export function createStarburstFlareTexture() {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s, s);
  const cx = s / 2;
  const cy = s / 2;

  // Soft wide golden atmospheric haze
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.48);
  halo.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
  halo.addColorStop(0.12, 'rgba(255, 224, 162, 0.88)');
  halo.addColorStop(0.32, 'rgba(255, 184, 96, 0.36)');
  halo.addColorStop(0.64, 'rgba(235, 142, 58, 0.09)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, s, s);

  // Crisp photographic 6-point lens starburst spikes
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6];
  angles.forEach((ang, idx) => {
    const len = idx < 3 ? s * 0.44 : s * 0.28;
    const w = idx < 3 ? 3.2 : 2.0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const sg = ctx.createLinearGradient(-len, 0, len, 0);
    sg.addColorStop(0, 'rgba(255, 210, 130, 0)');
    sg.addColorStop(0.45, 'rgba(255, 238, 195, 0.65)');
    sg.addColorStop(0.5, 'rgba(255, 255, 245, 0.95)');
    sg.addColorStop(0.55, 'rgba(255, 238, 195, 0.65)');
    sg.addColorStop(1, 'rgba(255, 210, 130, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-len, -w / 2, len * 2, w);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
