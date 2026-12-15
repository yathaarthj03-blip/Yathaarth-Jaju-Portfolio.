/* ==========================================================================
   THE GITHUB TREASURY — UNIFIED SINGLE-PLATE 2D -> 3D -> NIGHT CITY ENGINE
   1. Direct smooth Road descending cleanly onto the dot on 'i' (no twirl!)
   2. Live 2D GitHub Plate (EXACT same WebGL object, green-only live data)
      tilting & extruding smoothly into 3D right at 80% of #FFFFFF -> #3A3A40
   3. Camera orbits LEFT as the EXACT 3D blocks morph in-place into buildings
      (windows popping out!), wet road draws down the middle, streetlamps rise
      out of the ground, and midnight-teal Ref-3 twilight sky fades in
   4. Zero-clip continuous Red Car driving (Scroll or W/S) + GTA-style Circular
      Minimap (below top-left title) + Automotive Speedometer (bottom-right)
   5. Parking Bay -> Lowered Exhaust Close-Up -> Velvety Swirling Gas VFX
   6. Gas Wipes Out -> Pure White Centered "New Page"
   ========================================================================== */

import * as THREE from './vendor/three.module.min.js';
import { fetchGitHubTreasuryData } from './github-service.js';
import {
  createBrightGreenFacadeMaterial,
  createMidGreenFacadeMaterial,
  createDarkDerelictFacadeMaterial,
  createWetAsphaltMaterial,
  createSidewalkMaterial,
  createParkingWallMaterial,
  createSoftGlowTexture,
  createNightSkyGradientTexture,
  createStarburstFlareTexture,
} from './city-textures.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function lerpHexRGB(c1, c2, t) {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

// Exact GitHub 5-level green palette (ZERO purple! Pure live green commit telemetry)
const LEVEL_COLORS_HEX = [0x1c222b, 0x0e5c31, 0x008c3f, 0x26b847, 0x39e55b];
const LEVEL_HEIGHTS_3D = [0.09, 1.15, 1.98, 2.75, 3.75];

