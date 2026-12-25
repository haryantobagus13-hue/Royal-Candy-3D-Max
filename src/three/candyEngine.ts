import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {BOARD_SIZE, CANDY_COLORS, CANDY_META, getThemeDef} from '../data/levels';
import {
  allObjectivesComplete,
  applyGravityAndRefill,
  applyHammerBooster,
  applySpawnBombBooster,
  areAdjacent,
  canSwapCells,
  computeInitialObjectiveTargets,
  computeStars,
  createBoardForLevel,
  createInitialCounters,
  evaluateObjectives,
  findHintMove,
  findMatches,
  findValidMoves,
  isSpecialComboSwap,
  resolveMatchGroups,
  resolveSpecialCombo,
  RunCounters,
  shuffleBoardInPlace,
  swapPiecesInPlace,
  BeamEvent,
} from '../game/rules';
import {
  AppScreen,
  BoardThemeId,
  BoosterId,
  CameraAngleId,
  CellState,
  Coord,
  GameHudSnapshot,
  LevelDef,
} from '../types/candy';
import {candyAudio} from '../utils/audio';
import {buildCandyPieceGroup, buildFrostingMesh, CandyModelAssets, createCandyModelAssets} from './candyModels';
import {
  createCandyCaneTexture,
  createContactShadowTexture,
  createPorcelainTileBump,
  createSkyGradientTexture,
  createSugarBumpTexture,
} from './candyTextures';

const CELL_STEP = 1.0;
const BOARD_OFFSET = ((BOARD_SIZE - 1) * CELL_STEP) / 2;

const MAX_PARTICLES = 120;
const _tmpVec = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _particleAxis = new THREE.Vector3(0.4, 0.8, 0.2).normalize();

interface PieceVisual {
  id: number;
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  scale: number;
  targetScale: number;
  spinSpeed: number;
  bobOffset: number;
  color: string;
  special: string;
  locked: boolean;
  isIngredient: boolean;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  colorHex: number;
}

interface BeamVisual {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  kind: BeamEvent['kind'];
}

export interface CandyEngineCallbacks {
  onSnapshot: (snap: GameHudSnapshot) => void;
  onConsumeBooster: (id: BoosterId) => void;
  onToast: (message: string) => void;
  onVictory: (payload: {
    levelId: number;
    score: number;
    stars: number;
    rewardCoins: number;
    maxCombo: number;
    cleared: number;
  }) => void;
  onGameOver: (payload: {levelId: number; score: number; cleared: number; maxCombo: number}) => void;
  onWebGLContextLost: () => void;
}

export class CandyWorldEngine {
  private container: HTMLElement;
  private callbacks: CandyEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private assets: CandyModelAssets;
  private boardRoot: THREE.Group;
  private piecesRoot: THREE.Group;
  private blockersRoot: THREE.Group;
  private envDecorRoot: THREE.Group;
  private fxRoot: THREE.Group;
  private tileMeshes: THREE.Mesh[] = [];
  private hitPlanes: THREE.Mesh[] = [];
  private selectRing: THREE.Mesh;
  private cursorRing: THREE.Mesh;
  private frameMesh!: THREE.Mesh;
  private trimMesh!: THREE.Mesh;
  private pedestalMesh!: THREE.Mesh;
  private pillarMeshes: THREE.Mesh[] = [];
  private candyCaneTex: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;
  private tileBumpTex: THREE.CanvasTexture;
  private skyTex: THREE.CanvasTexture | null = null;
  private cloudPuffs: Array<{mesh: THREE.Mesh; baseX: number; baseY: number; phase: number}> = [];
  private decorCandies: Array<{mesh: THREE.Group; baseY: number; phase: number}> = [];

  // Pre-allocated InstancedMesh particle ring buffer
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Game state
  private appScreen: AppScreen = 'title';
  private level: LevelDef;
  private board: CellState[][] = [];
  private counters: RunCounters = {
    score: 0,
    jellyRemaining: 0,
    frostingRemaining: 0,
    ingredientsDropped: 0,
    ingredientsSpawned: 0,
    collectedColors: {ruby: 0, amber: 0, emerald: 0, sapphire: 0, amethyst: 0, coral: 0},
  };
  private initialJelly = 0;
  private initialFrosting = 0;
  private movesLeft = 20;
  private maxMoves = 20;
  private combo = 0;
  private maxComboRun = 0;
  private candiesClearedRun = 0;
  private extraMovesUsed = false;
  private activeBooster: BoosterId | null = null;
  private busy = false;
  private calloutText: string | null = null;
  private calloutKey = 0;
  private themeId: BoardThemeId;
  private cameraAngle: CameraAngleId;
  private rewardCoinsEarned = 0;
  private isNewBest = false;
  private prevBestScore = 0;

  // Visual tracking
  private pieceVisuals = new Map<number, PieceVisual>();
  private jellyMeshes = new Map<string, THREE.Mesh>();
  private frostingMeshes = new Map<string, THREE.Group>();
  private beamVisuals: BeamVisual[] = [];

  // Input & interaction
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private selected: Coord | null = null;
  private cursor: Coord = {row: 3, col: 3};
  private dragStartCoord: Coord | null = null;
  private dragStartPx = {x: 0, y: 0};
  private isDragging = false;
  private idleSeconds = 0;
  private hintPair: [Coord, Coord] | null = null;

