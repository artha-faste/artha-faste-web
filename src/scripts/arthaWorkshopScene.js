/**
 * ARTHA FASTE — Interactive 3D Research Workshop & Vessel Engine (1:1 Meter Scale)
 *
 * Alur data & rendering (Client-Side ES Module, aman untuk Astro SSG):
 * 1. Membaca konfigurasi dari atribut `data-*` pada container root `[data-artha-workshop-viewer]`
 *    (workshopSrc, modelSrc, initialLighting, boatYaw, boatYOffset, framingMode, hotspots JSON).
 * 2. Mengecek dukungan WebGL; jika tidak tersedia atau salah satu file `.glb` gagal dimuat,
 *    otomatis beralih ke fallback gambar (`posterUrl` Directus) tanpa error.
 * 3. Memuat `workshop-artha.glb` dan `artha-gen1-scratch.glb` secara paralel dengan
 *    `GLTFLoader` + `DRACOLoader` (CDN 1.5.7) serta menggabungkan progres unduh ke progress bar.
 * 4. Menggunakan skala nyata 1 unit = 1 meter (`workshop.scale = 1`), membaca `Anchor_Boat_Mount`,
 *    menormalisasi kapal menjadi tepat `1.40m`, dan menempatkannya diam stabil di bantalan cradle
 *    (`Y = 0.00` + `boatYOffset`, orientasi `boatYaw`).
 * 5. Membangun pencahayaan studio arsitektural via `RoomEnvironment` (baked sekali via PMREM),
 *    anchor lampu (`Light_Anchor_Overhead`, `Light_Anchor_Window`), 2 mode lampu (`STUDIO` /
 *    `INSPEKSI` dengan transisi lerp), riak mikro `Tank_Water_Surface`, 4 preset kamera indoor
 *    aman (`Cam_Anchor_*`), asymmetric framing `camera.setViewOffset`, 4 crosshair hotspot `+`,
 *    edge-anchored specification drawer, dan tombol `HIDE UI`.
 */

const DRACO_DECODER_URL =
  'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

/**
 * Rasio offset kamera (`camera.setViewOffset`) untuk framing asimetris pada Hero 100dvh.
 * - Desktop (>= 1024px): geser proyeksi kapal ke kuadran kanan-tengah (~62-66% dari kiri).
 * - Mobile (< 1024px): pusatkan horizontal, angkat kapal ke area atas layar.
 * - Saat `HIDE UI` aktif, di-reset ke (0, 0) via `camera.clearViewOffset()`.
 */
export const HERO_VIEW_OFFSET = {
  desktopMinWidth: 1024,
  desktop: { xRatio: -0.16, yRatio: 0.03 },
  mobile: { xRatio: 0, yRatio: 0.19 },
};

/**
 * Koordinat 4 crosshair hotspot (+) pada skala nyata 1.40 meter (lokal kapal, lunas di Y = 0).
 * Haluan model `artha-gen1-scratch.glb` menghadap -Z dan buritan menghadap +Z.
 * Seluruh `cameraOffset` dijaga di dalam ruangan bengkel agar tidak menabrak dinding/meja/tangki.
 */
export const HOTSPOTS = [
  {
    id: 'lidar',
    code: 'SYS-01 // NAVIGASI',
    shortLabel: '01 / LIDAR',
    title: 'Mast Sensor & LiDAR',
    description:
      'Navigasi otonom, deteksi rintangan permukaan, dan pemetaan lingkungan maritim 360°.',
    spec: '360° SCAN · STEREO VISION · GNSS RTK',
    position: [0, 0.36, 0.17],
    cameraOffset: [-0.85, 0.68, 1.05],
    targetOffset: [0, 0.32, 0.16],
  },
  {
    id: 'solar',
    code: 'SYS-02 // ENERGI',
    shortLabel: '02 / SOLAR',
    title: 'Panel Surya Terintegrasi',
    description:
      'Suplai daya tambahan terintegrasi pada dek atas untuk memperpanjang durasi misi riset.',
    spec: 'DECK-FLUSH PV ARRAY · MPPT REGULATED',
    position: [0, 0.24, 0.01],
    cameraOffset: [-0.85, 0.92, 0.72],
    targetOffset: [0, 0.22, 0.1],
  },
  {
    id: 'hull',
    code: 'SYS-03 // STRUKTUR',
    shortLabel: '03 / HULL',
    title: 'Lambung Catamaran Carbon',
    description:
      'Konfigurasi twin-hull karbon komposit dengan stabilitas transversal tinggi dan hambatan rendah.',
    spec: 'LOA 1.40M · BEAM 0.58M · CARBON-FRP',
    position: [-0.26, 0.1, -0.32],
    cameraOffset: [-1.25, 0.44, -1.05],
    targetOffset: [-0.14, 0.1, -0.24],
  },
  {
    id: 'thruster',
    code: 'SYS-04 // PROPULSI',
    shortLabel: '04 / THRUSTER',
    title: 'Dual Electric Thruster',
    description:
      'Propulsi elektrik ganda senyap di kedua buritan untuk kendali diferensial dan manuver presisi.',
    spec: 'TWIN BRUSHLESS POD · DIFFERENTIAL THRUST',
    position: [0.21, 0.08, 0.61],
    cameraOffset: [0.95, 0.44, 1.48],
    targetOffset: [0.08, 0.09, 0.52],
  },
];

/**
 * Fallback preset kamera dalam satuan meter (jika `Cam_Anchor_*` tidak ditemukan di GLB).
 */
const FALLBACK_CAMERA_PRESETS = {
  cradle: {
    position: [-2.1, 0.95, 2.3],
    target: [0, 0.25, 0],
  },
  workbench: {
    position: [-1.4, 0.85, 2.2],
    target: [-0.72, 0.28, -0.25],
  },
  tank: {
    position: [1.6, 1.05, 2.6],
    target: [0.55, 0.22, -0.35],
  },
  top: {
    position: [0.05, 2.45, 0.72],
    target: [0, 0.18, 0],
  },
};

/**
 * 2 Mode Pencahayaan Bengkel dengan transisi lerp halus.
 */
