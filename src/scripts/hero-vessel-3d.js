import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * ARTHA FASTE - Hero 3D sederhana.
 *
 * Tujuan: menampilkan model kapal riset GLB (`/models/artha-research-vessel.glb`)
 * sebagai identitas visual tim, dengan laut prosedural minimal dan interaksi
 * parallax mouse yang halus. Bukan simulator laut; kompleksitas sengaja dijaga
 * rendah agar ringan dan mudah dirawat.
 *
 * Alur data: initHeroVessel3D(container) -> cek WebGL -> render loop -> cleanup
 * saat halaman ditukar. Bila WebGL gagal, canvas tidak pernah dibuat; bila GLB
 * gagal dimuat, canvas dibuang agar gambar statis (data-hero-fallback) tampil.
 */

const MODEL_URL = '/models/artha-research-vessel.glb';

// Warna langit (horizon, tengah, zenit) untuk latar & environment kapal.
const SKY_HORIZON = new THREE.Color(0x2a4a6b);
const SKY_MID = new THREE.Color(0x14283e);
const SKY_ZENITH = new THREE.Color(0x07111c);
// Glow hangat di cakrawala belakang kapal (amber redup, bukan matahari terik).
const HORIZON_GLOW = new THREE.Color(0xf6b000);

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

function showFallback(container) {
  const fallback = container.parentElement?.querySelector('[data-hero-fallback]');
  if (!fallback) return;
  const src = fallback.dataset.src || fallback.getAttribute('src');
  if (src && !fallback.getAttribute('src')) fallback.setAttribute('src', src);
  fallback.classList.remove('opacity-0');
  fallback.style.opacity = '1';
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(180, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uHorizon: { value: SKY_HORIZON },
      uMid: { value: SKY_MID },
      uZenith: { value: SKY_ZENITH },
      uGlow: { value: HORIZON_GLOW },
      uGlowDir: { value: new THREE.Vector3(-0.55, 0.06, -0.83).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHorizon;
      uniform vec3 uMid;
      uniform vec3 uZenith;
      uniform vec3 uGlow;
      uniform vec3 uGlowDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.25, h));
        sky = mix(sky, uZenith, smoothstep(0.2, 0.8, h));
        // Glow hangat redup di sekitar arah cakrawala belakang kapal.
        float glow = pow(max(dot(normalize(vDir), normalize(uGlowDir)), 0.0), 3.0);
        sky += uGlow * glow * 0.85 * smoothstep(0.45, 0.0, h);
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createOceanMesh(segments) {
  const geo = new THREE.PlaneGeometry(160, 160, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0f3552,
    roughness: 0.28,
    metalness: 0.55,
  });
  return new THREE.Mesh(geo, mat);
}

function createLayout(width) {
  if (width < 768) {
    return {
      shipPos: [0.4, 0, -0.8],
      shipRotY: -0.62,
      camPos: [-3.4, 3.4, 11.8],
      lookAt: [0.0, 1.1, -0.4],
    };
  }
  // Desktop: kapal digeser lebih ke kanan supaya ada whitespace jelas
  // antara headline (kiri) dan objek 3D (kanan).
  return {
    shipPos: [3.6, 0, -0.3],
    shipRotY: -0.68,
    camPos: [-3.8, 2.9, 9.8],
    lookAt: [1.15, 1.15, 0.1],
  };
}

