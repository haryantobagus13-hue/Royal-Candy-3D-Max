import * as THREE from 'three';
import {CharacterConfig, CharacterPoseId, FabricTextureId} from '../types/game';
import {
  createBrushedMetalBumpTexture,
  createFabricBumpTexture,
  createHairStrandTexture,
  createIrisTexture,
  createSoftGlowTexture,
  createWatchDialTexture,
} from './textures';

export interface CharacterRig {
  root: THREE.Group;
  applyConfig: (config: CharacterConfig) => void;
  update: (dt: number, elapsed: number, celebrate: number, lookYaw?: number) => void;
  dispose: () => void;
}

function disposeGroup(group: THREE.Object3D) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    }
  });
}

function makeFabricProps(tex: FabricTextureId): {
  roughness: number;
  metalness: number;
  sheen: number;
  sheenRoughness: number;
  clearcoat: number;
  bumpScale: number;
} {
  if (tex === 'sutra') {
    return {roughness: 0.42, metalness: 0.08, sheen: 0.85, sheenRoughness: 0.35, clearcoat: 0.14, bumpScale: 0.008};
  }
  if (tex === 'kulit') {
    return {roughness: 0.34, metalness: 0.06, sheen: 0.12, sheenRoughness: 0.7, clearcoat: 0.42, bumpScale: 0.022};
  }
  return {roughness: 0.78, metalness: 0.02, sheen: 0.45, sheenRoughness: 0.65, clearcoat: 0.0, bumpScale: 0.016};
}