const LIGHTING_PRESETS = {
  studio: {
    exposure: 1.0,
    bgColor: 0x141921,
    envIntensity: 0.92,
    hemiIntensity: 0.95,
    hemiSkyColor: 0xdce8f5,
    hemiGroundColor: 0x2b323d,
    windowIntensity: 1.65,
    windowColor: 0xfff8ee,
    overheadIntensity: 2.1,
    overheadColor: 0xf4f7fb,
    spotIntensity: 0.0,
    cyanIntensity: 0.0,
  },
  inspeksi: {
    exposure: 0.65,
    bgColor: 0x090d14,
    envIntensity: 0.3,
    hemiIntensity: 0.24,
    hemiSkyColor: 0x6d8299,
    hemiGroundColor: 0x0e131a,
    windowIntensity: 0.26,
    windowColor: 0x7ea1c4,
    overheadIntensity: 0.42,
    overheadColor: 0xb8cde0,
    spotIntensity: 7.5,
    cyanIntensity: 1.45,
  },
};

// Batas keamanan ruangan agar kamera tidak menembus lantai (Y=-0.82), plafon (Y=3.48), atau dinding
const ROOM_CAMERA_BOUNDS = {
  minX: -3.85,
  maxX: 3.85,
  minY: -0.55,
  maxY: 2.85,
  minZ: -3.95,
  maxZ: 3.85,
};

const activeInstances = new WeakMap();

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rotateXZ(vecArr, yawRad) {
  const cos = Math.cos(yawRad);
  const sin = Math.sin(yawRad);
  const [x, y, z] = vecArr;
  return [x * cos + z * sin, y, -x * sin + z * cos];
}

function parseHotspots(rawAttr) {
  if (!rawAttr) return HOTSPOTS;
  try {
    const parsed = JSON.parse(rawAttr);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.warn(
      '[ArthaWorkshop] Format data-hotspots tidak valid, memakai default:',
      err
    );
  }
  return HOTSPOTS;
}

/**
 * Membungkus mesh `Tank_Water_Surface` agar beriak lembut di render loop
 * dengan redaman di tepi tangki supaya permukaan tetap rapat terhadap dinding tangki.
 */
function setupTankWaterRipple(waterMesh) {
  if (!waterMesh || !waterMesh.isMesh || !waterMesh.geometry) return null;

  const geometry = waterMesh.geometry;
  const posAttr = geometry.attributes.position;
  if (!posAttr || posAttr.count < 9) return null;

  const basePositions = Float32Array.from(posAttr.array);
  const count = posAttr.count;

  // Hitung bounding X & Z lokal agar redaman pinggir (edge mask) otomatis pas
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = basePositions[i * 3];
    const z = basePositions[i * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const spanX = Math.max(maxX - minX, 0.001);
  const spanZ = Math.max(maxZ - minZ, 0.001);
  const edgeMasks = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const u = (basePositions[i * 3] - minX) / spanX;
    const v = (basePositions[i * 3 + 2] - minZ) / spanZ;
    // 0 tepat di pinggir dinding tangki, 1 di area tengah tangki
    const maskX = Math.sin(clamp(u, 0, 1) * Math.PI);
    const maskZ = Math.sin(clamp(v, 0, 1) * Math.PI);
    edgeMasks[i] = maskX * maskZ;
  }

  let frameCounter = 0;

  return (elapsed) => {
    const arr = posAttr.array;
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const x = basePositions[idx];
      const y0 = basePositions[idx + 1];
      const z = basePositions[idx + 2];
      const mask = edgeMasks[i];

      const wave =
        Math.sin(x * 5.2 + elapsed * 1.9) * 0.0055 +
        Math.cos(z * 4.6 - elapsed * 1.55) * 0.0045 +
        Math.sin((x + z) * 7.4 + elapsed * 2.4) * 0.0022;

      arr[idx + 1] = y0 + wave * mask;
    }
    posAttr.needsUpdate = true;

    // Hitung ulang normal setiap 2 frame agar refleksi riak lembut tetap ringan di GPU mobile
    frameCounter++;
    if (frameCounter % 2 === 0) {
      geometry.computeVertexNormals();
    }
  };
}

/**
 * Inisialisasi viewer 3D Bengkel Riset & Kapal Artha Gen-1 pada `[data-artha-workshop-viewer]`.
 */
