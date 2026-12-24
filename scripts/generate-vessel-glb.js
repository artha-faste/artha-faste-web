import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Polyfill FileReader for Node.js so GLTFExporter can serialize binary GLB
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (typeof this.onloadend === 'function') this.onloadend();
        if (typeof this.onload === 'function') this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const base64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
        if (typeof this.onloadend === 'function') this.onloadend();
        if (typeof this.onload === 'function') this.onload({ target: this });
      });
    }
  };
}

/**
 * Create a lofted, closed, realistic V-hull BufferGeometry.
 * +Z = Bow, -Z = Stern, +Y = Up, +X = Starboard.
 */
function createHullGeometry({
  length = 9.6,
  beam = 2.7,
  depth = 1.15,
  slices = 32,
}) {
  const halfLen = length / 2;
  const halfBeam = beam / 2;

  // Profile points per cross-section (from port sheer -> port chine -> keel -> stbd chine -> stbd sheer)
  const positions = [];
  const indices = [];
  const ringSize = 5;

  const getStation = (t) => {
    // t: 0 (stern) -> 1 (bow)
    const z = -halfLen + t * length;

    // Beam envelope: wide aft/midships, sharp wave-piercing bow
    let widthFactor;
    if (t < 0.35) {
      widthFactor = 0.88 + 0.12 * Math.sin((t / 0.35) * (Math.PI / 2));
    } else {
      const bowT = (t - 0.35) / 0.65;
      widthFactor = Math.pow(1 - Math.pow(bowT, 1.55), 0.72);
    }
    widthFactor = Math.max(0.015, widthFactor);

    // Sheer height rises gracefully toward the bow
    const sheerY = 0.52 + 0.38 * Math.pow(t, 2.1);
    // Keel rises slightly at stern (transom) and sharply at bow stem
    const keelY =
      t < 0.12
        ? -0.42 + (0.12 - t) * 1.1
        : t > 0.82
          ? -0.42 + Math.pow((t - 0.82) / 0.18, 1.7) * 0.88
          : -0.42;

    const chineY = keelY + (sheerY - keelY) * 0.44;
    const sheerX = halfBeam * widthFactor;
    const chineX = sheerX * (t > 0.65 ? 0.68 : 0.82);

    return [
      [-sheerX, sheerY, z], // 0: Port sheer
      [-chineX, chineY, z], // 1: Port chine
      [0, keelY, z],        // 2: Keel
      [chineX, chineY, z],  // 3: Starboard chine
      [sheerX, sheerY, z],  // 4: Starboard sheer
    ];
  };

  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const ring = getStation(t);
    for (const pt of ring) {
      positions.push(pt[0], pt[1], pt[2]);
    }
  }

  // Side & bottom hull quads
  for (let i = 0; i < slices; i++) {
    const rowA = i * ringSize;
    const rowB = (i + 1) * ringSize;
    for (let j = 0; j < ringSize - 1; j++) {
      const a = rowA + j;
      const b = rowA + j + 1;
      const c = rowB + j;
      const d = rowB + j + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Deck cap (connect port sheer [0] to starboard sheer [4])
  for (let i = 0; i < slices; i++) {
    const a = i * ringSize + 0;
    const b = i * ringSize + 4;
    const c = (i + 1) * ringSize + 0;
    const d = (i + 1) * ringSize + 4;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  // Transom cap at stern (i = 0)
  indices.push(0, 4, 1);
  indices.push(1, 4, 3);
  indices.push(1, 3, 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a tapered hull accent stripe along both sides.
 */
function createHullStripe(length = 9.6, beam = 2.7, yOffset = 0.2, height = 0.08, colorMat) {
  const group = new THREE.Group();
  const slices = 24;
  const halfLen = length / 2;
  const halfBeam = beam / 2;

  for (const side of [-1, 1]) {
    const positions = [];
    const indices = [];
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const z = -halfLen + t * length;
      let wf;
      if (t < 0.35) {
        wf = 0.88 + 0.12 * Math.sin((t / 0.35) * (Math.PI / 2));
      } else {
        const bowT = (t - 0.35) / 0.65;
        wf = Math.pow(1 - Math.pow(bowT, 1.55), 0.72);
      }
      wf = Math.max(0.02, wf);
      const x = side * (halfBeam * wf * 0.96 + 0.015);
      const yBase = yOffset + 0.28 * Math.pow(t, 2.1);
      positions.push(x, yBase, z);
      positions.push(x, yBase + height, z);
    }
    for (let i = 0; i < slices; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (side > 0) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, colorMat);
    mesh.name = side > 0 ? 'hull_stripe_stbd' : 'hull_stripe_port';
    group.add(mesh);
  }
  return group;
}

/**
 * Helper to create a cylinder segment between two 3D points (for railings & struts).
 */
function createStrut(p1, p2, radius, material) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function buildResearchVessel() {
  const root = new THREE.Group();
  root.name = 'artha_research_vessel';

  // --- PBR Materials (ARTHA Brand Palette) ---
  const matNavyHull = new THREE.MeshStandardMaterial({
    name: 'DeepNavyHull',
    color: 0x0b1420,
    roughness: 0.36,
    metalness: 0.38,
  });

  const matPearlWhite = new THREE.MeshStandardMaterial({
    name: 'PearlWhiteComposite',
    color: 0xf5f3ed,
    roughness: 0.42,
    metalness: 0.12,
  });

  const matRoyalGold = new THREE.MeshStandardMaterial({
    name: 'RoyalGoldAccent',
    color: 0xd9a52e,
    roughness: 0.28,
    metalness: 0.72,
  });

  const matOceanBlue = new THREE.MeshStandardMaterial({
    name: 'OceanBlueAccent',
    color: 0x1264b5,
    roughness: 0.35,
    metalness: 0.45,
  });

  const matDeckNonSkid = new THREE.MeshStandardMaterial({
    name: 'DeckNonSkid',
    color: 0x1a293d,
    roughness: 0.78,
    metalness: 0.15,
  });

  const matGlass = new THREE.MeshStandardMaterial({
    name: 'TintedBridgeGlass',
    color: 0x06101c,
    roughness: 0.08,
    metalness: 0.92,
  });

  const matStainless = new THREE.MeshStandardMaterial({
    name: 'StainlessSteel',
    color: 0xb8c4d0,
    roughness: 0.24,
    metalness: 0.88,
  });

  const matSolar = new THREE.MeshStandardMaterial({
    name: 'SolarArray',
    color: 0x0d213a,
    roughness: 0.18,
    metalness: 0.65,
  });

  const matNavRed = new THREE.MeshStandardMaterial({
    name: 'NavLightPort',
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const matNavGreen = new THREE.MeshStandardMaterial({
    name: 'NavLightStarboard',
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const matNavWhite = new THREE.MeshStandardMaterial({
    name: 'NavLightMasthead',
    color: 0xf5f3ed,
    emissive: 0xf5f3ed,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // 1. HULL
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  const hullMesh = new THREE.Mesh(createHullGeometry({ length: 9.6, beam: 2.7 }), matNavyHull);
  hullMesh.name = 'main_hull';
  hullGroup.add(hullMesh);

  // Royal Gold waterline boot-top & Ocean Blue sheer accent
  hullGroup.add(createHullStripe(9.55, 2.66, 0.06, 0.075, matRoyalGold));
  hullGroup.add(createHullStripe(9.55, 2.69, 0.42, 0.055, matOceanBlue));

  // Raised Pearl White foredeck coaming
  const foreDeck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 3.6), matPearlWhite);
  foreDeck.position.set(0, 0.64, 1.55);
  foreDeck.name = 'foredeck_plate';
  hullGroup.add(foreDeck);

  // Aft non-skid working deck
  const aftDeck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 3.4), matDeckNonSkid);
  aftDeck.position.set(0, 0.56, -2.5);
  aftDeck.name = 'aft_working_deck';
  hullGroup.add(aftDeck);

  // Aft Solar / Sensor Power Panels
  for (const sx of [-0.56, 0.56]) {
    const solar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 1.65), matSolar);
    solar.position.set(sx, 0.62, -2.55);
    solar.name = sx < 0 ? 'solar_panel_port' : 'solar_panel_stbd';
    hullGroup.add(solar);
  }

  root.add(hullGroup);

  // 2. SUPERSTRUCTURE / AUTONOMOUS BRIDGE
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'bridge_group';

  // Lower cabin module
  const lowerCabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.68, 2.75), matPearlWhite);
  lowerCabin.position.set(0, 0.94, 0.25);
  lowerCabin.name = 'cabin_lower';
  bridgeGroup.add(lowerCabin);

  // Forward raked nose fairing
  const noseShape = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 1.0), matPearlWhite);
  noseShape.position.set(0, 0.88, 1.65);
  noseShape.rotation.x = 0.28;
  noseShape.name = 'cabin_nose';
  bridgeGroup.add(noseShape);

  // Upper command / autonomous sensor bridge
  const upperBridge = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 1.95), matPearlWhite);
  upperBridge.position.set(0, 1.48, 0.15);
  upperBridge.name = 'bridge_upper';
  bridgeGroup.add(upperBridge);

  // Wrap-around tinted bridge glass
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 1.82), matGlass);
  frontGlass.position.set(0, 1.49, 0.25);
  frontGlass.name = 'bridge_windows';
  bridgeGroup.add(frontGlass);

  // Deep Navy bridge roof overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.11, 2.25), matNavyHull);
  roof.position.set(0, 1.8, 0.12);
  roof.name = 'bridge_roof';
  bridgeGroup.add(roof);

  // Royal Gold signature trim stripe along cabin
  const cabinTrim = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 2.78), matRoyalGold);
  cabinTrim.position.set(0, 1.24, 0.25);
  cabinTrim.name = 'cabin_gold_trim';
  bridgeGroup.add(cabinTrim);

  // Side Navigation Lights (Port Red / Starboard Green)
  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matNavRed);
  portLight.position.set(-0.96, 1.52, 0.72);
  portLight.name = 'nav_light_port';
  bridgeGroup.add(portLight);

  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matNavGreen);
  stbdLight.position.set(0.96, 1.52, 0.72);
  stbdLight.name = 'nav_light_stbd';
  bridgeGroup.add(stbdLight);

  // Forward EO/FLIR Optical Sensor Turret on cabin brow
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 16), matNavyHull);
  turretBase.position.set(0, 1.26, 1.85);
  bridgeGroup.add(turretBase);

  const turretBall = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), matPearlWhite);
  turretBall.position.set(0, 1.4, 1.85);
  turretBall.name = 'flir_turret';
  bridgeGroup.add(turretBall);

  const turretLens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), matGlass);
  turretLens.rotation.x = Math.PI / 2;
  turretLens.position.set(0, 1.4, 1.98);
  bridgeGroup.add(turretLens);

  root.add(bridgeGroup);

  // 3. SENSOR & RADAR MAST
  const mastGroup = new THREE.Group();
  mastGroup.name = 'mast_group';

  // Main mast pillar (raked slightly aft)
  const mastPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.28), matNavyHull);
  mastPillar.position.set(0, 2.55, -0.25);
  mastPillar.rotation.x = -0.14;
  mastPillar.name = 'mast_pillar';
  mastGroup.add(mastPillar);

  // Cross-tree yardarm
  const yardarm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.1), matPearlWhite);
  yardarm.position.set(0, 2.85, -0.29);
  yardarm.name = 'mast_yardarm';
  mastGroup.add(yardarm);

  // Rotating X-Band Marine Radar Scanner (named for runtime animation)
  const radarGroup = new THREE.Group();
  radarGroup.name = 'radar_scanner';
  radarGroup.position.set(0, 3.02, -0.27);

  const radarPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.16, 14), matNavyHull);
  radarGroup.add(radarPedestal);

  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.16), matPearlWhite);
  radarBar.position.y = 0.12;
  radarGroup.add(radarBar);

  const radarTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 0.17), matRoyalGold);
  radarTrim.position.y = 0.12;
  radarGroup.add(radarTrim);

  mastGroup.add(radarGroup);

  // 360-degree LiDAR Dome at masthead
  const lidarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), matNavyHull);
  lidarBase.position.set(0, 3.36, -0.36);
  lidarBase.name = 'lidar_sensor';
  mastGroup.add(lidarBase);

  const lidarGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 16), matGlass);
  lidarGlass.position.set(0, 3.36, -0.36);
  mastGroup.add(lidarGlass);

  // Masthead white all-round nav light
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), matNavWhite);
  mastLight.position.set(0, 3.47, -0.36);
  mastGroup.add(mastLight);

  // Satcom Radome on bridge roof aft
  const radome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), matPearlWhite);
  radome.scale.set(1, 0.85, 1);
  radome.position.set(0.45, 2.02, -0.62);
  radome.name = 'satcom_radome';
  mastGroup.add(radome);

  // Twin GNSS/GPS Mushroom Antennas & VHF Whip Antennas on yardarm
  for (const sx of [-0.62, 0.62]) {
    const gnss = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.08, 12), matPearlWhite);
    gnss.position.set(sx, 2.94, -0.29);
    mastGroup.add(gnss);

    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.72, 6), matStainless);
    whip.position.set(sx * 0.85, 3.22, -0.31);
    mastGroup.add(whip);
  }

  root.add(mastGroup);

  // 4. RAILINGS & AFT RESEARCH GANTRY
  const deckHardware = new THREE.Group();
  deckHardware.name = 'deck_hardware';

  // Bow & side safety railings
  const railPosts = [
    [-0.08, 0.88, 4.45],
    [-0.58, 0.78, 3.4],
    [-0.95, 0.66, 2.1],
    [-1.12, 0.58, -1.2],
    [-1.08, 0.56, -4.3],
  ];

  for (const side of [-1, 1]) {
    const pts = railPosts.map(([x, y, z]) => new THREE.Vector3(side * Math.abs(x), y, z));
    for (let i = 0; i < pts.length; i++) {
      const base = pts[i];
      const top = base.clone().add(new THREE.Vector3(0, 0.34, 0));
      deckHardware.add(createStrut(base, top, 0.018, matStainless));
      if (i < pts.length - 1) {
        const nextTop = pts[i + 1].clone().add(new THREE.Vector3(0, 0.34, 0));
        deckHardware.add(createStrut(top, nextTop, 0.02, matStainless));
      }
    }
  }
  // Connect bow pulpit
  deckHardware.add(
    createStrut(
      new THREE.Vector3(-0.08, 1.22, 4.45),
      new THREE.Vector3(0.08, 1.22, 4.45),
      0.02,
      matStainless
    )
  );

  // Stern A-Frame Autonomous Sensor Deployment Gantry
  const gantryLeftBase = new THREE.Vector3(-0.88, 0.58, -4.35);
  const gantryRightBase = new THREE.Vector3(0.88, 0.58, -4.35);
  const gantryLeftTop = new THREE.Vector3(-0.72, 1.85, -4.55);
  const gantryRightTop = new THREE.Vector3(0.72, 1.85, -4.55);

  deckHardware.add(createStrut(gantryLeftBase, gantryLeftTop, 0.045, matRoyalGold));
  deckHardware.add(createStrut(gantryRightBase, gantryRightTop, 0.045, matRoyalGold));
  deckHardware.add(createStrut(gantryLeftTop, gantryRightTop, 0.05, matNavyHull));

  // Twin Stern Waterjet / Thruster Pods
  for (const sx of [-0.46, 0.46]) {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.19, 0.42, 14),
      matNavyHull
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(sx, 0.08, -4.85);
    nozzle.name = sx < 0 ? 'thruster_port' : 'thruster_stbd';
    deckHardware.add(nozzle);
  }

  root.add(deckHardware);

  // Enable shadow flags on all meshes
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return root;
}

const vessel = buildResearchVessel();
const exporter = new GLTFExporter();

exporter.parse(
  vessel,
  (result) => {
    const outDir = path.resolve('public/models');
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, 'artha-research-vessel.glb');
    fs.writeFileSync(outPath, Buffer.from(result));
    const stats = fs.statSync(outPath);
    console.log(`Generated ${outPath} (${(stats.size / 1024).toFixed(1)} KB)`);
  },
  (err) => {
    console.error('GLTFExporter error:', err);
    process.exit(1);
  },
  { binary: true }
);