document.addEventListener('DOMContentLoaded', () => {
  const section = document.getElementById('github-treasury');
  const stage = document.getElementById('treasuryStage');
  const introBlock = document.getElementById('treasuryIntroBlock');
  const titleEl = document.getElementById('treasuryTitle');
  const subtitleEl = document.getElementById('treasurySubtitle');
  const iDotEl = document.getElementById('treasuryIDot');
  const chromeBoardEl = document.getElementById('github2DBoard');
  const tooltipEl = document.getElementById('github2DTooltip');
  const totalStatEl = document.getElementById('ghStatTotal');
  const reposStatEl = document.getElementById('ghStatRepos');
  const activeStatEl = document.getElementById('ghStatActive');

  const roadCanvas = document.getElementById('roadTwirlCanvas');
  const roadCtx = roadCanvas ? roadCanvas.getContext('2d') : null;
  const webglCanvas = document.getElementById('treasuryWebGL');
  const smokeCanvas = document.getElementById('exhaustSmokeCanvas');
  const smokeCtx = smokeCanvas ? smokeCanvas.getContext('2d') : null;

  const minimapWrapEl = document.getElementById('cityMinimapWrap');
  const minimapCanvas = document.getElementById('cityMinimapCanvas');
  const minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
  const hudWeekEl = document.getElementById('hudWeekLabel');
  const hudCommitsEl = document.getElementById('hudCommitsLabel');

  const speedoWrapEl = document.getElementById('citySpeedoWrap');
  const speedoCanvas = document.getElementById('citySpeedoCanvas');
  const speedoCtx = speedoCanvas ? speedoCanvas.getContext('2d') : null;

  const newPageOverlayEl = document.getElementById('newPageReveal');
  const brandMarkEl = document.querySelector('.hero-brand-mark');

  if (!section || !stage || !webglCanvas) return;

  /* ========================================================================
     CONSTANTS & SHARED GEOMETRY METRICS (UNIFIED PLATE <-> CITY SPACE)
     2D GitHub Plate vertical height increased +25% (BOARD_D: 4.9 -> 6.125)
     ======================================================================== */
  const COLS = 53;
  const ROWS = 7;
  const CELL_W = 0.42;
  const CELL_D = 0.52;
  const COL_STEP = 0.50;
  const ROW_STEP = 0.625; // +25% vertical spacing for taller, fuller 2D GitHub card
  const BOARD_W = COLS * COL_STEP + 1.4; // 27.9
  const BOARD_D = ROWS * ROW_STEP + 1.75; // 6.125 (+25% taller!)

  const ROAD_W = 14.5;
  const SIDEWALK_W = 4.2;
  const TOTAL_BLOCKS = 24; // 24 blocks × 2 sides = 48 architectural buildings
  const BLOCK_SPACING = 8.4;
  const AVENUE_START_X = -6.0;
  const CAR_START_X = -4.0;
  const CAR_PARK_X = 186.5;
  const PARK_WALL_X = 195.8;

  /* ========================================================================
     STATE
     ======================================================================== */
  let ghData = null;
  let sectionProgress = 0;
  let targetProgress = 0;
  let isInViewport = false;
  let keysPressed = { w: false, s: false };
  const clock = new THREE.Clock();

  // Three.js handles (ONE unified scene!)
  let renderer, scene, camera;
  let skyDomeMesh, ambientLight, studioKey, studioRim, nightHemiLight;
  let baseMesh, rimMesh, plateFrameMesh;
  let roadClipPlane;
  let roadSurfaceGroup;
  let morphBuildings = []; // 48 real building slots that morph directly from 3D bars!
  let interiorCells = [];  // remaining 371 - 48 cells that tuck cleanly into flanking towers!
  let allBarCellMeshes = []; // all 371 cells for 2D raycast tooltips!
  let lampItems = [];      // streetlamps rising out of ground + glowing
  let activeLampLights = [];
  let crawlingSpiders = [];
  let parkingGroup;
  let redCarGroup, carWheels = [], exhaustWorldMarker;
  let headLightL, headLightR, headLightBeams = [], headLightRefs = [];
  let drivingSmokePuffs = [];
  let weekPerformance = [];

  // Driving telemetry for live speedometer & minimap
  let lastCarX = CAR_START_X;
  let displayKmh = 0;
  let currentGear = 'D';

  // Raycaster for live 2D WebGL plate hover tooltips
  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2(-10, -10);
  let pointerHovering = false;

  // Velvety organic exhaust smoke VFX state
  const vortexParticles = [];
  let smokeSpriteCanvas = null;

  /* ========================================================================
     1. POPULATE LIVE GITHUB STATS HEADER
     ======================================================================== */
  function syncHeaderStats(data) {
    if (!data) return;
    if (totalStatEl) totalStatEl.textContent = `${data.totalContributions} contributions`;
    if (reposStatEl) reposStatEl.textContent = `${data.publicRepos} repos`;
    if (activeStatEl) activeStatEl.textContent = `${data.activeDays} active days`;
  }

  /* ========================================================================
     2. STAGE 1 — DIRECT SMOOTH ROAD DESCENDING INTO DOT ON "i" (NO TWIRL!)
     ======================================================================== */
  function resizeAllCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    if (roadCanvas) {
      roadCanvas.width = Math.round(w * dpr);
      roadCanvas.height = Math.round(h * dpr);
    }
    if (smokeCanvas) {
      smokeCanvas.width = Math.round(w * dpr);
      smokeCanvas.height = Math.round(h * dpr);
    }
    if (renderer && camera) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.15 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  function drawDirectRoadToDot(p, entryProgress) {
    if (!roadCtx || !roadCanvas || !iDotEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = roadCanvas.width / dpr;
    const H = roadCanvas.height / dpr;

    roadCtx.save();
    roadCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    roadCtx.clearRect(0, 0, W, H);

    // Direct seamless descent: starts as #github-treasury enters viewport, finishes smoothly by P = 0.084
    const descentT = clamp(entryProgress * 0.48 + (p / 0.084) * 0.52, 0, 1);
    const fadeOut = 1 - smoothstep(0.078, 0.108, p);

    if (descentT <= 0.005 || fadeOut <= 0.01) {
      iDotEl.style.opacity = p >= 0.076 ? '1' : '0';
      iDotEl.style.transform = p >= 0.076 ? 'scale(1)' : 'scale(0.15)';
      roadCtx.restore();
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const dotRect = iDotEl.getBoundingClientRect();
    const tx = dotRect.left - stageRect.left + dotRect.width * 0.5;
    const ty = dotRect.top - stageRect.top + dotRect.height * 0.5;

    // Exact exit coordinate of Selected Works road at top border
    const sx = W * 0.52;
    const sy = -28;

    // Clean direct cubic S-curve straight down from top road into exact dot above 'ı' (ZERO spiral/twirl!)
    const p0 = { x: sx, y: sy };
    const p1 = { x: sx, y: lerp(sy, ty, 0.42) };
    const p2 = { x: tx, y: lerp(sy, ty, 0.62) };
    const p3 = { x: tx, y: ty };

    const evalCurve = (u) => {
      const mt = 1 - u;
      return {
        x: mt * mt * mt * p0.x + 3 * mt * mt * u * p1.x + 3 * mt * u * u * p2.x + u * u * u * p3.x,
        y: mt * mt * mt * p0.y + 3 * mt * mt * u * p1.y + 3 * mt * u * u * p2.y + u * u * u * p3.y,
      };
    };

    const STEPS = 80;
    const headIdx = Math.floor(descentT * STEPS);
    // Tail smoothly catches up right after head arrives so the whole road condenses cleanly into the dot!
    const tailStart = Math.max(0, Math.floor((descentT - 0.58) * STEPS));

    roadCtx.globalAlpha = fadeOut;
    roadCtx.lineCap = 'round';

    for (let i = tailStart; i < headIdx; i++) {
      const u0 = i / STEPS;
      const u1 = (i + 1) / STEPS;
      const a = evalCurve(u0);
      const b = evalCurve(u1);

      // Smoothly taper road width from 76px down to tiny 6px dot
      const widthScale = Math.pow(1 - u0, 1.45);
      const roadW = Math.max(5.5, 76 * widthScale);

      const isYellow = Math.floor(i / 3) % 2 === 0;
      roadCtx.beginPath();
      roadCtx.moveTo(a.x, a.y);
      roadCtx.lineTo(b.x, b.y);
      roadCtx.strokeStyle = isYellow ? '#F2DC1B' : '#1D1D21';
      roadCtx.lineWidth = roadW;
      roadCtx.stroke();

      if (roadW > 13) {
        roadCtx.beginPath();
        roadCtx.moveTo(a.x, a.y);
        roadCtx.lineTo(b.x, b.y);
        roadCtx.strokeStyle = '#696B73';
        roadCtx.lineWidth = roadW * 0.72;
        roadCtx.stroke();

        if (Math.floor(i / 4) % 2 === 0) {
          roadCtx.beginPath();
          roadCtx.moveTo(a.x, a.y);
          roadCtx.lineTo(b.x, b.y);
          roadCtx.strokeStyle = '#FFFFFF';
          roadCtx.lineWidth = Math.max(1.5, roadW * 0.06);
          roadCtx.stroke();
        }
      }
    }

    // Condensing ochre dot orb leading smoothly onto 'ı'
    const headPt = evalCurve(descentT);
    const dotR = lerp(15, Math.max(5.2, dotRect.width * 0.5), smoothstep(0.55, 1.0, descentT));
    const grad = roadCtx.createRadialGradient(headPt.x, headPt.y, 1, headPt.x, headPt.y, dotR * 2.1);
    grad.addColorStop(0, '#F4E824');
    grad.addColorStop(0.55, '#D4943A');
    grad.addColorStop(1, 'rgba(212, 148, 58, 0)');
    roadCtx.fillStyle = grad;
    roadCtx.beginPath();
    roadCtx.arc(headPt.x, headPt.y, dotR * 2.1, 0, Math.PI * 2);
    roadCtx.fill();

    roadCtx.fillStyle = '#D4943A';
    roadCtx.beginPath();
    roadCtx.arc(headPt.x, headPt.y, dotR * 0.72, 0, Math.PI * 2);
    roadCtx.fill();

    const landed = smoothstep(0.88, 1.0, descentT);
    iDotEl.style.opacity = String(landed);
    iDotEl.style.transform = `scale(${lerp(0.25, 1, landed).toFixed(3)})`;

    roadCtx.restore();
  }

  /* ========================================================================
     3. UNIFIED THREE.JS WORLD BUILDER (SINGLE PLATE -> 3D -> NIGHT CITY!)
     ======================================================================== */
  function initUnifiedWorld(data) {
    renderer = new THREE.WebGLRenderer({
      canvas: webglCanvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.15 : 1.75));
    renderer.setSize(stage.clientWidth || window.innerWidth, stage.clientHeight || window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.localClippingEnabled = true;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x072638, 0.00001); // Deep midnight-teal fog matching Ref Image 3!

    camera = new THREE.PerspectiveCamera(
      38,
      (stage.clientWidth || window.innerWidth) / (stage.clientHeight || window.innerHeight),
      0.1,
      560
    );

    // Reference Image 3 Midnight-Teal Sky Dome (fades in smoothly as plate morphs into night city!)
    const skyTex = createNightSkyGradientTexture();
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 18), skyMat);
    skyDomeMesh.position.set(80, 10, 0);
    skyDomeMesh.visible = false;
    scene.add(skyDomeMesh);

    // Balanced lighting: crisp studio lighting for 2D/3D plate -> rich midnight-teal urban night lighting for city!
    ambientLight = new THREE.AmbientLight(0xe4eeff, 1.05);
    scene.add(ambientLight);

    studioKey = new THREE.DirectionalLight(0xffffff, 1.35);
    studioKey.position.set(14, 28, 18);
    scene.add(studioKey);

    studioRim = new THREE.DirectionalLight(0x7eff9a, 0.55);
    studioRim.position.set(-16, 12, -12);
    scene.add(studioRim);

    // Atmospheric midnight-teal sky bounce hemisphere light matching Ref Image 3!
    nightHemiLight = new THREE.HemisphereLight(0x287699, 0x0d1822, 0.0);
    scene.add(nightHemiLight);

    // Clip plane that smoothly "draws out" the wet asphalt road & sidewalks along +X!
    roadClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -20);

    buildUnifiedPlateAndBuildings(data);
    buildDrawableRoadAndParking();
    buildRisingStreetlamps();
    buildLowPolyRedCar();
    initVortexSmokeSprite();
  }

  /* ------------------------------------------------------------------------
     3A. UNIFIED 53×7 PLATE + IN-PLACE MORPHING BUILDINGS (WITH POP-IN WINDOWS!)
     ------------------------------------------------------------------------ */
  function buildUnifiedPlateAndBuildings(data) {
    // 1. Dark sleek GitHub baseplate (#0d1117) that expands seamlessly into the city ground bed!
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0d1117,
      roughness: 0.48,
      metalness: 0.22,
    });
    baseMesh = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, 0.36, BOARD_D), baseMat);
    baseMesh.position.set(0, -0.19, 0);
    scene.add(baseMesh);

    // Subtle crisp dark slate bezel outline around the 2D board (exact GitHub #0d1117 aesthetic)
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0x1b232e,
      transparent: true,
      opacity: 0.72,
    });
    plateFrameMesh = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.14, 0.06, BOARD_D + 0.14), frameMat);
    plateFrameMesh.position.set(0, -0.02, 0);
    scene.add(plateFrameMesh);

    // Signature neon-green glowing bottom edge rim from Reference Image 2
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0x7ef79c,
      transparent: true,
      opacity: 0,
    });
    rimMesh = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W + 0.06, 0.08, BOARD_D + 0.06), rimMat);
    rimMesh.position.set(0, -0.38, 0);
    scene.add(rimMesh);

    // 2. Shared PBR Building Material Pools (Bright Green / Mid Green / Dark Derelict Brick)
    const brightMats = [
      createBrightGreenFacadeMaterial(1),
      createBrightGreenFacadeMaterial(2),
      createBrightGreenFacadeMaterial(3),
    ];
    const midMats = [
      createMidGreenFacadeMaterial(4),
      createMidGreenFacadeMaterial(5),
    ];
    const derelictMats = [
      createDarkDerelictFacadeMaterial(11),
      createDarkDerelictFacadeMaterial(17),
      createDarkDerelictFacadeMaterial(23),
    ];
    // Enable clean alpha crossfade on facade shells so windows & bricks smoothly emerge onto the growing 3D blocks!
    [...brightMats, ...midMats, ...derelictMats].forEach((m) => {
      m.transparent = true;
      m.opacity = 0;
    });

    const roofPristineMat = new THREE.MeshStandardMaterial({ color: 0x163826, roughness: 0.72, transparent: true, opacity: 0 });
    const roofDerelictMat = new THREE.MeshStandardMaterial({ color: 0x151b1a, roughness: 0.92, transparent: true, opacity: 0 });
    const ledStripMat = new THREE.MeshBasicMaterial({ color: 0x62df82, transparent: true, opacity: 0 });
    const brickRubbleMat = new THREE.MeshStandardMaterial({ color: 0x6b3828, roughness: 0.95, transparent: true, opacity: 0 });
    const popWindowWarmMat = new THREE.MeshBasicMaterial({ color: 0xd9923b });
    const popWindowCoolMat = new THREE.MeshBasicMaterial({ color: 0xe8b664 });
    const warmGlowTex = createSoftGlowTexture('rgba(242, 186, 102, 0.78)', 'rgba(210, 134, 48, 0.22)');
    const greenGlowTex = createSoftGlowTexture('rgba(110, 255, 145, 0.65)', 'rgba(60, 215, 105, 0.18)');
    const webMat = new THREE.LineBasicMaterial({ color: 0xd8e2db, transparent: true, opacity: 0 });
    const spiderMat = new THREE.MeshStandardMaterial({ color: 0x0f1211, roughness: 0.6 });

    // Shared materials for real 3D warm-lit Ground-Floor Cafés & Corporate Office showcase rooms!
    const roomBackMat = new THREE.MeshBasicMaterial({ color: 0x8b5622 });
    const roomSideMat = new THREE.MeshBasicMaterial({ color: 0x633b16 });
    const roomFloorMat = new THREE.MeshBasicMaterial({ color: 0x452810 });
    const roomCeilMat = new THREE.MeshBasicMaterial({ color: 0x2e1a0b });
    const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xffd77d });
    const woodDeskMat = new THREE.MeshBasicMaterial({ color: 0x3b210e });
    const personSilMat = new THREE.MeshBasicMaterial({ color: 0x18100a });
    const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0xf7d699 });
    const mullionMat = new THREE.MeshBasicMaterial({ color: 0x142018 });
    const glassFrontMat = new THREE.MeshBasicMaterial({
      color: 0xffd89c,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });

    // Helper: attach a real 3D glass-fronted warm Café or Premium Corporate Office showcase bay
    // directly onto the street-facing ground floor of well-maintained green buildings!
    const attachGroundFloorInterior = (parentGroup, bw, bd, sideSign, isCafe) => {
      const bay = new THREE.Group();
      const bayW = Math.min(6.2, bw - 0.8);
      const bayH = 3.05;
      const bayD = 1.05; // crisp 3D parallax showcase bay protruding cleanly onto the building frontage
      const faceZ = -sideSign * (bd / 2 + 0.05);
      bay.position.set(0, 0.18, faceZ - sideSign * (bayD / 2));
      bay.visible = false;

      // Warm espresso/amber interior room enclosure (back, floor, ceiling, left & right walls)
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(bayW, bayH), roomBackMat);
      backWall.position.set(0, bayH / 2, sideSign * (bayD / 2 - 0.02));
      if (sideSign === 1) backWall.rotation.y = Math.PI;
      bay.add(backWall);

      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(bayW, bayD), roomFloorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.set(0, 0.04, 0);
      bay.add(floorMesh);

      const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(bayW, bayD), roomCeilMat);
      ceilMesh.rotation.x = Math.PI / 2;
      ceilMesh.position.set(0, bayH - 0.04, 0);
      bay.add(ceilMesh);

      [-1, 1].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(bayD, bayH), roomSideMat);
        sw.position.set(sx * (bayW / 2 - 0.02), bayH / 2, 0);
        sw.rotation.y = sx === -1 ? Math.PI / 2 : -Math.PI / 2;
        bay.add(sw);
      });

      // Architectural dark bronze glass frame + vertical mullions + subtle tinted glass pane
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.14, 0.14, bayD + 0.08), mullionMat);
      topFrame.position.set(0, bayH, 0);
      bay.add(topFrame);

      const frontZ = -sideSign * (bayD / 2);
      [-bayW * 0.5, -bayW * 0.17, bayW * 0.17, bayW * 0.5].forEach((mx) => {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, bayH, 0.1), mullionMat);
        mullion.position.set(mx, bayH / 2, frontZ);
        bay.add(mullion);
      });

      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(bayW, bayH), glassFrontMat);
      glassPane.position.set(0, bayH / 2, frontZ - sideSign * 0.01);
      if (sideSign === 1) glassPane.rotation.y = Math.PI;
      bay.add(glassPane);

      // Helper to add a stylized seated silhouette person (head + torso)
      const addSeatedPerson = (px, py, pz) => {
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 7), personSilMat);
        head.position.set(px, py + 0.72, pz);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.22), personSilMat);
        torso.position.set(px, py + 0.34, pz);
        bay.add(head, torso);
      };

      if (isCafe) {
        // Warm cozy Café: hanging golden pendant lamps, wooden café tables, chairs & seated patrons!
        [-1.8, 0.0, 1.8].forEach((lx) => {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.65, 5), mullionMat);
          cord.position.set(lx, bayH - 0.35, 0);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), warmLampMat);
          bulb.position.set(lx, bayH - 0.72, 0);
          bay.add(cord, bulb);
        });

        // Espresso counter bar along back-right
        const barCounter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 0.34), woodDeskMat);
        barCounter.position.set(1.85, 0.48, sideSign * 0.24);
        bay.add(barCounter);

        // Two round café tables with chairs & seated people chatting over coffee!
        [-1.65, 0.15].forEach((tx, idx) => {
          const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 10), woodDeskMat);
          tTop.position.set(tx, 0.74, -sideSign * 0.04);
          const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.74, 6), mullionMat);
          tLeg.position.set(tx, 0.37, -sideSign * 0.04);
          bay.add(tTop, tLeg);

          // Chairs on left & right of each café table
          [-0.62, 0.62].forEach((cx) => {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), woodDeskMat);
            seat.position.set(tx + cx, 0.44, -sideSign * 0.04);
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.32), woodDeskMat);
            back.position.set(tx + cx + (cx < 0 ? -0.14 : 0.14), 0.66, -sideSign * 0.04);
            bay.add(seat, back);
          });

          // Seated patrons visible through the warm café glass!
          addSeatedPerson(tx - 0.56, 0.44, -sideSign * 0.04);
          if (idx === 0) addSeatedPerson(tx + 0.56, 0.44, -sideSign * 0.04);
        });
      } else {
        // Premium Corporate Office: warm recessed ceiling light strips, executive desks, chairs, monitors & professionals!
        [-1.65, 0.0, 1.65].forEach((lx) => {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.22), warmLampMat);
          strip.position.set(lx, bayH - 0.1, 0);
          bay.add(strip);
        });

        // Two sleek executive workstation / conference desks
        [-1.45, 1.35].forEach((dx, idx) => {
          const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.09, 0.58), woodDeskMat);
          deskTop.position.set(dx, 0.76, 0);
          const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.52), mullionMat);
          legL.position.set(dx - 0.88, 0.38, 0);
          const legR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.52), mullionMat);
          legR.position.set(dx + 0.88, 0.38, 0);
          bay.add(deskTop, legL, legR);

          // Glowing executive monitors on desk
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.05), mullionMat);
          mon.position.set(dx, 1.02, -sideSign * 0.05);
          const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.28), screenGlowMat);
          scr.position.set(dx, 1.02, -sideSign * 0.08);
          if (sideSign === 1) scr.rotation.y = Math.PI;
          bay.add(mon, scr);

          // Ergonomic high-back office chair & professional silhouette
          const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.08), personSilMat);
          chairBack.position.set(dx + (idx === 0 ? -0.58 : 0.58), 0.74, sideSign * 0.24);
          bay.add(chairBack);
          addSeatedPerson(dx + (idx === 0 ? -0.45 : 0.45), 0.46, sideSign * 0.14);
        });
      }

      parentGroup.add(bay);
      return bay;
    };

    // Unit cube pivot at bottom y = 0 so scaling upward grows smoothly from the plate floor!
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    unitBoxGeo.translate(0, 0.5, 0);

    // 5-level GitHub green materials for the 2D/3D plate bars
    const levelMats = LEVEL_COLORS_HEX.map((hex, lv) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: lv >= 3 ? hex : lv === 2 ? 0x00441c : 0x000000,
        emissiveIntensity: lv === 4 ? 0.42 : lv === 3 ? 0.22 : lv === 2 ? 0.12 : 0,
        roughness: lv === 0 ? 0.55 : 0.32,
        metalness: 0.14,
      })
    );

    // Compute exact 48 boulevard building performance records from all 53 real chronological GitHub weeks
    weekPerformance = [];
    const blockAnchorMap = new Map(); // maps cell key `${w}_${d}` -> building slot index!

    for (let b = 0; b < TOTAL_BLOCKS; b++) {
      const wStart = Math.floor((b * COLS) / TOTAL_BLOCKS);
      const wEnd = Math.min(COLS - 1, Math.floor(((b + 1) * COLS) / TOTAL_BLOCKS));
      // Aggregate true live GitHub data across this block's exact chronological week slice
      let leftMaxLv = 0, leftCommits = 0, leftBestW = wStart, leftBestD = 0;
      let rightMaxLv = 0, rightCommits = 0, rightBestW = wStart, rightBestD = 6;

      for (let w = wStart; w <= wEnd; w++) {
        const wk = data.weeks[w];
        for (let d = 0; d < 7; d++) {
          const c = wk.days[d];
          if (d <= 3) {
            leftCommits += c.count;
            if (c.level > leftMaxLv || (c.level === leftMaxLv && c.count > 0)) {
              leftMaxLv = c.level;
              leftBestW = w;
              leftBestD = Math.min(1, d);
            }
          }
          if (d >= 3) {
            rightCommits += c.count;
            if (c.level > rightMaxLv || (c.level === rightMaxLv && c.count > 0)) {
              rightMaxLv = c.level;
              rightBestW = w;
              rightBestD = Math.max(5, d);
            }
          }
        }
      }

      // Ensure week with overall max level in this slice lights up cleanly
      const sliceWeekIdx = Math.min(52, Math.round((wStart + wEnd) / 2));
      weekPerformance.push(
        { blockIdx: b, sideSign: -1, weekIndex: sliceWeekIdx, maxLevel: leftMaxLv, commits: leftCommits, anchorW: leftBestW, anchorD: 0 },
        { blockIdx: b, sideSign: 1, weekIndex: sliceWeekIdx, maxLevel: rightMaxLv, commits: rightCommits, anchorW: rightBestW, anchorD: 6 }
      );
      blockAnchorMap.set(`${leftBestW}_0`, b * 2);
      blockAnchorMap.set(`${rightBestW}_6`, b * 2 + 1);
    }

    // Guarantee every one of the 48 building slots is claimed by a unique outer cell (d=0 or d=6)
    const claimedCells = new Map();
    weekPerformance.forEach((lot, idx) => {
      let cw = lot.anchorW;
      const cd = lot.sideSign === -1 ? 0 : 6;
      while (claimedCells.has(`${cw}_${cd}`) && cw < COLS - 1) cw++;
      while (claimedCells.has(`${cw}_${cd}`) && cw > 0) cw--;
      claimedCells.set(`${cw}_${cd}`, idx);
    });

    const startPlateX = -((COLS - 1) * COL_STEP) / 2;
    const startPlateZ = -((ROWS - 1) * ROW_STEP) / 2;

    morphBuildings = [];
    interiorCells = [];
    allBarCellMeshes = [];
    crawlingSpiders = [];

    // Helper: tiny 3D corner cobweb + articulated crawling spider attached cleanly inside a derelict building group
    const attachSpiderToBuilding = (parentGroup, localFaceZ, localY, localX, sideSign, seedIdx) => {
      const webPts = [];
      const rMax = 1.1;
      const spokes = 7;
      for (let s = 0; s < spokes; s++) {
        const ang = (s / (spokes - 1)) * (Math.PI * 0.5);
        webPts.push(new THREE.Vector3(0, 0, 0));
        webPts.push(new THREE.Vector3(Math.cos(ang) * rMax, -Math.sin(ang) * rMax, 0));
      }
      for (let r = 0.28; r <= rMax; r += 0.28) {
        for (let s = 0; s < spokes - 1; s++) {
          const a0 = (s / (spokes - 1)) * (Math.PI * 0.5);
          const a1 = ((s + 1) / (spokes - 1)) * (Math.PI * 0.5);
          webPts.push(new THREE.Vector3(Math.cos(a0) * r, -Math.sin(a0) * r, 0));
          webPts.push(new THREE.Vector3(Math.cos(a1) * r, -Math.sin(a1) * r, 0));
        }
      }
      const webGeo = new THREE.BufferGeometry().setFromPoints(webPts);
      const webLines = new THREE.LineSegments(webGeo, webMat);
      webLines.position.set(localX, localY, localFaceZ - sideSign * 0.06);
      parentGroup.add(webLines);

      const spider = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), spiderMat);
      const abd = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), spiderMat);
      abd.position.x = -0.13;
      spider.add(body, abd);
      for (let leg = -1; leg <= 1; leg++) {
        const lm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.02), spiderMat);
        lm.position.set(leg * 0.06, 0, 0);
        lm.rotation.z = leg * 0.45;
        spider.add(lm);
      }
      spider.position.set(localX + 0.45, localY - 0.48, localFaceZ - sideSign * 0.09);
      parentGroup.add(spider);
      crawlingSpiders.push({
        mesh: spider,
        baseX: spider.position.x,
        baseY: spider.position.y,
        amp: 0.2 + (seedIdx % 3) * 0.08,
        speed: 1.2 + (seedIdx % 4) * 0.32,
        phase: seedIdx * 1.6,
      });
    };

    // Build all 371 exact GitHub cells on the unified plate (+25% taller rows!)
    for (let w = 0; w < COLS; w++) {
      for (let d = 0; d < ROWS; d++) {
        const cell = data.weeks[w].days[d];
        const lv = cell.level;
        const plateX = startPlateX + w * COL_STEP;
        const plateZ = startPlateZ + d * ROW_STEP;
        const barH = LEVEL_HEIGHTS_3D[lv] + (lv > 0 ? Math.min(0.95, Math.log1p(cell.count) * 0.34) : 0);

        const barMesh = new THREE.Mesh(unitBoxGeo, levelMats[lv]);
        barMesh.position.set(plateX, 0.01, plateZ);
        barMesh.scale.set(CELL_W, 0.06, CELL_D);
        barMesh.userData = {
          date: cell.date,
          count: cell.count,
          level: lv,
          week: w,
          day: d,
          plateX,
          plateZ,
          barH,
          stagger: (w / COLS) * 0.42 + (d / ROWS) * 0.1,
        };
        scene.add(barMesh);
        allBarCellMeshes.push(barMesh);

        const slotIdx = claimedCells.get(`${w}_${d}`);
        if (slotIdx !== undefined) {
          // THIS EXACT 3D PLATE CELL MORPHS IN-PLACE INTO A REAL ARCHITECTURAL CITY BUILDING!
          const lot = weekPerformance[slotIdx];
          const bIdx = lot.blockIdx;
          const sideSign = lot.sideSign; // -1 = left side (-Z), +1 = right side (+Z)
          const lotLv = lot.maxLevel;
          const isBright = lotLv >= 2 || lot.commits >= 3;
          const isMid = !isBright && (lotLv >= 1 || lot.commits >= 1);
          const isDarkDerelict = !isBright && !isMid;

          const cityX = AVENUE_START_X + bIdx * BLOCK_SPACING;
          const bw = 7.4; // along street X
          const bd = 6.2 + ((bIdx * 5 + (sideSign > 0 ? 2 : 0)) % 3) * 0.5; // building depth along Z
          const bh = isBright
            ? 16.0 + Math.min(9.5, lot.commits * 0.72)
            : isMid
              ? 11.4 + (bIdx % 3) * 1.6
              : 8.0 + (bIdx % 3) * 1.2;
          const cityZ = sideSign * (ROAD_W / 2 + SIDEWALK_W + bd / 2 - 0.35);

          // Architectural facade shell + pop-in 3D glowing windows attached to a companion group
          // that tracks the exact same morphing position & scale as barMesh!
          const archGroup = new THREE.Group();
          archGroup.position.set(plateX, 0.28, plateZ);
          archGroup.visible = false;
          scene.add(archGroup);

          const matPool = isBright ? brightMats : isMid ? midMats : derelictMats;
          const facadeMat = matPool[(bIdx + (sideSign > 0 ? 1 : 0)) % matPool.length];
          const roofMat = isBright ? roofPristineMat : roofDerelictMat;

          const shellMesh = new THREE.Mesh(
            new THREE.BoxGeometry(bw + 0.08, bh + 0.06, bd + 0.08),
            [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat]
          );
          shellMesh.position.y = bh / 2;
          archGroup.add(shellMesh);

          // Individual 3D Pop-In Windows on the street-facing wall (visibly pop out during plate->city morph!)
          const popWindows = [];
          const streetFaceLocalZ = -sideSign * (bd / 2 + 0.07);
          if (isBright || isMid) {
            const winRows = isBright ? 4 : 3;
            const winCols = 4;
            for (let wr = 0; wr < winRows; wr++) {
              for (let wc = 0; wc < winCols; wc++) {
                // Skip a few organically so windows look lived-in
                if ((bIdx + wr * 3 + wc * 5) % 7 === 0) continue;
                const wMesh = new THREE.Mesh(
                  new THREE.PlaneGeometry(1.15, 1.45),
                  (wr + wc + bIdx) % 4 === 0 ? popWindowCoolMat : popWindowWarmMat
                );
                const wx = -bw * 0.36 + (wc / (winCols - 1)) * (bw * 0.72);
                const wy = 4.4 + wr * ((bh - 5.4) / Math.max(1, winRows));
                wMesh.position.set(wx, wy, streetFaceLocalZ);
                if (sideSign === 1) wMesh.rotation.y = Math.PI;
                wMesh.scale.set(0.001, 0.001, 1);
                wMesh.userData = { popDelay: (wr / winRows) * 0.35 + (wc / winCols) * 0.18 + (bIdx / TOTAL_BLOCKS) * 0.14 };
                archGroup.add(wMesh);
                popWindows.push(wMesh);
              }
            }
          }

          // Real 3D Glass-Fronted Café or Corporate Office showcase bay on well-maintained buildings!
          let interiorBay = null;
          if (isBright || isMid) {
            const isCafe = (bIdx + (sideSign > 0 ? 1 : 0)) % 2 === 0;
            interiorBay = attachGroundFloorInterior(archGroup, bw, bd, sideSign, isCafe);
          }

          // Bright-green high-performance decorations: glowing LED trims + gentle warm-brown road reflection spill!
          const extraDecors = [];
          if (isBright) {
            const topLed = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.22, 0.16), ledStripMat);
            topLed.position.set(0, bh + 0.1, streetFaceLocalZ);
            archGroup.add(topLed);

            const midLed = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, 0.14, 0.14), ledStripMat);
            midLed.position.set(0, 3.6, streetFaceLocalZ);
            archGroup.add(midLed);

            // Subtle warm amber spill on wet asphalt (restrained so interior warmth stays focal inside glass!)
            const shopRef = new THREE.Mesh(
              new THREE.PlaneGeometry(5.6, 3.6),
              new THREE.MeshBasicMaterial({
                map: warmGlowTex,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              })
            );
            shopRef.rotation.x = -Math.PI / 2;
            shopRef.position.set(cityX, 0.026, sideSign * (ROAD_W * 0.36));
            scene.add(shopRef);
            extraDecors.push({ mesh: shopRef, targetOpacity: 0.22 });

            const gRef = new THREE.Mesh(
              new THREE.PlaneGeometry(4.8, 2.8),
              new THREE.MeshBasicMaterial({
                map: greenGlowTex,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              })
            );
            gRef.rotation.x = -Math.PI / 2;
            gRef.position.set(cityX, 0.028, sideSign * (ROAD_W * 0.43));
            scene.add(gRef);
            extraDecors.push({ mesh: gRef, targetOpacity: 0.14 });
          } else if (isDarkDerelict) {
            // Broken brick parapet damage + 3D spider webs & crawling spiders!
            const rubble = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.45), brickRubbleMat);
            rubble.position.set(-1.6, bh + 0.32, streetFaceLocalZ + sideSign * 0.22);
            archGroup.add(rubble);

            if ((bIdx + (sideSign > 0 ? 1 : 0)) % 3 === 0) {
              attachSpiderToBuilding(archGroup, streetFaceLocalZ, 3.2, -1.5, sideSign, slotIdx);
            }
            if ((bIdx + (sideSign > 0 ? 1 : 0)) % 4 === 1) {
              attachSpiderToBuilding(archGroup, streetFaceLocalZ, 5.4, 1.3, sideSign, slotIdx + 31);
            }
          }

          morphBuildings.push({
            slotIdx,
            bIdx,
            sideSign,
            isBright,
            isMid,
            isDarkDerelict,
            barMesh,
            archGroup,
            interiorBay,
            popWindows,
            extraDecors,
            plateX,
            plateZ,
            barH,
            cityX,
            cityZ,
            bw,
            bh,
            bd,
            morphDelay: (bIdx / TOTAL_BLOCKS) * 0.22,
          });
        } else {
          // Interior / non-flanking plate cells: glide smoothly outward into the nearest side building as road opens!
          const sideSign = d <= 3 ? -1 : 1;
          const nearBlock = clamp(Math.floor((w / COLS) * TOTAL_BLOCKS), 0, TOTAL_BLOCKS - 1);
          const targetX = AVENUE_START_X + nearBlock * BLOCK_SPACING;
          const targetZ = sideSign * (ROAD_W / 2 + SIDEWALK_W + 2.5);
          interiorCells.push({
            barMesh,
            plateX,
            plateZ,
            barH,
            targetX,
            targetZ,
            isCenterRoadRow: d >= 2 && d <= 4,
          });
        }
      }
    }

    // Store shared building material references for smooth opacity crossfade in timeline
    scene.userData.buildingFadeMats = [
      ...brightMats,
      ...midMats,
      ...derelictMats,
      roofPristineMat,
      roofDerelictMat,
      ledStripMat,
      brickRubbleMat,
      webMat,
    ];
    scene.userData.webMat = webMat;
  }

  /* ------------------------------------------------------------------------
     3B. DRAWABLE WET ASPHALT AVENUE, SIDEWALKS, CROSSWALKS & PARKING BAY (+X)
         Uses Three.js localClippingPlane so the entire road literally DRAWS OUT
         smoothly along the center of the plate with ZERO stretched textures!
     ------------------------------------------------------------------------ */
  function buildDrawableRoadAndParking() {
    roadSurfaceGroup = new THREE.Group();
    roadSurfaceGroup.visible = false;
    scene.add(roadSurfaceGroup);

    const ROAD_LEN = 236;
    const roadCenterX = -18 + ROAD_LEN / 2; // spans X = -18 to X = +218

    const asphaltMat = createWetAsphaltMaterial(18);
    asphaltMat.clippingPlanes = [roadClipPlane];
    // Rotate road plane so lanes & yellow centerlines run along +X!
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_LEN), asphaltMat);
    roadMesh.rotation.order = 'YXZ';
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.rotation.z = -Math.PI / 2;
    roadMesh.position.set(roadCenterX, 0.008, 0);
    roadSurfaceGroup.add(roadMesh);

    // Raised concrete sidewalks flanking both sides of the straight avenue
    const sidewalkMat = createSidewalkMaterial(28);
    sidewalkMat.clippingPlanes = [roadClipPlane];
    const swGeo = new THREE.BoxGeometry(ROAD_LEN, 0.28, SIDEWALK_W);
    [-1, 1].forEach((sideSign) => {
      const sw = new THREE.Mesh(swGeo, sidewalkMat);
      sw.position.set(roadCenterX, 0.14, sideSign * (ROAD_W / 2 + SIDEWALK_W / 2));
      roadSurfaceGroup.add(sw);
    });

    // Crisp zebra crosswalks along +X
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xe8e9ee,
      roughness: 0.36,
      metalness: 0.14,
      clippingPlanes: [roadClipPlane],
    });
    const crosswalkXs = [18, 72, 126, 170];
    crosswalkXs.forEach((cx) => {
      for (let z = -ROAD_W * 0.42; z <= ROAD_W * 0.42; z += 1.35) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.68), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(cx, 0.018, z);
        roadSurfaceGroup.add(stripe);
      }
    });

    // PARKING BAY at the far +X end of the avenue (X = 195.8)
    parkingGroup = new THREE.Group();
    const parkWallMat = createParkingWallMaterial();
    parkWallMat.clippingPlanes = [roadClipPlane];

    // Wall spans across Z (width = ROAD_W + SIDEWALK_W*2), facing -X toward the approaching car!
    const parkWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 10.5, ROAD_W + SIDEWALK_W * 2),
      parkWallMat
    );
    parkWall.position.set(PARK_WALL_X, 5.25, 0);
    // Rotate +90° around Y so the front textured face (+Z of BoxGeometry) faces -X cleanly!
    const parkWallPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_W + SIDEWALK_W * 2, 10.5),
      parkWallMat
    );
    parkWallPlane.rotation.y = -Math.PI / 2;
    parkWallPlane.position.set(PARK_WALL_X - 0.72, 5.25, 0);

    const wallBackMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.85, clippingPlanes: [roadClipPlane] });
    const parkWallSolid = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 10.5, ROAD_W + SIDEWALK_W * 2),
      wallBackMat
    );
    parkWallSolid.position.set(PARK_WALL_X, 5.25, 0);
    parkingGroup.add(parkWallSolid, parkWallPlane);

    // Warm overhead architectural floodlight illuminating the PARKING sign
    const parkLight = new THREE.PointLight(0xffe1a0, 20, 26, 1.6);
    parkLight.position.set(PARK_WALL_X - 4.4, 7.4, 1.8);
    parkingGroup.add(parkLight);

    // Painted yellow rectangular PARKING BOX on the wet asphalt around (CAR_PARK_X, +2.6)
    const boxLineMat = new THREE.MeshBasicMaterial({ color: 0xf4dc26, clippingPlanes: [roadClipPlane] });
    const boxCenterX = CAR_PARK_X;
    const boxCenterZ = 2.6;
    const boxL = 6.2; // along X
    const boxW = 3.4; // along Z
    const lineT = 0.16;

    const frontBar = new THREE.Mesh(new THREE.PlaneGeometry(lineT, boxW), boxLineMat);
    frontBar.rotation.x = -Math.PI / 2;
    frontBar.position.set(boxCenterX + boxL / 2, 0.032, boxCenterZ);

    const backBar = new THREE.Mesh(new THREE.PlaneGeometry(lineT, boxW), boxLineMat);
    backBar.rotation.x = -Math.PI / 2;
    backBar.position.set(boxCenterX - boxL / 2, 0.032, boxCenterZ);

    const leftBar = new THREE.Mesh(new THREE.PlaneGeometry(boxL, lineT), boxLineMat);
    leftBar.rotation.x = -Math.PI / 2;
    leftBar.position.set(boxCenterX, 0.032, boxCenterZ - boxW / 2);

    const rightBar = new THREE.Mesh(new THREE.PlaneGeometry(boxL, lineT), boxLineMat);
    rightBar.rotation.x = -Math.PI / 2;
    rightBar.position.set(boxCenterX, 0.032, boxCenterZ + boxW / 2);

    const wheelStop = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xe8c526, roughness: 0.6, clippingPlanes: [roadClipPlane] })
    );
    wheelStop.position.set(boxCenterX + boxL / 2 - 0.65, 0.09, boxCenterZ);

    parkingGroup.add(frontBar, backBar, leftBar, rightBar, wheelStop);
    roadSurfaceGroup.add(parkingGroup);
  }

  /* ------------------------------------------------------------------------
     3C. RISING STREETLAMPS WITH GOLDEN STARBURST FLARES (REF IMAGE 3!)
         Extra-bright golden lamps near bright-green buildings; broken/shuttering
         lamps near dark-green derelict buildings!
     ------------------------------------------------------------------------ */
  function buildRisingStreetlamps() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.4, metalness: 0.72 });
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.4, 8);
    poleGeo.translate(0, 3.2, 0); // pivot at ground base so scale.y rises organically from ground!
    const armGeo = new THREE.BoxGeometry(0.08, 0.08, 2.4);
    const headGeo = new THREE.BoxGeometry(0.28, 0.14, 0.56);

    const starburstTex = createStarburstFlareTexture();
    const warmRefTex = createSoftGlowTexture('rgba(255, 212, 134, 0.95)', 'rgba(255, 168, 72, 0.36)');

    lampItems = [];

    for (let b = 0; b < TOTAL_BLOCKS; b += 2) {
      const lampX = AVENUE_START_X + b * BLOCK_SPACING + 1.8;

      [-1, 1].forEach((sideSign, sIdx) => {
        const lot = weekPerformance[b * 2 + sIdx];
        const isBright = lot.maxLevel >= 2 || lot.commits >= 3;
        const isMid = !isBright && (lot.maxLevel >= 1 || lot.commits >= 1);

        // Bright-green buildings get EXTRA-BRIGHT golden lamps; derelict get broken or shuttering!
        const status = isBright ? 'bright' : isMid ? 'working' : (b % 4 === 0 ? 'broken' : 'shuttering');

        const lampZ = sideSign * (ROAD_W / 2 + 0.55);
        const bulbZ = lampZ - sideSign * 2.15;

        const lampGroup = new THREE.Group();
        lampGroup.position.set(lampX, 0.25, lampZ);
        lampGroup.scale.set(1, 0.001, 1);
        lampGroup.visible = false;
        scene.add(lampGroup);

        const pole = new THREE.Mesh(poleGeo, poleMat);
        lampGroup.add(pole);

        const arm = new THREE.Mesh(armGeo, poleMat);
        arm.position.set(0, 6.32, -sideSign * 1.15);
        lampGroup.add(arm);

        const head = new THREE.Mesh(headGeo, poleMat);
        head.position.set(0, 6.26, -sideSign * 2.15);
        lampGroup.add(head);

        const bulbMat = new THREE.MeshBasicMaterial({
          color: status === 'broken' ? 0x1d2026 : status === 'bright' ? 0xfff5d6 : 0xffdf9e,
        });
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.44), bulbMat);
        bulb.position.set(0, 6.18, -sideSign * 2.15);
        lampGroup.add(bulb);

        let flareSprite = null;
        let refMesh = null;
        if (status !== 'broken') {
          const flareMat = new THREE.SpriteMaterial({
            map: starburstTex,
            color: status === 'bright' ? 0xffe4ad : 0xffcf80,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          flareSprite = new THREE.Sprite(flareMat);
          flareSprite.position.set(lampX, 6.32, bulbZ);
          const fScale = status === 'bright' ? 6.6 : status === 'working' ? 4.8 : 3.2;
          flareSprite.scale.set(fScale, fScale, 1);
          flareSprite.visible = false;
          scene.add(flareSprite);

          const refMat = new THREE.MeshBasicMaterial({
            map: warmRefTex,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          refMesh = new THREE.Mesh(new THREE.PlaneGeometry(status === 'bright' ? 8.2 : 5.8, status === 'bright' ? 4.6 : 3.6), refMat);
          refMesh.rotation.x = -Math.PI / 2;
          refMesh.position.set(lampX, 0.024, bulbZ);
          refMesh.visible = false;
          scene.add(refMesh);
        }

        lampItems.push({
          lampGroup,
          x: lampX,
          y: 6.1,
          z: bulbZ,
          status,
          bulbMat,
          flareSprite,
          refMesh,
          riseDelay: (b / TOTAL_BLOCKS) * 0.42,
          flickerPhase: b * 2.1 + sIdx * 1.3,
        });
      });
    }

    // 6 recycled dynamic warm golden PointLights leapfrogging to the 6 closest lit lamps around the car
    activeLampLights = [];
    for (let k = 0; k < 6; k++) {
      const pl = new THREE.PointLight(0xffcb78, 0, 26, 1.55);
      pl.position.set(0, -100, 0);
      scene.add(pl);
      activeLampLights.push(pl);
    }
  }

  /* ------------------------------------------------------------------------
     3D. SINGLE LOW-POLY BOXY RED CAR (FACES +X DOWN THE AVENUE!)
         Built facing local -Z and rotated Y = -PI/2 so front = +X, rear = -X!
     ------------------------------------------------------------------------ */
  function buildLowPolyRedCar() {
    redCarGroup = new THREE.Group();
    redCarGroup.rotation.y = -Math.PI / 2; // Local -Z (front) -> World +X!
    redCarGroup.position.set(CAR_START_X - 8, 0, 2.6);
    redCarGroup.visible = false;
    scene.add(redCarGroup);

    const carPaintMat = new THREE.MeshStandardMaterial({
      color: 0xf02e1e,
      emissive: 0x450703,
      emissiveIntensity: 0.55,
      roughness: 0.34,
      metalness: 0.25,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.65, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d141c, roughness: 0.1, metalness: 0.82 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd4, roughness: 0.3, metalness: 0.85 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2c1a });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.62, 4.35), carPaintMat);
    chassis.position.set(0, 0.58, 0);
    redCarGroup.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 2.25), carPaintMat);
    cabin.position.set(0, 1.14, 0.16);
    redCarGroup.add(cabin);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.44, 0.08), glassMat);
    frontGlass.position.set(0, 1.11, -0.98);
    frontGlass.rotation.x = 0.28;
    redCarGroup.add(frontGlass);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.42, 0.08), glassMat);
    rearGlass.position.set(0, 1.12, 1.29);
    rearGlass.rotation.x = -0.24;
    redCarGroup.add(rearGlass);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.38, 1.92), glassMat);
    sideGlass.position.set(0, 1.13, 0.16);
    redCarGroup.add(sideGlass);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 0.22), darkTrimMat);
    frontBumper.position.set(0, 0.34, -2.18);
    redCarGroup.add(frontBumper);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 0.22), darkTrimMat);
    rearBumper.position.set(0, 0.34, 2.18);
    redCarGroup.add(rearBumper);

    [-1, 1].forEach((s) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), carPaintMat);
      mirror.position.set(s * 1.04, 0.94, -0.72);
      redCarGroup.add(mirror);
    });

    carWheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
    hubGeo.rotateZ(Math.PI / 2);

    [
      [-0.98, 0.35, -1.32],
      [0.98, 0.35, -1.32],
      [-0.98, 0.35, 1.32],
      [0.98, 0.35, 1.32],
    ].forEach(([wx, wy, wz]) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wx, wy, wz);
      wGroup.add(new THREE.Mesh(wheelGeo, wheelMat), new THREE.Mesh(hubGeo, rimMat));
      redCarGroup.add(wGroup);
      carWheels.push(wGroup);
    });

    [-0.68, 0.68].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), headlightMat);
      hl.position.set(hx, 0.62, -2.18);
      redCarGroup.add(hl);
    });

    [-0.68, 0.68].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.08), taillightMat);
      tl.position.set(tx, 0.64, 2.18);
      redCarGroup.add(tl);
    });

    // Burnt-bronze metallic exhaust pipe at rear-right under bumper (matching Ref Image 4!)
    const exhaustOuterMat = new THREE.MeshStandardMaterial({
      color: 0x998060,
      roughness: 0.28,
      metalness: 0.92,
    });
    const exhaustInnerMat = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.95 });

    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.44, 18, 1, true), exhaustOuterMat);
    exhaustPipe.rotation.x = Math.PI / 2;
    exhaustPipe.position.set(0.62, 0.24, 2.34);
    redCarGroup.add(exhaustPipe);

    const exhaustRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.017, 10, 22), exhaustOuterMat);
    exhaustRim.position.set(0.62, 0.24, 2.55);
    redCarGroup.add(exhaustRim);

    const exhaustHole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), exhaustInnerMat);
    exhaustHole.position.set(0.62, 0.24, 2.53);
    redCarGroup.add(exhaustHole);

    exhaustWorldMarker = new THREE.Object3D();
    exhaustWorldMarker.position.set(0.62, 0.24, 2.6);
    redCarGroup.add(exhaustWorldMarker);

    // Subtle dedicated exhaust rim light (positioned strictly below bumper to avoid trunk specular hotspot!)
    const exhaustKeyLight = new THREE.PointLight(0xffe0b2, 0, 2.4, 2.0);
    exhaustKeyLight.position.set(0.95, 0.18, 2.85);
    redCarGroup.add(exhaustKeyLight);
    redCarGroup.userData.exhaustKeyLight = exhaustKeyLight;

    // DOMINANT CAR HEADLIGHTS projecting FORWARD along local -Z (= World +X!)
    headLightL = new THREE.SpotLight(0xf6faff, 175, 82, Math.PI * 0.25, 0.58, 1.25);
    headLightL.position.set(-0.68, 0.68, -2.24);
    const hlTargetL = new THREE.Object3D();
    hlTargetL.position.set(-1.3, 0, -28);
    redCarGroup.add(headLightL, hlTargetL);
    headLightL.target = hlTargetL;

    headLightR = new THREE.SpotLight(0xf6faff, 175, 82, Math.PI * 0.25, 0.58, 1.25);
    headLightR.position.set(0.68, 0.68, -2.24);
    const hlTargetR = new THREE.Object3D();
    hlTargetR.position.set(1.3, 0, -28);
    redCarGroup.add(headLightR, hlTargetR);
    headLightR.target = hlTargetR;

    // Soft feathered forward headlight cones
    const beamGeo = new THREE.ConeGeometry(2.8, 18, 20, 1, true);
    beamGeo.translate(0, -9, 0);
    beamGeo.rotateX(Math.PI / 2); // points forward toward local -Z (= World +X)!
    headLightBeams = [];
    [-0.68, 0.68].forEach((hx) => {
      const bm = new THREE.MeshBasicMaterial({
        color: 0xf0f7ff,
        transparent: true,
        opacity: 0.072,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cone = new THREE.Mesh(beamGeo, bm);
      cone.position.set(hx, 0.62, -2.22);
      redCarGroup.add(cone);
      headLightBeams.push(bm);
    });

    // Bright wet-asphalt double reflections ahead of headlights & behind red taillights
    const whiteRefTex = createSoftGlowTexture('rgba(255, 255, 255, 0.98)', 'rgba(210, 232, 255, 0.42)');
    const redRefTex = createSoftGlowTexture('rgba(255, 52, 34, 0.95)', 'rgba(220, 28, 20, 0.34)');

    headLightRefs = [];
    const hlRefMat = new THREE.MeshBasicMaterial({
      map: whiteRefTex,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hlRef = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 22.0), hlRefMat);
    hlRef.rotation.x = -Math.PI / 2;
    hlRef.position.set(0, 0.034, -12.8);
    redCarGroup.add(hlRef);
    headLightRefs.push({ mat: hlRefMat, base: 0.84 });

    [-0.78, 0.78].forEach((hx) => {
      const sMat = new THREE.MeshBasicMaterial({
        map: whiteRefTex,
        transparent: true,
        opacity: 0.64,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 11.5), sMat);
      streak.rotation.x = -Math.PI / 2;
      streak.position.set(hx, 0.036, -7.8);
      redCarGroup.add(streak);
      headLightRefs.push({ mat: sMat, base: 0.64 });
    });

    const tlRefMat = new THREE.MeshBasicMaterial({
      map: redRefTex,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tlRef = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 6.2), tlRefMat);
    tlRef.rotation.x = -Math.PI / 2;
    tlRef.position.set(0, 0.032, 4.6);
    redCarGroup.add(tlRef);
    headLightRefs.push({ mat: tlRefMat, base: 0.7 });

    // Subtle 3D driving exhaust puffs (drifting backward along -X behind car)
    const puffTex = createSoftGlowTexture('rgba(222, 228, 234, 0.55)', 'rgba(155, 164, 174, 0.2)');
    drivingSmokePuffs = [];
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false })
      );
      scene.add(sp);
      drivingSmokePuffs.push({
        sprite: sp,
        age: i / 16,
        vx: -(0.9 + Math.random() * 0.6),
        vy: 0.24 + Math.random() * 0.25,
        vz: (Math.random() - 0.5) * 0.22,
      });
    }
  }

  /* ========================================================================
     4. GTA-STYLE CIRCULAR MINIMAP (TOP-LEFT BELOW "Yathaarth Jaju.")
     ======================================================================== */
  function renderMinimap(driveT, carX) {
    if (!minimapCtx || !minimapCanvas) return;
    const ctx = minimapCtx;
    const S = minimapCanvas.width; // 276
    const R = S / 2;

    ctx.save();
    ctx.clearRect(0, 0, S, S);

    // Clip to circular radar dish
    ctx.beginPath();
    ctx.arc(R, R, R - 2, 0, Math.PI * 2);
    ctx.clip();

    // Rich GTA-style green park / urban terrain backdrop
    ctx.fillStyle = '#2d4724';
    ctx.fillRect(0, 0, S, S);

    // Subtle secondary urban block grid scrolling smoothly downward as the car moves forward (+X)!
    const pxPerUnit = 3.2; // scale of world units on radar
    const playerScreenY = R + 28; // car marker slightly below center so you see far ahead!

    // Helper: world X -> radar Y (ahead is UP!)
    const wxToY = (wx) => playerScreenY - (wx - carX) * pxPerUnit;

    // Cross-streets & dark city side alleys
    ctx.fillStyle = '#181c1f';
    [18, 72, 126, 170].forEach((cx) => {
      const sy = wxToY(cx);
      ctx.fillRect(0, sy - 7, S, 14);
    });

    // Side concrete district strips
    ctx.fillStyle = '#535a56';
    ctx.fillRect(R - 72, 0, 44, S);
    ctx.fillRect(R + 28, 0, 44, S);

    // Real data-accurate GitHub buildings on Left & Right of the boulevard!
    for (let i = 0; i < weekPerformance.length; i++) {
      const lot = weekPerformance[i];
      const bx = AVENUE_START_X + lot.blockIdx * BLOCK_SPACING;
      const sy = wxToY(bx);
      if (sy < -30 || sy > S + 30) continue;

      const isBright = lot.maxLevel >= 2 || lot.commits >= 3;
      const isMid = !isBright && (lot.maxLevel >= 1 || lot.commits >= 1);
      ctx.fillStyle = isBright ? '#39d353' : isMid ? '#1f8a3d' : '#1b2b1e';
      const rectX = lot.sideSign === -1 ? R - 62 : R + 32;
      ctx.fillRect(rectX, sy - 10, 30, 20);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rectX, sy - 10, 30, 20);
    }

    // Main straight asphalt boulevard
    ctx.fillStyle = '#111418';
    ctx.fillRect(R - 26, 0, 52, S);

    // Yellow GPS active route ribbon ahead of the car up to the PARKING bay!
    const parkY = wxToY(CAR_PARK_X);
    ctx.strokeStyle = '#f2dc1b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(R + 8, playerScreenY);
    ctx.lineTo(R + 8, Math.max(-10, parkY));
    ctx.stroke();

    // Destination Parking box icon on radar
    if (parkY > -20 && parkY < S + 20) {
      ctx.fillStyle = '#f2dc1b';
      ctx.fillRect(R - 14, parkY - 8, 28, 16);
      ctx.fillStyle = '#111418';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', R, parkY + 0.5);
    }

    // Iconic white teardrop player vehicle blip (matching Ref Image 4!)
    ctx.save();
    ctx.translate(R + 8, playerScreenY);
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.bezierCurveTo(11, -3, 12, 11, 0, 12);
    ctx.bezierCurveTo(-12, 11, -11, -3, 0, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tiny crimson center dot representing the Red Car
    ctx.fillStyle = '#e62e1e';
    ctx.beginPath();
    ctx.arc(0, 1, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner circular vignette ring
    const vig = ctx.createRadialGradient(R, R, R * 0.72, R, R, R);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, S, S);

    ctx.restore();
  }

  /* ========================================================================
     5. LIVE AUTOMOTIVE SPEEDOMETER (BOTTOM-RIGHT DURING DRIVING!)
     ======================================================================== */
  function renderSpeedometer(kmh, gear) {
    if (!speedoCtx || !speedoCanvas) return;
    const ctx = speedoCtx;
    const S = speedoCanvas.width; // 300
    const cx = S / 2;
    const cy = S / 2;
    const r = S * 0.43;

    ctx.save();
    ctx.clearRect(0, 0, S, S);

    // Sleek dark glass gauge housing
    const bg = ctx.createRadialGradient(cx, cy - 16, 12, cx, cy, r + 14);
    bg.addColorStop(0, 'rgba(18, 28, 38, 0.92)');
    bg.addColorStop(0.85, 'rgba(8, 14, 20, 0.94)');
    bg.addColorStop(1, 'rgba(4, 8, 12, 0.98)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();

    // Subtle metallic outer rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.stroke();

    const startAng = Math.PI * 0.75; // 135 deg
    const endAng = Math.PI * 2.25;   // 405 deg (270 deg sweep)
    const maxKmh = 140;
    const frac = clamp(kmh / maxKmh, 0, 1);

    // Base dial arc track
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, startAng, endAng);
    ctx.stroke();

    // Active glowing speed arc (green -> ochre -> crimson!)
    if (frac > 0.005) {
      const arcGrad = ctx.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
      arcGrad.addColorStop(0, '#39d353');
      arcGrad.addColorStop(0.62, '#f2dc1b');
      arcGrad.addColorStop(1, '#ff3b28');
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r - 12, startAng, startAng + (endAng - startAng) * frac);
      ctx.stroke();
    }

    // Crisp major & minor radial tick marks + speed numerals
    const majorCount = 7; // 0, 20, 40, 60, 80, 100, 120, 140
    for (let i = 0; i <= majorCount * 2; i++) {
      const t = i / (majorCount * 2);
      const ang = startAng + (endAng - startAng) * t;
      const isMajor = i % 2 === 0;
      const rOuter = r - 23;
      const rInner = isMajor ? r - 37 : r - 30;
      ctx.strokeStyle = isMajor
        ? t > 0.78 ? '#ff5240' : 'rgba(235, 244, 252, 0.85)'
        : 'rgba(235, 244, 252, 0.35)';
      ctx.lineWidth = isMajor ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.stroke();

      if (isMajor) {
        const val = Math.round(t * maxKmh);
        const rTxt = r - 52;
        ctx.fillStyle = t > 0.78 ? '#ff7262' : 'rgba(210, 224, 236, 0.78)';
        ctx.font = '600 13px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
      }
    }

    // Sweeping illuminated red needle
    const needleAng = startAng + (endAng - startAng) * frac;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAng);
    ctx.shadowColor = 'rgba(255, 58, 40, 0.7)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#ff3b28';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(r - 28, 0);
    ctx.stroke();
    ctx.restore();

    // Center hub cap
    ctx.fillStyle = '#182028';
    ctx.strokeStyle = '#ff3b28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Digital KM/H readout + Gear indicator in lower aperture
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.round(kmh)).padStart(2, '0'), cx, cy + 44);

    ctx.fillStyle = '#7ec99b';
    ctx.font = '700 11px JetBrains Mono, monospace';
    ctx.fillText('KM/H', cx, cy + 68);

    // Gear pill (D / R / P)
    ctx.fillStyle = gear === 'P' ? '#f2dc1b' : gear === 'R' ? '#ff5240' : '#39d353';
    ctx.font = '800 13px JetBrains Mono, monospace';
    ctx.fillText(gear, cx, cy - 26);

    ctx.restore();
  }

  /* ========================================================================
     6. VELVETY ORGANIC SWIRLING SILVERY-WHITE EXHAUST SMOKE VFX (REF IMAGE 4!)
     ======================================================================== */
  function initVortexSmokeSprite() {
    const s = 220;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    ctx.filter = 'blur(9px)';

    const lobes = [
      { x: 110, y: 110, r: 86, c0: 'rgba(240, 244, 248, 0.30)', c1: 'rgba(198, 206, 214, 0.16)' },
      { x: 82,  y: 94,  r: 68, c0: 'rgba(248, 250, 252, 0.28)', c1: 'rgba(184, 192, 200, 0.14)' },
      { x: 136, y: 122, r: 64, c0: 'rgba(232, 238, 244, 0.26)', c1: 'rgba(166, 174, 184, 0.12)' },
      { x: 96,  y: 138, r: 58, c0: 'rgba(220, 226, 232, 0.24)', c1: 'rgba(150, 158, 168, 0.10)' },
      { x: 126, y: 80,  r: 52, c0: 'rgba(246, 249, 252, 0.25)', c1: 'rgba(176, 184, 192, 0.12)' },
      { x: 70,  y: 124, r: 46, c0: 'rgba(212, 220, 228, 0.20)', c1: 'rgba(136, 144, 154, 0.08)' },
    ];
    lobes.forEach((lb) => {
      const g = ctx.createRadialGradient(lb.x, lb.y, 4, lb.x, lb.y, lb.r);
      g.addColorStop(0, lb.c0);
      g.addColorStop(0.48, lb.c1);
      g.addColorStop(1, 'rgba(110, 118, 128, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = 'rgba(250, 252, 255, 0.18)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(64, 132);
    ctx.bezierCurveTo(84, 82, 124, 92, 152, 128);
    ctx.stroke();

    ctx.filter = 'none';
    smokeSpriteCanvas = c;

    vortexParticles.length = 0;
    for (let i = 0; i < 95; i++) {
      vortexParticles.push({
        phase: Math.random(),
        angle: (Math.random() - 0.5) * Math.PI * 1.9,
        spreadX: (Math.random() - 0.5) * 1.45,
        spreadY: (Math.random() - 0.5) * 1.3,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 1.1),
        scale: 0.85 + Math.random() * 1.4,
        curlFreq: 1.4 + Math.random() * 2.0,
      });
    }
  }

  function renderExhaustSmokeVFX(p, dt, time) {
    if (!smokeCtx || !smokeCanvas || !smokeSpriteCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = smokeCanvas.width / dpr;
    const H = smokeCanvas.height / dpr;

    smokeCtx.save();
    smokeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    smokeCtx.clearRect(0, 0, W, H);

    const buildIn = smoothstep(0.905, 0.958, p);
    const wipeOut = smoothstep(0.968, 1.0, p);
    if (buildIn <= 0.005) {
      smokeCtx.restore();
      return;
    }

    let originX = W * 0.52;
    let originY = H * 0.58;
    if (exhaustWorldMarker && camera) {
      const wp = new THREE.Vector3();
      exhaustWorldMarker.getWorldPosition(wp);
      wp.project(camera);
      originX = (wp.x * 0.5 + 0.5) * W;
      originY = (-wp.y * 0.5 + 0.5) * H;
    }

    const density = buildIn * (1 - wipeOut);
    const maxRadius = Math.hypot(W, H) * 0.95;

    if (buildIn > 0.44) {
      const veilAlpha = smoothstep(0.44, 0.94, buildIn) * (1 - wipeOut);
      const veilGrad = smokeCtx.createRadialGradient(
        originX, originY, maxRadius * 0.08,
        originX, originY, maxRadius * (0.45 + buildIn * 0.85)
      );
      veilGrad.addColorStop(0, `rgba(228, 233, 238, ${Math.min(0.99, veilAlpha * 1.15)})`);
      veilGrad.addColorStop(0.58, `rgba(184, 192, 200, ${Math.min(0.97, veilAlpha * 1.08)})`);
      veilGrad.addColorStop(1, `rgba(138, 146, 156, ${Math.min(0.94, veilAlpha)})`);
      smokeCtx.fillStyle = veilGrad;
      smokeCtx.fillRect(0, 0, W, H);
    }

    for (let i = 0; i < vortexParticles.length; i++) {
      const pt = vortexParticles[i];
      pt.phase = (pt.phase + dt * (0.34 + buildIn * 0.22)) % 1;
      const life = pt.phase;
      const reach = (0.14 + buildIn * 1.15 + wipeOut * 0.9) * maxRadius * life;
      const curl = Math.sin(time * pt.curlFreq + i) * (28 + life * 90);
      const px = originX + Math.cos(pt.angle) * reach * 0.65 + pt.spreadX * reach * 0.45 + curl;
      const py = originY + Math.sin(pt.angle) * reach * 0.58 + pt.spreadY * reach * 0.45 - life * 70 - wipeOut * 220;
      const size = (115 + buildIn * 440) * pt.scale * (0.42 + life * 0.95);
      const alpha = clamp(Math.sin(life * Math.PI) * density * 0.92, 0, 0.92);
      if (alpha < 0.015) continue;

      smokeCtx.save();
      smokeCtx.globalAlpha = alpha;
      smokeCtx.translate(px, py);
      smokeCtx.rotate(pt.rot + time * pt.rotSpeed);
      smokeCtx.drawImage(smokeSpriteCanvas, -size / 2, -size / 2, size, size);
      smokeCtx.restore();
    }

    smokeCtx.restore();
  }

  /* ========================================================================
     7. MASTER ZERO-CLIP TIMELINE & CONTINUOUS MORPH ORCHESTRATOR
     ======================================================================== */
  const CHASE_OFFSET = new THREE.Vector3(-13.4, 8.2, -1.25); // relative to car (car is at z=+2.6, so cam z = +1.35)
  const CHASE_LOOK_OFFSET = new THREE.Vector3(15.0, 1.35, -1.15); // looks straight ahead down +X boulevard!

  function updateMasterTimeline(dt, elapsed) {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    // Mutual-exclusion GPU guard: skip heavy 3D rendering when covered by #ventures-clouds OR above viewport!
    if (rect.bottom <= vh - 2 || rect.top >= vh + 2) {
      if (brandMarkEl) brandMarkEl.classList.remove('is-on-dark');
      sectionProgress = rect.bottom <= vh - 2 ? 1 : 0;
      targetProgress = sectionProgress;
      return;
    }

    const scrollable = Math.max(1, section.offsetHeight - vh);
    targetProgress = clamp(-rect.top / scrollable, 0, 1);
    const entryProgress = clamp((vh * 0.72 - rect.top) / (vh * 0.72), 0, 1);

    // Smooth W / S keyboard driving inside the GitHub City phase (30% slower, relaxed cruise!)
    if (isInViewport && (keysPressed.w || keysPressed.s) && sectionProgress >= 0.445 && sectionProgress <= 0.96) {
      const dir = keysPressed.w ? 1 : -1;
      const drivePxPerSec = 450; // Calm, relaxed cruise across the 30% slower driving runway
      const nextScroll = clamp(window.scrollY + dir * drivePxPerSec * dt, 0, document.documentElement.scrollHeight - vh);
      if (typeof window.__syncSmoothScroll === 'function') {
        window.__syncSmoothScroll(nextScroll);
      }
      window.scrollTo({ top: nextScroll, behavior: 'instant' });
    }

    const pDiff = targetProgress - sectionProgress;
    if (Math.abs(pDiff) > 0.18) {
      // Snap cleanly on rapid backward/forward jumps so returning from bottom to top never lags!
      sectionProgress = targetProgress;
    } else {
      sectionProgress += pDiff * Math.min(1, dt * 16);
    }
    const P = sectionProgress;

    /* ---- STAGE 1: Direct Smooth Road -> Dot on 'i' ---- */
    drawDirectRoadToDot(P, entryProgress);

    /* ---- STAGE 2: Background #FFFFFF -> #3A3A40 -> Ref-3 Deep Midnight Teal ---- */
    const bgToAsh = smoothstep(0.128, 0.236, P);
    const ashToNight = smoothstep(0.315, 0.44, P);

    if (ashToNight <= 0.01) {
      stage.style.backgroundColor = lerpHexRGB([255, 255, 255], [58, 58, 64], bgToAsh);
    } else {
      stage.style.backgroundColor = lerpHexRGB([58, 58, 64], [5, 24, 36], ashToNight);
    }

    // Text turns crisp white smoothly as background darkens
    const textWhiteT = smoothstep(0.145, 0.222, P);
    if (titleEl) titleEl.style.color = lerpHexRGB([58, 58, 64], [255, 255, 255], textWhiteT);
    if (subtitleEl) subtitleEl.style.color = lerpHexRGB([52, 52, 59], [218, 224, 234], textWhiteT);

    const isDarkBackdrop = bgToAsh > 0.45 && P < 0.962;
    if (brandMarkEl) {
      brandMarkEl.classList.toggle('is-on-dark', isInViewport && isDarkBackdrop);
    }

    // Header fades out cleanly before the midnight-teal city morph fills the screen
    const headerExit = smoothstep(0.30, 0.345, P);
    if (introBlock) {
      introBlock.style.opacity = String(1 - headerExit);
      introBlock.style.transform = `translate3d(0, ${(-headerExit * 52).toFixed(1)}px, 0)`;
    }

    // 2D chrome bar fades cleanly right at 80% bg shift (P = 0.212) while the EXACT SAME WebGL plate tilts into 3D!
    const tilt3DT = smoothstep(0.212, 0.305, P);
    const extrudeT = smoothstep(0.214, 0.308, P);
    const morphT = smoothstep(0.312, 0.467, P);      // unified plate -> city morph!
    const driveT = clamp((P - 0.467) / 0.400, 0, 1); // 30% slower driving runway across P = 0.467 -> 0.867!

    if (chromeBoardEl) {
      const chromeOp = 1 - smoothstep(0.205, 0.245, P);
      chromeBoardEl.style.opacity = String(chromeOp);
      chromeBoardEl.style.pointerEvents = chromeOp < 0.2 ? 'none' : '';
    }

    // WebGL canvas stays visible continuously from Stage 1 (2D) -> Stage 5 (Exhaust), hides behind New Page!
    const webglVis = 1 - smoothstep(0.958, 0.976, P);
    webglCanvas.style.opacity = String(webglVis);

    if (renderer && scene && camera && webglVis > 0.005) {
      /* ---- A. BASEPLATE & SKY TRANSITION ---- */
      if (baseMesh) {
        // Plate base smoothly expands into dark city ground bed as morphT advances
        baseMesh.scale.set(
          lerp(1, 9.5, morphT),
          1,
          lerp(1, 14.0, morphT)
        );
        baseMesh.position.x = lerp(0, 96, morphT);
        baseMesh.position.y = lerp(-0.19, -0.22, morphT);
      }
      if (plateFrameMesh) {
        plateFrameMesh.material.opacity = (1 - smoothstep(0.0, 0.25, tilt3DT)) * 0.55;
      }
      if (rimMesh) {
        // Neon green rim glows during 3D plate showcase, then fades softly as road takes over
        rimMesh.material.opacity = smoothstep(0.08, 0.45, tilt3DT) * (1 - smoothstep(0.08, 0.38, morphT));
      }

      if (skyDomeMesh) {
        skyDomeMesh.visible = morphT > 0.02;
        skyDomeMesh.material.opacity = smoothstep(0.04, 0.55, morphT);
      }

      // Smoothly transition studio plate lights -> Ref Image 3 deep midnight-teal urban atmosphere!
      ambientLight.intensity = lerp(1.05, 0.22, morphT);
      studioKey.intensity = lerp(1.35, 0.06, morphT);
      studioRim.intensity = lerp(0.55, 0.12, morphT);
      nightHemiLight.intensity = lerp(0.0, 0.78, morphT);
      scene.fog.density = lerp(0.00001, 0.0115, smoothstep(0.18, 0.95, morphT));

      /* ---- B. DRAW ROAD & SIDEWALKS OUT ALONG +X ---- */
      const roadDrawT = smoothstep(0.08, 0.78, morphT);
      roadSurfaceGroup.visible = roadDrawT > 0.005;
      roadClipPlane.constant = lerp(-20, 222, roadDrawT);

      /* ---- C. IN-PLACE 3D BLOCKS -> LEGIT ARCHITECTURAL BUILDINGS WITH POPPING WINDOWS! ---- */
      const buildingFadeMats = scene.userData.buildingFadeMats || [];
      const facadeReveal = smoothstep(0.22, 0.76, morphT);
      for (let i = 0; i < buildingFadeMats.length; i++) {
        const m = buildingFadeMats[i];
        m.opacity = m === scene.userData.webMat ? facadeReveal * 0.48 : facadeReveal;
      }

      // Morph all 48 building slots seamlessly from their EXACT 3D bar cell -> architectural city building!
      for (let i = 0; i < morphBuildings.length; i++) {
        const b = morphBuildings[i];
        const m = b.barMesh;
        const u = m.userData;

        // Stage 2 smooth upward 3D bar extrusion
        const exLocal = clamp((extrudeT - u.stagger * 0.42) / (1 - u.stagger * 0.42), 0, 1);
        const curBarH = lerp(0.06, u.barH, 1 - Math.pow(1 - exLocal, 3));

        // Stage 3 in-place morph from bar pose -> architectural city building pose
        const localMorph = smoothstep(b.morphDelay, Math.min(1, b.morphDelay + 0.68), morphT);
        const curX = lerp(b.plateX, b.cityX, localMorph);
        const curZ = lerp(b.plateZ, b.cityZ, localMorph);
        const curW = lerp(CELL_W, b.bw, localMorph);
        const curD = lerp(CELL_D, b.bd, localMorph);
        const curH = lerp(curBarH, b.bh, localMorph);

        m.position.set(curX, lerp(0.01, 0.28, localMorph), curZ);
        m.scale.set(curW, curH, curD);

        // Keep architectural shell + popping windows + 3D café/office interiors locked onto the growing block!
        const showArch = localMorph > 0.16;
        b.archGroup.visible = showArch;
        if (showArch) {
          b.archGroup.position.set(curX, lerp(0.01, 0.28, localMorph), curZ);
          b.archGroup.scale.set(curW / b.bw, curH / b.bh, curD / b.bd);

          if (b.interiorBay) {
            const bayIn = smoothstep(0.54, 0.86, morphT);
            b.interiorBay.visible = bayIn > 0.02;
            if (b.interiorBay.visible) {
              b.interiorBay.scale.set(1, Math.max(0.01, bayIn), 1);
            }
          }

          // Pop individual 3D glowing windows ON sequentially as the block becomes a building!
          for (let wIdx = 0; wIdx < b.popWindows.length; wIdx++) {
            const win = b.popWindows[wIdx];
            const wt = smoothstep(0.24 + win.userData.popDelay * 0.7, 0.42 + win.userData.popDelay * 0.7, morphT);
            const keepVis = wt * (1 - smoothstep(0.74, 0.92, morphT));
            const s = Math.max(0.001, keepVis);
            win.scale.set(s, s, 1);
            win.visible = keepVis > 0.02;
          }
        }

        for (let dIdx = 0; dIdx < b.extraDecors.length; dIdx++) {
          const dec = b.extraDecors[dIdx];
          dec.mesh.material.opacity = dec.targetOpacity * smoothstep(0.45, 0.88, morphT);
        }
      }

      // Interior plate cells glide smoothly outward into the flanking towers as the road draws down the middle
      for (let i = 0; i < interiorCells.length; i++) {
        const ic = interiorCells[i];
        const m = ic.barMesh;
        const u = m.userData;
        const exLocal = clamp((extrudeT - u.stagger * 0.42) / (1 - u.stagger * 0.42), 0, 1);
        const curBarH = lerp(0.06, u.barH, 1 - Math.pow(1 - exLocal, 3));

        if (morphT <= 0.005) {
          m.visible = true;
          m.position.set(ic.plateX, 0.01, ic.plateZ);
          m.scale.set(CELL_W, curBarH, CELL_D);
        } else {
          const tuckT = smoothstep(0.0, 0.46, morphT);
          m.visible = tuckT < 0.99;
          if (m.visible) {
            m.position.set(
              lerp(ic.plateX, ic.targetX, tuckT * 0.55),
              0.01,
              lerp(ic.plateZ, ic.targetZ, tuckT)
            );
            const shrink = Math.max(0.001, 1 - tuckT);
            m.scale.set(CELL_W * shrink, Math.max(0.001, curBarH * shrink), CELL_D * shrink);
          }
        }
      }

      /* ---- D. STREETLAMPS RISING ORGANICALLY OUT OF THE GROUND + BRIGHT GOLDEN LIGHTS ---- */
      const carX = morphT < 1
        ? lerp(CAR_START_X - 8, CAR_START_X, smoothstep(0.74, 1.0, morphT))
        : lerp(CAR_START_X, CAR_PARK_X, driveT);

      const workingNear = [];
      for (let i = 0; i < lampItems.length; i++) {
        const lp = lampItems[i];
        const riseT = smoothstep(0.24 + lp.riseDelay * 0.65, 0.62 + lp.riseDelay * 0.65, morphT);
        lp.lampGroup.visible = riseT > 0.01;
        if (lp.lampGroup.visible) {
          // Ease-out spring lift from the sidewalk!
          const easedRise = 1 - Math.pow(1 - riseT, 3);
          lp.lampGroup.scale.set(1, Math.max(0.001, easedRise), 1);

          const lightOn = smoothstep(0.65, 1.0, riseT);
          if (lp.status === 'shuttering') {
            const fWave = Math.sin(elapsed * 9.5 + lp.flickerPhase) * Math.sin(elapsed * 23.0 + lp.flickerPhase * 2.1);
            const on = fWave > 0.22;
            lp.bulbMat.color.setHex(on ? 0xffd27a : 0x1e1d1a);
            if (lp.flareSprite) {
              lp.flareSprite.visible = lightOn > 0.02;
              lp.flareSprite.material.opacity = on ? 0.42 * lightOn : 0.02;
            }
            if (lp.refMesh) {
              lp.refMesh.visible = lightOn > 0.02;
              lp.refMesh.material.opacity = on ? 0.22 * lightOn : 0.01;
            }
            if (on && lightOn > 0.5 && Math.abs(lp.x - carX) < 52) {
              workingNear.push({ lp, dist: Math.abs(lp.x - carX), intensity: 6.0 });
            }
          } else if (lp.status === 'bright' || lp.status === 'working') {
            const isBrightLamp = lp.status === 'bright';
            if (lp.flareSprite) {
              lp.flareSprite.visible = lightOn > 0.02;
              lp.flareSprite.material.opacity = (isBrightLamp ? 0.94 : 0.68) * lightOn;
            }
            if (lp.refMesh) {
              lp.refMesh.visible = lightOn > 0.02;
              lp.refMesh.material.opacity = (isBrightLamp ? 0.58 : 0.36) * lightOn;
            }
            const dist = Math.abs(lp.x - carX);
            if (lightOn > 0.5 && dist < 64) {
              // Extra-bright golden illumination specifically near the brightest-green buildings!
              workingNear.push({ lp, dist, intensity: isBrightLamp ? 26.0 : 14.0 });
            }
          }
        }
      }

      workingNear.sort((a, b) => a.dist - b.dist);
      for (let k = 0; k < activeLampLights.length; k++) {
        if (k < workingNear.length) {
          const item = workingNear[k];
          activeLampLights[k].position.set(item.lp.x, item.lp.y, item.lp.z);
          activeLampLights[k].intensity = item.intensity;
        } else {
          activeLampLights[k].intensity = 0;
        }
      }

      // Animate tiny spiders crawling subtly on derelict buildings
      if (morphT > 0.5) {
        for (let s = 0; s < crawlingSpiders.length; s++) {
          const sp = crawlingSpiders[s];
          sp.mesh.position.y = sp.baseY + Math.sin(elapsed * sp.speed + sp.phase) * sp.amp;
          sp.mesh.position.x = sp.baseX + Math.cos(elapsed * sp.speed * 0.7 + sp.phase) * sp.amp * 0.6;
        }
      }

      /* ---- E. RED CAR ROLL-IN, DRIVING, WHEELS & EXHAUST PUFFS ---- */
      const carRollIn = smoothstep(0.72, 0.96, morphT);
      redCarGroup.visible = carRollIn > 0.01;
      if (redCarGroup.visible) {
        redCarGroup.position.set(carX, 0, 2.6);

        const dx = carX - lastCarX;
        lastCarX = carX;

        // Spin all 4 wheels realistically with forward/backward movement
        const wheelSpin = dx * 2.85;
        for (let w = 0; w < carWheels.length; w++) {
          carWheels[w].rotation.x -= wheelSpin;
        }

        // Smooth real-time KM/H calculation for bottom-right Speedometer (calibrated to calmer 30% slower cruise!)
        const rawSpeedUnitsPerSec = dt > 0.001 ? Math.abs(dx / dt) : 0;
        const targetKmh = P > 0.875 ? 0 : clamp(rawSpeedUnitsPerSec * 3.15, 0, 124);
        displayKmh += (targetKmh - displayKmh) * Math.min(1, dt * 7.5);
        if (P > 0.875 || driveT >= 0.995) {
          currentGear = 'P';
        } else if (dx < -0.002) {
          currentGear = 'R';
        } else {
          currentGear = 'D';
        }

        // Fade headlights smoothly on as car rolls into the night city
        headLightL.intensity = 175 * carRollIn;
        headLightR.intensity = 175 * carRollIn;
        headLightBeams.forEach((bm) => (bm.opacity = 0.072 * carRollIn));
        headLightRefs.forEach((hr) => (hr.mat.opacity = hr.base * carRollIn));

        if (redCarGroup.userData.exhaustKeyLight) {
          redCarGroup.userData.exhaustKeyLight.intensity = smoothstep(0.882, 0.922, P) * 6.5;
        }

        // Subtle continuous driving exhaust puffs
        const exWorld = new THREE.Vector3();
        exhaustWorldMarker.getWorldPosition(exWorld);
        const puffVis = carRollIn * (1 - smoothstep(0.905, 0.942, P));
        for (let i = 0; i < drivingSmokePuffs.length; i++) {
          const pf = drivingSmokePuffs[i];
          pf.age += dt * (0.65 + Math.min(2.0, Math.abs(dx) * 14));
          if (pf.age >= 1) {
            pf.age = 0;
            pf.sprite.position.copy(exWorld);
          } else {
            pf.sprite.position.x += pf.vx * dt;
            pf.sprite.position.y += pf.vy * dt;
            pf.sprite.position.z += pf.vz * dt;
          }
          const sc = 0.22 + pf.age * 0.72;
          pf.sprite.scale.set(sc, sc, 1);
          pf.sprite.material.opacity = Math.sin(pf.age * Math.PI) * 0.26 * puffVis;
        }
      }

      /* ---- F. C¹-CONTINUOUS ZERO-CLIP CAMERA CHOREOGRAPHY ---- */
      // Exact Stage 1 -> Stage 2 -> Stage 3 -> Stage 4 -> Stage 5 mathematical continuity!
      if (P < 0.312) {
        // Stage 1 (Flat Top-Down 2D Plate) -> Stage 2 (3D Isometric Hero View) of EXACT SAME plate!
        // On portrait mobile (<= 768px): +20% bigger bar (radius 98) + extra +15% vertical height (scaleY 1.15 -> 1.0)!
        const isMobileView = window.innerWidth <= 768;
        const elev = lerp(Math.PI * 0.498, 0.48, tilt3DT);
        const radius = isMobileView ? lerp(98.0, 44.0, tilt3DT) : lerp(35.6, 29.8, tilt3DT);
        const camY = Math.sin(elev) * radius;
        const camZ = Math.cos(elev) * radius;
        camera.position.set(0, camY, camZ);
        camera.lookAt(0, lerp(0, 1.35, tilt3DT), lerp(isMobileView ? 0.5 : -1.8, 0, tilt3DT));
        webglCanvas.style.transform = isMobileView ? `scaleY(${lerp(1.15, 1.0, tilt3DT).toFixed(4)})` : '';
      } else if (P < 0.467) {
        if (webglCanvas.style.transform) webglCanvas.style.transform = '';
        // Stage 3: Smooth Left Orbit around the plate ending at the EXACT Stage 4 chase camera coordinates!
        const startPos = new THREE.Vector3(0, Math.sin(0.48) * 29.8, Math.cos(0.48) * 29.8);
        const midLeftPos = new THREE.Vector3(-24.5, 11.2, 16.5);
        const endPos = new THREE.Vector3(CAR_START_X + CHASE_OFFSET.x, CHASE_OFFSET.y, 2.6 + CHASE_OFFSET.z);

        const mt = 1 - morphT;
        const pos = new THREE.Vector3(
          mt * mt * startPos.x + 2 * mt * morphT * midLeftPos.x + morphT * morphT * endPos.x,
          mt * mt * startPos.y + 2 * mt * morphT * midLeftPos.y + morphT * morphT * endPos.y,
          mt * mt * startPos.z + 2 * mt * morphT * midLeftPos.z + morphT * morphT * endPos.z
        );
        camera.position.copy(pos);

        const startLook = new THREE.Vector3(0, 1.35, 0);
        const endLook = new THREE.Vector3(CAR_START_X + CHASE_LOOK_OFFSET.x, CHASE_LOOK_OFFSET.y, 2.6 + CHASE_LOOK_OFFSET.z);
        const look = new THREE.Vector3().lerpVectors(startLook, endLook, morphT);
        camera.lookAt(look);
      } else if (P < 0.867) {
        // Stage 4: ZERO-CLIP 30% SLOWER continuous rear chase along +X!
        const slowPush = smoothstep(0.467, 0.867, P);
        const camX = carX + lerp(CHASE_OFFSET.x, -11.0, slowPush);
        const camY = lerp(CHASE_OFFSET.y, 6.4, slowPush);
        const camZ = 2.6 + lerp(CHASE_OFFSET.z, -0.85, slowPush);
        camera.position.set(camX, camY, camZ);
        camera.lookAt(
          carX + lerp(CHASE_LOOK_OFFSET.x, 12.0, slowPush),
          lerp(CHASE_LOOK_OFFSET.y, 1.05, slowPush),
          2.6 + lerp(CHASE_LOOK_OFFSET.z, -0.4, slowPush)
        );
      } else {
        // Stage 5: Parking Bay -> Smoothly lowers behind parked car -> Macro Exhaust Close-Up!
        const lowerT = smoothstep(0.867, 0.905, P);
        const exhaustPushT = smoothstep(0.902, 0.945, P);

        const parkCamPos = new THREE.Vector3(
          carX + lerp(-11.0, -6.9, lowerT),
          lerp(6.4, 1.65, lowerT),
          2.6 + lerp(-0.85, 0.55, lowerT)
        );
        const parkLook = new THREE.Vector3(
          carX + lerp(12.0, 8.2, lowerT),
          lerp(1.05, 1.5, lowerT),
          2.6 + lerp(-0.4, 0.0, lowerT)
        );

        const exCamPos = new THREE.Vector3(carX - 3.45, 0.34, 3.42);
        const exLook = new THREE.Vector3(carX - 2.34, 0.24, 3.22);

        camera.position.lerpVectors(parkCamPos, exCamPos, exhaustPushT);
        const lookFinal = new THREE.Vector3().lerpVectors(parkLook, exLook, exhaustPushT);
        camera.lookAt(lookFinal);
      }

      /* ---- G. LIVE 2D RAYCAST HOVER TOOLTIP (STAGE 1 ONLY!) ---- */
      if (tooltipEl) {
        if (pointerHovering && P < 0.212 && allBarCellMeshes.length > 0) {
          raycaster.setFromCamera(mouseNDC, camera);
          const hits = raycaster.intersectObjects(allBarCellMeshes, false);
          if (hits.length > 0) {
            const u = hits[0].object.userData;
            if (u && u.date) {
              tooltipEl.textContent = u.count === 0
                ? `No contributions · ${u.date}`
                : `${u.count} contribution${u.count === 1 ? '' : 's'} · ${u.date}`;
              tooltipEl.classList.add('is-visible');
            } else {
              tooltipEl.classList.remove('is-visible');
            }
          } else {
            tooltipEl.classList.remove('is-visible');
          }
        } else {
          tooltipEl.classList.remove('is-visible');
        }
      }

      renderer.render(scene, camera);

      /* ---- H. GTA CIRCULAR MINIMAP + AUTOMOTIVE SPEEDOMETER DURING CAR TRAVEL ---- */
      const drivingHudActive = P >= 0.45 && P <= 0.905;
      if (minimapWrapEl) minimapWrapEl.classList.toggle('is-visible', drivingHudActive);
      if (speedoWrapEl) speedoWrapEl.classList.toggle('is-visible', drivingHudActive);

      if (drivingHudActive) {
        renderMinimap(driveT, carX);
        renderSpeedometer(displayKmh, currentGear);

        const blockIdx = clamp(Math.floor((carX - AVENUE_START_X) / BLOCK_SPACING), 0, TOTAL_BLOCKS - 1);
        const leftLot = weekPerformance[blockIdx * 2];
        const rightLot = weekPerformance[blockIdx * 2 + 1];
        const blkCommits = (leftLot?.commits || 0) + (rightLot?.commits || 0);
        if (hudWeekEl) hudWeekEl.textContent = `WEEK ${(leftLot?.weekIndex ?? blockIdx) + 1} / 53`;
        if (hudCommitsEl) {
          hudCommitsEl.textContent = blkCommits > 0
            ? `${blkCommits} commits · Bright Sector`
            : `0 commits · Quiet Sector`;
        }
      }
    }

    /* ---- STAGE 5B -> 6: SWIRLING EXHAUST GAS VFX & "NEW PAGE" REVEAL ---- */
    renderExhaustSmokeVFX(P, dt, elapsed);

    if (newPageOverlayEl) {
      const newPageShow = smoothstep(0.950, 0.975, P);
      newPageOverlayEl.style.opacity = String(newPageShow);
      newPageOverlayEl.style.pointerEvents = 'none';
    }
  }

  /* ========================================================================
     8. POINTER HOVER (2D PLATE TOOLTIPS), W/S KEYS & VISIBILITY LOOP
     ======================================================================== */
  webglCanvas.addEventListener('mousemove', (e) => {
    const r = webglCanvas.getBoundingClientRect();
    mouseNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointerHovering = true;
    if (tooltipEl) {
      tooltipEl.style.left = `${e.clientX - r.left}px`;
      tooltipEl.style.top = `${e.clientY - r.top - 10}px`;
    }
  }, { passive: true });

  webglCanvas.addEventListener('mouseleave', () => {
    pointerHovering = false;
    if (tooltipEl) tooltipEl.classList.remove('is-visible');
  });

  let rafId = null;
  function tick() {
    if (!isInViewport) {
      rafId = null;
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    updateMasterTimeline(dt, elapsed);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!rafId && isInViewport) {
      clock.getDelta();
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (!isInViewport) return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'w') keysPressed.w = true;
    if (k === 's') keysPressed.s = true;
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w') keysPressed.w = false;
    if (k === 's') keysPressed.s = false;
  });

  window.addEventListener('blur', () => {
    keysPressed.w = false;
    keysPressed.s = false;
  });

  window.addEventListener('resize', resizeAllCanvases, { passive: true });

  const visObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          resizeAllCanvases();
          startLoop();
        } else if (brandMarkEl) {
          brandMarkEl.classList.remove('is-on-dark');
        }
      });
    },
    { rootMargin: '220px 0px' }
  );
  visObs.observe(section);

  /* ========================================================================
     9. BOOTSTRAP LIVE DATA -> UNIFIED WORLD
     ======================================================================== */
  fetchGitHubTreasuryData().then((data) => {
    ghData = data;
    syncHeaderStats(data);
    initUnifiedWorld(data);
    resizeAllCanvases();
    updateMasterTimeline(0.016, 0);
    if (isInViewport) startLoop();
  });
});
