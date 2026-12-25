import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {LIGHTING_MOODS, TOWER_FINISHES} from '../data/catalog';
import {
  AppView,
  CharacterCameraPreset,
  CharacterConfig,
  GameMode,
  GamePhase,
  GameSnapshot,
  LightingMood,
  TowerFinishId,
} from '../types/game';
import {audioEngine} from '../utils/audio';
import {buildCharacterRig, CharacterRig} from './characterBuilder';
import {
  createBrushedMetalBumpTexture,
  createContactShadowTexture,
  createFloorGridTexture,
  createSoftGlowTexture,
  createStoneTextureSet,
  StoneTextureSet,
} from './textures';

const SLAB_HEIGHT = 0.56;
const BASE_SIZE = 3.2;
const PERFECT_TOLERANCE = 0.14;
const SPRINT_DURATION = 60;
const MAX_ACTIVE_DEBRIS = 14;
const MIN_SLAB_DIM = 0.12;

interface SlabEntry {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  group: THREE.Group;
  axis: 'x' | 'z';
}

interface DebrisPiece {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
}

interface PulseRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  baseW: number;
  baseD: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Reusable math objects (zero GC in render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _tempMatrix = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempScale = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();

export interface EngineCallbacks {
  onSnapshot: (snap: GameSnapshot) => void;
  onGameComplete: (result: {
    mode: GameMode;
    floors: number;
    score: number;
    bestComboRun: number;
    perfectsInRun: number;
    earnedCoins: number;
  }) => void;
  onWebGLContextLost: () => void;
}

export class AureaTowerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  // Lights
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private softboxLeft: THREE.RectAreaLight | null = null;
  private softboxRight: THREE.RectAreaLight | null = null;

  // Groups
  private towerStageGroup = new THREE.Group();
  private stackGroup = new THREE.Group();
  private debrisGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private terraceGroup = new THREE.Group();
  private atelierStageGroup = new THREE.Group();
  private environmentGroup = new THREE.Group();
  private bestMarkerGroup = new THREE.Group();
  private floorMesh!: THREE.Mesh;
  private dustPoints!: THREE.Points;

  // Shared materials & textures
  private stoneTexCache = new Map<TowerFinishId, StoneTextureSet>();
  private metalBump: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;
  private glowTex: THREE.CanvasTexture;
  private floorTex: THREE.CanvasTexture | null = null;
  private activeFinishId: TowerFinishId;
  private activeMoodId: LightingMood;

  // Character rig
  private characterRig: CharacterRig;
  private characterGroup = new THREE.Group();
  private characterCelebrate = 0;

  // View & camera state
  private appView: AppView = 'game';
  private charPreset: CharacterCameraPreset = 'tubuh';
  private cameraScriptActive = true;
  private shakeIntensity = 0;
  private orbitYawIdle = 0.78;
  private pointerParallaxX = 0;

  // Game state
  private phase: GamePhase = 'idle';
  private mode: GameMode = 'klasik';
  private score = 0;
  private floors = 0;
  private combo = 0;
  private bestComboRun = 0;
  private perfectsInRun = 0;
  private timeLeft = SPRINT_DURATION;
  private bestKlasik = 0;
  private bestWaktu = 0;
  private lastEarnedCoins = 0;
  private isNewRecord = false;
  private feedbackText: string | null = null;
  private feedbackKey = 0;

  private slabs: SlabEntry[] = [];
  private activeSlab: {
    x: number;
    z: number;
    w: number;
    d: number;
    y: number;
    axis: 'x' | 'z';
    dir: 1 | -1;
    speed: number;
    group: THREE.Group;
  } | null = null;
  private debris: DebrisPiece[] = [];
  private rings: PulseRing[] = [];
  private sparks: SparkParticle[] = [];

  // Shared FX geometries
  private sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
  private ringGeo = new THREE.PlaneGeometry(1, 1);

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialFinish: TowerFinishId,
    initialMood: LightingMood,
    initialCharacter: CharacterConfig,
    bestKlasik: number,
    bestWaktu: number,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.activeFinishId = initialFinish;
    this.activeMoodId = initialMood;
    this.bestKlasik = bestKlasik;
    this.bestWaktu = bestWaktu;

    // Detect software WebGL via GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio environment reflections (PMREM RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
    this.camera.position.set(6.8, 5.2, 6.8);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 10.5;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.minPolarAngle = Math.PI * 0.12;
    this.controls.enabled = false;
    this.controls.addEventListener('start', () => {
      this.cameraScriptActive = false;
    });

    // Shared textures
    this.metalBump = createBrushedMetalBumpTexture(this.maxAnisotropy);
    this.contactShadowTex = createContactShadowTexture();
    this.glowTex = createSoftGlowTexture();

    this.setupLighting();
    this.setupEnvironment();
    this.setupTowerStage();
    this.setupAtelierStage();

    this.scene.add(this.environmentGroup);
    this.scene.add(this.towerStageGroup);
    this.scene.add(this.atelierStageGroup);

    // Build custom 3D character rig (re-parented smoothly between tower terrace and atelier turntable)
    this.characterRig = buildCharacterRig(this.maxAnisotropy, this.isSoftwareGl);
    this.characterRig.applyConfig(initialCharacter);
    this.characterGroup.add(this.characterRig.root);
    this.terraceGroup.add(this.characterGroup);
    this.characterGroup.position.set(0, 0.12, 0);
    this.characterGroup.scale.setScalar(0.92);

    this.applyLightingMood(initialMood);
    this.resetTowerBase();
    this.atelierStageGroup.visible = false;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Listeners
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.emitSnapshot();
    this.scheduleNextFrame();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost();
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.container.getBoundingClientRect();
    if (rect.width > 0) {
      this.pointerParallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    }
  };

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight('#a8c2e0', '#2c251d', 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffe7c4', 2.35);
    this.keyLight.position.set(6, 14, 8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 42;
    const d = 10;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#c7dcff', 1.45);
    this.rimLight.position.set(-8, 9, -7);
    this.scene.add(this.rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.softboxLeft = new THREE.RectAreaLight('#fff0d8', 2.6, 5, 7);
      this.softboxLeft.position.set(-4.5, 4.2, 4.5);
      this.softboxLeft.lookAt(0, 1.4, 0);
      this.scene.add(this.softboxLeft);

      this.softboxRight = new THREE.RectAreaLight('#d6e5ff', 1.9, 5, 6);
      this.softboxRight.position.set(4.5, 3.8, -3.5);
      this.softboxRight.lookAt(0, 1.4, 0);
      this.scene.add(this.softboxRight);
    }
  }

  private setupEnvironment() {
    // Vast studio gallery floor
    const floorGeo = new THREE.PlaneGeometry(140, 140);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#181c24',
      roughness: 0.72,
      metalness: 0.14,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -0.02;
    this.floorMesh.receiveShadow = !this.isSoftwareGl;
    this.environmentGroup.add(this.floorMesh);

    // Distant architectural monolith columns (InstancedMesh) fading into horizon fog
    const colCount = 28;
    const colGeo = new THREE.BoxGeometry(1.4, 18, 1.4);
    const colMat = new THREE.MeshStandardMaterial({
      color: '#1e232c',
      roughness: 0.68,
      metalness: 0.18,
    });
    const instancedCols = new THREE.InstancedMesh(colGeo, colMat, colCount);
    const colColor = new THREE.Color();
    for (let i = 0; i < colCount; i++) {
      const ang = (i / colCount) * Math.PI * 2;
      const dist = 19 + (i % 3) * 7.5;
      const hScale = 0.65 + (i % 5) * 0.25;
      _tempPos.set(Math.cos(ang) * dist, 9 * hScale - 0.5, Math.sin(ang) * dist);
      _tempScale.set(0.8 + (i % 2) * 0.4, hScale, 0.8 + (i % 2) * 0.4);
      _tempQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang + Math.PI / 4);
      _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
      instancedCols.setMatrixAt(i, _tempMatrix);
      colColor.setHSL(0.61, 0.08, 0.11 + (i % 4) * 0.015);
      instancedCols.setColorAt(i, colColor);
    }
    instancedCols.instanceMatrix.needsUpdate = true;
    if (instancedCols.instanceColor) instancedCols.instanceColor.needsUpdate = true;
    instancedCols.computeBoundingSphere();
    this.environmentGroup.add(instancedCols);

    // Ambient floating golden studio dust motes
    const dustCount = 140;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 18;
      dustPos[i * 3 + 1] = Math.random() * 24;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: '#e5c683',
      size: 0.12,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.environmentGroup.add(this.dustPoints);
  }

  private setupTowerStage() {
    this.towerStageGroup.add(this.stackGroup);
    this.towerStageGroup.add(this.debrisGroup);
    this.towerStageGroup.add(this.fxGroup);
    this.towerStageGroup.add(this.bestMarkerGroup);

    const brassMat = new THREE.MeshPhysicalMaterial({
      color: '#cfa65e',
      metalness: 0.94,
      roughness: 0.24,
      clearcoat: 0.4,
      bumpMap: this.metalBump,
      bumpScale: 0.008,
    });
    const stonePlinthMat = new THREE.MeshPhysicalMaterial({
      color: '#1b1f27',
      roughness: 0.42,
      metalness: 0.14,
      clearcoat: 0.25,
    });

    // Multi-tiered grounded plinth beneath tower
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 5.6), stonePlinthMat);
    tier1.position.y = 0.14;
    tier1.receiveShadow = !this.isSoftwareGl;
    tier1.castShadow = !this.isSoftwareGl;
    this.towerStageGroup.add(tier1);

    const trim1 = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.04, 5.68), brassMat);
    trim1.position.y = 0.27;
    this.towerStageGroup.add(trim1);

    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 4.4), stonePlinthMat);
    tier2.position.y = 0.43;
    tier2.receiveShadow = !this.isSoftwareGl;
    tier2.castShadow = !this.isSoftwareGl;
    this.towerStageGroup.add(tier2);

    const trim2 = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.04, 4.48), brassMat);
    trim2.position.y = 0.57;
    this.towerStageGroup.add(trim2);

    // Contact shadow plane beneath plinth
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      new THREE.MeshBasicMaterial({map: this.contactShadowTex, transparent: true, opacity: 0.65, depthWrite: false})
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    this.towerStageGroup.add(shadowPlane);

    // Floating 3D Best Record altitude marker ring
    const bestRing = new THREE.Mesh(
      new THREE.BoxGeometry(3.85, 0.025, 3.85),
      new THREE.MeshBasicMaterial({
        color: '#e6c06f',
        transparent: true,
        opacity: 0.48,
        wireframe: true,
      })
    );
    this.bestMarkerGroup.add(bestRing);
    this.bestMarkerGroup.visible = false;

    // Cantilevered elevator terrace balcony where the user's custom 3D character stands!
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.14, 32), stonePlinthMat);
    deck.position.y = 0.05;
    deck.receiveShadow = !this.isSoftwareGl;
    deck.castShadow = !this.isSoftwareGl;
    this.terraceGroup.add(deck);

    const deckTrim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.024, 12, 40), brassMat);
    deckTrim.rotation.x = Math.PI / 2;
    deckTrim.position.y = 0.11;
    this.terraceGroup.add(deckTrim);

    // Subtle under-glow disc
    const underGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.06, 0.65, 16),
      new THREE.MeshStandardMaterial({color: '#cfa65e', metalness: 0.9, roughness: 0.35})
    );
    underGlow.position.y = -0.34;
    this.terraceGroup.add(underGlow);

    const charShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({map: this.contactShadowTex, transparent: true, opacity: 0.55, depthWrite: false})
    );
    charShadow.rotation.x = -Math.PI / 2;
    charShadow.position.y = 0.125;
    this.terraceGroup.add(charShadow);

    this.terraceGroup.position.set(-2.58, 0.45, 1.38);
    this.terraceGroup.rotation.y = Math.PI * 0.28;
    this.towerStageGroup.add(this.terraceGroup);
  }

  private setupAtelierStage() {
    // Luxury circular marble turntable pedestal for Character Customization Atelier
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: '#cfa65e',
      metalness: 0.95,
      roughness: 0.2,
      clearcoat: 0.5,
      bumpMap: this.metalBump,
      bumpScale: 0.006,
    });
    const baseStone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.48, 0.16, 48),
      new THREE.MeshPhysicalMaterial({
        color: '#1b1f27',
        roughness: 0.32,
        metalness: 0.12,
        clearcoat: 0.65,
      })
    );
    baseStone.position.y = 0.08;
    baseStone.receiveShadow = !this.isSoftwareGl;
    baseStone.castShadow = !this.isSoftwareGl;
    this.atelierStageGroup.add(baseStone);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.39, 0.02, 12, 64), brassMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.155;
    this.atelierStageGroup.add(ring1);

    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.16, 0.05, 48),
      new THREE.MeshPhysicalMaterial({
        color: '#252a34',
        roughness: 0.26,
        metalness: 0.15,
        clearcoat: 0.72,
      })
    );
    topDisc.position.y = 0.18;
    topDisc.receiveShadow = !this.isSoftwareGl;
    this.atelierStageGroup.add(topDisc);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.009, 8, 64), brassMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.207;
    this.atelierStageGroup.add(innerRing);

    // Subtle soft contact shadow directly under feet
    const footShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({map: this.contactShadowTex, transparent: true, opacity: 0.62, depthWrite: false})
    );
    footShadow.rotation.x = -Math.PI / 2;
    footShadow.position.y = 0.208;
    this.atelierStageGroup.add(footShadow);

    // Architectural studio curved backdrop ring accents
    const archMat = new THREE.MeshStandardMaterial({
      color: '#cfa65e',
      metalness: 0.9,
      roughness: 0.34,
      transparent: true,
      opacity: 0.38,
    });
    const backHalo = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.012, 10, 64), archMat);
    backHalo.position.set(0, 1.25, -1.55);
    this.atelierStageGroup.add(backHalo);
  }

  private getStoneTextures(finishId: TowerFinishId): StoneTextureSet {
    let cached = this.stoneTexCache.get(finishId);
    if (!cached) {
      const def = TOWER_FINISHES.find((f) => f.id === finishId) ?? TOWER_FINISHES[0];
      cached = createStoneTextureSet(def, this.maxAnisotropy);
      this.stoneTexCache.set(finishId, cached);
    }
    return cached;
  }

  private createSlabGroup(w: number, d: number, floorIdx: number, isBase = false): THREE.Group {
    const finish = TOWER_FINISHES.find((f) => f.id === this.activeFinishId) ?? TOWER_FINISHES[0];
    const texSet = this.getStoneTextures(finish.id);

    const group = new THREE.Group();

    // Subtle warm/luminance progression as tower ascends for addictive sense of altitude
    const baseColor = new THREE.Color(finish.baseHex);
    if (!isBase) {
      const shift = Math.sin(floorIdx * 0.14) * 0.06;
      baseColor.offsetHSL(floorIdx * 0.004, 0, shift);
    }

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: texSet.map,
      bumpMap: texSet.bumpMap,
      bumpScale: 0.018,
      roughnessMap: texSet.roughnessMap,
      roughness: finish.roughness,
      metalness: finish.metalness,
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.18,
    });

    const core = new THREE.Mesh(new THREE.BoxGeometry(w, SLAB_HEIGHT, d), coreMat);
    core.castShadow = !this.isSoftwareGl;
    core.receiveShadow = !this.isSoftwareGl;
    group.add(core);

    // Composite recessed metallic inlay trim collar around the stone core
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: finish.trimHex,
      metalness: 0.94,
      roughness: 0.22,
      clearcoat: 0.45,
      bumpMap: this.metalBump,
      bumpScale: 0.006,
    });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.032, 0.048, d + 0.032), trimMat);
    trim.position.y = -SLAB_HEIGHT * 0.34;
    group.add(trim);

    // Top thin hairline chamfer highlight frame
    const topLip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.016, 0.022, d + 0.016), trimMat);
    topLip.position.y = SLAB_HEIGHT * 0.45;
    group.add(topLip);

    return group;
  }

  private disposeObjectChildren(parent: THREE.Group) {
    while (parent.children.length > 0) {
      const child = parent.children[0];
      parent.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m?.dispose();
        }
      });
    }
  }

  private resetTowerBase() {
    this.disposeObjectChildren(this.stackGroup);
    this.disposeObjectChildren(this.debrisGroup);
    this.disposeObjectChildren(this.fxGroup);
    this.slabs = [];
    this.debris = [];
    this.rings = [];
    this.sparks = [];
    this.activeSlab = null;

    // Ground base slab on plinth top (plinth top = 0.59)
    const baseY = 0.59 + SLAB_HEIGHT / 2;
    const baseGroup = this.createSlabGroup(BASE_SIZE, BASE_SIZE, 0, true);
    baseGroup.position.set(0, baseY, 0);
    this.stackGroup.add(baseGroup);

    this.slabs.push({
      x: 0,
      z: 0,
      w: BASE_SIZE,
      d: BASE_SIZE,
      y: baseY,
      group: baseGroup,
      axis: 'x',
    });

    // Place 2 subtle decorative stacked foundation slabs when idle for hero gallery silhouette
    if (this.phase === 'idle') {
      const s1 = this.createSlabGroup(BASE_SIZE * 0.92, BASE_SIZE * 0.92, 1);
      s1.position.set(0, baseY + SLAB_HEIGHT, 0);
      this.stackGroup.add(s1);
      const s2 = this.createSlabGroup(BASE_SIZE * 0.84, BASE_SIZE * 0.84, 2);
      s2.position.set(0, baseY + SLAB_HEIGHT * 2, 0);
      this.stackGroup.add(s2);
    }

    this.updateBestMarker();
  }

  private updateBestMarker() {
    const best = this.mode === 'waktu' ? this.bestWaktu : this.bestKlasik;
    if (best > 0) {
      const y = 0.59 + SLAB_HEIGHT * (best + 0.5);
      this.bestMarkerGroup.position.y = y;
      this.bestMarkerGroup.visible = true;
    } else {
      this.bestMarkerGroup.visible = false;
    }
  }

  private spawnNextSlab() {
    const prev = this.slabs[this.slabs.length - 1];
    const floorIdx = this.slabs.length;
    const axis: 'x' | 'z' = floorIdx % 2 === 1 ? 'x' : 'z';
    const nextY = prev.y + SLAB_HEIGHT;
    const startOffset = 4.6;
    const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const startX = axis === 'x' ? -dir * startOffset : prev.x;
    const startZ = axis === 'z' ? -dir * startOffset : prev.z;

    const baseSpeed = this.mode === 'waktu' ? 4.4 : 3.25;
    const speed = Math.min(baseSpeed + floorIdx * 0.085, this.mode === 'waktu' ? 8.2 : 7.0);

    const group = this.createSlabGroup(prev.w, prev.d, floorIdx);
    group.position.set(startX, nextY, startZ);
    this.stackGroup.add(group);

    this.activeSlab = {
      x: startX,
      z: startZ,
      w: prev.w,
      d: prev.d,
      y: nextY,
      axis,
      dir,
      speed,
      group,
    };
  }

  private spawnDebris(x: number, y: number, z: number, w: number, d: number, pushAxis: 'x' | 'z', pushDir: number) {
    const group = this.createSlabGroup(w, d, this.floors);
    group.position.set(x, y, z);
    this.debrisGroup.add(group);

    this.debris.push({
      mesh: group,
      vx: pushAxis === 'x' ? pushDir * (1.2 + Math.random() * 0.7) : (Math.random() - 0.5) * 0.3,
      vy: 1.2 + Math.random() * 0.8,
      vz: pushAxis === 'z' ? pushDir * (1.2 + Math.random() * 0.7) : (Math.random() - 0.5) * 0.3,
      rx: (Math.random() - 0.5) * 3.5,
      ry: (Math.random() - 0.5) * 1.4,
      rz: (Math.random() - 0.5) * 3.5,
      life: 2.2,
    });

    while (this.debris.length > MAX_ACTIVE_DEBRIS) {
      const old = this.debris.shift()!;
      this.debrisGroup.remove(old.mesh);
      old.mesh.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry?.dispose();
          if (!Array.isArray(o.material)) o.material?.dispose();
        }
      });
    }
  }

  private spawnPerfectFX(x: number, y: number, z: number, w: number, d: number, combo: number) {
    const finish = TOWER_FINISHES.find((f) => f.id === this.activeFinishId) ?? TOWER_FINISHES[0];
    const ringMat = new THREE.MeshBasicMaterial({
      color: combo >= 5 ? '#ffe399' : finish.trimHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y - SLAB_HEIGHT / 2 + 0.02, z);
    ring.scale.set(w, d, 1);
    this.fxGroup.add(ring);
    this.rings.push({mesh: ring, life: 0.55, maxLife: 0.55, baseW: w, baseD: d});

    const sparkCount = Math.min(12 + combo * 2, 26);
    for (let i = 0; i < sparkCount; i++) {
      const ang = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 1.8 + Math.random() * 2.4;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#f7d88b' : '#ffffff',
        transparent: true,
        opacity: 1,
      });
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(x + Math.cos(ang) * (w * 0.35), y - SLAB_HEIGHT * 0.4, z + Math.sin(ang) * (d * 0.35));
      this.fxGroup.add(m);
      this.sparks.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        life: 0.7 + Math.random() * 0.35,
        maxLife: 1.05,
      });
    }
  }

  public startGame(mode?: GameMode) {
    audioEngine.unlock();
    audioEngine.playClick();
    if (mode) this.mode = mode;
    this.appView = 'game';
    this.phase = 'playing';
    this.score = 0;
    this.floors = 0;
    this.combo = 0;
    this.bestComboRun = 0;
    this.perfectsInRun = 0;
    this.timeLeft = SPRINT_DURATION;
    this.lastEarnedCoins = 0;
    this.isNewRecord = false;
    this.feedbackText = null;
    this.characterCelebrate = 0.6;
    this.shakeIntensity = 0;
    this.controls.enabled = false;
    this.cameraScriptActive = true;

    this.resetTowerBase();
    this.spawnNextSlab();
    this.emitSnapshot();
  }

  public dropSlab() {
    if (this.appView !== 'game' || this.phase !== 'playing' || !this.activeSlab) return;
    audioEngine.unlock();

    const cur = this.activeSlab;
    const prev = this.slabs[this.slabs.length - 1];
    const axis = cur.axis;

    const delta = axis === 'x' ? cur.x - prev.x : cur.z - prev.z;
    const absDelta = Math.abs(delta);
    const size = axis === 'x' ? cur.w : cur.d;
    const overlap = size - absDelta;

    if (overlap <= MIN_SLAB_DIM) {
      // Missed completely — drop slab & end game
      this.stackGroup.remove(cur.group);
      this.spawnDebris(cur.x, cur.y, cur.z, cur.w, cur.d, axis, Math.sign(delta) || cur.dir);
      this.activeSlab = null;
      this.finishGame();
      return;
    }

    let placedX = prev.x;
    let placedZ = prev.z;
    let placedW = prev.w;
    let placedD = prev.d;
    let isPerfect = false;
    let cutRatio = absDelta / size;

    if (absDelta <= PERFECT_TOLERANCE) {
      // Precision placement! Snap perfectly flush
      isPerfect = true;
      cutRatio = 0;
      this.combo += 1;
      this.perfectsInRun += 1;
      if (this.combo > this.bestComboRun) this.bestComboRun = this.combo;

      // Subtle comeback expansion every 5+ combo streak
      if (this.combo >= 5) {
        const bonusSize = 0.16;
        if (axis === 'x') placedW = Math.min(BASE_SIZE, prev.w + bonusSize);
        else placedD = Math.min(BASE_SIZE, prev.d + bonusSize);
      }

      this.score += 20 + Math.min(this.combo * 10, 80);
      if (this.mode === 'waktu') {
        this.timeLeft = Math.min(99, this.timeLeft + 1.5);
      }
      this.characterCelebrate = 1.0;
      this.shakeIntensity = Math.min(0.08 + this.combo * 0.015, 0.22);
      this.feedbackText =
        this.combo >= 5
          ? `PRESISI ×${this.combo} · +Bonus`
          : this.combo > 1
          ? `PRESISI ×${this.combo}`
          : 'PRESISI';
      this.feedbackKey += 1;
      this.spawnPerfectFX(placedX, cur.y, placedZ, placedW, placedD, this.combo);
    } else {
      // Sliced overhang
      this.combo = 0;
      this.score += 10;
      if (axis === 'x') {
        placedW = overlap;
        placedX = prev.x + delta / 2;
        const debW = absDelta;
        const debX = placedX + Math.sign(delta) * (placedW / 2 + debW / 2);
        this.spawnDebris(debX, cur.y, cur.z, debW, placedD, 'x', Math.sign(delta));
      } else {
        placedD = overlap;
        placedZ = prev.z + delta / 2;
        const debD = absDelta;
        const debZ = placedZ + Math.sign(delta) * (placedD / 2 + debD / 2);
        this.spawnDebris(cur.x, cur.y, debZ, placedW, debD, 'z', Math.sign(delta));
      }
      this.shakeIntensity = 0.045;
      this.characterCelebrate = 0.15;
    }

    // Remove moving slab mesh and add crisp trimmed slab
    this.stackGroup.remove(cur.group);
    cur.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry?.dispose();
        if (!Array.isArray(o.material)) o.material?.dispose();
      }
    });

    const newGroup = this.createSlabGroup(placedW, placedD, this.slabs.length);
    newGroup.position.set(placedX, cur.y, placedZ);
    this.stackGroup.add(newGroup);

    this.slabs.push({
      x: placedX,
      z: placedZ,
      w: placedW,
      d: placedD,
      y: cur.y,
      group: newGroup,
      axis,
    });

    this.floors += 1;
    audioEngine.playPlace(isPerfect, this.combo, cutRatio);
    this.activeSlab = null;
    this.spawnNextSlab();
    this.emitSnapshot();
  }

  private finishGame() {
    this.phase = 'gameover';
    audioEngine.playGameOver();
    const prevBest = this.mode === 'waktu' ? this.bestWaktu : this.bestKlasik;
    this.isNewRecord = this.floors > prevBest;
    if (this.mode === 'waktu' && this.floors > this.bestWaktu) this.bestWaktu = this.floors;
    if (this.mode === 'klasik' && this.floors > this.bestKlasik) this.bestKlasik = this.floors;
    this.updateBestMarker();

    const earnedCoins = Math.max(8, Math.round(this.floors * 2.5 + this.perfectsInRun * 4 + (this.isNewRecord ? 25 : 0)));
    this.lastEarnedCoins = earnedCoins;
    this.characterCelebrate = this.isNewRecord ? 1.4 : 0;

    this.callbacks.onGameComplete({
      mode: this.mode,
      floors: this.floors,
      score: this.score,
      bestComboRun: this.bestComboRun,
      perfectsInRun: this.perfectsInRun,
      earnedCoins,
    });
    this.emitSnapshot();
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    this.updateBestMarker();
    this.emitSnapshot();
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitSnapshot();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitSnapshot();
    }
  }

  public setView(view: AppView) {
    if (this.appView === view) return;
    this.appView = view;

    if (view === 'character') {
      if (this.phase === 'playing') this.phase = 'paused';
      this.towerStageGroup.visible = false;
      this.atelierStageGroup.visible = true;
      this.atelierStageGroup.add(this.characterGroup);
      this.characterGroup.position.set(0, 0.205, 0);
      this.characterGroup.scale.setScalar(1.0);
      this.characterGroup.rotation.y = 0;
      this.controls.enabled = true;
      this.cameraScriptActive = true;
      this.setCharacterCameraPreset(this.charPreset);
    } else {
      this.atelierStageGroup.visible = false;
      this.towerStageGroup.visible = true;
      this.terraceGroup.add(this.characterGroup);
      this.characterGroup.position.set(0, 0.12, 0);
      this.characterGroup.scale.setScalar(0.92);
      this.characterGroup.rotation.y = 0;
      this.controls.enabled = false;
      this.cameraScriptActive = true;
      if (this.phase === 'paused' && view === 'game') {
        this.emitSnapshot();
      }
    }
    this.emitSnapshot();
  }

  public setCharacterCameraPreset(preset: CharacterCameraPreset) {
    this.charPreset = preset;
    this.cameraScriptActive = true;
  }

  public updateCharacterConfig(cfg: CharacterConfig) {
    this.characterRig.applyConfig(cfg);
    this.characterCelebrate = Math.max(this.characterCelebrate, 0.35);
  }

  public applyTowerFinish(finishId: TowerFinishId) {
    this.activeFinishId = finishId;
    if (this.phase === 'idle') {
      this.resetTowerBase();
    } else if (this.slabs.length > 0) {
      // Refresh existing base/active slab appearance live
      const topSlab = this.slabs[this.slabs.length - 1];
      const texSet = this.getStoneTextures(finishId);
      const def = TOWER_FINISHES.find((f) => f.id === finishId) ?? TOWER_FINISHES[0];
      this.slabs.forEach((s) => {
        s.group.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshPhysicalMaterial) {
            if (o.material.metalness > 0.7) {
              o.material.color.set(def.trimHex);
            } else {
              o.material.color.set(def.baseHex);
              o.material.map = texSet.map;
              o.material.bumpMap = texSet.bumpMap;
              o.material.roughnessMap = texSet.roughnessMap;
              o.material.roughness = def.roughness;
              o.material.metalness = def.metalness;
              o.material.clearcoat = def.clearcoat;
              o.material.needsUpdate = true;
            }
          }
        });
      });
      if (this.activeSlab && topSlab) {
        this.activeSlab.group.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshPhysicalMaterial) {
            if (o.material.metalness > 0.7) {
              o.material.color.set(def.trimHex);
            } else {
              o.material.color.set(def.baseHex);
              o.material.map = texSet.map;
              o.material.bumpMap = texSet.bumpMap;
              o.material.roughnessMap = texSet.roughnessMap;
              o.material.needsUpdate = true;
            }
          }
        });
      }
    }
  }

  public applyLightingMood(moodId: LightingMood) {
    this.activeMoodId = moodId;
    const m = LIGHTING_MOODS.find((x) => x.id === moodId) ?? LIGHTING_MOODS[0];
    this.scene.background = new THREE.Color(m.bgHex);
    this.scene.fog = new THREE.FogExp2(m.fogHex, 0.022);
    this.keyLight.color.set(m.keyColor);
    this.keyLight.intensity = m.keyIntensity;
    this.hemiLight.color.set(m.hemiSky);
    this.hemiLight.groundColor.set(m.hemiGround);
    this.hemiLight.intensity = m.hemiIntensity;
    this.rimLight.color.set(m.rimColor);
    this.rimLight.intensity = m.rimIntensity;
    this.renderer.toneMappingExposure = m.exposure;

    if (this.floorTex) this.floorTex.dispose();
    this.floorTex = createFloorGridTexture(m.floorHex, this.maxAnisotropy);
    const fMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    fMat.map = this.floorTex;
    fMat.color.set('#ffffff');
    fMat.needsUpdate = true;
  }

  public syncBests(bestKlasik: number, bestWaktu: number) {
    this.bestKlasik = bestKlasik;
    this.bestWaktu = bestWaktu;
    this.updateBestMarker();
  }

  private emitSnapshot() {
    this.callbacks.onSnapshot({
      phase: this.phase,
      mode: this.mode,
      score: this.score,
      floors: this.floors,
      combo: this.combo,
      bestComboRun: this.bestComboRun,
      timeLeft: this.timeLeft,
      lastEarnedCoins: this.lastEarnedCoins,
      isNewRecord: this.isNewRecord,
      feedbackText: this.feedbackText,
      feedbackKey: this.feedbackKey,
    });
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    // Character celebration decay
    this.characterCelebrate = Math.max(0, this.characterCelebrate - dt * 1.15);

    // Subtle floating dust
    this.dustPoints.rotation.y += dt * 0.025;
    this.dustPoints.position.y = Math.sin(this.elapsed * 0.3) * 0.25;

    if (this.appView === 'character') {
      // Atelier character studio camera presets with smooth exponential damping
      if (this.cameraScriptActive) {
        if (this.charPreset === 'wajah') {
          _camTargetPos.set(0.28, 1.72, 1.62);
          _camTargetLook.set(0, 1.63, 0);
        } else if (this.charPreset === 'aksesori') {
          _camTargetPos.set(1.18, 1.56, 2.02);
          _camTargetLook.set(0, 1.38, 0);
        } else {
          _camTargetPos.set(0.7, 1.62, 4.15);
          _camTargetLook.set(0, 1.04, 0);
        }
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 5.2, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 5.2, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 5.2, dt);
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, 6.2, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, 6.2, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, 6.2, dt);
        if (this.camera.position.distanceTo(_camTargetPos) < 0.02) {
          this.cameraScriptActive = false;
        }
      }
      this.controls.update();
      this.keyLight.position.set(4.5, 9.5, 6.5);
      this.keyLight.target.position.set(0, 1.1, 0);
      this.characterRig.update(dt, this.elapsed, this.characterCelebrate, this.pointerParallaxX * 0.22);
    } else {
      // Tower game update
      if (this.phase === 'playing' && this.activeSlab) {
        const s = this.activeSlab;
        const limit = 4.6;
        if (s.axis === 'x') {
          s.x += s.dir * s.speed * dt;
          if (s.x > limit) {
            s.x = limit;
            s.dir = -1;
          } else if (s.x < -limit) {
            s.x = -limit;
            s.dir = 1;
          }
        } else {
          s.z += s.dir * s.speed * dt;
          if (s.z > limit) {
            s.z = limit;
            s.dir = -1;
          } else if (s.z < -limit) {
            s.z = -limit;
            s.dir = 1;
          }
        }
        s.group.position.set(s.x, s.y, s.z);

        // Sprint timer tick
        if (this.mode === 'waktu') {
          const prevSec = Math.ceil(this.timeLeft);
          this.timeLeft = Math.max(0, this.timeLeft - dt);
          if (Math.ceil(this.timeLeft) !== prevSec) {
            this.emitSnapshot();
          }
          if (this.timeLeft <= 0) {
            this.finishGame();
          }
        }
      }

      // Debris physics
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const p = this.debris[i];
        p.vy -= 18 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
        p.life -= dt;
        if (p.life < 0.5) {
          const sc = Math.max(0.01, p.life / 0.5);
          p.mesh.scale.setScalar(sc);
        }
        if (p.life <= 0 || p.mesh.position.y < -6) {
          this.debrisGroup.remove(p.mesh);
          p.mesh.traverse((o) => {
            if (o instanceof THREE.Mesh) {
              o.geometry?.dispose();
              if (!Array.isArray(o.material)) o.material?.dispose();
            }
          });
          this.debris.splice(i, 1);
        }
      }

      // Precision pulse rings
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const t = 1 - Math.max(0, r.life / r.maxLife);
        const expand = 1 + t * 0.85;
        r.mesh.scale.set(r.baseW * expand, r.baseD * expand, 1);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
        if (r.life <= 0) {
          this.fxGroup.remove(r.mesh);
          (r.mesh.material as THREE.MeshBasicMaterial).dispose();
          this.rings.splice(i, 1);
        }
      }

      // Precision spark particles
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.vy -= 7.2 * dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.rotation.x += 5 * dt;
        sp.mesh.rotation.y += 4 * dt;
        sp.life -= dt;
        const alpha = Math.max(0, sp.life / sp.maxLife);
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        sp.mesh.scale.setScalar(0.4 + alpha * 0.8);
        if (sp.life <= 0) {
          this.fxGroup.remove(sp.mesh);
          (sp.mesh.material as THREE.MeshBasicMaterial).dispose();
          this.sparks.splice(i, 1);
        }
      }

      // Smooth elevator terrace tracking the top of the tower with custom character!
      const towerTopY = this.slabs.length > 0 ? this.slabs[this.slabs.length - 1].y : 1.0;
      const terraceTargetY = Math.max(0.45, towerTopY - 0.85 + Math.sin(this.elapsed * 1.3) * 0.08);
      this.terraceGroup.position.y = THREE.MathUtils.damp(this.terraceGroup.position.y, terraceTargetY, 4.2, dt);

      // Keep lights following tower height
      this.keyLight.position.set(6.5, towerTopY + 13, 8);
      this.keyLight.target.position.set(0, towerTopY, 0);

      // Camera choreography
      if (this.phase === 'idle' || this.appView === 'collection') {
        this.orbitYawIdle += dt * 0.14;
        const radius = this.appView === 'collection' ? 9.4 : 8.2;
        _camTargetPos.set(
          Math.cos(this.orbitYawIdle) * radius,
          towerTopY + 3.6,
          Math.sin(this.orbitYawIdle) * radius
        );
        _camTargetLook.set(-0.35, towerTopY * 0.65 + 0.6, 0.2);
      } else {
        const gameRadius = 7.4;
        const yaw = 0.78 + this.pointerParallaxX * 0.04;
        _camTargetPos.set(
          Math.cos(yaw) * gameRadius,
          towerTopY + 4.35,
          Math.sin(yaw) * gameRadius
        );
        _camTargetLook.set(-0.25, towerTopY - 0.35, 0.15);
      }

      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 4.4, dt) + sx;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 4.4, dt) + sy;
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 4.4, dt);
      this.camera.lookAt(
        THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, 5.5, dt),
        THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, 5.5, dt),
        THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, 5.5, dt)
      );
      this.controls.target.set(
        THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, 5.5, dt),
        THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, 5.5, dt),
        THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, 5.5, dt)
      );

      this.characterRig.update(dt, this.elapsed, this.characterCelebrate, 0.15);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.dispose();
    this.characterRig.dispose();
    this.stoneTexCache.forEach((s) => {
      s.map.dispose();
      s.bumpMap.dispose();
      s.roughnessMap.dispose();
    });
    this.metalBump.dispose();
    this.contactShadowTex.dispose();
    this.glowTex.dispose();
    this.floorTex?.dispose();
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    this.disposeObjectChildren(this.stackGroup);
    this.disposeObjectChildren(this.debrisGroup);
    this.disposeObjectChildren(this.fxGroup);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
