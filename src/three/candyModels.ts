import * as THREE from 'three';
import {CANDY_META} from '../data/levels';
import {CandyColor, SpecialType} from '../types/candy';

export interface CandyModelAssets {
  sugarBump: THREE.CanvasTexture;
  geometries: Record<string, THREE.BufferGeometry>;
  materials: Record<string, THREE.Material>;
  dispose: () => void;
}

function makeHeartGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.32);
  s.bezierCurveTo(0.32, -0.1, 0.36, 0.24, 0.18, 0.31);
  s.bezierCurveTo(0.06, 0.36, 0.01, 0.24, 0, 0.20);
  s.bezierCurveTo(-0.01, 0.24, -0.06, 0.36, -0.18, 0.31);
  s.bezierCurveTo(-0.36, 0.24, -0.32, -0.1, 0, -0.32);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 18,
  });
  geo.center();
  return geo;
}

function makeDiamondGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.34);
  s.quadraticCurveTo(0.18, 0.16, 0.31, 0);
  s.quadraticCurveTo(0.18, -0.16, 0, -0.34);
  s.quadraticCurveTo(-0.18, -0.16, -0.31, 0);
  s.quadraticCurveTo(-0.18, 0.16, 0, 0.34);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.075,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

function makeStarGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const points = 5;
  const outer = 0.34;
  const inner = 0.18;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.065,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

function makePillowGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const r = 0.14;
  const w = 0.27;
  const h = 0.27;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

function makeFlowerGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const lobes = 6;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rad = 0.265 + Math.cos(a * lobes) * 0.08;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

function makeBonbonLathe(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, -0.22),
    new THREE.Vector2(0.24, -0.20),
    new THREE.Vector2(0.36, -0.09),
    new THREE.Vector2(0.31, -0.03),
    new THREE.Vector2(0.31, 0.03),
    new THREE.Vector2(0.36, 0.09),
    new THREE.Vector2(0.24, 0.20),
    new THREE.Vector2(0.005, 0.22),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.rotateX(Math.PI / 2);
  return geo;
}