  // Loop & FX
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private camPosCurrent = new THREE.Vector3(0, -1.8, 12.6);
  private camLookCurrent = new THREE.Vector3(0, 0, 0);
  private timers: number[] = [];
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialLevel: LevelDef,
    themeId: BoardThemeId,
    cameraAngle: CameraAngleId,
    callbacks: CandyEngineCallbacks,
  ) {
    this.container = container;
    this.level = initialLevel;
    this.themeId = themeId;
    this.cameraAngle = cameraAngle;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(300, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as unknown as {environmentIntensity: number}).environmentIntensity = 0.62;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(0, 0, 0);

    // Three-point warm/cool studio confectionery lighting (angled for crisp bevel relief)
    const hemi = new THREE.HemisphereLight(0xffe8f6, 0x3b1644, 0.56);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff0d4, 1.25);
    key.position.set(-7, 9, 8);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 30;
      const d = 6.5;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xa5d8ff, 0.45);
    rim.position.set(8, -4, -5);
    this.scene.add(rim);

    // Procedural textures & shared candy models
    const sugarBump = createSugarBumpTexture();
    this.candyCaneTex = createCandyCaneTexture('#b80f3c', '#f5e2e8');
    this.contactShadowTex = createContactShadowTexture();
    this.tileBumpTex = createPorcelainTileBump();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tileBumpTex.anisotropy = maxAniso;
    this.candyCaneTex.anisotropy = maxAniso;

    this.assets = createCandyModelAssets(sugarBump);

    this.envDecorRoot = new THREE.Group();
    this.boardRoot = new THREE.Group();
    this.blockersRoot = new THREE.Group();
    this.piecesRoot = new THREE.Group();
    this.fxRoot = new THREE.Group();
    this.scene.add(this.envDecorRoot);
    this.scene.add(this.boardRoot);
    this.boardRoot.add(this.blockersRoot);
    this.boardRoot.add(this.piecesRoot);
    this.boardRoot.add(this.fxRoot);

    // Selection & Keyboard cursor rings
    const ringGeo = new THREE.RingGeometry(0.42, 0.51, 32);
    this.selectRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.96}),
    );
    this.selectRing.position.z = 0.08;
    this.selectRing.visible = false;
    this.boardRoot.add(this.selectRing);

    this.cursorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.44, 0.49, 4),
      new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.55}),
    );
    this.cursorRing.rotation.z = Math.PI / 4;
    this.cursorRing.position.z = 0.06;
    this.cursorRing.visible = false;
    this.boardRoot.add(this.cursorRing);

    // Pre-allocated particle pool (InstancedMesh)
    const pGeo = new THREE.OctahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.2,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.35,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false, x: 0, y: 0, z: -99, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 0.6, scale: 0, colorHex: 0xffffff,
      });
      _tmpMat.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _tmpMat);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.fxRoot.add(this.particleMesh);

    this.buildBoardScaffold();
    this.buildEnvironmentDecor();
    this.applyTheme(themeId);
    this.loadLevel(initialLevel, 0, true);
    this.fitCameraForViewport(width, height);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private gridToWorld(row: number, col: number): {x: number; y: number} {
    return {
      x: col * CELL_STEP - BOARD_OFFSET,
      y: BOARD_OFFSET - row * CELL_STEP,
    };
  }

  private buildBoardScaffold() {
    const frameGeo = new THREE.BoxGeometry(BOARD_SIZE + 0.85, BOARD_SIZE + 0.85, 0.56);
    this.frameMesh = new THREE.Mesh(
      frameGeo,
      new THREE.MeshPhysicalMaterial({color: 0x4c1e4a, roughness: 0.25, metalness: 0.18, clearcoat: 0.85}),
    );
    this.frameMesh.position.z = -0.34;
    this.frameMesh.receiveShadow = true;
    this.boardRoot.add(this.frameMesh);

    // Gilded brass bevel rim around board
    const trimGeo = new THREE.BoxGeometry(BOARD_SIZE + 1.12, BOARD_SIZE + 1.12, 0.24);
    this.trimMesh = new THREE.Mesh(
      trimGeo,
      new THREE.MeshPhysicalMaterial({color: 0xf0be52, roughness: 0.18, metalness: 0.88, clearcoat: 1.0}),
    );
    this.trimMesh.position.z = -0.44;
    this.boardRoot.add(this.trimMesh);

    // Deep pedestal skirt underneath board
    const pedGeo = new THREE.BoxGeometry(BOARD_SIZE + 0.4, BOARD_SIZE + 0.4, 0.8);
    this.pedestalMesh = new THREE.Mesh(
      pedGeo,
      new THREE.MeshPhysicalMaterial({color: 0x6d2a5c, roughness: 0.42, metalness: 0.12}),
    );
    this.pedestalMesh.position.z = -0.88;
    this.boardRoot.add(this.pedestalMesh);

    // Decorative corner finials & gold spheres
    const corners: Array<[number, number]> = [
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ];
    const finialGeo = new THREE.SphereGeometry(0.32, 18, 16);
    for (const [cx, cy] of corners) {
      const finial = new THREE.Mesh(finialGeo, this.assets.materials.gold);
      finial.position.set(cx * (BOARD_SIZE / 2 + 0.48), cy * (BOARD_SIZE / 2 + 0.48), 0.04);
      this.boardRoot.add(finial);
    }

    // Checkered porcelain tiles + invisible raycast planes
    const tileGeo = new THREE.BoxGeometry(0.95, 0.95, 0.12);
    const hitGeo = new THREE.PlaneGeometry(0.99, 0.99);
    const hitMat = new THREE.MeshBasicMaterial({visible: false});
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const {x, y} = this.gridToWorld(r, c);
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0xfff8ef,
          roughness: 0.24,
          metalness: 0.04,
          clearcoat: 0.55,
          bumpMap: this.tileBumpTex,
          bumpScale: 0.012,
        });
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(x, y, -0.06);
        tile.receiveShadow = true;
        this.boardRoot.add(tile);
        this.tileMeshes.push(tile);

        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.position.set(x, y, 0.35);
        hit.userData = {row: r, col: c};
        this.boardRoot.add(hit);
        this.hitPlanes.push(hit);
      }
    }
  }

  private buildEnvironmentDecor() {
    // Striped peppermint pillars flanking the kingdom
    const caneGeo = new THREE.CylinderGeometry(0.42, 0.48, 11, 20);
    const caneMat = new THREE.MeshPhysicalMaterial({
      map: this.candyCaneTex,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.95,
    });
    const pillarPositions: Array<[number, number, number]> = [
      [-6.8, 0.8, -3.5],
      [6.8, 0.8, -3.5],
      [-9.2, 2.2, -7.2],
      [9.2, 2.2, -7.2],
    ];
    for (const [px, py, pz] of pillarPositions) {
      const p = new THREE.Mesh(caneGeo, caneMat);
      p.position.set(px, py, pz);
      p.rotation.z = px < 0 ? 0.06 : -0.06;
      this.envDecorRoot.add(p);
      this.pillarMeshes.push(p);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), this.assets.materials.gold);
      cap.position.set(px, py + 5.6, pz);
      this.envDecorRoot.add(cap);
    }

    // Soft twilight marshmallow cloud clusters framing horizon
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x6f396b,
      roughness: 0.92,
      metalness: 0.0,
    });
    const cloudHighlightMat = new THREE.MeshStandardMaterial({
      color: 0x9c5a8b,
      roughness: 0.88,
      metalness: 0.0,
    });
    const cloudCoords: Array<[number, number, number, number]> = [
      [-9.0, -4.6, -5.2, 1.65],
      [-6.8, -5.3, -4.8, 1.35],
      [-2.2, -6.1, -5.5, 1.85],
      [2.6, -6.0, -5.4, 1.75],
      [7.1, -5.2, -4.9, 1.45],
      [9.4, -4.4, -5.5, 1.75],
      [-10.2, 4.9, -9.8, 2.0],
      [10.5, 5.2, -9.6, 1.9],
    ];
    for (let i = 0; i < cloudCoords.length; i++) {
      const [cx, cy, cz, scale] = cloudCoords[i];
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(scale, 16, 12),
        i % 2 === 0 ? cloudMat : cloudHighlightMat,
      );
      puff.scale.set(1.25, 0.68, 0.75);
      puff.position.set(cx, cy, cz);
      this.envDecorRoot.add(puff);
      this.cloudPuffs.push({mesh: puff, baseX: cx, baseY: cy, phase: i * 1.1});
    }

    // Floating decorative royal candies drifting around perimeter
    const floatSpecs: Array<{color: 'ruby' | 'amber' | 'emerald' | 'sapphire' | 'amethyst' | 'coral'; pos: [number, number, number]; s: number}> = [
      {color: 'ruby', pos: [-6.1, 3.2, -1.5], s: 1.15},
      {color: 'sapphire', pos: [6.2, 3.1, -1.6], s: 1.1},
      {color: 'amber', pos: [-6.4, -2.5, -1.4], s: 1.05},
      {color: 'emerald', pos: [6.3, -2.4, -1.4], s: 1.08},
      {color: 'amethyst', pos: [-7.6, 0.4, -2.2], s: 0.95},
      {color: 'coral', pos: [7.6, 0.5, -2.2], s: 0.95},
    ];
    floatSpecs.forEach((spec, i) => {
      const mesh = buildCandyPieceGroup(this.assets, spec.color, 'none');
      mesh.position.set(...spec.pos);
      mesh.scale.setScalar(spec.s);
      this.envDecorRoot.add(mesh);
      this.decorCandies.push({mesh, baseY: spec.pos[1], phase: i * 1.25});
    });
  }

  public applyTheme(themeId: BoardThemeId) {
    this.themeId = themeId;
    const t = getThemeDef(themeId);
    if (this.skyTex) this.skyTex.dispose();
    this.skyTex = createSkyGradientTexture(t.skyTop, t.skyBottom);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.FogExp2(t.fogColor, 0.024);

    (this.frameMesh.material as THREE.MeshPhysicalMaterial).color.set(t.frameColor);
    (this.trimMesh.material as THREE.MeshPhysicalMaterial).color.set(t.frameTrim);
    (this.pedestalMesh.material as THREE.MeshPhysicalMaterial).color.set(t.pedestalColor);

    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const tile = this.tileMeshes[idx++];
        const isEven = (r + c) % 2 === 0;
        (tile.material as THREE.MeshPhysicalMaterial).color.set(isEven ? t.tileA : t.tileB);
      }
    }
  }

  public setCameraAngle(angle: CameraAngleId) {
    this.cameraAngle = angle;
  }

  public setScreen(screen: AppScreen) {
    this.appScreen = screen;
    const showBoardUI = screen === 'playing';
    this.cursorRing.visible = showBoardUI;
    if (!showBoardUI) {
      this.selectRing.visible = false;
      this.selected = null;
      this.activeBooster = null;
    }
    if (screen === 'playing') {
      this.updateCursorRing();
    }
  }

  public loadLevel(level: LevelDef, prevBestScore = 0, keepScreen = false) {
    this.clearScheduledTimers();
    this.level = level;
    this.prevBestScore = prevBestScore;
    this.rewardCoinsEarned = 0;
    this.isNewBest = false;
    this.extraMovesUsed = false;
    this.combo = 0;
    this.maxComboRun = 0;
    this.candiesClearedRun = 0;
    this.movesLeft = level.moves;
    this.maxMoves = level.moves;
    this.activeBooster = null;
    this.selected = null;
    this.selectRing.visible = false;
    this.busy = false;
    this.idleSeconds = 0;
    this.hintPair = null;

    this.board = createBoardForLevel(level);
    this.counters = createInitialCounters(this.board);
    const targets = computeInitialObjectiveTargets(this.board, level);
    this.initialJelly = targets.initialJelly;
    this.initialFrosting = targets.initialFrosting;

    this.rebuildBoardVisuals();
    if (!keepScreen) {
      this.setScreen('playing');
    }
    this.emitSnapshot();
  }

  public grantExtraMoves(amount = 5) {
    this.movesLeft += amount;
    this.extraMovesUsed = true;
    this.busy = false;
    this.setScreen('playing');
    this.triggerCallout(`+${amount} Langkah!`);
    candyAudio.playBooster();
    this.emitSnapshot();
  }

  public setActiveBooster(booster: BoosterId | null) {
    if (this.appScreen !== 'playing' || this.busy) return;
    if (booster === 'shuffle') {
      this.performShuffleBooster();
      return;
    }
    this.activeBooster = this.activeBooster === booster ? null : booster;
    this.selected = null;
    this.selectRing.visible = false;
    candyAudio.playClick();
    this.emitSnapshot();
  }

  private performShuffleBooster() {
    this.busy = true;
    this.activeBooster = null;
    shuffleBoardInPlace(this.board);
    if (findValidMoves(this.board).length === 0) {
      shuffleBoardInPlace(this.board);
    }
    this.rebuildBoardVisuals(true);
    candyAudio.playBooster();
    this.callbacks.onConsumeBooster('shuffle');
    this.triggerCallout('Papan Diacak!');
    this.schedule(380, () => {
      this.busy = false;
      this.resolveBoardCascades([]);
    });
    this.emitSnapshot();
  }

  private clearScheduledTimers() {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
  }

  private schedule(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      if (this.disposed) return;
      this.timers = this.timers.filter((t) => t !== id);
      fn();
    }, ms);
    this.timers.push(id);
  }

  private rebuildBoardVisuals(popIn = false) {
    // Clear existing piece visuals
    for (const pv of this.pieceVisuals.values()) {
      this.piecesRoot.remove(pv.group);
    }
    this.pieceVisuals.clear();

    // Clear jelly & frosting
    for (const m of this.jellyMeshes.values()) this.blockersRoot.remove(m);
    this.jellyMeshes.clear();
    for (const g of this.frostingMeshes.values()) this.blockersRoot.remove(g);
    this.frostingMeshes.clear();

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = this.board[r][c];
        const key = `${r},${c}`;
        const {x, y} = this.gridToWorld(r, c);

        if (cell.jelly > 0) {
          this.addOrUpdateJellyMesh(r, c, cell.jelly);
        }
        if (cell.frosting > 0) {
          const fm = buildFrostingMesh(this.assets, cell.frosting);
          fm.position.set(x, y, 0.22);
          this.blockersRoot.add(fm);
          this.frostingMeshes.set(key, fm);
        }
        if (cell.piece) {
          this.createPieceVisual(cell.piece.id, cell.piece.color, cell.piece.special, r, c, {
            isIngredient: cell.piece.isIngredient,
            locked: cell.piece.locked,
            dropFromRow: popIn ? r - 0.6 : r,
          });
        }
      }
    }
  }

  private addOrUpdateJellyMesh(r: number, c: number, layers: number) {
    const key = `${r},${c}`;
    const existing = this.jellyMeshes.get(key);
    if (existing) {
      this.blockersRoot.remove(existing);
      this.jellyMeshes.delete(key);
    }
    if (layers <= 0) return;
    const {x, y} = this.gridToWorld(r, c);
    const pad = new THREE.Mesh(
      this.assets.geometries.jellyPad,
      layers >= 2 ? this.assets.materials.jelly2 : this.assets.materials.jelly1,
    );
    pad.position.set(x, y, 0.03);
    this.blockersRoot.add(pad);
    this.jellyMeshes.set(key, pad);
  }

  private createPieceVisual(
    id: number,
    color: CellState['piece'] extends infer _ ? Parameters<typeof buildCandyPieceGroup>[1] : never,
    special: Parameters<typeof buildCandyPieceGroup>[2],
    row: number,
    col: number,
    opts?: {isIngredient?: boolean; locked?: boolean; dropFromRow?: number},
  ) {
    const group = buildCandyPieceGroup(
      this.assets,
      color,
      special,
      opts?.isIngredient ?? false,
      opts?.locked ?? false,
    );
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.84),
      new THREE.MeshBasicMaterial({map: this.contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45}),
    );
    shadow.position.z = -0.22;
    group.add(shadow);

    const target = this.gridToWorld(row, col);
    const start = this.gridToWorld(opts?.dropFromRow ?? row, col);
    group.position.set(start.x, start.y, 0.34);
    this.piecesRoot.add(group);

    this.pieceVisuals.set(id, {
      id,
      group,
      x: start.x,
      y: start.y,
      z: 0.34,
      targetX: target.x,
      targetY: target.y,
      targetZ: 0.34,
      scale: opts?.dropFromRow !== undefined && opts.dropFromRow < 0 ? 0.4 : 1.0,
      targetScale: 1.0,
      spinSpeed: special === 'color-bomb' ? 1.4 : opts?.isIngredient ? 0.65 : 0,
      bobOffset: (row * 0.7 + col * 1.1) % (Math.PI * 2),
      color,
      special,
      locked: opts?.locked ?? false,
      isIngredient: opts?.isIngredient ?? false,
    });
  }

  private emitParticles(row: number, col: number, colorHex: number, count = 10) {
    const {x, y} = this.gridToWorld(row, col);
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 3.4;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = 0.55;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed + 1.0;
      slot.vz = 1.5 + Math.random() * 2.5;
      slot.life = 0;
      slot.maxLife = 0.38 + Math.random() * 0.28;
      slot.scale = 0.75 + Math.random() * 0.9;
      slot.colorHex = colorHex;
    }
  }

  private spawnBeamVisuals(beams: BeamEvent[]) {
    for (const b of beams) {
      const colorHex = new THREE.Color(CANDY_META[b.color].hex).getHex();
      if (b.kind === 'row' || b.kind === 'col') {
        const geo =
          b.kind === 'row'
            ? new THREE.BoxGeometry(BOARD_SIZE + 0.6, 0.38, 0.32)
            : new THREE.BoxGeometry(0.38, BOARD_SIZE + 0.6, 0.32);
        const mat = new THREE.MeshBasicMaterial({color: colorHex, transparent: true, opacity: 0.92});
        const mesh = new THREE.Mesh(geo, mat);
        const pos = this.gridToWorld(b.row, b.col);
        mesh.position.set(b.kind === 'row' ? 0 : pos.x, b.kind === 'col' ? 0 : pos.y, 0.68);
        this.fxRoot.add(mesh);
        this.beamVisuals.push({mesh, life: 0, maxLife: 0.34, kind: b.kind});
      } else if (b.kind === 'bomb' || b.kind === 'supernova') {
        const geo = new THREE.RingGeometry(0.2, 0.6, 32);
        const mat = new THREE.MeshBasicMaterial({
          color: b.kind === 'supernova' ? 0xffe066 : colorHex,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const pos = this.gridToWorld(b.row, b.col);
        mesh.position.set(pos.x, pos.y, 0.78);
        this.fxRoot.add(mesh);
        this.beamVisuals.push({mesh, life: 0, maxLife: 0.48, kind: b.kind});
      } else if (b.kind === 'lightning' && b.targetRow !== undefined && b.targetCol !== undefined) {
        const p1 = this.gridToWorld(b.row, b.col);
        const p2 = this.gridToWorld(b.targetRow, b.targetCol);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        const geo = new THREE.BoxGeometry(len, 0.14, 0.14);
        const mat = new THREE.MeshBasicMaterial({color: colorHex, transparent: true, opacity: 0.95});
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, 0.72);
        mesh.rotation.z = Math.atan2(dy, dx);
        this.fxRoot.add(mesh);
        this.beamVisuals.push({mesh, life: 0, maxLife: 0.32, kind: 'lightning'});
      }
    }
  }

  private triggerCallout(text: string) {
    this.calloutText = text;
    this.calloutKey += 1;
    this.emitSnapshot();
  }

  private emitSnapshot() {
    const objectives = evaluateObjectives(
      this.level,
      this.counters,
      this.initialJelly,
      this.initialFrosting,
    );
    this.callbacks.onSnapshot({
      levelId: this.level.id,
      levelTitle: this.level.title,
      worldName: this.level.worldName,
      score: Math.round(this.counters.score),
      movesLeft: this.movesLeft,
      maxMoves: this.maxMoves,
      starsEarned: computeStars(this.counters.score, this.level.starThresholds),
      starThresholds: this.level.starThresholds,
      objectives,
      combo: this.combo,
      maxComboRun: this.maxComboRun,
      activeBooster: this.activeBooster,
      busy: this.busy,
      calloutText: this.calloutText,
      calloutKey: this.calloutKey,
      rewardCoinsEarned: this.rewardCoinsEarned,
      isNewBest: this.isNewBest,
      extraMovesUsed: this.extraMovesUsed,
      cursor: this.cursor,
      selected: this.selected,
    });
  }

  private updateSelectRing() {
    if (!this.selected || this.appScreen !== 'playing') {
      this.selectRing.visible = false;
      return;
    }
    const {x, y} = this.gridToWorld(this.selected.row, this.selected.col);
    this.selectRing.position.set(x, y, 0.14);
    this.selectRing.visible = true;
  }

  private updateCursorRing() {
    if (this.appScreen !== 'playing') {
      this.cursorRing.visible = false;
      return;
    }
    const {x, y} = this.gridToWorld(this.cursor.row, this.cursor.col);
    this.cursorRing.position.set(x, y, 0.1);
    this.cursorRing.visible = true;
  }

  private handleCellTap(coord: Coord) {
    if (this.appScreen !== 'playing' || this.busy) return;
    this.idleSeconds = 0;
    this.hintPair = null;
    this.cursor = {...coord};
    this.updateCursorRing();

    if (this.activeBooster === 'hammer') {
      const res = applyHammerBooster(this.board, coord, this.counters);
      if (!res) {
        candyAudio.playInvalid();
        this.callbacks.onToast('Pilih permen atau blok krim untuk dihancurkan');
        return;
      }
      this.activeBooster = null;
      this.busy = true;
      candyAudio.playSpecialBlast();
      this.callbacks.onConsumeBooster('hammer');
      this.applyClearVisuals(res);
      this.schedule(260, () => this.applyGravityAndContinue());
      this.emitSnapshot();
      return;
    }

    if (this.activeBooster === 'spawn-bomb') {
      const piece = applySpawnBombBooster(this.board, coord);
      if (!piece) {
        candyAudio.playInvalid();
        this.callbacks.onToast('Pilih permen normal yang tidak terkunci');
        return;
      }
      this.activeBooster = null;
      candyAudio.playBooster();
      this.callbacks.onConsumeBooster('spawn-bomb');
      // Rebuild single visual as color-bomb
      const existing = this.pieceVisuals.get(piece.id);
      if (existing) {
        this.piecesRoot.remove(existing.group);
        this.pieceVisuals.delete(piece.id);
      }
      this.createPieceVisual(piece.id, piece.color, piece.special, coord.row, coord.col);
      this.emitParticles(coord.row, coord.col, 0xffe066, 16);
      this.triggerCallout('Bom Pelangi Siap!');
      this.emitSnapshot();
      return;
    }

    const cell = this.board[coord.row][coord.col];
    if (cell.frosting > 0 || !cell.piece || cell.piece.locked) {
      candyAudio.playInvalid();
      return;
    }

    if (!this.selected) {
      this.selected = {...coord};
      candyAudio.playSelect();
      this.updateSelectRing();
      this.emitSnapshot();
      return;
    }

    if (this.selected.row === coord.row && this.selected.col === coord.col) {
      this.selected = null;
      this.updateSelectRing();
      this.emitSnapshot();
      return;
    }

    if (areAdjacent(this.selected, coord)) {
      const from = this.selected;
      this.selected = null;
      this.updateSelectRing();
      this.attemptSwap(from, coord);
    } else {
      this.selected = {...coord};
      candyAudio.playSelect();
      this.updateSelectRing();
      this.emitSnapshot();
    }
  }

  private attemptSwap(a: Coord, b: Coord) {
    if (this.appScreen !== 'playing' || this.busy) return;
    if (!canSwapCells(this.board, a, b)) {
      candyAudio.playInvalid();
      return;
    }

    this.idleSeconds = 0;
    this.hintPair = null;
    this.busy = true;
    const isFreeSwap = this.activeBooster === 'free-swap';
    const isSpecialCombo = isSpecialComboSwap(this.board, a, b);

    // Swap visually
    candyAudio.playSwap();
    swapPiecesInPlace(this.board, a, b);
    this.syncPieceTargets();

    this.schedule(185, () => {
      if (isSpecialCombo) {
        if (!isFreeSwap) this.movesLeft = Math.max(0, this.movesLeft - 1);
        else {
          this.activeBooster = null;
          this.callbacks.onConsumeBooster('free-swap');
        }
        this.combo = 1;
        this.maxComboRun = Math.max(this.maxComboRun, 1);
        const comboRes = resolveSpecialCombo(this.board, a, b, this.counters, 1);
        this.applyClearVisuals(comboRes);
        this.schedule(300, () => this.applyGravityAndContinue());
        this.emitSnapshot();
        return;
      }

      const groups = findMatches(this.board, [b, a]);
      if (groups.length === 0 && !isFreeSwap) {
        // Revert invalid swap
        candyAudio.playInvalid();
        swapPiecesInPlace(this.board, a, b);
        this.syncPieceTargets();
        this.schedule(185, () => {
          this.busy = false;
          this.emitSnapshot();
        });
        return;
      }

      if (isFreeSwap) {
        this.activeBooster = null;
        this.callbacks.onConsumeBooster('free-swap');
        if (groups.length === 0) {
          this.triggerCallout('Ditukar!');
          this.busy = false;
          this.emitSnapshot();
          return;
        }
      } else {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
      }

      this.combo = 0;
      this.resolveBoardCascades([b, a]);
    });
  }

  private resolveBoardCascades(preferredSpawns: Coord[]) {
    const groups = findMatches(this.board, preferredSpawns);
    if (groups.length === 0) {
      this.checkPostTurnState();
      return;
    }
    this.combo += 1;
    this.maxComboRun = Math.max(this.maxComboRun, this.combo);
    const res = resolveMatchGroups(this.board, groups, this.counters, this.combo);
    this.applyClearVisuals(res);
    this.schedule(250, () => this.applyGravityAndContinue());
  }

  private applyClearVisuals(res: ReturnType<typeof resolveMatchGroups>) {
    this.candiesClearedRun += res.clearedCells.length;
    if (res.heavyBlast) {
      candyAudio.playSpecialBlast();
      this.trauma = Math.min(1, this.trauma + 0.52);
      this.hitstopTimer = 0.04;
    } else {
      candyAudio.playMatch(Math.max(1, this.combo), res.clearedCells.length);
      this.trauma = Math.min(0.6, this.trauma + 0.16);
    }

    if (res.beams.length > 0) this.spawnBeamVisuals(res.beams);

    // Pop removed pieces
    const aliveIds = new Set<number>();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const p = this.board[r][c].piece;
        if (p) aliveIds.add(p.id);
      }
    }

    for (const [id, pv] of this.pieceVisuals.entries()) {
      if (!aliveIds.has(id)) {
        this.piecesRoot.remove(pv.group);
        this.pieceVisuals.delete(id);
      }
    }

    for (const c of res.clearedCells) {
      const colHex = 0xffe066;
      this.emitParticles(c.row, c.col, colHex, res.heavyBlast ? 10 : 6);
    }

    // Update jelly meshes
    for (const c of res.jellyHitCells) {
      this.addOrUpdateJellyMesh(c.row, c.col, this.board[c.row][c.col].jelly);
      this.emitParticles(c.row, c.col, 0x38bdf8, 8);
    }

    // Update frosting meshes
    for (const c of res.frostingHitCells) {
      const key = `${c.row},${c.col}`;
      const existing = this.frostingMeshes.get(key);
      if (existing) {
        this.blockersRoot.remove(existing);
        this.frostingMeshes.delete(key);
      }
      const layers = this.board[c.row][c.col].frosting;
      if (layers > 0) {
        const {x, y} = this.gridToWorld(c.row, c.col);
        const fm = buildFrostingMesh(this.assets, layers);
        fm.position.set(x, y, 0.22);
        this.blockersRoot.add(fm);
        this.frostingMeshes.set(key, fm);
      }
      this.emitParticles(c.row, c.col, 0xfff5eb, 9);
    }

    // Rebuild unlocked pieces without lock cage
    for (const c of res.unlockedCells) {
      const p = this.board[c.row][c.col].piece;
      if (p) {
        const existing = this.pieceVisuals.get(p.id);
        if (existing) {
          this.piecesRoot.remove(existing.group);
          this.pieceVisuals.delete(p.id);
        }
        this.createPieceVisual(p.id, p.color, p.special, c.row, c.col, {locked: false});
        this.emitParticles(c.row, c.col, 0xf59e0b, 10);
      }
    }

    // Spawn newly created specials
    for (const sp of res.spawnedSpecials) {
      this.createPieceVisual(sp.piece.id, sp.piece.color, sp.piece.special, sp.coord.row, sp.coord.col);
      const pv = this.pieceVisuals.get(sp.piece.id);
      if (pv) pv.scale = 1.45;
    }

    if (res.comboLabel) {
      this.triggerCallout(res.comboLabel);
    } else {
      this.emitSnapshot();
    }
  }

  private applyGravityAndContinue() {
    const {moves, droppedIngredients} = applyGravityAndRefill(this.board, this.level, this.counters);
    for (const d of droppedIngredients) {
      this.emitParticles(d.row, d.col, 0xfbbf24, 18);
      candyAudio.playBooster();
      this.triggerCallout('Mahkota Tiba!');
    }

    // Create visuals for newly spawned pieces
    const aliveIds = new Set<number>();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const p = this.board[r][c].piece;
        if (p) aliveIds.add(p.id);
      }
    }
    for (const [id, pv] of this.pieceVisuals.entries()) {
      if (!aliveIds.has(id)) {
        this.piecesRoot.remove(pv.group);
        this.pieceVisuals.delete(id);
      }
    }
    for (const m of moves) {
      if (m.isNew) {
        const p = this.board[m.toRow][m.toCol].piece;
        if (p && !this.pieceVisuals.has(p.id)) {
          this.createPieceVisual(p.id, p.color, p.special, m.toRow, m.toCol, {
            isIngredient: p.isIngredient,
            locked: p.locked,
            dropFromRow: m.fromRow,
          });
        }
      }
    }
    this.syncPieceTargets();
    this.emitSnapshot();

    this.schedule(260, () => {
      this.resolveBoardCascades([]);
    });
  }

  private syncPieceTargets() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const p = this.board[r][c].piece;
        if (!p) continue;
        const pv = this.pieceVisuals.get(p.id);
        if (pv) {
          const {x, y} = this.gridToWorld(r, c);
          pv.targetX = x;
          pv.targetY = y;
        }
      }
    }
  }

  private checkPostTurnState() {
    const progress = evaluateObjectives(
      this.level,
      this.counters,
      this.initialJelly,
      this.initialFrosting,
    );
    if (allObjectivesComplete(progress)) {
      // Bonus points for leftover moves!
      const moveBonus = this.movesLeft * 250;
      this.counters.score += moveBonus;
      const stars = Math.max(1, computeStars(this.counters.score, this.level.starThresholds));
      this.rewardCoinsEarned = this.level.rewardCoins + (stars === 3 ? 60 : stars === 2 ? 25 : 0);
      this.isNewBest = this.counters.score > this.prevBestScore;
      this.busy = false;
      this.setScreen('victory');
      candyAudio.playVictory();
      for (let i = 0; i < 6; i++) {
        this.emitParticles(Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1, 0xffe066, 10);
      }
      this.callbacks.onVictory({
        levelId: this.level.id,
        score: Math.round(this.counters.score),
        stars,
        rewardCoins: this.rewardCoinsEarned,
        maxCombo: this.maxComboRun,
        cleared: this.candiesClearedRun,
      });
      this.emitSnapshot();
      return;
    }

    if (this.movesLeft <= 0) {
      this.busy = false;
      this.setScreen('gameover');
      candyAudio.playDefeat();
      this.callbacks.onGameOver({
        levelId: this.level.id,
        score: Math.round(this.counters.score),
        cleared: this.candiesClearedRun,
        maxCombo: this.maxComboRun,
      });
      this.emitSnapshot();
      return;
    }

    // Deadlock auto-shuffle check
    if (findValidMoves(this.board).length === 0) {
      this.callbacks.onToast('Tidak ada langkah — papan diacak otomatis!');
      shuffleBoardInPlace(this.board);
      this.rebuildBoardVisuals(true);
    }

    this.busy = false;
    this.emitSnapshot();
  }

  private fitCameraForViewport(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  private pickCellFromClient(clientX: number, clientY: number): Coord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitPlanes, false);
    if (hits.length === 0) return null;
    const {row, col} = hits[0].object.userData as {row: number; col: number};
    return {row, col};
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.appScreen !== 'playing' || this.busy) return;
    const cell = this.pickCellFromClient(e.clientX, e.clientY);
    if (!cell) return;
    this.dragStartCoord = cell;
    this.dragStartPx = {x: e.clientX, y: e.clientY};
    this.isDragging = true;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging || !this.dragStartCoord || this.appScreen !== 'playing' || this.busy) return;
    if (this.activeBooster === 'hammer' || this.activeBooster === 'spawn-bomb') return;
    const dx = e.clientX - this.dragStartPx.x;
    const dy = e.clientY - this.dragStartPx.y;
    const threshold = Math.max(22, Math.min(this.renderer.domElement.clientWidth, this.renderer.domElement.clientHeight) * 0.045);
    if (Math.hypot(dx, dy) >= threshold) {
      let nr = this.dragStartCoord.row;
      let nc = this.dragStartCoord.col;
      if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1;
      else nr += dy > 0 ? 1 : -1;
      const from = this.dragStartCoord;
      this.isDragging = false;
      this.dragStartCoord = null;
      this.selected = null;
      this.updateSelectRing();
      this.attemptSwap(from, {row: nr, col: nc});
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const coord = this.dragStartCoord ?? this.pickCellFromClient(e.clientX, e.clientY);
    this.isDragging = false;
    this.dragStartCoord = null;
    if (coord && this.appScreen === 'playing' && !this.busy) {
      this.handleCellTap(coord);
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.appScreen !== 'playing' || this.busy) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.moveCursor(0, -1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.moveCursor(0, 1);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.moveCursor(-1, 0);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.moveCursor(1, 0);
    } else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      this.handleCellTap(this.cursor);
    }
  };

  private moveCursor(dr: number, dc: number) {
    const nr = Math.max(0, Math.min(BOARD_SIZE - 1, this.cursor.row + dr));
    const nc = Math.max(0, Math.min(BOARD_SIZE - 1, this.cursor.col + dc));
    if (this.selected && areAdjacent(this.selected, {row: nr, col: nc})) {
      const from = this.selected;
      this.selected = null;
      this.updateSelectRing();
      this.cursor = {row: nr, col: nc};
      this.updateCursorRing();
      this.attemptSwap(from, {row: nr, col: nc});
      return;
    }
    this.cursor = {row: nr, col: nc};
    this.updateCursorRing();
    this.emitSnapshot();
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost();
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    dom.addEventListener('webglcontextlost', this.onContextLost);

    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const h = Math.max(200, Math.floor(entry.contentRect.height));
      this.renderer.setSize(w, h);
      this.fitCameraForViewport(w, h);
    });
    this.resizeObserver.observe(this.container);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
    } else {
      this.updateSimulation(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateSimulation(dt: number) {
    const dampLambda = 16;

    // Idle hint detection
    if (this.appScreen === 'playing' && !this.busy) {
      this.idleSeconds += dt;
      if (this.idleSeconds > 4.2 && !this.hintPair) {
        this.hintPair = findHintMove(this.board);
      }
    }

    const hintIds = new Set<number>();
    if (this.hintPair) {
      const pa = this.board[this.hintPair[0].row]?.[this.hintPair[0].col]?.piece;
      const pb = this.board[this.hintPair[1].row]?.[this.hintPair[1].col]?.piece;
      if (pa) hintIds.add(pa.id);
      if (pb) hintIds.add(pb.id);
    }

    // Animate piece visuals
    for (const pv of this.pieceVisuals.values()) {
      pv.x = THREE.MathUtils.damp(pv.x, pv.targetX, dampLambda, dt);
      pv.y = THREE.MathUtils.damp(pv.y, pv.targetY, dampLambda, dt);
      pv.scale = THREE.MathUtils.damp(pv.scale, pv.targetScale, 12, dt);

      const isSelected =
        this.selected &&
        this.board[this.selected.row]?.[this.selected.col]?.piece?.id === pv.id;
      const isHinted = hintIds.has(pv.id);

      let scaleBoost = 1;
      let zBoost = 0;
      if (isSelected) {
        scaleBoost = 1.13 + Math.sin(this.elapsed * 8) * 0.04;
        zBoost = 0.24;
      } else if (isHinted) {
        scaleBoost = 1.07 + Math.sin(this.elapsed * 7) * 0.08;
        zBoost = 0.14;
      }

      pv.group.position.set(pv.x, pv.y, pv.z + zBoost);
      pv.group.scale.setScalar(pv.scale * scaleBoost);
      if (pv.spinSpeed > 0) {
        pv.group.rotation.z += dt * pv.spinSpeed;
        pv.group.rotation.y = Math.sin(this.elapsed * 2 + pv.bobOffset) * 0.2;
      } else {
        pv.group.rotation.y = Math.sin(this.elapsed * 1.4 + pv.bobOffset) * 0.07;
        pv.group.rotation.x = Math.cos(this.elapsed * 1.1 + pv.bobOffset) * 0.05;
      }
    }

    // Animate environment clouds & floating candies
    for (const c of this.cloudPuffs) {
      c.mesh.position.x = c.baseX + Math.sin(this.elapsed * 0.28 + c.phase) * 0.35;
      c.mesh.position.y = c.baseY + Math.cos(this.elapsed * 0.22 + c.phase) * 0.15;
    }
    for (const dc of this.decorCandies) {
      dc.mesh.position.y = dc.baseY + Math.sin(this.elapsed * 1.2 + dc.phase) * 0.26;
      dc.mesh.rotation.y += dt * 0.6;
      dc.mesh.rotation.x = Math.sin(this.elapsed * 0.7 + dc.phase) * 0.22;
    }

    // Selection ring spin
    if (this.selectRing.visible) {
      this.selectRing.rotation.z += dt * 1.5;
    }

    // Beam FX
    for (let i = this.beamVisuals.length - 1; i >= 0; i--) {
      const bv = this.beamVisuals[i];
      bv.life += dt;
      const p = bv.life / bv.maxLife;
      const mat = bv.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - p);
      if (bv.kind === 'bomb' || bv.kind === 'supernova') {
        const maxS = bv.kind === 'supernova' ? 14 : 4.2;
        bv.mesh.scale.setScalar(0.5 + p * maxS);
      } else if (bv.kind === 'row') {
        bv.mesh.scale.set(1, 1 + p * 0.9, 1);
      } else if (bv.kind === 'col') {
        bv.mesh.scale.set(1 + p * 0.9, 1, 1);
      }
      if (bv.life >= bv.maxLife) {
        this.fxRoot.remove(bv.mesh);
        bv.mesh.geometry.dispose();
        mat.dispose();
        this.beamVisuals.splice(i, 1);
      }
    }

    // Particles (zero-GC update in-place)
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const slot = this.particles[i];
      if (!slot.active) continue;
      dirty = true;
      slot.life += dt;
      if (slot.life >= slot.maxLife) {
        slot.active = false;
        _tmpMat.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _tmpMat);
        continue;
      }
      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;
      slot.z += slot.vz * dt;
      slot.vy -= 7.5 * dt;
      const s = slot.scale * (1 - slot.life / slot.maxLife);
      _tmpVec.set(slot.x, slot.y, slot.z);
      _tmpQuat.setFromAxisAngle(_particleAxis, slot.life * 8);
      _tmpScale.setScalar(Math.max(0.001, s));
      _tmpMat.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.particleMesh.setMatrixAt(i, _tmpMat);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(slot.colorHex));
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    this.trauma = Math.max(0, this.trauma - dt * 2.4);
  }

  private updateCamera(dt: number) {
    const aspect = this.camera.aspect;
    const isPortrait = aspect < 0.85;
    // Ensure the full 8x8 gilded board + finials fit cleanly between top HUD and bottom Booster Dock
    const boardSpan = 9.5;
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const distH = (boardSpan / Math.max(0.38, aspect)) / (2 * Math.tan(vFovRad / 2));
    const distV = (boardSpan * 1.48) / (2 * Math.tan(vFovRad / 2));
    const playDist = Math.max(distH * 1.14, distV, 14.5);

    let targetX = 0;
    let targetY = -1.2;
    let targetZ = playDist;
    let lookX = 0;
    let lookY = 0;

    if (this.appScreen === 'title' || this.appScreen === 'map') {
      targetX = isPortrait ? Math.sin(this.elapsed * 0.3) * 1.5 : Math.sin(this.elapsed * 0.35) * 2.2 - 1.2;
      targetY = isPortrait ? -1.4 : -1.0 + Math.cos(this.elapsed * 0.25) * 0.5;
      targetZ = isPortrait ? playDist * 1.15 : 16.5;
      // Offset look cleanly right on desktop so title lockup sits over calm negative space
      lookX = this.appScreen === 'title' && !isPortrait ? -3.1 : 0;
      lookY = isPortrait ? -0.2 : 0;
    } else if (this.cameraAngle === 'tilt') {
      targetX = 0;
      targetY = -4.0;
      targetZ = playDist * 1.02;
      lookY = 0.25;
    } else {
      targetX = 0;
      targetY = isPortrait ? -0.6 : -0.8;
      targetZ = playDist;
      lookY = isPortrait ? -0.05 : -0.02;
    }

    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, targetX, 4.5, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, targetY, 4.5, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, targetZ, 4.5, dt);
    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, lookX, 4.5, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, lookY, 4.5, dt);

    const shake = this.trauma * this.trauma * 0.28;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;
    this.camera.position.set(this.camPosCurrent.x + sx, this.camPosCurrent.y + sy, this.camPosCurrent.z);
    this.camera.lookAt(this.camLookCurrent.x, this.camLookCurrent.y, 0);
  }

  public dispose() {
    this.disposed = true;
    this.clearScheduledTimers();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.assets.dispose();
    this.candyCaneTex.dispose();
    this.contactShadowTex.dispose();
    this.tileBumpTex.dispose();
    this.skyTex?.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

export {CANDY_COLORS};
