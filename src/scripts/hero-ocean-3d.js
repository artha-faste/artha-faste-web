/**
 * ARTHA FASTE — True 3D Interactive Maritime Hero Scene
 *
 * Alur data & rendering:
 * 1. Mengecek dukungan WebGL; jika tidak tersedia, fallback gambar statis tetap tampil.
 * 2. Mengimpor Three.js & GLTFLoader secara dinamis di client-side (menghindari eksekusi SSR).
 * 3. Membangun Sky Dome, PMREM Environment Map, Pencahayaan Directional + Hemisphere,
 *    serta permukaan laut 3D berbasis 4-layer Gerstner Wave Shader.
 * 4. Memuat model kapal 3D `/models/artha-research-vessel.glb` (material PBR),
 *    menyelaraskan gerak kapal (heave, pitch, roll) dengan ketinggian ombak Gerstner,
 *    serta menganimasikan radar kapal.
 * 5. Mengelola kamera sinematik (mouse parallax halus + scroll parallax) dengan
 *    kualitas adaptif (desktop/tablet/mobile), pause otomatis saat off-screen, dan cleanup penuh.
 */

const MODEL_URL = '/models/artha-research-vessel.glb';

// Parameter 4 gelombang Gerstner yang sama persis antara GPU shader dan JS buoyancy sampler
const WAVES = [
  { dirX: 0.86, dirZ: 0.51, steepness: 0.16, wavelength: 14.0, speed: 1.05 },
  { dirX: 0.35, dirZ: 0.94, steepness: 0.12, wavelength: 9.2, speed: 1.25 },
  { dirX: -0.62, dirZ: 0.78, steepness: 0.09, wavelength: 5.8, speed: 1.45 },
  { dirX: 0.95, dirZ: -0.31, steepness: 0.06, wavelength: 3.6, speed: 1.65 },
];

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

function getQualityProfile(width) {
  if (width < 768) {
    return {
      tier: 'mobile',
      maxDpr: 1.25,
      oceanSegments: 64,
      shadows: false,
      shadowSize: 512,
      fov: 46,
    };
  }
  if (width < 1024) {
    return {
      tier: 'tablet',
      maxDpr: 1.5,
      oceanSegments: 96,
      shadows: true,
      shadowSize: 512,
      fov: 43,
    };
  }
  return {
    tier: 'desktop',
    maxDpr: 2,
    oceanSegments: 128,
    shadows: true,
    shadowSize: 1024,
    fov: 40,
  };
}

/**
 * Menghitung tinggi permukaan ombak Gerstner pada koordinat dunia (x, z) di waktu t.
 * Dipakai untuk simulasi daya apung (buoyancy) kapal agar sinkron dengan shader laut.
 */
function sampleWaveHeight(x, z, time) {
  let y = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const k = (2 * Math.PI) / w.wavelength;
    const c = Math.sqrt(9.8 / k) * w.speed;
    const a = w.steepness / k;
    const phase = k * (w.dirX * x + w.dirZ * z) - c * time;
    y += a * Math.sin(phase);
  }
  return y;
}