export function createCandyModelAssets(sugarBump: THREE.CanvasTexture): CandyModelAssets {
  const geometries: Record<string, THREE.BufferGeometry> = {
    heart: makeHeartGeometry(),
    diamond: makeDiamondGeometry(),
    star: makeStarGeometry(),
    pillow: makePillowGeometry(),
    flower: makeFlowerGeometry(),
    bonbon: makeBonbonLathe(),
    pip: new THREE.SphereGeometry(0.07, 14, 12),
    leaf: new THREE.ConeGeometry(0.08, 0.18, 8),
    stripeBand: new THREE.TorusGeometry(0.36, 0.038, 12, 28),
    stripeCore: new THREE.BoxGeometry(0.76, 0.095, 0.34),
    wrapRing: new THREE.TorusGeometry(0.41, 0.05, 12, 24),
    wrapWing: new THREE.ConeGeometry(0.14, 0.22, 6),
    truffle: new THREE.SphereGeometry(0.35, 24, 20),
    sprinkle: new THREE.OctahedronGeometry(0.068, 0),
    crownBase: new THREE.CylinderGeometry(0.27, 0.22, 0.16, 16),
    crownSpike: new THREE.ConeGeometry(0.075, 0.22, 6),
    crownCushion: new THREE.CylinderGeometry(0.34, 0.3, 0.14, 18),
    lockRing: new THREE.TorusGeometry(0.39, 0.042, 10, 24),
    frostBase: new THREE.BoxGeometry(0.86, 0.36, 0.86),
    frostTop: new THREE.BoxGeometry(0.72, 0.22, 0.72),
    frostSwirl: new THREE.SphereGeometry(0.16, 12, 10),
    jellyPad: new THREE.BoxGeometry(0.92, 0.11, 0.92),
    ring: new THREE.TorusGeometry(0.43, 0.032, 10, 28),
    macaronCream: new THREE.CylinderGeometry(0.33, 0.33, 0.09, 24),
  };

  const materials: Record<string, THREE.Material> = {
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xf4c24d,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
    silverCream: new THREE.MeshPhysicalMaterial({
      color: 0xf7e8d8,
      metalness: 0.04,
      roughness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.7,
    }),
    leafGreen: new THREE.MeshPhysicalMaterial({
      color: 0x0c8c53,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.5,
      envMapIntensity: 0.7,
    }),
    darkChocolate: new THREE.MeshPhysicalMaterial({
      color: 0x2b1322,
      roughness: 0.24,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      bumpMap: sugarBump,
      bumpScale: 0.015,
    }),
    stripeWhite: new THREE.MeshStandardMaterial({
      color: 0xfff9ee,
      emissive: 0xffdf99,
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.2,
    }),
    wrapGold: new THREE.MeshPhysicalMaterial({
      color: 0xfcd34d,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 1.0,
    }),
    syrupLock: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      metalness: 0.65,
      roughness: 0.16,
      clearcoat: 1.0,
    }),
    frosting1: new THREE.MeshPhysicalMaterial({
      color: 0xfff3e8,
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.25,
      bumpMap: sugarBump,
      bumpScale: 0.025,
    }),
    frosting2: new THREE.MeshPhysicalMaterial({
      color: 0xe6d2c3,
      roughness: 0.72,
      metalness: 0.0,
      clearcoat: 0.15,
      bumpMap: sugarBump,
      bumpScale: 0.035,
    }),
    velvetRed: new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      roughness: 0.78,
      metalness: 0.05,
    }),
    jelly1: new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    }),
    jelly2: new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.85,
      clearcoat: 1.0,
    }),
  };

  for (const [key, meta] of Object.entries(CANDY_META)) {
    materials[`candy_${key}`] = new THREE.MeshPhysicalMaterial({
      color: meta.hex,
      emissive: meta.emissive,
      emissiveIntensity: 0.08,
      roughness: 0.16,
      metalness: 0.1,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.85,
    });
  }

  return {
    sugarBump,
    geometries,
    materials,
    dispose: () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}