export function buildCharacterRig(maxAnisotropy = 4, isSoftwareGl = false): CharacterRig {
  const root = new THREE.Group();
  root.name = 'AureaCharacterRoot';

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Shared reusable procedural textures
  const metalBump = createBrushedMetalBumpTexture(maxAnisotropy);
  const hairBump = createHairStrandTexture(maxAnisotropy);
  const glowTex = createSoftGlowTexture();
  const fabricBumps: Record<FabricTextureId, THREE.CanvasTexture> = {
    wol: createFabricBumpTexture('wol', maxAnisotropy),
    sutra: createFabricBumpTexture('sutra', maxAnisotropy),
    kulit: createFabricBumpTexture('kulit', maxAnisotropy),
  };

  let currentIrisTex: THREE.CanvasTexture | null = null;
  let currentDialTex: THREE.CanvasTexture | null = null;
  let currentConfig: CharacterConfig | null = null;

  // Articulated pivot groups (bottom-center grounded at y = 0)
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.96, 0);
  bodyRoot.add(pelvisPivot);

  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.08, 0);
  pelvisPivot.add(spinePivot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.49, 0);
  spinePivot.add(headPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.205, 0.41, 0);
  spinePivot.add(leftArmPivot);

  const leftForearmPivot = new THREE.Group();
  leftForearmPivot.position.set(0.015, -0.26, 0);
  leftArmPivot.add(leftForearmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.205, 0.41, 0);
  spinePivot.add(rightArmPivot);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(-0.015, -0.26, 0);
  rightArmPivot.add(rightForearmPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.095, -0.02, 0);
  pelvisPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.095, -0.02, 0);
  pelvisPivot.add(rightLegPivot);

  // Dynamic slots cleared & rebuilt cleanly on config change
  const outfitPelvisGroup = new THREE.Group();
  const outfitSpineGroup = new THREE.Group();
  const outfitLeftArmGroup = new THREE.Group();
  const outfitRightArmGroup = new THREE.Group();
  const outfitLeftForearmGroup = new THREE.Group();
  const outfitRightForearmGroup = new THREE.Group();
  const outfitLeftLegGroup = new THREE.Group();
  const outfitRightLegGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const hairGroup = new THREE.Group();
  const eyewearGroup = new THREE.Group();
  const neckAccGroup = new THREE.Group();
  const headAccGroup = new THREE.Group();
  const leftWristGroup = new THREE.Group();
  const rightWristGroup = new THREE.Group();
  const auraGroup = new THREE.Group();

  pelvisPivot.add(outfitPelvisGroup);
  spinePivot.add(outfitSpineGroup);
  spinePivot.add(neckAccGroup);
  headPivot.add(headGroup);
  headPivot.add(hairGroup);
  headPivot.add(eyewearGroup);
  headPivot.add(headAccGroup);
  leftArmPivot.add(outfitLeftArmGroup);
  rightArmPivot.add(outfitRightArmGroup);
  leftForearmPivot.add(outfitLeftForearmGroup);
  leftForearmPivot.add(leftWristGroup);
  rightForearmPivot.add(outfitRightForearmGroup);
  rightForearmPivot.add(rightWristGroup);
  leftLegPivot.add(outfitLeftLegGroup);
  rightLegPivot.add(outfitRightLegGroup);
  root.add(auraGroup);

  let auraParticles: THREE.Points | null = null;
  let auraRing: THREE.Mesh | null = null;

  const setShadow = (obj: THREE.Object3D) => {
    obj.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.castShadow = !isSoftwareGl;
        c.receiveShadow = !isSoftwareGl;
      }
    });
  };

  function makeSkinMat(skinHex: string) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinHex),
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.25,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#f7c6b0'),
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
    });
  }

  function makeHairMat(hairHex: string) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex),
      roughness: 0.36,
      metalness: 0.12,
      sheen: 0.55,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(hairHex).lerp(new THREE.Color('#f5e1bf'), 0.38),
      bumpMap: hairBump,
      bumpScale: 0.014,
      clearcoat: 0.25,
      clearcoatRoughness: 0.32,
    });
  }

  function makeFabricMat(hex: string, tex: FabricTextureId, tintShift = 0) {
    const p = makeFabricProps(tex);
    const col = new THREE.Color(hex);
    if (tintShift !== 0) {
      col.offsetHSL(0, 0, tintShift);
    }
    return new THREE.MeshPhysicalMaterial({
      color: col,
      roughness: p.roughness,
      metalness: p.metalness,
      sheen: p.sheen,
      sheenRoughness: p.sheenRoughness,
      sheenColor: col.clone().lerp(new THREE.Color('#ffffff'), 0.3),
      clearcoat: p.clearcoat,
      clearcoatRoughness: 0.28,
      bumpMap: fabricBumps[tex],
      bumpScale: p.bumpScale,
    });
  }

  function makeMetalMat(hex: string) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: 0.94,
      roughness: 0.22,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      bumpMap: metalBump,
      bumpScale: 0.005,
    });
  }

  function buildHead(cfg: CharacterConfig) {
    disposeGroup(headGroup);
    headGroup.clear();

    const skinMat = makeSkinMat(cfg.skinTone);
    const hairColorMat = makeHairMat(cfg.hairColor);
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cfg.skinTone).lerp(new THREE.Color('#8f3f3a'), 0.42),
      roughness: 0.36,
      metalness: 0,
      clearcoat: 0.22,
    });

    // Sculpted neck (LatheGeometry with subtle anatomical taper)
    const neckPts = [
      new THREE.Vector2(0.056, -0.09),
      new THREE.Vector2(0.049, -0.03),
      new THREE.Vector2(0.047, 0.03),
      new THREE.Vector2(0.052, 0.07),
    ];
    const neck = new THREE.Mesh(new THREE.LatheGeometry(neckPts, 24), skinMat);
    headGroup.add(neck);

    // Sculpted cranium & jawline profile
    const headPts = [
      new THREE.Vector2(0.0, 0.03),
      new THREE.Vector2(0.032, 0.036),
      new THREE.Vector2(0.068, 0.065),
      new THREE.Vector2(0.094, 0.115),
      new THREE.Vector2(0.103, 0.168),
      new THREE.Vector2(0.101, 0.22),
      new THREE.Vector2(0.086, 0.262),
      new THREE.Vector2(0.055, 0.292),
      new THREE.Vector2(0.0, 0.304),
    ];
    const craniumGeo = new THREE.LatheGeometry(headPts, 32);
    craniumGeo.scale(0.96, 1.0, 1.08);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.position.set(0, 0.015, 0.004);
    headGroup.add(cranium);

    // Chin subtle sculptural projection
    const chinGeo = new THREE.SphereGeometry(0.044, 18, 14);
    chinGeo.scale(1.06, 0.72, 1.05);
    const chin = new THREE.Mesh(chinGeo, skinMat);
    chin.position.set(0, 0.074, 0.066);
    headGroup.add(chin);

    // Sculpted cheekbones (soft lateral depth)
    [-1, 1].forEach((s) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), skinMat);
      cheek.scale.set(1.0, 0.78, 0.86);
      cheek.position.set(s * 0.056, 0.132, 0.072);
      headGroup.add(cheek);

      // Ears with inner curve
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), skinMat);
      ear.scale.set(0.45, 1.15, 0.78);
      ear.position.set(s * 0.097, 0.156, -0.008);
      ear.rotation.z = s * -0.15;
      headGroup.add(ear);
    });

    // Sculpted nose bridge + tip
    const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.036, 8, 12), skinMat);
    noseBridge.position.set(0, 0.148, 0.111);
    noseBridge.rotation.x = -0.22;
    headGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 12), skinMat);
    noseTip.scale.set(1.18, 0.82, 1.0);
    noseTip.position.set(0, 0.128, 0.12);
    headGroup.add(noseTip);

    // Subtle sculpted lips (upper & lower curved arcs)
    const upperLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.021, 0.0046, 10, 18, Math.PI * 0.82),
      lipMat
    );
    upperLip.position.set(0, 0.104, 0.098);
    upperLip.rotation.set(Math.PI * 0.08, 0, Math.PI * 0.09);
    headGroup.add(upperLip);

    const lowerLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0048, 10, 18, Math.PI * 0.72),
      lipMat
    );
    lowerLip.position.set(0, 0.094, 0.097);
    lowerLip.rotation.set(Math.PI * 0.06, 0, Math.PI * 1.14);
    headGroup.add(lowerLip);

    // Expressive layered eyes (sclera + painted radial iris + glossy cornea)
    if (currentIrisTex) currentIrisTex.dispose();
    currentIrisTex = createIrisTexture(cfg.eyeColor, maxAnisotropy);

    const scleraMat = new THREE.MeshStandardMaterial({color: '#f5f2ec', roughness: 0.25, metalness: 0});
    const irisMat = new THREE.MeshPhysicalMaterial({
      map: currentIrisTex,
      roughness: 0.08,
      metalness: 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const lashMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.hairColor).multiplyScalar(0.55),
      roughness: 0.65,
    });

    [-1, 1].forEach((s) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(s * 0.036, 0.172, 0.094);
      eyeGroup.rotation.y = s * 0.18;

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 18, 16), scleraMat);
      sclera.scale.set(1.12, 0.86, 0.75);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0098, 22), irisMat);
      iris.position.set(0, 0, 0.0128);
      eyeGroup.add(iris);

      // Upper sculpted lash arc
      const lash = new THREE.Mesh(
        new THREE.TorusGeometry(0.017, 0.0024, 8, 16, Math.PI * 0.9),
        lashMat
      );
      lash.position.set(0, 0.001, 0.009);
      lash.rotation.set(0.2, 0, Math.PI * 0.05);
      eyeGroup.add(lash);

      headGroup.add(eyeGroup);

      // Sculpted eyebrows
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.014, 0.197, 0.104),
        new THREE.Vector3(s * 0.036, 0.203 + (cfg.pose === 'percaya' ? 0.003 : 0), 0.102),
        new THREE.Vector3(s * 0.058, 0.195, 0.088),
      ]);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.0039, 8, false), hairColorMat);
      headGroup.add(brow);
    });

    setShadow(headGroup);
  }

  function buildHair(cfg: CharacterConfig) {
    disposeGroup(hairGroup);
    hairGroup.clear();
    const hairMat = makeHairMat(cfg.hairColor);
    const metalMat = makeMetalMat(cfg.trimColor);

    // Base sculpted scalp volume shared as foundation (hidden gracefully under hats if needed)
    const capGeo = new THREE.SphereGeometry(0.109, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.62);
    capGeo.scale(0.98, 1.0, 1.09);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.208, -0.006);
    cap.rotation.x = -0.22;
    hairGroup.add(cap);

    // Side temples blend
    [-1, 1].forEach((s) => {
      const temple = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.06, 8, 12), hairMat);
      temple.scale.set(0.65, 1, 1.15);
      temple.position.set(s * 0.088, 0.188, -0.004);
      temple.rotation.z = s * 0.08;
      hairGroup.add(temple);
    });

    // Back nape volume
    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 16), hairMat);
    nape.scale.set(1.04, 1.02, 0.78);
    nape.position.set(0, 0.165, -0.056);
    hairGroup.add(nape);

    if (cfg.hairStyle === 'klasik') {
      // Swept architectural side-part wave
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.078, 0.245, 0.068),
        new THREE.Vector3(-0.015, 0.292, 0.085),
        new THREE.Vector3(0.052, 0.298, 0.048),
        new THREE.Vector3(0.092, 0.258, -0.02),
      ]);
      const mainWave = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 22, 0.032, 12, false), hairMat);
      hairGroup.add(mainWave);

      const waveCurve2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.055, 0.265, 0.045),
        new THREE.Vector3(0.01, 0.308, 0.045),
        new THREE.Vector3(0.078, 0.285, -0.03),
      ]);
      hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(waveCurve2, 18, 0.026, 10, false), hairMat));
    } else if (cfg.hairStyle === 'slick') {
      // Sharp executive combed-back pompadour ridges
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.028;
        const heightBoost = (1 - Math.abs(i) / 3) * 0.026;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 0.85, 0.248 + heightBoost * 0.4, 0.085 - Math.abs(i) * 0.01),
          new THREE.Vector3(x * 0.95, 0.298 + heightBoost, 0.025),
          new THREE.Vector3(x * 1.0, 0.28 + heightBoost * 0.3, -0.065),
          new THREE.Vector3(x * 0.9, 0.19, -0.102),
        ]);
        const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.024, 10, false), hairMat);
        hairGroup.add(strand);
      }
    } else if (cfg.hairStyle === 'ikal') {
      // Voluminous sculpted modern curls (18 organic curl clusters)
      const curlCoords: [number, number, number, number][] = [
        [0, 0.305, 0.03, 0.036], [-0.042, 0.298, 0.038, 0.033], [0.042, 0.298, 0.038, 0.033],
        [-0.072, 0.278, 0.025, 0.032], [0.072, 0.278, 0.025, 0.032],
        [-0.025, 0.292, 0.076, 0.03], [0.025, 0.292, 0.076, 0.03],
        [0, 0.312, -0.02, 0.036], [-0.052, 0.295, -0.03, 0.035], [0.052, 0.295, -0.03, 0.035],
        [-0.084, 0.245, -0.028, 0.031], [0.084, 0.245, -0.028, 0.031],
        [0, 0.278, -0.078, 0.036], [-0.052, 0.245, -0.078, 0.034], [0.052, 0.245, -0.078, 0.034],
        [0, 0.228, -0.102, 0.034], [-0.068, 0.205, -0.062, 0.028], [0.068, 0.205, -0.062, 0.028],
      ];
      curlCoords.forEach(([x, y, z, r]) => {
        const curl = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 2), hairMat);
        curl.position.set(x, y, z);
        hairGroup.add(curl);
      });
    } else if (cfg.hairStyle === 'bob') {
      // Sleek curved architectural bob framing the jaw
      [-1, 1].forEach((s) => {
        const sideCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.082, 0.258, 0.048),
          new THREE.Vector3(s * 0.118, 0.195, 0.042),
          new THREE.Vector3(s * 0.112, 0.105, 0.026),
          new THREE.Vector3(s * 0.082, 0.062, 0.032),
        ]);
        const lock = new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 20, 0.028, 12, false), hairMat);
        lock.scale.set(0.88, 1, 1.35);
        hairGroup.add(lock);
      });
      // Smooth curved back curtain
      const backBobGeo = new THREE.CylinderGeometry(0.104, 0.116, 0.175, 22, 1, false, Math.PI * 0.55, Math.PI * 1.9);
      const backBob = new THREE.Mesh(backBobGeo, hairMat);
      backBob.position.set(0, 0.155, -0.022);
      hairGroup.add(backBob);

      // Sleek side bangs
      const bangCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.072, 0.268, 0.062),
        new THREE.Vector3(0.0, 0.278, 0.095),
        new THREE.Vector3(0.075, 0.242, 0.078),
      ]);
      hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bangCurve, 18, 0.021, 10, false), hairMat));
    } else if (cfg.hairStyle === 'kuncir') {
      // Tied-back high ponytail with luxury metallic hair cuff
      const bunAnchor = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 14), hairMat);
      bunAnchor.position.set(0, 0.265, -0.105);
      hairGroup.add(bunAnchor);

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.028, 0.026, 20), metalMat);
      cuff.position.set(0, 0.262, -0.125);
      cuff.rotation.x = Math.PI * 0.36;
      hairGroup.add(cuff);

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.26, -0.13),
        new THREE.Vector3(0, 0.24, -0.185),
        new THREE.Vector3(0, 0.14, -0.205),
        new THREE.Vector3(0, 0.02, -0.185),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 22, 0.032, 12, false), hairMat);
      hairGroup.add(tail);

      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.029, 0.09, 14), hairMat);
      tailTip.position.set(0, -0.02, -0.176);
      tailTip.rotation.x = Math.PI * 0.94;
      hairGroup.add(tailTip);
    } else if (cfg.hairStyle === 'panjang') {
      // Long flowing sculpted layered locks draping past the shoulders
      [-1, 1].forEach((s) => {
        const frontCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.068, 0.275, 0.055),
          new THREE.Vector3(s * 0.118, 0.195, 0.048),
          new THREE.Vector3(s * 0.124, 0.05, 0.04),
          new THREE.Vector3(s * 0.116, -0.11, 0.055),
          new THREE.Vector3(s * 0.095, -0.21, 0.065),
        ]);
        const strand = new THREE.Mesh(new THREE.TubeGeometry(frontCurve, 26, 0.027, 12, false), hairMat);
        strand.scale.set(0.85, 1, 1.3);
        hairGroup.add(strand);
      });

      for (let i = -2; i <= 2; i++) {
        const x = i * 0.038;
        const backCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 0.78, 0.25, -0.055),
          new THREE.Vector3(x * 1.0, 0.12, -0.098),
          new THREE.Vector3(x * 1.12, -0.05, -0.112),
          new THREE.Vector3(x * 1.05, -0.22 - (1 - Math.abs(i) * 0.25) * 0.06, -0.095),
        ]);
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(backCurve, 22, 0.031, 10, false), hairMat));
      }
    }

    setShadow(hairGroup);
  }

  function buildOutfit(cfg: CharacterConfig) {
    [
      outfitPelvisGroup,
      outfitSpineGroup,
      outfitLeftArmGroup,
      outfitRightArmGroup,
      outfitLeftForearmGroup,
      outfitRightForearmGroup,
      outfitLeftLegGroup,
      outfitRightLegGroup,
    ].forEach((g) => {
      disposeGroup(g);
      g.clear();
    });

    const skinMat = makeSkinMat(cfg.skinTone);
    const mainMat = makeFabricMat(cfg.outfitColor, cfg.fabricTexture, 0);
    const darkMat = makeFabricMat(cfg.outfitColor, cfg.fabricTexture, -0.08);
    const shirtMat = new THREE.MeshPhysicalMaterial({
      color: '#edeae2',
      roughness: 0.68,
      sheen: 0.35,
      bumpMap: fabricBumps.sutra,
      bumpScale: 0.008,
    });
    const trouserMat =
      cfg.outfit === 'kemeja'
        ? makeFabricMat('#2c2d32', 'wol', 0)
        : cfg.outfit === 'turtleneck'
        ? makeFabricMat('#1c1f26', 'wol', 0)
        : darkMat;
    const shoeMat = new THREE.MeshPhysicalMaterial({
      color: '#171413',
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    });
    const metalMat = makeMetalMat(cfg.trimColor);

    // Sculpted hands helper (attached to forearm pivots)
    const buildHand = (side: number, parent: THREE.Group) => {
      const hand = new THREE.Group();
      hand.position.set(0, -0.255, 0.01);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), skinMat);
      palm.scale.set(0.68, 1.15, 0.92);
      hand.add(palm);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.025, 6, 8), skinMat);
      thumb.position.set(-side * 0.018, 0.002, 0.028);
      thumb.rotation.x = 0.55;
      hand.add(thumb);

      for (let f = 0; f < 3; f++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.032, 6, 8), skinMat);
        finger.position.set(0, -0.042, -0.014 + f * 0.014);
        hand.add(finger);
      }
      parent.add(hand);
    };

    // Sculpted footwear helper (sole sits precisely at y = -0.94 from pelvisPivot y = 0.96 -> y = 0.02 base)
    const buildShoe = (parent: THREE.Group, isBoot: boolean, isHeeled: boolean) => {
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.895, 0.025);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.215), new THREE.MeshStandardMaterial({color: '#0e0e10', roughness: 0.7}));
      sole.position.set(0, -0.032, 0.022);
      shoeGroup.add(sole);

      if (isHeeled) {
        const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.014, 0.042, 12), shoeMat);
        heel.position.set(0, -0.022, -0.052);
        shoeGroup.add(heel);
      }

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.115, 10, 16), shoeMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(0.96, 1, 0.68);
      upper.position.set(0, -0.002, 0.035);
      shoeGroup.add(upper);

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.054, isBoot ? 0.13 : 0.055, 18), shoeMat);
      cuff.position.set(0, isBoot ? 0.068 : 0.028, -0.022);
      shoeGroup.add(cuff);

      // Subtle metallic heel/welt trim
      const welt = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.006, 0.218), metalMat);
      welt.position.set(0, -0.02, 0.022);
      shoeGroup.add(welt);

      parent.add(shoeGroup);
    };

    // Sculpted legs
    const buildLeg = (parent: THREE.Group, isTrouser: boolean, isBoot: boolean, isHeeled: boolean) => {
      const legPts = isTrouser
        ? [
            new THREE.Vector2(0.048, -0.86),
            new THREE.Vector2(0.058, -0.58),
            new THREE.Vector2(0.063, -0.38),
            new THREE.Vector2(0.078, -0.14),
            new THREE.Vector2(0.088, 0.02),
          ]
        : [
            new THREE.Vector2(0.038, -0.84),
            new THREE.Vector2(0.052, -0.56),
            new THREE.Vector2(0.054, -0.38),
            new THREE.Vector2(0.068, -0.14),
            new THREE.Vector2(0.076, 0.02),
          ];
      const legMesh = new THREE.Mesh(new THREE.LatheGeometry(legPts, 20), isTrouser ? trouserMat : skinMat);
      parent.add(legMesh);
      buildShoe(parent, isBoot, isHeeled);
    };

    // Build arms (upper + forearm)
    const buildArm = (
      side: number,
      upperParent: THREE.Group,
      foreParent: THREE.Group,
      sleeveMat: THREE.Material,
      rolledSleeve: boolean
    ) => {
      const upperPts = [
        new THREE.Vector2(0.046, -0.25),
        new THREE.Vector2(0.052, -0.11),
        new THREE.Vector2(0.062, 0.02),
        new THREE.Vector2(0.044, 0.062),
      ];
      const upper = new THREE.Mesh(new THREE.LatheGeometry(upperPts, 18), sleeveMat);
      upperParent.add(upper);

      // Tailored shoulder pad cap
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), sleeveMat);
      cap.scale.set(1.06, 0.85, 1.0);
      cap.position.set(0, 0.015, 0);
      upperParent.add(cap);

      if (rolledSleeve) {
        const roll = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.012, 10, 18), sleeveMat);
        roll.rotation.x = Math.PI / 2;
        roll.position.set(0, -0.045, 0);
        foreParent.add(roll);

        const skinFore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.21, 16), skinMat);
        skinFore.position.set(0, -0.145, 0);
        foreParent.add(skinFore);
      } else {
        const forePts = [
          new THREE.Vector2(0.036, -0.23),
          new THREE.Vector2(0.042, -0.11),
          new THREE.Vector2(0.047, 0.02),
        ];
        const fore = new THREE.Mesh(new THREE.LatheGeometry(forePts, 18), sleeveMat);
        foreParent.add(fore);

        // Shirt cuff peek + metallic button
        if (cfg.outfit === 'jas') {
          const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.037, 0.024, 16), shirtMat);
          cuff.position.set(0, -0.232, 0);
          foreParent.add(cuff);
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), metalMat);
          stud.position.set(side * 0.035, -0.228, 0.012);
          foreParent.add(stud);
        }
      }
      buildHand(side, foreParent);
    };

    // Sculpted pelvis/hips core
    const pelvisPts = [
      new THREE.Vector2(0.118, -0.09),
      new THREE.Vector2(0.158, 0.01),
      new THREE.Vector2(0.146, 0.11),
    ];
    const pelvisMesh = new THREE.Mesh(new THREE.LatheGeometry(pelvisPts, 26), cfg.outfit === 'tunik' ? mainMat : trouserMat);
    pelvisMesh.scale.set(1.06, 1, 0.72);
    outfitPelvisGroup.add(pelvisMesh);

    // Outfit-specific sculpted torsos
    if (cfg.outfit === 'jas') {
      // Sculpted Tailored Blazer
      const torsoPts = [
        new THREE.Vector2(0.135, 0.0),
        new THREE.Vector2(0.142, 0.12),
        new THREE.Vector2(0.175, 0.30),
        new THREE.Vector2(0.198, 0.42),
        new THREE.Vector2(0.142, 0.468),
        new THREE.Vector2(0.068, 0.48),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mainMat);
      torso.scale.set(1.08, 1.0, 0.68);
      outfitSpineGroup.add(torso);

      // Lower jacket skirt flaps
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.168, 0.19, 26), mainMat);
      skirt.scale.set(1.07, 1, 0.72);
      skirt.position.set(0, -0.06, 0);
      outfitSpineGroup.add(skirt);

      // Inner crisp shirt V-panel
      const shirtGeo = new THREE.CylinderGeometry(0.056, 0.036, 0.25, 16);
      const shirt = new THREE.Mesh(shirtGeo, shirtMat);
      shirt.scale.set(1.15, 1, 0.4);
      shirt.position.set(0, 0.355, 0.108);
      outfitSpineGroup.add(shirt);

      // Notched lapels
      [-1, 1].forEach((s) => {
        const lapelShape = new THREE.Shape();
        lapelShape.moveTo(0, 0);
        lapelShape.lineTo(s * 0.056, 0.24);
        lapelShape.lineTo(s * 0.018, 0.27);
        lapelShape.lineTo(-s * 0.012, 0.18);
        lapelShape.closePath();
        const lapel = new THREE.Mesh(
          new THREE.ExtrudeGeometry(lapelShape, {depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2}),
          darkMat
        );
        lapel.position.set(s * 0.022, 0.21, 0.105);
        lapel.rotation.x = -0.1;
        lapel.rotation.y = s * 0.26;
        outfitSpineGroup.add(lapel);
      });

      // Double brass front buttons
      [-0.028, 0.028].forEach((bx) => {
        [0.09, 0.16].forEach((by) => {
          const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 14), metalMat);
          btn.rotation.x = Math.PI / 2;
          btn.position.set(bx, by, 0.118);
          outfitSpineGroup.add(btn);
        });
      });

      // Silk pocket square
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.008, 0.012), metalMat);
      pocket.position.set(0.095, 0.31, 0.12);
      outfitSpineGroup.add(pocket);
      const hankie = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.03, 3), shirtMat);
      hankie.position.set(0.095, 0.326, 0.119);
      hankie.rotation.z = -0.15;
      outfitSpineGroup.add(hankie);

      // Waist belt with metallic buckle
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.032, 24), shoeMat);
      belt.scale.set(1.06, 1, 0.72);
      belt.position.set(0, 0.078, 0);
      outfitPelvisGroup.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.038, 0.014), metalMat);
      buckle.position.set(0, 0.078, 0.106);
      outfitPelvisGroup.add(buckle);

      buildArm(1, outfitLeftArmGroup, outfitLeftForearmGroup, mainMat, false);
      buildArm(-1, outfitRightArmGroup, outfitRightForearmGroup, mainMat, false);
      buildLeg(outfitLeftLegGroup, true, false, false);
      buildLeg(outfitRightLegGroup, true, false, false);
    } else if (cfg.outfit === 'turtleneck') {
      const torsoPts = [
        new THREE.Vector2(0.132, -0.02),
        new THREE.Vector2(0.138, 0.13),
        new THREE.Vector2(0.172, 0.31),
        new THREE.Vector2(0.19, 0.42),
        new THREE.Vector2(0.135, 0.465),
        new THREE.Vector2(0.064, 0.478),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mainMat);
      torso.scale.set(1.06, 1, 0.67);
      outfitSpineGroup.add(torso);

      // Sculpted ribbed turtleneck collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.074, 0.095, 24), mainMat);
      collar.position.set(0, 0.495, 0.003);
      outfitSpineGroup.add(collar);
      const collarFold = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 12, 24), mainMat);
      collarFold.rotation.x = Math.PI / 2;
      collarFold.position.set(0, 0.51, 0.003);
      outfitSpineGroup.add(collarFold);

      // Minimalist metallic belt bar
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.028, 24), shoeMat);
      belt.scale.set(1.06, 1, 0.72);
      belt.position.set(0, 0.088, 0);
      outfitPelvisGroup.add(belt);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.014), metalMat);
      bar.position.set(0, 0.088, 0.106);
      outfitPelvisGroup.add(bar);

      buildArm(1, outfitLeftArmGroup, outfitLeftForearmGroup, mainMat, false);
      buildArm(-1, outfitRightArmGroup, outfitRightForearmGroup, mainMat, false);
      buildLeg(outfitLeftLegGroup, true, true, false);
      buildLeg(outfitRightLegGroup, true, true, false);
    } else if (cfg.outfit === 'trench') {
      // Sculpted double-breasted long overcoat
      const torsoPts = [
        new THREE.Vector2(0.142, 0.0),
        new THREE.Vector2(0.152, 0.13),
        new THREE.Vector2(0.184, 0.31),
        new THREE.Vector2(0.206, 0.425),
        new THREE.Vector2(0.148, 0.47),
        new THREE.Vector2(0.072, 0.482),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mainMat);
      torso.scale.set(1.09, 1, 0.71);
      outfitSpineGroup.add(torso);

      // Long flared overcoat lower drape
      const coatSkirtPts = [
        new THREE.Vector2(0.245, -0.52),
        new THREE.Vector2(0.222, -0.25),
        new THREE.Vector2(0.18, -0.02),
        new THREE.Vector2(0.152, 0.10),
      ];
      const coatSkirt = new THREE.Mesh(new THREE.LatheGeometry(coatSkirtPts, 28), mainMat);
      coatSkirt.scale.set(1.08, 1, 0.76);
      outfitPelvisGroup.add(coatSkirt);

      // Broad architectural storm flap collar
      const stormCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.165, 0.055, 24), darkMat);
      stormCollar.scale.set(1.08, 1, 0.74);
      stormCollar.position.set(0, 0.435, -0.01);
      outfitSpineGroup.add(stormCollar);

      // High upturned trench collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.075, 22, 1, true, Math.PI * 0.28, Math.PI * 1.44), darkMat);
      collar.material.side = THREE.DoubleSide;
      collar.position.set(0, 0.49, -0.008);
      outfitSpineGroup.add(collar);

      // Cinched sash belt + brass buckle
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.154, 0.154, 0.044, 24), darkMat);
      belt.scale.set(1.08, 1, 0.74);
      belt.position.set(0, 0.105, 0);
      outfitSpineGroup.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 0.018), metalMat);
      buckle.position.set(0, 0.105, 0.112);
      outfitSpineGroup.add(buckle);

      // Double-breasted buttons
      [-0.036, 0.036].forEach((bx) => {
        [0.18, 0.26, 0.34].forEach((by) => {
          const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.007, 14), metalMat);
          btn.rotation.x = Math.PI / 2;
          btn.position.set(bx, by, 0.125);
          outfitSpineGroup.add(btn);
        });
      });

      buildArm(1, outfitLeftArmGroup, outfitLeftForearmGroup, mainMat, false);
      buildArm(-1, outfitRightArmGroup, outfitRightForearmGroup, mainMat, false);
      buildLeg(outfitLeftLegGroup, true, true, false);
      buildLeg(outfitRightLegGroup, true, true, false);
    } else if (cfg.outfit === 'kemeja') {
      // Relaxed open-collar linen shirt with rolled sleeves
      const torsoPts = [
        new THREE.Vector2(0.132, -0.02),
        new THREE.Vector2(0.136, 0.12),
        new THREE.Vector2(0.168, 0.30),
        new THREE.Vector2(0.186, 0.42),
        new THREE.Vector2(0.132, 0.464),
        new THREE.Vector2(0.066, 0.476),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mainMat);
      torso.scale.set(1.06, 1, 0.67);
      outfitSpineGroup.add(torso);

      // Open V-neck skin glimpse
      const chest = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.12, 12), skinMat);
      chest.rotation.x = Math.PI;
      chest.scale.set(1.1, 1, 0.45);
      chest.position.set(0, 0.415, 0.105);
      outfitSpineGroup.add(chest);

      // Turned shirt collar flaps
      [-1, 1].forEach((s) => {
        const cFlap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.046, 0.014), mainMat);
        cFlap.position.set(s * 0.054, 0.465, 0.064);
        cFlap.rotation.set(0.5, s * 0.5, s * -0.45);
        outfitSpineGroup.add(cFlap);
      });

      // Placket + metallic buttons
      [0.14, 0.22, 0.30].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 10), metalMat);
        btn.position.set(0, by, 0.118);
        outfitSpineGroup.add(btn);
      });

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.028, 24), shoeMat);
      belt.scale.set(1.06, 1, 0.72);
      belt.position.set(0, 0.085, 0);
      outfitPelvisGroup.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.014), metalMat);
      buckle.position.set(0, 0.085, 0.106);
      outfitPelvisGroup.add(buckle);

      buildArm(1, outfitLeftArmGroup, outfitLeftForearmGroup, mainMat, true);
      buildArm(-1, outfitRightArmGroup, outfitRightForearmGroup, mainMat, true);
      buildLeg(outfitLeftLegGroup, true, false, false);
      buildLeg(outfitRightLegGroup, true, false, false);
    } else if (cfg.outfit === 'tunik') {
      // Sculpted Evening Asymmetric Silk-Velvet Tunic / Dress
      const torsoPts = [
        new THREE.Vector2(0.118, 0.02),
        new THREE.Vector2(0.128, 0.15),
        new THREE.Vector2(0.162, 0.31),
        new THREE.Vector2(0.178, 0.41),
        new THREE.Vector2(0.126, 0.46),
        new THREE.Vector2(0.062, 0.472),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), mainMat);
      torso.scale.set(1.02, 1, 0.68);
      outfitSpineGroup.add(torso);

      // Asymmetric draped shoulder sash
      const drapeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.14, 0.45, 0.02),
        new THREE.Vector3(-0.04, 0.34, 0.118),
        new THREE.Vector3(0.08, 0.18, 0.116),
        new THREE.Vector3(0.13, 0.06, 0.05),
      ]);
      const drape = new THREE.Mesh(new THREE.TubeGeometry(drapeCurve, 22, 0.022, 10, false), darkMat);
      outfitSpineGroup.add(drape);

      // Metallic sculpted waist ring sash
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.014, 12, 28), metalMat);
      sash.rotation.x = Math.PI / 2;
      sash.scale.set(1.04, 0.72, 1);
      sash.position.set(0, 0.095, 0);
      outfitSpineGroup.add(sash);

      // Graceful pleated flared evening skirt
      const skirtPts = [
        new THREE.Vector2(0.285, -0.58),
        new THREE.Vector2(0.245, -0.32),
        new THREE.Vector2(0.19, -0.10),
        new THREE.Vector2(0.135, 0.10),
      ];
      const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 32), mainMat);
      skirt.scale.set(1.04, 1, 0.78);
      outfitPelvisGroup.add(skirt);

      // Draped side accent panel
      const panel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.295, 0.66, 20, 1, true, 0.2, Math.PI * 0.55), metalMat);
      panel.material.side = THREE.DoubleSide;
      panel.position.set(0, -0.24, 0.01);
      outfitPelvisGroup.add(panel);

      buildArm(1, outfitLeftArmGroup, outfitLeftForearmGroup, skinMat, false);
      buildArm(-1, outfitRightArmGroup, outfitRightForearmGroup, skinMat, false);
      buildLeg(outfitLeftLegGroup, false, true, true);
      buildLeg(outfitRightLegGroup, false, true, true);
    }

    [
      outfitPelvisGroup,
      outfitSpineGroup,
      outfitLeftArmGroup,
      outfitRightArmGroup,
      outfitLeftForearmGroup,
      outfitRightForearmGroup,
      outfitLeftLegGroup,
      outfitRightLegGroup,
    ].forEach(setShadow);
  }

  function buildAccessories(cfg: CharacterConfig) {
    [eyewearGroup, neckAccGroup, headAccGroup, leftWristGroup, rightWristGroup, auraGroup].forEach((g) => {
      disposeGroup(g);
      g.clear();
    });
    auraParticles = null;
    auraRing = null;

    const metalMat = makeMetalMat(cfg.trimColor);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#1b2330',
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.42,
      clearcoat: 1.0,
    });

    // Eyewear
    if (cfg.eyewear !== 'none') {
      const frameMat = cfg.eyewear === 'geometris'
        ? new THREE.MeshPhysicalMaterial({color: '#15171c', roughness: 0.25, clearcoat: 0.7})
        : metalMat;

      [-1, 1].forEach((s) => {
        if (cfg.eyewear === 'bulat') {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0024, 10, 24), frameMat);
          rim.position.set(s * 0.036, 0.172, 0.122);
          eyewearGroup.add(rim);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 22), lensMat);
          lens.position.set(s * 0.036, 0.172, 0.121);
          eyewearGroup.add(lens);
        } else if (cfg.eyewear === 'aviator') {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0022, 10, 20), frameMat);
          rim.scale.set(1.08, 0.92, 1);
          rim.position.set(s * 0.038, 0.168, 0.122);
          eyewearGroup.add(rim);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), lensMat);
          lens.scale.set(1.08, 0.92, 1);
          lens.position.set(s * 0.038, 0.168, 0.121);
          eyewearGroup.add(lens);
        } else if (cfg.eyewear === 'geometris') {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0036, 4, 6), frameMat);
          rim.rotation.z = Math.PI / 6;
          rim.scale.set(1.12, 0.86, 1);
          rim.position.set(s * 0.038, 0.172, 0.122);
          eyewearGroup.add(rim);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 6), lensMat);
          lens.rotation.z = Math.PI / 6;
          lens.scale.set(1.12, 0.86, 1);
          lens.position.set(s * 0.038, 0.172, 0.121);
          eyewearGroup.add(lens);
        }

        // Temple arms reaching ears
        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0035, 0.132), frameMat);
        temple.position.set(s * 0.068, 0.174, 0.056);
        temple.rotation.y = s * 0.22;
        eyewearGroup.add(temple);
      });

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.003, 0.003), frameMat);
      bridge.position.set(0, 0.176, 0.122);
      eyewearGroup.add(bridge);
      if (cfg.eyewear === 'aviator') {
        const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.0024, 0.0024), frameMat);
        browBar.position.set(0, 0.19, 0.121);
        eyewearGroup.add(browBar);
      }
    }

    // Neck accessory
    if (cfg.neckAccessory === 'rantai' || cfg.neckAccessory === 'liontin') {
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.066, 0.458, -0.025),
        new THREE.Vector3(-0.052, 0.432, 0.068),
        new THREE.Vector3(0, 0.378, 0.118),
        new THREE.Vector3(0.052, 0.432, 0.068),
        new THREE.Vector3(0.066, 0.458, -0.025),
      ]);
      const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 24, 0.0036, 8, false), metalMat);
      neckAccGroup.add(chain);

      if (cfg.neckAccessory === 'liontin') {
        const bezel = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 0), metalMat);
        bezel.scale.set(0.82, 1.25, 0.48);
        bezel.position.set(0, 0.358, 0.122);
        neckAccGroup.add(bezel);
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.013, 0),
          new THREE.MeshPhysicalMaterial({
            color: '#2c5da8',
            roughness: 0.08,
            metalness: 0.12,
            clearcoat: 1.0,
            emissive: '#102448',
            emissiveIntensity: 0.4,
          })
        );
        gem.scale.set(0.82, 1.25, 0.62);
        gem.position.set(0, 0.358, 0.124);
        neckAccGroup.add(gem);
      }
    } else if (cfg.neckAccessory === 'syal') {
      const scarfMat = makeFabricMat(cfg.trimColor, 'sutra', -0.1);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.024, 14, 28), scarfMat);
      loop.rotation.x = Math.PI / 2 + 0.1;
      loop.position.set(0, 0.472, 0.008);
      neckAccGroup.add(loop);

      const drapeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.032, 0.46, 0.085),
        new THREE.Vector3(0.048, 0.36, 0.128),
        new THREE.Vector3(0.04, 0.23, 0.132),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(drapeCurve, 16, 0.021, 10, false), scarfMat);
      tail.scale.set(1.4, 1, 0.52);
      neckAccGroup.add(tail);
    }

    // Wristwear
    if (cfg.wristAccessory === 'kronograf') {
      if (currentDialTex) currentDialTex.dispose();
      currentDialTex = createWatchDialTexture(cfg.trimColor, maxAnisotropy);
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.039, 0.0085, 10, 22),
        new THREE.MeshStandardMaterial({color: '#221a16', roughness: 0.55})
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, -0.205, 0);
      leftWristGroup.add(strap);

      const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 22), metalMat);
      watchCase.rotation.z = Math.PI / 2;
      watchCase.position.set(0.042, -0.205, 0.006);
      leftWristGroup.add(watchCase);

      const dial = new THREE.Mesh(
        new THREE.CircleGeometry(0.019, 20),
        new THREE.MeshPhysicalMaterial({map: currentDialTex, roughness: 0.15, clearcoat: 1})
      );
      dial.rotation.y = Math.PI / 2;
      dial.position.set(0.0498, -0.205, 0.006);
      leftWristGroup.add(dial);
    } else if (cfg.wristAccessory === 'manset') {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.041, 0.028, 22, 1, true, 0.4, Math.PI * 1.75), metalMat);
      cuff.material.side = THREE.DoubleSide;
      cuff.position.set(0, -0.2, 0);
      rightWristGroup.add(cuff);
    }

    // Head / Ear accessories
    if (cfg.headAccessory === 'fedora') {
      const feltMat = makeFabricMat(cfg.outfitColor, 'wol', -0.1);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.012, 32), feltMat);
      brim.scale.set(1.0, 1, 1.16);
      brim.position.set(0, 0.278, 0.005);
      brim.rotation.x = -0.06;
      headAccGroup.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.108, 0.095, 28), feltMat);
      crown.scale.set(0.98, 1, 1.14);
      crown.position.set(0, 0.326, 0.002);
      headAccGroup.add(crown);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.109, 0.111, 0.022, 28), metalMat);
      band.scale.set(0.99, 1, 1.15);
      band.position.set(0, 0.292, 0.003);
      headAccGroup.add(band);
    } else if (cfg.headAccessory === 'baret') {
      const woolMat = makeFabricMat(cfg.outfitColor, 'wol', 0.05);
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.128, 26, 16), woolMat);
      beret.scale.set(1.12, 0.42, 1.08);
      beret.position.set(0.022, 0.292, -0.005);
      beret.rotation.z = -0.22;
      headAccGroup.add(beret);

      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), metalMat);
      pin.position.set(0.048, 0.338, -0.005);
      headAccGroup.add(pin);
    } else if (cfg.headAccessory === 'anting') {
      [-1, 1].forEach((s) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0024, 10, 18), metalMat);
        ring.position.set(s * 0.106, 0.124, -0.006);
        ring.rotation.y = Math.PI / 2;
        headAccGroup.add(ring);
        const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), metalMat);
        drop.position.set(s * 0.106, 0.098, -0.006);
        headAccGroup.add(drop);
      });
    }

    // Character Ambient Aura
    if (cfg.aura !== 'none') {
      const isGold = cfg.aura === 'emas';
      const count = 42;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const radius = 0.48 + (i % 5) * 0.09;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = 0.15 + ((i * 0.37) % 1.65);
        positions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        map: glowTex,
        color: isGold ? '#f0c874' : '#e6eef8',
        size: isGold ? 0.07 : 0.06,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      auraParticles = new THREE.Points(pGeo, pMat);
      auraGroup.add(auraParticles);

      const ringGeo = new THREE.RingGeometry(0.42, 0.445, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isGold ? '#d4af63' : '#d6e4f2',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      });
      auraRing = new THREE.Mesh(ringGeo, ringMat);
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.025;
      auraGroup.add(auraRing);
    }

    setShadow(eyewearGroup);
    setShadow(neckAccGroup);
    setShadow(headAccGroup);
    setShadow(leftWristGroup);
    setShadow(rightWristGroup);
  }

  function applyConfig(cfg: CharacterConfig) {
    currentConfig = {...cfg};
    buildHead(cfg);
    buildHair(cfg);
    buildOutfit(cfg);
    buildAccessories(cfg);
    const hasHat = cfg.headAccessory === 'fedora' || cfg.headAccessory === 'baret';
    hairGroup.scale.set(hasHat ? 0.94 : 1, hasHat ? 0.78 : 1, hasHat ? 0.93 : 1);
    hairGroup.position.set(0, hasHat ? 0.025 : 0, hasHat ? -0.004 : 0);
  }

  // Smooth damped pose target lookup
  function getPoseTargets(pose: CharacterPoseId, celebrate: number) {
    const c = Math.min(celebrate, 1);
    if (pose === 'kemenangan' || c > 0.25) {
      const lift = pose === 'kemenangan' ? 1 : c;
      return {
        torsoX: -0.04 * lift,
        lArmZ: 0.55 + lift * 0.65,
        lArmX: -0.25 - lift * 0.4,
        lForeX: -0.45 - lift * 0.5,
        rArmZ: -0.28 - lift * 0.55,
        rArmX: -0.1 - lift * 0.35,
        rForeX: -0.35 - lift * 0.45,
        headX: -0.06 * lift,
        legSpread: 0.075,
      };
    }
    if (pose === 'percaya') {
      return {
        torsoX: -0.02,
        lArmZ: 0.14,
        lArmX: -0.06,
        lForeX: -0.34,
        rArmZ: -0.32,
        rArmX: 0.08,
        rForeX: -0.85,
        headX: -0.02,
        legSpread: 0.065,
      };
    }
    return {
      torsoX: 0,
      lArmZ: 0.12,
      lArmX: 0.02,
      lForeX: -0.18,
      rArmZ: -0.12,
      rArmX: 0.02,
      rForeX: -0.18,
      headX: 0,
      legSpread: 0.042,
    };
  }

  function update(dt: number, elapsed: number, celebrate: number, lookYaw = 0) {
    const pose = currentConfig?.pose ?? 'percaya';
    const t = getPoseTargets(pose, celebrate);
    const breath = Math.sin(elapsed * 1.9);
    const sway = Math.sin(elapsed * 0.85);
    const dampK = 6.5;

    pelvisPivot.position.y = THREE.MathUtils.damp(
      pelvisPivot.position.y,
      0.96 + breath * 0.006 + celebrate * Math.abs(Math.sin(elapsed * 9)) * 0.04,
      dampK,
      dt
    );
    spinePivot.rotation.x = THREE.MathUtils.damp(spinePivot.rotation.x, t.torsoX + breath * 0.015, dampK, dt);
    spinePivot.rotation.y = THREE.MathUtils.damp(spinePivot.rotation.y, sway * 0.04, dampK, dt);

    headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, t.headX - breath * 0.018, dampK, dt);
    headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, lookYaw + Math.sin(elapsed * 0.6) * 0.08, dampK, dt);

    leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, t.lArmZ + breath * 0.018, dampK, dt);
    leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, t.lArmX, dampK, dt);
    leftForearmPivot.rotation.x = THREE.MathUtils.damp(leftForearmPivot.rotation.x, t.lForeX, dampK, dt);

    rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, t.rArmZ - breath * 0.018, dampK, dt);
    rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, t.rArmX, dampK, dt);
    rightForearmPivot.rotation.x = THREE.MathUtils.damp(rightForearmPivot.rotation.x, t.rForeX, dampK, dt);

    leftLegPivot.rotation.z = THREE.MathUtils.damp(leftLegPivot.rotation.z, t.legSpread, dampK, dt);
    rightLegPivot.rotation.z = THREE.MathUtils.damp(rightLegPivot.rotation.z, -t.legSpread, dampK, dt);

    if (auraParticles) {
      auraParticles.rotation.y += dt * (0.28 + celebrate * 1.4);
      auraParticles.position.y = Math.sin(elapsed * 1.2) * 0.04;
    }
    if (auraRing) {
      const s = 1 + Math.sin(elapsed * 2.1) * 0.035 + celebrate * 0.14;
      auraRing.scale.set(s, s, 1);
    }
  }

  function dispose() {
    disposeGroup(root);
    metalBump.dispose();
    hairBump.dispose();
    glowTex.dispose();
    Object.values(fabricBumps).forEach((t) => t.dispose());
    currentIrisTex?.dispose();
    currentDialTex?.dispose();
  }

  return {root, applyConfig, update, dispose};
}