function createSkyDome(THREE, sunDirection) {
  const geo = new THREE.SphereGeometry(180, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uZenithColor: { value: new THREE.Color(0x050b14) },
      uMidColor: { value: new THREE.Color(0x0b1728) },
      uHorizonColor: { value: new THREE.Color(0x163252) },
      uSunGlowColor: { value: new THREE.Color(0xd9a52e) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenithColor, smoothstep(0.22, 0.85, h));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunGlowColor * pow(sunAmt, 14.0) * 0.42;
        sky += vec3(1.0, 0.88, 0.65) * pow(sunAmt, 120.0) * 0.85;

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createOceanMesh(THREE, segments, sunDirection) {
  const geo = new THREE.PlaneGeometry(240, 240, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const waveArray = WAVES.map(
    (w) => new THREE.Vector4(w.dirX, w.dirZ, w.steepness, w.wavelength)
  );
  const waveSpeeds = WAVES.map((w) => w.speed);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDirection.clone().normalize() },
      uWaves: { value: waveArray },
      uWaveSpeeds: { value: waveSpeeds },
      uDeepColor: { value: new THREE.Color(0x06101c) },
      uShallowColor: { value: new THREE.Color(0x1264b5) },
      uSkyHorizon: { value: new THREE.Color(0x163252) },
      uSkyZenith: { value: new THREE.Color(0x071222) },
      uSunColor: { value: new THREE.Color(0xf6cf74) },
      uFogColor: { value: new THREE.Color(0x0d1d31) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uWaves[4];
      uniform float uWaveSpeeds[4];

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      vec3 gerstnerWave(vec4 wave, float speed, vec3 p, inout vec3 tangent, inout vec3 binormal) {
        float steepness = wave.z;
        float wavelength = wave.w;
        float k = 6.2831853 / wavelength;
        float c = sqrt(9.8 / k) * speed;
        vec2 d = normalize(wave.xy);
        float f = k * (dot(d, p.xz) - c * uTime);
        float a = steepness / k;

        tangent += vec3(
          -d.x * d.x * (steepness * sin(f)),
          d.x * (steepness * cos(f)),
          -d.x * d.y * (steepness * sin(f))
        );
        binormal += vec3(
          -d.x * d.y * (steepness * sin(f)),
          d.y * (steepness * cos(f)),
          -d.y * d.y * (steepness * sin(f))
        );
        return vec3(
          d.x * (a * cos(f)),
          a * sin(f),
          d.y * (a * cos(f))
        );
      }

      void main() {
        vec3 gridPos = position;
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);
        vec3 disp = vec3(0.0);

        for (int i = 0; i < 4; i++) {
          disp += gerstnerWave(uWaves[i], uWaveSpeeds[i], gridPos, tangent, binormal);
        }

        vec3 displaced = gridPos + disp;
        vNormal = normalize(cross(binormal, tangent));
        vCrest = clamp(disp.y * 1.45 + 0.35, 0.0, 1.0);

        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel untuk refleksi langit pada permukaan air
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        fresnel = clamp(0.06 + 0.94 * fresnel, 0.0, 1.0);

        // Warna dasar air laut dengan sedikit subsurface scattering di puncak gelombang
        vec3 waterBase = mix(uDeepColor, uShallowColor, vCrest * 0.48);

        // Refleksi langit di permukaan air
        vec3 R = reflect(-V, N);
        float skyMix = clamp(R.y * 1.6, 0.0, 1.0);
        vec3 skyReflect = mix(uSkyHorizon, uSkyZenith, skyMix);

        vec3 color = mix(waterBase, skyReflect, fresnel * 0.72);

        // Specular glitter cahaya matahari pada ombak
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 180.0);
        float specBroad = pow(max(dot(N, H), 0.0), 24.0);
        color += uSunColor * (specTight * 1.45 + specBroad * 0.16);

        // Subtle crest foam sheen
        float foam = smoothstep(0.78, 0.98, vCrest) * 0.12;
        color += vec3(0.85, 0.92, 0.98) * foam;

        // Atmospheric horizon fog blending
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * 0.0115, 2.0));
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  return new THREE.Mesh(geo, mat);
}