export function buildCandyPieceGroup(
  assets: CandyModelAssets,
  color: CandyColor,
  special: SpecialType,
  isIngredient = false,
  locked = false,
): THREE.Group {
  const group = new THREE.Group();

  if (isIngredient) {
    // Golden Royal Crown on crimson velvet cushion
    const cushion = new THREE.Mesh(assets.geometries.crownCushion, assets.materials.velvetRed);
    cushion.rotation.x = Math.PI / 2;
    cushion.position.z = -0.06;
    cushion.castShadow = true;
    group.add(cushion);

    const base = new THREE.Mesh(assets.geometries.crownBase, assets.materials.gold);
    base.rotation.x = Math.PI / 2;
    base.position.z = 0.06;
    base.castShadow = true;
    group.add(base);

    const jewelColors: CandyColor[] = ['ruby', 'emerald', 'sapphire', 'amber', 'amethyst'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(assets.geometries.crownSpike, assets.materials.gold);
      spike.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.14);
      spike.rotation.z = a - Math.PI / 2;
      spike.rotation.x = Math.PI * 0.2;
      group.add(spike);

      const gem = new THREE.Mesh(assets.geometries.pip, assets.materials[`candy_${jewelColors[i]}`]);
      gem.scale.setScalar(0.8);
      gem.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.12);
      group.add(gem);
    }

    const topPearl = new THREE.Mesh(assets.geometries.pip, assets.materials.silverCream);
    topPearl.position.set(0, 0, 0.22);
    group.add(topPearl);
    return group;
  }

  if (special === 'color-bomb') {
    const core = new THREE.Mesh(assets.geometries.truffle, assets.materials.darkChocolate);
    core.castShadow = true;
    group.add(core);

    const eqRing = new THREE.Mesh(assets.geometries.stripeBand, assets.materials.gold);
    eqRing.scale.setScalar(1.0);
    group.add(eqRing);

    const colors: CandyColor[] = ['ruby', 'amber', 'emerald', 'sapphire', 'amethyst', 'coral'];
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
      const r = 0.34;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      const sp = new THREE.Mesh(
        assets.geometries.sprinkle,
        assets.materials[`candy_${colors[i % colors.length]}`],
      );
      sp.position.set(x, y, z);
      sp.lookAt(x * 2, y * 2, z * 2);
      group.add(sp);
    }
    return group;
  }

  const candyMat = assets.materials[`candy_${color}`];

  // Primary composite multi-part silhouettes per candy type
  if (color === 'ruby') {
    const heart = new THREE.Mesh(assets.geometries.heart, candyMat);
    heart.scale.setScalar(0.96);
    heart.castShadow = true;
    group.add(heart);

    const leafL = new THREE.Mesh(assets.geometries.leaf, assets.materials.leafGreen);
    leafL.position.set(-0.08, 0.28, 0.14);
    leafL.rotation.set(0.3, 0, 0.85);
    group.add(leafL);

    const leafR = new THREE.Mesh(assets.geometries.leaf, assets.materials.leafGreen);
    leafR.position.set(0.08, 0.28, 0.14);
    leafR.rotation.set(0.3, 0, -0.85);
    group.add(leafR);

    const shine = new THREE.Mesh(assets.geometries.pip, assets.materials.silverCream);
    shine.scale.set(0.75, 0.5, 0.45);
    shine.position.set(-0.14, 0.08, 0.23);
    group.add(shine);
  } else if (color === 'amber') {
    const body = new THREE.Mesh(assets.geometries.diamond, candyMat);
    body.scale.setScalar(0.98);
    body.castShadow = true;
    group.add(body);

    const inner = new THREE.Mesh(assets.geometries.diamond, assets.materials.silverCream);
    inner.scale.set(0.42, 0.42, 0.55);
    inner.position.z = 0.09;
    group.add(inner);

    const core = new THREE.Mesh(assets.geometries.pip, assets.materials.gold);
    core.position.z = 0.22;
    core.scale.setScalar(0.95);
    group.add(core);
  } else if (color === 'emerald') {
    const star = new THREE.Mesh(assets.geometries.star, candyMat);
    star.scale.setScalar(1.02);
    star.castShadow = true;
    group.add(star);

    const inner = new THREE.Mesh(assets.geometries.star, assets.materials.silverCream);
    inner.scale.set(0.48, 0.48, 0.58);
    inner.rotation.z = Math.PI / 5;
    inner.position.z = 0.09;
    group.add(inner);

    const center = new THREE.Mesh(assets.geometries.pip, candyMat);
    center.position.z = 0.24;
    center.scale.setScalar(0.85);
    group.add(center);
  } else if (color === 'sapphire') {
    const pillow = new THREE.Mesh(assets.geometries.pillow, candyMat);
    pillow.scale.setScalar(0.95);
    pillow.castShadow = true;
    group.add(pillow);

    const frame = new THREE.Mesh(assets.geometries.pillow, assets.materials.gold);
    frame.scale.set(0.62, 0.62, 0.35);
    frame.position.z = 0.14;
    group.add(frame);

    const pearl = new THREE.Mesh(assets.geometries.pip, assets.materials.silverCream);
    pearl.scale.setScalar(1.3);
    pearl.position.z = 0.21;
    group.add(pearl);
  } else if (color === 'amethyst') {
    const bonbon = new THREE.Mesh(assets.geometries.bonbon, candyMat);
    bonbon.scale.setScalar(0.96);
    bonbon.castShadow = true;
    group.add(bonbon);

    const cream = new THREE.Mesh(assets.geometries.macaronCream, assets.materials.silverCream);
    cream.rotation.x = Math.PI / 2;
    cream.scale.setScalar(0.97);
    group.add(cream);

    const ring = new THREE.Mesh(assets.geometries.ring, assets.materials.gold);
    ring.scale.setScalar(0.62);
    ring.position.z = 0.19;
    group.add(ring);
  } else {
    const flower = new THREE.Mesh(assets.geometries.flower, candyMat);
    flower.scale.setScalar(0.98);
    flower.castShadow = true;
    group.add(flower);

    const honey = new THREE.Mesh(assets.geometries.pip, assets.materials.gold);
    honey.scale.set(1.55, 1.55, 0.9);
    honey.position.z = 0.19;
    group.add(honey);

    const rim = new THREE.Mesh(assets.geometries.ring, assets.materials.silverCream);
    rim.scale.setScalar(0.32);
    rim.position.z = 0.21;
    group.add(rim);
  }

  // Special overlays
  if (special === 'striped-h' || special === 'striped-v') {
    const bandGroup = new THREE.Group();
    const b1 = new THREE.Mesh(assets.geometries.stripeCore, assets.materials.stripeWhite);
    b1.position.set(0, 0.11, 0.04);
    const b2 = new THREE.Mesh(assets.geometries.stripeCore, assets.materials.stripeWhite);
    b2.position.set(0, -0.11, 0.04);
    bandGroup.add(b1, b2);
    if (special === 'striped-v') {
      bandGroup.rotation.z = Math.PI / 2;
    }
    const halo = new THREE.Mesh(assets.geometries.ring, assets.materials.gold);
    halo.scale.setScalar(0.92);
    halo.position.z = 0.04;
    bandGroup.add(halo);
    group.add(bandGroup);
  } else if (special === 'wrapped') {
    const r1 = new THREE.Mesh(assets.geometries.wrapRing, assets.materials.wrapGold);
    r1.scale.setScalar(0.98);
    const r2 = new THREE.Mesh(assets.geometries.wrapRing, assets.materials.wrapGold);
    r2.rotation.y = Math.PI / 3;
    r2.scale.setScalar(0.98);
    const wingL = new THREE.Mesh(assets.geometries.wrapWing, assets.materials.wrapGold);
    wingL.position.set(-0.4, 0, 0);
    wingL.rotation.z = Math.PI / 2;
    const wingR = new THREE.Mesh(assets.geometries.wrapWing, assets.materials.wrapGold);
    wingR.position.set(0.4, 0, 0);
    wingR.rotation.z = -Math.PI / 2;
    group.add(r1, r2, wingL, wingR);
  }

  if (locked) {
    const lockA = new THREE.Mesh(assets.geometries.lockRing, assets.materials.syrupLock);
    lockA.rotation.set(0, 0, Math.PI / 4);
    lockA.position.z = 0.08;
    const lockB = new THREE.Mesh(assets.geometries.lockRing, assets.materials.syrupLock);
    lockB.rotation.set(Math.PI / 3, 0, -Math.PI / 4);
    lockB.position.z = 0.08;
    group.add(lockA, lockB);
  }

  return group;
}

export function buildFrostingMesh(assets: CandyModelAssets, layers: number): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    assets.geometries.frostBase,
    layers >= 2 ? assets.materials.frosting2 : assets.materials.frosting1,
  );
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const top = new THREE.Mesh(
    assets.geometries.frostTop,
    assets.materials.silverCream,
  );
  top.position.z = 0.16;
  g.add(top);

  if (layers >= 2) {
    const corners: Array<[number, number]> = [
      [-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24],
    ];
    for (const [cx, cy] of corners) {
      const swirl = new THREE.Mesh(assets.geometries.frostSwirl, assets.materials.gold);
      swirl.scale.setScalar(0.55);
      swirl.position.set(cx, cy, 0.25);
      g.add(swirl);
    }
  }
  return g;
}