export async function initHeroVessel3D(container) {
  if (!container || typeof window === 'undefined') return null;
  if (!supportsWebGL()) {
    container.dataset.webglState = 'unsupported';
    showFallback(container);
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  let layout = createLayout(width);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: width >= 768, alpha: false });
  } catch (err) {
    console.warn('[Hero3D] Renderer gagal diinisialisasi:', err);
    container.dataset.webglState = 'failed';
    showFallback(container);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = 'block h-full w-full';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  // Canvas mulai transparan; muncul setelah model GLB siap (lihat onLoad di bawah).
  renderer.domElement.style.opacity = '0';
  renderer.domElement.style.transition = 'opacity 700ms ease';
  container.appendChild(renderer.domElement);
  container.dataset.webglState = 'active';

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d1b2a, 26, 120);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 320);
  camera.position.set(...layout.camPos);
  camera.lookAt(...layout.lookAt);

  // Sky dome dipakai juga sebagai environment map agar material PBR kapal hidup.
  const skyDome = createSkyDome();
  scene.add(skyDome);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(createSkyDome());
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();

  // Pencahayaan: key sun + ambient hemisphere, cukup untuk material kapal PBR.
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
  sun.position.set(-18, 22, 14);
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0x6d9dc8, 0x0b1420, 0.75);
  scene.add(hemi);

  // Warm rim + underglow: menyatukan kapal dengan air dan memisahkan
  // siluet tiang dari langit. Warna #f6b000 (royal gold) intensitas rendah.
  const warmRim = new THREE.PointLight(0xf6b000, 140, 50, 2);
  warmRim.position.set(-10, 5, -11);
  scene.add(warmRim);

  const underGlow = new THREE.PointLight(0xf6b000, 55, 28, 2);
  underGlow.position.set(1.4, -1.6, 2.4);
  scene.add(underGlow);

  // Fill dingin lembut dari kanan supaya sisi gelap kapal tidak hilang
  // menyatu dengan latar (memperjelas siluet tiang & radar).
  const coolFill = new THREE.DirectionalLight(0x6d9dc8, 0.9);
  coolFill.position.set(10, 8, 6);
  scene.add(coolFill);

  // Laut: plane besar dengan gelombang sinus kecil di level vertex.
  const ocean = createOceanMesh(width < 768 ? 48 : 72);
  scene.add(ocean);

  const oceanBase = ocean.geometry.attributes.position;
  const oceanVerts = Array.from({ length: oceanBase.count }, (_, i) => ({
    x: oceanBase.getX(i),
    z: oceanBase.getZ(i),
  }));

  // Anchor kapal: naik-turun mengikuti ombak, radar berputar dari dalam GLB.
  const vesselAnchor = new THREE.Group();
  vesselAnchor.position.set(...layout.shipPos);
  vesselAnchor.rotation.y = layout.shipRotY;
  scene.add(vesselAnchor);

  let radarScanner = null;

  new GLTFLoader().load(
    MODEL_URL,
    (gltf) => {
      gltf.scene.traverse((child) => {
        if (child.name === 'radar_scanner') radarScanner = child;
      });
      vesselAnchor.add(gltf.scene);
      // Model siap: tampilkan canvas, batalkan fallback (data-src dihapus agar
      // gambar statis tidak pernah diunduh saat WebGL+GLB berhasil).
      renderer.domElement.style.opacity = '1';
      const fallback = container.parentElement?.querySelector('[data-hero-fallback]');
      if (fallback) {
        fallback.removeAttribute('data-src');
        fallback.style.opacity = '0';
        fallback.style.pointerEvents = 'none';
      }
    },
    undefined,
    (err) => {
      console.error('[Hero3D] Gagal memuat model GLB:', err);
      container.dataset.webglState = 'model-error';
      // Gagal muat: buang canvas supaya fallback statis yang tampil.
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      showFallback(container);
    }
  );

  // Interaksi: pointer parallax halus, nonaktif untuk reduced motion & sentuh.
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  const onPointerMove = (event) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = container.getBoundingClientRect();
    pointer.tx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    pointer.ty = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (!w || !h) return;
    layout = createLayout(w);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    vesselAnchor.position.set(...layout.shipPos);
    vesselAnchor.rotation.y = layout.shipRotY;
  };
  window.addEventListener('resize', onResize, { passive: true });

  // Render loop berhenti saat hero keluar viewport atau tab tidak aktif.
  let visible = true;
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  observer.observe(container);

  const onVisibility = () => {
    visible = !document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibility);

  const clock = new THREE.Clock();
  let rafId = 0;

  const animate = () => {
    rafId = requestAnimationFrame(animate);
    if (!visible) return;

    const t = clock.getElapsedTime();

    // Gelombang: jumlah sinus kecil di level vertex (murah, cukup untuk hero).
    for (let i = 0; i < oceanVerts.length; i++) {
      const v = oceanVerts[i];
      const y =
        Math.sin(v.x * 0.28 + t * 0.9) * 0.14 +
        Math.cos(v.z * 0.34 + t * 0.7) * 0.11;
      oceanBase.setY(i, y);
    }
    oceanBase.needsUpdate = true;
    ocean.geometry.computeVertexNormals();

    // Kapal mengapung halus mengikuti fase gelombang utama.
    vesselAnchor.position.y = Math.sin(t * 0.85) * 0.09;
    vesselAnchor.rotation.z = Math.sin(t * 0.7) * 0.02;
    vesselAnchor.rotation.x = Math.sin(t * 0.6 + 0.4) * 0.015;

    if (radarScanner) radarScanner.rotation.y += 0.02;

    // Parallax kamera halus mengikuti pointer.
    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;
    camera.position.set(
      layout.camPos[0] + pointer.x * 0.5,
      layout.camPos[1] - pointer.y * 0.25,
      layout.camPos[2]
    );
    camera.lookAt(...layout.lookAt);

    renderer.render(scene, camera);
  };

  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    animate();
  }

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    observer.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  window.addEventListener('pagehide', cleanup, { once: true });
  document.addEventListener('astro:before-swap', cleanup, { once: true });

  return cleanup;
}