export async function initHeroOcean3D(container) {
  if (!container || typeof window === 'undefined') return null;
  if (!supportsWebGL()) {
    container.dataset.webglState = 'unsupported';
    return null;
  }

  const fallbackEl = container.parentElement?.querySelector('[data-hero-fallback]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let THREE;
  let GLTFLoader;
  try {
    const [threeMod, loaderMod] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
    ]);
    THREE = threeMod;
    GLTFLoader = loaderMod.GLTFLoader;
  } catch (err) {
    console.warn('[Hero3D] Failed to load Three.js modules:', err);
    return null;
  }

  let width = container.clientWidth || window.innerWidth;
  let height = container.clientHeight || window.innerHeight;
  let profile = getQualityProfile(width);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: profile.tier !== 'mobile',
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('[Hero3D] WebGLRenderer initialization failed:', err);
    container.dataset.webglState = 'failed';
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'block h-full w-full transition-opacity duration-500';
  renderer.domElement.style.opacity = '0';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  container.appendChild(renderer.domElement);
  container.dataset.webglState = 'active';

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d1d31, 0.011);

  const sunDirection = new THREE.Vector3(24, 11, -38).normalize();
  const skyDome = createSkyDome(THREE, sunDirection);
  scene.add(skyDome);

  // Environment reflection map dari sky dome untuk material PBR kapal
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(createSkyDome(THREE, sunDirection));
  const envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
  scene.environment = envRenderTarget.texture;
  pmremGenerator.dispose();

  // Pencahayaan maritim: Directional Sun + Hemisphere Sky/Ocean + Rim Fill
  const sunLight = new THREE.DirectionalLight(0xffe2ae, 2.75);
  sunLight.position.copy(sunDirection).multiplyScalar(42);
  sunLight.castShadow = profile.shadows;
  sunLight.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 90;
  sunLight.shadow.camera.left = -10;
  sunLight.shadow.camera.right = 10;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -10;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0x79b9ef, 0x0b1420, 0.95);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x79b9ef, 0.9);
  rimLight.position.set(-18, 8, 16);
  scene.add(rimLight);

  // Laut 3D
  const oceanMesh = createOceanMesh(THREE, profile.oceanSegments, sunDirection);
  scene.add(oceanMesh);

  // Kamera perspektif sinematik (kapal dominan di sisi kanan, ruang kiri lega untuk teks)
  const camera = new THREE.PerspectiveCamera(profile.fov, width / height, 0.2, 260);

  const getLayoutParams = (w) => {
    if (w < 768) {
      return {
        shipX: 0.35,
        shipZ: -0.8,
        shipRotY: -0.62,
        camPos: new THREE.Vector3(-3.8, 3.6, 12.2),
        lookAt: new THREE.Vector3(0.0, 1.0, -0.5),
      };
    }
    if (w < 1024) {
      return {
        shipX: 1.85,
        shipZ: -0.4,
        shipRotY: -0.68,
        camPos: new THREE.Vector3(-3.6, 3.1, 10.6),
        lookAt: new THREE.Vector3(0.5, 1.05, 0.0),
      };
    }
    return {
      shipX: 2.55,
      shipZ: -0.35,
      shipRotY: -0.68,
      camPos: new THREE.Vector3(-3.8, 2.85, 9.8),
      lookAt: new THREE.Vector3(0.65, 1.15, 0.1),
    };
  };

  let layout = getLayoutParams(width);
  camera.position.copy(layout.camPos);
  camera.lookAt(layout.lookAt);

  // Container grup kapal untuk animasi buoyancy
  const vesselAnchor = new THREE.Group();
  vesselAnchor.position.set(layout.shipX, 0, layout.shipZ);
  vesselAnchor.rotation.y = layout.shipRotY;
  scene.add(vesselAnchor);

  let radarScanner = null;
  let vesselLoaded = false;

  // Muat model 3D .glb secara asynchronous
  const loader = new GLTFLoader();
  loader.load(
    MODEL_URL,
    (gltf) => {
      const model = gltf.scene;
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = profile.shadows;
          child.receiveShadow = profile.shadows;
        }
        if (child.name === 'radar_scanner') {
          radarScanner = child;
        }
      });

      vesselAnchor.add(model);
      vesselLoaded = true;

      // Render frame perdana lalu tampilkan canvas 3D dan sembunyikan fallback secara halus
      renderer.render(scene, camera);
      renderer.domElement.style.opacity = '1';
      if (fallbackEl) {
        fallbackEl.style.opacity = '0';
        fallbackEl.style.pointerEvents = 'none';
      }
    },
    undefined,
    (err) => {
      console.error('[Hero3D] Failed to load GLB vessel model:', err);
      container.dataset.webglState = 'model-error';
    }
  );

  // State interaksi mouse & scroll (halus, non-agresif)
  const pointer = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
  let scrollProgress = 0;

  const onPointerMove = (e) => {
    if (reducedMotion) return;
    const rect = container.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    pointer.targetX = Math.max(-1, Math.min(1, nx));
    pointer.targetY = Math.max(-1, Math.min(1, ny));
  };

  const onScroll = () => {
    if (reducedMotion) return;
    const heroHeight = container.offsetHeight || window.innerHeight;
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / heroHeight));
  };

  const onResize = () => {
    const newW = container.clientWidth || window.innerWidth;
    const newH = container.clientHeight || window.innerHeight;
    if (!newW || !newH) return;

    width = newW;
    height = newH;
    profile = getQualityProfile(width);
    layout = getLayoutParams(width);

    camera.fov = profile.fov;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
    renderer.setSize(width, height);

    vesselAnchor.position.x = layout.shipX;
    vesselAnchor.position.z = layout.shipZ;
    vesselAnchor.rotation.y = layout.shipRotY;

    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Pause loop saat hero keluar viewport atau tab tidak aktif
  let isVisible = true;
  let isTabActive = !document.hidden;
  let rafId = 0;

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  observer.observe(container);

  const onVisibilityChange = () => {
    isTabActive = !document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let lastTime = performance.now();
  let elapsed = 0;

  const updateShipBuoyancy = (t) => {
    const sx = vesselAnchor.position.x;
    const sz = vesselAnchor.position.z;
    const cosY = Math.cos(layout.shipRotY);
    const sinY = Math.sin(layout.shipRotY);

    // Sample 4 titik di sekitar lambung kapal (bow, stern, port, starboard)
    const sampleLocal = (lx, lz) => {
      const wx = sx + lx * cosY + lz * sinY;
      const wz = sz - lx * sinY + lz * cosY;
      return sampleWaveHeight(wx, wz, t);
    };

    const hBow = sampleLocal(0, 3.2);
    const hStern = sampleLocal(0, -3.2);
    const hPort = sampleLocal(-1.1, 0);
    const hStbd = sampleLocal(1.1, 0);

    const avgY = (hBow + hStern + hPort + hStbd) * 0.25;
    vesselAnchor.position.y = avgY - 0.08;

    // Pitch & roll halus mengikuti kemiringan ombak
    const targetPitch = Math.atan2(hStern - hBow, 6.4) * 0.65;
    const targetRoll = Math.atan2(hPort - hStbd, 2.2) * 0.55;

    vesselAnchor.rotation.x += (targetPitch - vesselAnchor.rotation.x) * 0.08;
    vesselAnchor.rotation.z += (targetRoll - vesselAnchor.rotation.z) * 0.08;
  };

  const animate = (now) => {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isVisible || !isTabActive) return;

    if (!reducedMotion) {
      elapsed += dt;
      oceanMesh.material.uniforms.uTime.value = elapsed;

      if (vesselLoaded) {
        updateShipBuoyancy(elapsed);
        if (radarScanner) {
          radarScanner.rotation.y += dt * 1.9;
        }
      }

      // Mouse & scroll camera interpolation
      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.05;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.05;

      const camX =
        layout.camPos.x + pointer.currentX * 0.65 + scrollProgress * 1.4;
      const camY =
        layout.camPos.y - pointer.currentY * 0.35 + scrollProgress * 1.35;
      const camZ = layout.camPos.z - scrollProgress * 1.8;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        layout.lookAt.x + pointer.currentX * 0.18,
        layout.lookAt.y - pointer.currentY * 0.12 - scrollProgress * 0.25,
        layout.lookAt.z
      );
    }

    renderer.render(scene, camera);
  };

  // Mulai render loop (atau 1 frame statis jika reduced-motion aktif)
  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    rafId = window.requestAnimationFrame(animate);
  }

  // Cleanup penuh agar tidak ada memory leak WebGL atau listener tertinggal
  const cleanup = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    observer.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);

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

    envRenderTarget.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  window.addEventListener('pagehide', cleanup, { once: true });
  document.addEventListener('astro:before-swap', cleanup, { once: true });

  return cleanup;
}