export async function initArthaWorkshopViewer(rootEl) {
  if (typeof window === 'undefined' || !rootEl) return null;

  if (activeInstances.has(rootEl)) {
    return activeInstances.get(rootEl);
  }

  const canvasHost = rootEl.querySelector('[data-workshop-canvas]');
  const loaderEl = rootEl.querySelector('[data-workshop-loader]');
  const progressBarEl = rootEl.querySelector('[data-workshop-progress-bar]');
  const progressTextEl = rootEl.querySelector('[data-workshop-progress-text]');
  const fallbackEl = rootEl.querySelector('[data-workshop-fallback]');
  const fallbackMsgEl = rootEl.querySelector('[data-workshop-fallback-msg]');
  const hotspotLayerEl = rootEl.querySelector('[data-workshop-hotspots]');
  const hotspotDrawerEl = rootEl.querySelector('[data-workshop-hotspot-drawer]');
  const hotspotCodeEl = rootEl.querySelector('[data-workshop-hotspot-code]');
  const hotspotTitleEl = rootEl.querySelector('[data-workshop-hotspot-title]');
  const hotspotDescEl = rootEl.querySelector('[data-workshop-hotspot-desc]');
  const hotspotSpecEl = rootEl.querySelector('[data-workshop-hotspot-spec]');
  const hotspotCloseBtn = rootEl.querySelector('[data-workshop-hotspot-close]');
  const editorialEl = rootEl.querySelector('[data-hero-editorial]');
  const hideUiBtn = rootEl.querySelector('[data-hide-ui-btn]');
  const hudOverlays = Array.from(rootEl.querySelectorAll('[data-workshop-hud]'));

  const showFallback = (reason) => {
    if (loaderEl) loaderEl.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
    if (fallbackMsgEl && reason) fallbackMsgEl.textContent = reason;
    for (const el of hudOverlays) {
      el.hidden = true;
    }
    rootEl.dataset.viewerState = 'fallback';
  };

  const setLoadProgress = (percent) => {
    const clamped = Math.round(clamp(percent, 0, 100));
    if (progressBarEl) progressBarEl.style.width = `${clamped}%`;
    if (progressTextEl) progressTextEl.textContent = `${clamped}%`;
  };

  if (!canvasHost || !supportsWebGL()) {
    showFallback(
      'WebGL tidak tersedia pada perangkat ini. Menampilkan pratinjau visual purwarupa.'
    );
    return null;
  }

  // Baca konfigurasi dari data-* attributes
  const workshopSrc =
    rootEl.dataset.workshopSrc || '/models/workshop-artha.glb';
  const modelSrc =
    rootEl.dataset.modelSrc || '/models/artha-gen1-scratch.glb';
  const initialLightingKey = LIGHTING_PRESETS[rootEl.dataset.initialLighting]
    ? rootEl.dataset.initialLighting
    : 'studio';
  const boatYawDeg = Number.isFinite(Number(rootEl.dataset.boatYaw))
    ? Number(rootEl.dataset.boatYaw)
    : 0;
  const boatYOffset = Number.isFinite(Number(rootEl.dataset.boatYOffset))
    ? Number(rootEl.dataset.boatYOffset)
    : 0;
  const boatYawRad = (boatYawDeg * Math.PI) / 180;
  const framingMode = rootEl.dataset.framingMode || 'centered';
  const hotspots = parseHotspots(rootEl.dataset.hotspots);

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Dynamic imports (client-side only, aman untuk Astro SSG)
  let THREE;
  let OrbitControls;
  let GLTFLoader;
  let DRACOLoader;
  let RoomEnvironment;

  try {
    setLoadProgress(6);
    const [threeMod, orbitMod, gltfMod, dracoMod, roomEnvMod] =
      await Promise.all([
        import('three'),
        import('three/addons/controls/OrbitControls.js'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/loaders/DRACOLoader.js'),
        import('three/addons/environments/RoomEnvironment.js'),
      ]);

    THREE = threeMod;
    OrbitControls = orbitMod.OrbitControls;
    GLTFLoader = gltfMod.GLTFLoader;
    DRACOLoader = dracoMod.DRACOLoader;
    RoomEnvironment = roomEnvMod.RoomEnvironment;
  } catch (err) {
    console.error('[ArthaWorkshop] Gagal memuat modul Three.js:', err);
    showFallback(
      'Gagal memuat engine 3D. Menampilkan pratinjau visual purwarupa.'
    );
    return null;
  }

  let width = canvasHost.clientWidth || rootEl.clientWidth || window.innerWidth;
  let height =
    canvasHost.clientHeight || rootEl.clientHeight || window.innerHeight;
  const isSmallScreen = width < 640;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.error('[ArthaWorkshop] WebGLRenderer gagal dibuat:', err);
    showFallback('Konteks WebGL tidak tersedia. Menampilkan pratinjau visual.');
    return null;
  }

  const initLight = LIGHTING_PRESETS[initialLightingKey];

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = initLight.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !isSmallScreen;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.className = 'block h-full w-full outline-none';
  renderer.domElement.setAttribute(
    'aria-label',
    'Inspeksi 3D Bengkel Riset & Kapal Artha Gen-1'
  );
  canvasHost.appendChild(renderer.domElement);

  // Scene & RoomEnvironment PMREM (dibake 1x agar hemat GPU mobile)
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(initLight.bgColor);
  scene.background = bgColor;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = initLight.envIntensity;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Kamera Indoor 1:1m & Asymmetric Framing (`camera.setViewOffset`)
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.08, 45);
  camera.position.set(...FALLBACK_CAMERA_PRESETS.cradle.position);

  const computeTargetViewOffset = (w, h, uiHidden) => {
    if (framingMode !== 'hero' || uiHidden) {
      return { x: 0, y: 0 };
    }
    if (w >= HERO_VIEW_OFFSET.desktopMinWidth) {
      return {
        x: w * HERO_VIEW_OFFSET.desktop.xRatio,
        y: h * HERO_VIEW_OFFSET.desktop.yRatio,
      };
    }
    return {
      x: w * HERO_VIEW_OFFSET.mobile.xRatio,
      y: h * HERO_VIEW_OFFSET.mobile.yRatio,
    };
  };

  const initialOffset = computeTargetViewOffset(width, height, false);
  const viewOffsetState = {
    currentX: initialOffset.x,
    currentY: initialOffset.y,
    targetX: initialOffset.x,
    targetY: initialOffset.y,
    isApplied: false,
  };

  const applyCameraViewOffset = (forceImmediate = false) => {
    if (forceImmediate) {
      viewOffsetState.currentX = viewOffsetState.targetX;
      viewOffsetState.currentY = viewOffsetState.targetY;
    }

    const nearZero =
      Math.abs(viewOffsetState.currentX) < 0.35 &&
      Math.abs(viewOffsetState.currentY) < 0.35 &&
      viewOffsetState.targetX === 0 &&
      viewOffsetState.targetY === 0;

    if (nearZero) {
      viewOffsetState.currentX = 0;
      viewOffsetState.currentY = 0;
      if (viewOffsetState.isApplied) {
        camera.clearViewOffset();
        viewOffsetState.isApplied = false;
      }
      return;
    }

    camera.setViewOffset(
      width,
      height,
      viewOffsetState.currentX,
      viewOffsetState.currentY,
      width,
      height
    );
    viewOffsetState.isApplied = true;
  };

  applyCameraViewOffset(true);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...FALLBACK_CAMERA_PRESETS.cradle.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 3.9;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.42;
  controls.update();

  // Wajib setelah OrbitControls agar scroll halaman vertikal di HP (360px+) tetap mulus
  renderer.domElement.style.touchAction = 'pan-y';

  // Pencahayaan Studio Arsitektural (posisi akan dikalibrasi ulang saat Light_Anchor_* terbaca)
  const hemiLight = new THREE.HemisphereLight(
    initLight.hemiSkyColor,
    initLight.hemiGroundColor,
    initLight.hemiIntensity
  );
  scene.add(hemiLight);

  const windowLight = new THREE.DirectionalLight(
    initLight.windowColor,
    initLight.windowIntensity
  );
  windowLight.position.set(2.4, 1.8, -3.8);
  windowLight.castShadow = !isSmallScreen;
  windowLight.shadow.mapSize.set(1024, 1024);
  windowLight.shadow.camera.near = 0.5;
  windowLight.shadow.camera.far = 14;
  windowLight.shadow.camera.left = -3.2;
  windowLight.shadow.camera.right = 3.2;
  windowLight.shadow.camera.top = 3.2;
  windowLight.shadow.camera.bottom = -3.2;
  windowLight.shadow.bias = -0.0004;
  windowLight.shadow.normalBias = 0.015;
  scene.add(windowLight);

  const overheadLight = new THREE.PointLight(
    initLight.overheadColor,
    initLight.overheadIntensity,
    12,
    1.5
  );
  overheadLight.position.set(0, 3.15, 0);
  scene.add(overheadLight);

  // Lampu sorot inspeksi teknis dari atas mengarah tepat ke kapal (aktif di mode INSPEKSI)
  const inspectSpotTarget = new THREE.Object3D();
  inspectSpotTarget.position.set(0, 0.16, 0);
  scene.add(inspectSpotTarget);

  const inspectSpotLight = new THREE.SpotLight(
    0xeef6ff,
    initLight.spotIntensity,
    8.5,
    0.42,
    0.68,
    1.5
  );
  inspectSpotLight.position.set(0, 3.15, 0.12);
  inspectSpotLight.target = inspectSpotTarget;
  scene.add(inspectSpotLight);

  // Hirarki Kapal (diam stabil di atas cradle; mount position dari Anchor_Boat_Mount)
  const boatMountGroup = new THREE.Group();
  boatMountGroup.rotation.y = boatYawRad;
  boatMountGroup.position.set(0, boatYOffset, 0);
  scene.add(boatMountGroup);

  // 2 PointLight Cyan (#00D4FF) kecil di sekitar mast & lambung (aktif di mode INSPEKSI)
  const cyanMastLight = new THREE.PointLight(
    0x00d4ff,
    initLight.cyanIntensity,
    2.8,
    2.0
  );
  cyanMastLight.position.set(0, 0.36, 0.16);
  boatMountGroup.add(cyanMastLight);

  const cyanHullLight = new THREE.PointLight(
    0x00d4ff,
    initLight.cyanIntensity * 0.85,
    2.4,
    2.0
  );
  cyanHullLight.position.set(0, 0.14, -0.42);
  boatMountGroup.add(cyanHullLight);

  // Preset kamera aktif (akan diisi koordinat aktual dari Cam_Anchor_* pada workshop-artha.glb)
  const cameraPresets = {
    cradle: {
      position: [...FALLBACK_CAMERA_PRESETS.cradle.position],
      target: [...FALLBACK_CAMERA_PRESETS.cradle.target],
    },
    workbench: {
      position: [...FALLBACK_CAMERA_PRESETS.workbench.position],
      target: [...FALLBACK_CAMERA_PRESETS.workbench.target],
    },
    tank: {
      position: [...FALLBACK_CAMERA_PRESETS.tank.position],
      target: [...FALLBACK_CAMERA_PRESETS.tank.target],
    },
    top: {
      position: [...FALLBACK_CAMERA_PRESETS.top.position],
      target: [...FALLBACK_CAMERA_PRESETS.top.target],
    },
  };

  // State simulasi & pencahayaan
  const simState = {
    lighting: initialLightingKey,
    activeCamera: 'cradle',
    autoRotate: !reducedMotion,
    activeHotspotId: null,
    uiHidden: false,
  };

  const currentLightState = {
    exposure: initLight.exposure,
    bgColor: new THREE.Color(initLight.bgColor),
    envIntensity: initLight.envIntensity,
    hemiIntensity: initLight.hemiIntensity,
    hemiSkyColor: new THREE.Color(initLight.hemiSkyColor),
    hemiGroundColor: new THREE.Color(initLight.hemiGroundColor),
    windowIntensity: initLight.windowIntensity,
    windowColor: new THREE.Color(initLight.windowColor),
    overheadIntensity: initLight.overheadIntensity,
    overheadColor: new THREE.Color(initLight.overheadColor),
    spotIntensity: initLight.spotIntensity,
    cyanIntensity: initLight.cyanIntensity,
  };

  const targetLightColors = {
    bgColor: new THREE.Color(initLight.bgColor),
    hemiSkyColor: new THREE.Color(initLight.hemiSkyColor),
    hemiGroundColor: new THREE.Color(initLight.hemiGroundColor),
    windowColor: new THREE.Color(initLight.windowColor),
    overheadColor: new THREE.Color(initLight.overheadColor),
  };

  // Referensi tombol HUD (Desktop Rail + Mobile CTRL Strip disinkronkan bersama)
  const lightingButtons = Array.from(rootEl.querySelectorAll('[data-lighting-btn]'));
  const cameraPresetBtns = Array.from(rootEl.querySelectorAll('[data-camera-preset]'));
  const autoRotateBtns = Array.from(rootEl.querySelectorAll('[data-autorotate-btn]'));
  const resetViewBtns = Array.from(rootEl.querySelectorAll('[data-reset-view-btn]'));
  const fullscreenBtn = rootEl.querySelector('[data-fullscreen-btn]');
  const mobileCtrlBtn = rootEl.querySelector('[data-mobile-ctrl-btn]');
  const mobileCtrlDrawer = rootEl.querySelector('[data-mobile-ctrl-drawer]');

  const setMobileCtrlOpen = (open) => {
    if (!mobileCtrlDrawer || !mobileCtrlBtn) return;
    mobileCtrlDrawer.hidden = !open;
    mobileCtrlBtn.setAttribute('aria-expanded', String(open));
    mobileCtrlBtn.dataset.active = String(open);
  };

  // Smooth camera fly-to tween
  let cameraTween = null;

  const startCameraFlyTo = (targetCamPos, targetLookAt, durationMs = 820) => {
    cameraTween = {
      startTime: performance.now(),
      duration: reducedMotion ? 10 : durationMs,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(
        clamp(targetCamPos[0], ROOM_CAMERA_BOUNDS.minX, ROOM_CAMERA_BOUNDS.maxX),
        clamp(targetCamPos[1], ROOM_CAMERA_BOUNDS.minY, ROOM_CAMERA_BOUNDS.maxY),
        clamp(targetCamPos[2], ROOM_CAMERA_BOUNDS.minZ, ROOM_CAMERA_BOUNDS.maxZ)
      ),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(
        targetLookAt[0],
        targetLookAt[1],
        targetLookAt[2]
      ),
    };
  };

  const onControlsStart = () => {
    cameraTween = null;
    if (simState.activeCamera) {
      simState.activeCamera = null;
      syncUiButtons();
    }
  };
  controls.addEventListener('start', onControlsStart);

  // Crosshair Hotspot (+) & Edge-Anchored Specification Drawer
  const hotspotPins = [];
  const tempHotspotWorld = new THREE.Vector3();
  const tempHotspotProj = new THREE.Vector3();

  const syncEditorialVisualState = () => {
    if (!editorialEl) return;
    editorialEl.dataset.uiHidden = String(simState.uiHidden);
    editorialEl.dataset.dimmed = String(
      !simState.uiHidden && Boolean(simState.activeHotspotId)
    );
  };

  const closeHotspotDrawer = () => {
    simState.activeHotspotId = null;
    if (hotspotDrawerEl) hotspotDrawerEl.hidden = true;
    for (const item of hotspotPins) {
      item.btn.setAttribute('aria-expanded', 'false');
      item.btn.dataset.active = 'false';
      item.wrap.dataset.active = 'false';
    }
    syncEditorialVisualState();
  };

  const focusHotspot = (hotspotId) => {
    const found = hotspots.find((h) => h.id === hotspotId);
    if (!found) return;

    setMobileCtrlOpen(false);
    simState.activeHotspotId = found.id;
    simState.activeCamera = null;
    simState.autoRotate = false;
    controls.autoRotate = false;
    syncUiButtons();

    const mountPos = boatMountGroup.position;
    const camOff = rotateXZ(found.cameraOffset, boatYawRad);
    const tgtOff = rotateXZ(found.targetOffset, boatYawRad);
    startCameraFlyTo(
      [mountPos.x + camOff[0], mountPos.y + camOff[1], mountPos.z + camOff[2]],
      [mountPos.x + tgtOff[0], mountPos.y + tgtOff[1], mountPos.z + tgtOff[2]],
      860
    );

    if (hotspotCodeEl) {
      hotspotCodeEl.textContent = found.code || 'SYS // DETAIL';
    }
    if (hotspotTitleEl) hotspotTitleEl.textContent = found.title || '';
    if (hotspotDescEl) hotspotDescEl.textContent = found.description || '';
    if (hotspotSpecEl) {
      hotspotSpecEl.textContent = found.spec || '';
      hotspotSpecEl.hidden = !found.spec;
    }
    if (hotspotDrawerEl) hotspotDrawerEl.hidden = false;

    for (const item of hotspotPins) {
      const isActive = item.data.id === found.id;
      item.btn.setAttribute('aria-expanded', String(isActive));
      item.btn.dataset.active = String(isActive);
      item.wrap.dataset.active = String(isActive);
    }

    syncEditorialVisualState();
  };

  if (hotspotLayerEl) {
    hotspotLayerEl.innerHTML = '';
    hotspots.forEach((spot, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'group pointer-events-none absolute left-0 top-0 z-10';
      wrap.dataset.active = 'false';
      wrap.style.opacity = '0';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'pointer-events-auto flex h-5 w-5 cursor-pointer items-center justify-center rounded-[1px] border border-white/75 bg-[#060A12]/75 font-mono text-xs leading-none text-[#F8FAFC] transition-colors duration-150 hover:border-[#EAB308] hover:text-[#EAB308] data-[active=true]:border-[#EAB308] data-[active=true]:bg-[#EAB308] data-[active=true]:text-[#060A12]';
      btn.setAttribute('aria-label', `${spot.title}: ${spot.description}`);
      btn.setAttribute('aria-expanded', 'false');
      btn.dataset.active = 'false';
      btn.textContent = '+';

      const label = document.createElement('span');
      label.className =
        'pointer-events-none absolute left-full top-1/2 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-[1px] border border-white/15 bg-[#060A12]/90 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#F8FAFC] opacity-0 transition-opacity duration-150 md:block group-hover:opacity-100 group-data-[active=true]:border-[#EAB308]/60 group-data-[active=true]:text-[#EAB308] group-data-[active=true]:opacity-100';
      label.textContent =
        spot.shortLabel ||
        `${String(index + 1).padStart(2, '0')} / ${(spot.id || 'NODE').toUpperCase()}`;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (simState.activeHotspotId === spot.id) {
          closeHotspotDrawer();
        } else {
          focusHotspot(spot.id);
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(label);
      hotspotLayerEl.appendChild(wrap);

      hotspotPins.push({
        data: spot,
        localVec: new THREE.Vector3(
          spot.position[0],
          spot.position[1],
          spot.position[2]
        ),
        wrap,
        btn,
        label,
      });
    });
  }

  const updateHotspotPositions = () => {
    if (!hotspotPins.length) return;

    boatMountGroup.updateMatrixWorld();
    const topSafe = framingMode === 'hero' ? 68 : 16;
    const bottomSafe = 54;

    for (let i = 0; i < hotspotPins.length; i++) {
      const item = hotspotPins[i];
      tempHotspotWorld.copy(item.localVec);
      boatMountGroup.localToWorld(tempHotspotWorld);
      tempHotspotProj.copy(tempHotspotWorld).project(camera);

      const isBehind = tempHotspotProj.z > 1 || tempHotspotProj.z < -1;
      const sx = (tempHotspotProj.x * 0.5 + 0.5) * width;
      const sy = (-tempHotspotProj.y * 0.5 + 0.5) * height;
      const inView =
        !isBehind &&
        sx >= 16 &&
        sx <= width - 16 &&
        sy >= topSafe &&
        sy <= height - bottomSafe;

      if (!inView) {
        item.wrap.style.opacity = '0';
        item.btn.style.pointerEvents = 'none';
      } else {
        item.wrap.style.opacity = '1';
        item.btn.style.pointerEvents = 'auto';
        item.wrap.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;

        if (sx > width - 140) {
          item.label.style.left = 'auto';
          item.label.style.right = '100%';
          item.label.style.marginLeft = '0';
          item.label.style.marginRight = '8px';
        } else {
          item.label.style.left = '100%';
          item.label.style.right = 'auto';
          item.label.style.marginLeft = '8px';
          item.label.style.marginRight = '0';
        }
      }
    }
  };

  function syncUiButtons() {
    for (const btn of lightingButtons) {
      const active = btn.dataset.lightingBtn === simState.lighting;
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.active = String(active);
    }

    for (const btn of cameraPresetBtns) {
      const active = btn.dataset.cameraPreset === simState.activeCamera;
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.active = String(active);
    }

    for (const btn of autoRotateBtns) {
      btn.setAttribute('aria-pressed', String(simState.autoRotate));
      btn.dataset.active = String(simState.autoRotate);
    }

    if (hideUiBtn) {
      hideUiBtn.setAttribute('aria-pressed', String(simState.uiHidden));
      hideUiBtn.dataset.active = String(simState.uiHidden);
      hideUiBtn.textContent = simState.uiHidden ? 'SHOW UI' : 'HIDE UI';
    }
  }

  const setLighting = (modeKey) => {
    if (!LIGHTING_PRESETS[modeKey]) return;
    simState.lighting = modeKey;
    const preset = LIGHTING_PRESETS[modeKey];
    targetLightColors.bgColor.setHex(preset.bgColor);
    targetLightColors.hemiSkyColor.setHex(preset.hemiSkyColor);
    targetLightColors.hemiGroundColor.setHex(preset.hemiGroundColor);
    targetLightColors.windowColor.setHex(preset.windowColor);
    targetLightColors.overheadColor.setHex(preset.overheadColor);
    syncUiButtons();
  };

  const setCameraPreset = (presetKey) => {
    const preset = cameraPresets[presetKey];
    if (!preset) return;
    closeHotspotDrawer();
    simState.activeCamera = presetKey;
    // Saat melihat sudut spesifik (workbench / tank / top), hentikan auto-rotate agar framing tetap fokus
    if (presetKey !== 'cradle') {
      simState.autoRotate = false;
      controls.autoRotate = false;
    }
    startCameraFlyTo(preset.position, preset.target, 820);
    syncUiButtons();
  };

  const resetView = () => {
    closeHotspotDrawer();
    simState.activeCamera = 'cradle';
    simState.autoRotate = !reducedMotion;
    controls.autoRotate = simState.autoRotate;
    startCameraFlyTo(
      cameraPresets.cradle.position,
      cameraPresets.cradle.target,
      820
    );
    syncUiButtons();
  };

  const toggleAutoRotate = () => {
    simState.autoRotate = !simState.autoRotate;
    controls.autoRotate = simState.autoRotate;
    syncUiButtons();
  };

  const setUiHidden = (hidden) => {
    simState.uiHidden = Boolean(hidden);
    const nextOffset = computeTargetViewOffset(width, height, simState.uiHidden);
    viewOffsetState.targetX = nextOffset.x;
    viewOffsetState.targetY = nextOffset.y;
    if (reducedMotion) {
      applyCameraViewOffset(true);
    }
    syncEditorialVisualState();
    syncUiButtons();
  };

  // Event listeners HUD
  const cleanups = [];
  const bind = (el, event, handler, options) => {
    if (!el) return;
    el.addEventListener(event, handler, options);
    cleanups.push(() => el.removeEventListener(event, handler, options));
  };

  for (const btn of lightingButtons) {
    bind(btn, 'click', () => setLighting(btn.dataset.lightingBtn));
  }
  for (const btn of cameraPresetBtns) {
    bind(btn, 'click', () => setCameraPreset(btn.dataset.cameraPreset));
  }
  for (const btn of autoRotateBtns) {
    bind(btn, 'click', toggleAutoRotate);
  }
  for (const btn of resetViewBtns) {
    bind(btn, 'click', resetView);
  }
  bind(hotspotCloseBtn, 'click', closeHotspotDrawer);
  bind(hideUiBtn, 'click', () => setUiHidden(!simState.uiHidden));

  bind(mobileCtrlBtn, 'click', () => {
    if (!mobileCtrlDrawer) return;
    const willOpen = Boolean(mobileCtrlDrawer.hidden);
    if (willOpen) closeHotspotDrawer();
    setMobileCtrlOpen(willOpen);
  });

  bind(document, 'keydown', (e) => {
    if (e.key === 'Escape' && simState.activeHotspotId) {
      closeHotspotDrawer();
    }
  });

  // Fullscreen opsional (halaman detail purwarupa)
  const canFullscreen = Boolean(
    document.fullscreenEnabled || document.webkitFullscreenEnabled
  );
  if (!canFullscreen && fullscreenBtn) {
    fullscreenBtn.hidden = true;
  }
  bind(fullscreenBtn, 'click', async () => {
    try {
      const fsEl =
        document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl === rootEl) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (rootEl.requestFullscreen) await rootEl.requestFullscreen();
        else if (rootEl.webkitRequestFullscreen)
          rootEl.webkitRequestFullscreen();
      }
    } catch (err) {
      console.warn('[ArthaWorkshop] Fullscreen tidak dapat diaktifkan:', err);
    }
  });
  const onFullscreenChange = () => {
    const isFs =
      (document.fullscreenElement || document.webkitFullscreenElement) ===
      rootEl;
    if (fullscreenBtn) {
      fullscreenBtn.setAttribute('aria-pressed', String(isFs));
      fullscreenBtn.dataset.active = String(isFs);
    }
    handleResize();
  };
  bind(document, 'fullscreenchange', onFullscreenChange);
  bind(document, 'webkitfullscreenchange', onFullscreenChange);

  syncUiButtons();
  syncEditorialVisualState();

  // Muat Paralel `workshop-artha.glb` + `artha-gen1-scratch.glb` dengan Combined Progress Bar
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_DECODER_URL);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const progressState = { workshop: 0, boat: 0 };
  const updateCombinedProgress = () => {
    // 6% untuk inisialisasi modul, 94% untuk progres gabungan kedua GLB
    const combined =
      6 + (progressState.workshop * 0.55 + progressState.boat * 0.45) * 94;
    setLoadProgress(combined);
  };

  const loadGltfWithProgress = (url, key) =>
    new Promise((resolve, reject) => {
      let simulated = 0.08;
      gltfLoader.load(
        url,
        (gltf) => {
          progressState[key] = 1;
          updateCombinedProgress();
          resolve(gltf);
        },
        (xhr) => {
          if (xhr && xhr.lengthComputable && xhr.total > 0) {
            progressState[key] = clamp(xhr.loaded / xhr.total, 0, 0.99);
          } else {
            simulated = Math.min(0.92, simulated + 0.08);
            progressState[key] = simulated;
          }
          updateCombinedProgress();
        },
        (err) => reject(err)
      );
    });

  let workshopRoot = null;
  let boatRoot = null;
  let updateTankWater = null;
  let assetsReady = false;
  let disposed = false;

  Promise.all([
    loadGltfWithProgress(workshopSrc, 'workshop'),
    loadGltfWithProgress(modelSrc, 'boat'),
  ])
    .then(([workshopGltf, boatGltf]) => {
      if (disposed) return;

      // 1. Setup Ruangan Bengkel (skala nyata 1:1 meter)
      workshopRoot = workshopGltf.scene;
      workshopRoot.scale.setScalar(1);
      workshopRoot.updateMatrixWorld(true);

      workshopRoot.traverse((child) => {
        if (child.isMesh) {
          child.receiveShadow = true;
          if (
            child.name !== 'Workshop_Architecture' &&
            child.name !== 'Tank_Water_Surface'
          ) {
            child.castShadow = !isSmallScreen;
          }
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          for (const mat of mats) {
            if (!mat) continue;
            mat.needsUpdate = true;
          }
        }
      });

      scene.add(workshopRoot);

      // Baca anchor posisi dari workshop-artha.glb (dengan fallback aman)
      const readAnchorPos = (name) => {
        const obj = workshopRoot.getObjectByName(name);
        if (!obj) return null;
        return obj.getWorldPosition(new THREE.Vector3());
      };

      const mountAnchor = readAnchorPos('Anchor_Boat_Mount');
      const mountX = mountAnchor ? mountAnchor.x : 0;
      const mountY = mountAnchor ? mountAnchor.y : 0;
      const mountZ = mountAnchor ? mountAnchor.z : 0;

      boatMountGroup.position.set(mountX, mountY + boatYOffset, mountZ);

      const overheadAnchor = readAnchorPos('Light_Anchor_Overhead');
      if (overheadAnchor) {
        overheadLight.position.copy(overheadAnchor);
        inspectSpotLight.position.set(
          overheadAnchor.x,
          overheadAnchor.y,
          overheadAnchor.z + 0.1
        );
      }
      inspectSpotTarget.position.set(mountX, mountY + 0.16, mountZ);

      const windowAnchor = readAnchorPos('Light_Anchor_Window');
      if (windowAnchor) {
        windowLight.position.copy(windowAnchor);
      }

      const camCradle = readAnchorPos('Cam_Anchor_Cradle');
      if (camCradle) {
        cameraPresets.cradle.position = [camCradle.x, camCradle.y, camCradle.z];
      }
      cameraPresets.cradle.target = [mountX, mountY + 0.25, mountZ];

      const camWorkbench = readAnchorPos('Cam_Anchor_Workbench');
      if (camWorkbench) {
        cameraPresets.workbench.position = [
          camWorkbench.x,
          camWorkbench.y,
          camWorkbench.z,
        ];
      }

      const camTank = readAnchorPos('Cam_Anchor_Tank');
      if (camTank) {
        cameraPresets.tank.position = [camTank.x, camTank.y, camTank.z];
      }

      // Posisikan kamera awal tepat di Cam_Anchor_Cradle
      camera.position.set(
        clamp(
          cameraPresets.cradle.position[0],
          ROOM_CAMERA_BOUNDS.minX,
          ROOM_CAMERA_BOUNDS.maxX
        ),
        clamp(
          cameraPresets.cradle.position[1],
          ROOM_CAMERA_BOUNDS.minY,
          ROOM_CAMERA_BOUNDS.maxY
        ),
        clamp(
          cameraPresets.cradle.position[2],
          ROOM_CAMERA_BOUNDS.minZ,
          ROOM_CAMERA_BOUNDS.maxZ
        )
      );
      controls.target.set(...cameraPresets.cradle.target);
      controls.update();

      // Animasi mikro permukaan air tangki uji (Tank_Water_Surface)
      const tankWaterMesh = workshopRoot.getObjectByName('Tank_Water_Surface');
      if (tankWaterMesh) {
        updateTankWater = setupTankWaterRipple(tankWaterMesh);
      }

      // 2. Setup Kapal Artha Gen-1 (skala tepat 1.40 meter, diam stabil di atas bantalan cradle)
      boatRoot = boatGltf.scene;
      boatRoot.updateMatrixWorld(true);

      const rawBox = new THREE.Box3().setFromObject(boatRoot);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const longestDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
      const scaleFactor = 1.4 / longestDim;

      boatRoot.scale.setScalar(scaleFactor);
      boatRoot.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(boatRoot);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

      boatRoot.position.x -= scaledCenter.x;
      boatRoot.position.z -= scaledCenter.z;
      boatRoot.position.y -= scaledBox.min.y;

      boatRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = !isSmallScreen;
          child.receiveShadow = true;
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          for (const mat of mats) {
            if (!mat) continue;
            if (
              'envMapIntensity' in mat &&
              (!mat.envMapIntensity || mat.envMapIntensity < 0.9)
            ) {
              mat.envMapIntensity = 1.05;
            }
            mat.needsUpdate = true;
          }
        }
      });

      boatMountGroup.add(boatRoot);
      assetsReady = true;

      setLoadProgress(100);
      rootEl.dataset.viewerState = 'ready';

      if (loaderEl) {
        loaderEl.style.opacity = '0';
        window.setTimeout(() => {
          if (loaderEl && !disposed) loaderEl.hidden = true;
        }, 320);
      }

      updateHotspotPositions();
      renderer.render(scene, camera);
    })
    .catch((err) => {
      if (disposed) return;
      console.error('[ArthaWorkshop] Gagal memuat aset 3D bengkel/kapal:', err);
      showFallback(
        'Aset 3D bengkel atau purwarupa gagal dimuat. Menampilkan pratinjau visual.'
      );
    });

  // ResizeObserver untuk update aspek, pixelRatio, dan asymmetric viewOffset
  function handleResize() {
    if (disposed) return;
    const newW = canvasHost.clientWidth || rootEl.clientWidth;
    const newH = canvasHost.clientHeight || rootEl.clientHeight;
    if (!newW || !newH) return;

    width = newW;
    height = newH;
    camera.aspect = width / height;

    const nextOffset = computeTargetViewOffset(width, height, simState.uiHidden);
    viewOffsetState.targetX = nextOffset.x;
    viewOffsetState.targetY = nextOffset.y;
    applyCameraViewOffset(true);
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    updateHotspotPositions();
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvasHost);
  } else {
    bind(window, 'resize', handleResize, { passive: true });
  }

  bind(
    renderer.domElement,
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      showFallback(
        'Sesi WebGL terputus. Muat ulang halaman atau lihat pratinjau visual.'
      );
    },
    false
  );

  // IntersectionObserver & Visibility API untuk menghentikan RAF saat keluar viewport
  let isVisible = true;
  let isTabActive = !document.hidden;
  let rafId = 0;

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible && isTabActive && !rafId && !disposed) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(animate);
      }
    },
    { threshold: 0.02 }
  );
  observer.observe(rootEl);

  const onVisibilityChange = () => {
    isTabActive = !document.hidden;
    if (isVisible && isTabActive && !rafId && !disposed) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(animate);
    }
  };
  bind(document, 'visibilitychange', onVisibilityChange);

  // Interpolasi halus transisi mode STUDIO <-> INSPEKSI
  const lerpLighting = (dt) => {
    const preset = LIGHTING_PRESETS[simState.lighting];
    const k = 1 - Math.exp(-dt * 4.2);

    currentLightState.exposure +=
      (preset.exposure - currentLightState.exposure) * k;
    currentLightState.envIntensity +=
      (preset.envIntensity - currentLightState.envIntensity) * k;
    currentLightState.hemiIntensity +=
      (preset.hemiIntensity - currentLightState.hemiIntensity) * k;
    currentLightState.windowIntensity +=
      (preset.windowIntensity - currentLightState.windowIntensity) * k;
    currentLightState.overheadIntensity +=
      (preset.overheadIntensity - currentLightState.overheadIntensity) * k;
    currentLightState.spotIntensity +=
      (preset.spotIntensity - currentLightState.spotIntensity) * k;
    currentLightState.cyanIntensity +=
      (preset.cyanIntensity - currentLightState.cyanIntensity) * k;

    currentLightState.bgColor.lerp(targetLightColors.bgColor, k);
    currentLightState.hemiSkyColor.lerp(targetLightColors.hemiSkyColor, k);
    currentLightState.hemiGroundColor.lerp(targetLightColors.hemiGroundColor, k);
    currentLightState.windowColor.lerp(targetLightColors.windowColor, k);
    currentLightState.overheadColor.lerp(targetLightColors.overheadColor, k);

    renderer.toneMappingExposure = currentLightState.exposure;
    bgColor.copy(currentLightState.bgColor);
    scene.environmentIntensity = currentLightState.envIntensity;

    hemiLight.intensity = currentLightState.hemiIntensity;
    hemiLight.color.copy(currentLightState.hemiSkyColor);
    hemiLight.groundColor.copy(currentLightState.hemiGroundColor);

    windowLight.intensity = currentLightState.windowIntensity;
    windowLight.color.copy(currentLightState.windowColor);

    overheadLight.intensity = currentLightState.overheadIntensity;
    overheadLight.color.copy(currentLightState.overheadColor);

    inspectSpotLight.intensity = currentLightState.spotIntensity;
    cyanMastLight.intensity = currentLightState.cyanIntensity;
    cyanHullLight.intensity = currentLightState.cyanIntensity * 0.85;
  };

  // Loop render utama
  let lastTime = performance.now();
  let elapsed = 0;

  const animate = (now) => {
    if (disposed || !isVisible || !isTabActive) {
      rafId = 0;
      return;
    }

    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    // Transisi halus viewOffset (HIDE UI <-> SHOW UI), clearViewOffset saat kembali ke 0
    const offsetDelta =
      Math.abs(viewOffsetState.targetX - viewOffsetState.currentX) +
      Math.abs(viewOffsetState.targetY - viewOffsetState.currentY);
    if (offsetDelta > 0.25) {
      const ok = 1 - Math.exp(-dt * 7.5);
      viewOffsetState.currentX +=
        (viewOffsetState.targetX - viewOffsetState.currentX) * ok;
      viewOffsetState.currentY +=
        (viewOffsetState.targetY - viewOffsetState.currentY) * ok;
      applyCameraViewOffset(false);
    } else if (
      viewOffsetState.isApplied &&
      viewOffsetState.targetX === 0 &&
      viewOffsetState.targetY === 0
    ) {
      applyCameraViewOffset(true);
    }

    lerpLighting(dt);

    // Animasi mikro permukaan air tangki uji (ringan & halus)
    if (updateTankWater && !reducedMotion) {
      updateTankWater(elapsed);
    }

    // Smooth camera fly-to tween
    if (cameraTween) {
      const progress = clamp(
        (now - cameraTween.startTime) / cameraTween.duration,
        0,
        1
      );
      const eased = easeInOutCubic(progress);
      camera.position.lerpVectors(
        cameraTween.fromPos,
        cameraTween.toPos,
        eased
      );
      controls.target.lerpVectors(
        cameraTween.fromTarget,
        cameraTween.toTarget,
        eased
      );
      if (progress >= 1) {
        cameraTween = null;
      }
    }

    controls.update();

    // Kunci batas kamera indoor agar tidak pernah menembus lantai (Y=-0.82), plafon, atau dinding
    camera.position.x = clamp(
      camera.position.x,
      ROOM_CAMERA_BOUNDS.minX,
      ROOM_CAMERA_BOUNDS.maxX
    );
    camera.position.y = clamp(
      camera.position.y,
      ROOM_CAMERA_BOUNDS.minY,
      ROOM_CAMERA_BOUNDS.maxY
    );
    camera.position.z = clamp(
      camera.position.z,
      ROOM_CAMERA_BOUNDS.minZ,
      ROOM_CAMERA_BOUNDS.maxZ
    );

    if (assetsReady) {
      updateHotspotPositions();
    }

    renderer.render(scene, camera);
  };

  rafId = window.requestAnimationFrame(animate);

  const disposeObjectTree = (root) => {
    if (!root) return;
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        for (const mat of mats) {
          if (!mat) continue;
          for (const key of Object.keys(mat)) {
            const val = mat[key];
            if (val && typeof val === 'object' && val.isTexture) {
              val.dispose();
            }
          }
          mat.dispose();
        }
      }
    });
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    observer.disconnect();
    if (resizeObserver) resizeObserver.disconnect();
    controls.removeEventListener('start', onControlsStart);
    controls.dispose();
    dracoLoader.dispose();

    for (const fn of cleanups) {
      fn();
    }
    cleanups.length = 0;

    if (hotspotLayerEl) hotspotLayerEl.innerHTML = '';

    disposeObjectTree(workshopRoot);
    disposeObjectTree(boatRoot);

    envRenderTarget.dispose();
    renderer.dispose();

    if (renderer.domElement.parentNode === canvasHost) {
      canvasHost.removeChild(renderer.domElement);
    }

    activeInstances.delete(rootEl);
  };

  bind(window, 'pagehide', dispose, { once: true });
  bind(document, 'astro:before-swap', dispose, { once: true });

  const controller = {
    setLighting,
    setCameraPreset,
    focusHotspot,
    closeHotspotDrawer,
    resetView,
    toggleAutoRotate,
    setUiHidden,
    dispose,
  };

  activeInstances.set(rootEl, controller);
  return controller;
}

export function initAllArthaWorkshopViewers() {
  if (typeof document === 'undefined') return [];
  const nodes = document.querySelectorAll('[data-artha-workshop-viewer]');
  return Array.from(nodes).map((node) => initArthaWorkshopViewer(node));
}
