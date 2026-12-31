import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  GIFT_MAP,
  HOUSE_CONFIGS,
  HOUSE_MAP,
  INITIAL_GIFT_POSITIONS,
  MAX_TREE_LEVEL,
  ROAD_HALF_Z,
  ROAD_OFFSET,
  TREE_UPGRADE_COSTS,
  WORLD_LIMIT_X,
  WORLD_LIMIT_Z,
} from '../data/gameData';
import {
  ActionPrompt,
  CameraMode,
  GiftTypeId,
  MinimapSnapshot,
  TimeMode,
  ViewPerspective,
  VillageSceneCallbacks,
  WeatherMode,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import {
  makeAsphaltBumpTexture,
  makeAsphaltTexture,
  makeCobbleTexture,
  makeFootprintTexture,
  makeSmokePuffTexture,
  makeSnowBumpTexture,
  makeSnowflakeTexture,
  makeSnowTexture,
} from './textures';
import {
  ArticulatedHuman,
  SceneRegistry,
  SharedMaterials,
  SleighRig,
  VehicleRig,
  buildInstancedForest,
  createBakeryStall,
  createBench,
  createBus,
  createBusStop,
  createCar,
  createCentralChristmasTree,
  createClockPost,
  createCottage,
  createFestiveArch,
  createFirePit,
  createFountain,
  createGiantOrnament,
  createGiftBox,
  createHouseInterior,
  createMarketBooth,
  createMoon,
  createMountainRing,
  createPineTree,
  createRoadSign,
  createRockCluster,
  createSantaPlayer,
  createSantaSleigh,
  createSceneRegistry,
  createSkatingRink,
  createSnowMound,
  createSnowman,
  createStreetGarland,
  createStreetLamp,
  createSun,
  createVillagerMesh,
  createWatchtower,
  createWoodenFence,
  getSharedMaterials,
  resetSharedMaterialsCache,
} from './worldBuilder';
import { createBarn } from './worldBuilder';

interface HouseRuntime {
  id: string;
  number: number;
  x: number;
  z: number;
  mesh: THREE.Group;
  markerMat: THREE.MeshStandardMaterial;
  chimneyMarker: THREE.Mesh;
  ladderBottom: THREE.Vector3;
  ladderTop: THREE.Vector3;
  roofStand: THREE.Vector3;
  chimneyTop: THREE.Vector3;
  doorOutside: THREE.Vector3;
}

interface TrafficEntity {
  rig: VehicleRig;
  progress: number;
  speed: number;
  laneOffset: number;
  pauseTimer: number;
  honkCooldown: number;
}

interface ParticleBurst {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SmokePuff {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  maxOpacity: number;
}

interface SnowballEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface TrackEntry {
  x: number;
  z: number;
  yaw: number;
  life: number;
  maxLife: number;
}

// Pre-allocated reusable math helpers (zero GC in render loop!)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colC = new THREE.Color();

function isSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function sampleRoadLoop(progress: number, offset: number, outPos: THREE.Vector3): number {
  const p = ((progress % 1) + 1) % 1;
  const rx = ROAD_OFFSET + offset;
  const rz = ROAD_HALF_Z + offset;
  const segX = rx * 2;
  const segZ = rz * 2;
  const perimeter = (segX + segZ) * 2;
  let d = p * perimeter;

  if (d < segX) {
    outPos.set(-rx + d, 0.09, -rz);
    return Math.PI / 2; // +X (North cross street)
  }
  d -= segX;
  if (d < segZ) {
    outPos.set(rx, 0.09, -rz + d);
    return 0; // +Z (East long avenue)
  }
  d -= segZ;
  if (d < segX) {
    outPos.set(rx - d, 0.09, rz);
    return -Math.PI / 2; // -X (South cross street)
  }
  d -= segX;
  outPos.set(-rx, 0.09, rz - d);
  return Math.PI; // -Z (West long avenue)
}

export class VillageScene {
  private container: HTMLElement;
  private callbacks: VillageSceneCallbacks;
  private isSoftwareGl: boolean;
  private maxAniso = 4;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private outdoorGroup = new THREE.Group();
  private interiorGroup!: THREE.Group;

  private registry: SceneRegistry;
  private mats: SharedMaterials;

  // Lighting & Sky
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private moon!: THREE.Group;
  private sun!: THREE.Group;
  private stars!: THREE.Points;
  private starMat!: THREE.PointsMaterial;
  private aurora!: THREE.Group;
  private auroraMat!: THREE.MeshBasicMaterial;
  private auroraMat2!: THREE.MeshBasicMaterial;
  private centralTree!: THREE.Group;
  private treeLevel = 1;
  private fireFlames: Array<{ flame: THREE.Mesh }> = [];
  private streetLights: THREE.PointLight[] = [];

  // World entities
  private houses: HouseRuntime[] = [];
  private colliders: Array<{ x: number; z: number; r: number }> = [];
  private gifts: THREE.Group[] = [];
  private skateRings: THREE.Mesh[] = [];
  private snowmenTargets: THREE.Group[] = [];
  private traffic: TrafficEntity[] = [];
  private morningVillagers: ArticulatedHuman[] = [];
  private nightStrollers: Array<{ human: ArticulatedHuman; angle: number; radius: number; speed: number }> = [];
  private skatingRinkBounds = { minX: 32.4, maxX: 49.6, minZ: 7.6, maxZ: 20.4 };

  // Player & Sleigh
  private santa!: ArticulatedHuman;
  private sleighRig!: SleighRig;
  private fpGiftMesh!: THREE.Group;
  private fpGiftBoxMat!: THREE.MeshStandardMaterial;
  private compassArrow!: THREE.Group;

  // Track decals (InstancedMesh pools!)
  private footprintIM!: THREE.InstancedMesh;
  private footprints: TrackEntry[] = [];
  private footprintCursor = 0;
  private lastFootprintPos = new THREE.Vector3(999, 0, 999);
  private footprintSide = 1;
  private readonly MAX_FOOTPRINTS = 240;

  private sleighTrackIM!: THREE.InstancedMesh;
  private sleighTracks: TrackEntry[] = [];
  private sleighTrackCursor = 0;
  private lastSleighTrackPos = new THREE.Vector3(999, 0, 999);
  private readonly MAX_SLEIGH_TRACKS = 260;

  // Particles
  private snowParticles!: THREE.Points;
  private snowPositions!: Float32Array;
  private smokeBursts: SmokePuff[] = [];
  private sparkBursts: ParticleBurst[] = [];
  private snowballs: SnowballEntity[] = [];
  private burstGeo = new THREE.SphereGeometry(0.16, 6, 6);
  private sparkGeo = new THREE.SphereGeometry(0.085, 5, 5);
  private snowballGeo = new THREE.SphereGeometry(0.19, 8, 8);
  private smokeTex = makeSmokePuffTexture();
  private breathTimer = 1.4;
  private snowballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });

  // Player state
  private playerMode: 'outdoor' | 'climbing_up' | 'climbing_down' | 'on_roof' | 'dropping_in' | 'interior' = 'outdoor';
  private activeHouse: HouseRuntime | null = null;
  private animT = 0;
  private playerPos = new THREE.Vector3(0, 0, 8.5);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private walkCycle = 0;
  private jumpHeight = 0;
  private jumpVel = 0;
  private isJumping = false;
  private isRidingSleigh = false;
  private sleighPos = new THREE.Vector3(7.4, 0, 6.2);
  private sleighYaw = -Math.PI * 0.28;
  private sleighBellTimer = 0;

  // Camera & Input
  private cameraMode: CameraMode = 'follow';
  private viewPerspective: ViewPerspective = 'third';
  private camYaw = 0;
  private camPitch = 0.42;
  private camDist = 20;
  private freeTarget = new THREE.Vector3(0, 0, 0);
  private keys: Record<string, boolean> = {};
  private mobileMove = { x: 0, y: 0 };
  private pointerLocked = false;
  private programmaticUnlock = false;
  private uiBlocked = true;

  // Gameplay state
  private timeMode: TimeMode = 'night';
  private timeOfDay = 0.02; // deep night default (kept intact!)
  private weatherMode: WeatherMode = 'gentle';
  private stormGustPhase = 0;
  private stormGustActive = false;
  private windDir = new THREE.Vector2(1, 0.35).normalize();
  private deliveredHouses = new Set<string>();
  private collectedGifts = new Set<string>();
  private eatenCookieHouses = new Set<string>();
  private selectedGiftType: GiftTypeId | null = null;
  private speedBoostTimer = 0;
  private houseNoise = 0;
  private noiseWarned = false;
  private throwCooldown = 0;
  private currentPrompt: ActionPrompt | null = null;
  private lastPromptKey = '';
  private morningRevealActive = false;
  private morningProgress = 0;
  private smokeTimer = 0;
  private minimapTimer = 0;

  // Loop management
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: VillageSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = isSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030712, 0.0046);
    this.scene.background = new THREE.Color(0x030712);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 420);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);

    // Procedural RoomEnvironment (dimmed heavily at night so snow stays dark!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.06;
    pmrem.dispose();

    container.appendChild(this.renderer.domElement);

    this.registry = createSceneRegistry(this.maxAniso);
    this.mats = getSharedMaterials(this.registry, this.maxAniso);

    this.scene.add(this.outdoorGroup);
    this.interiorGroup = createHouseInterior(this.mats, this.registry, this.maxAniso);
    this.interiorGroup.visible = false;
    this.scene.add(this.interiorGroup);

    this._setupLightingAndSky();
    this._buildTerrainAndRoads();
    this._buildLandmarksAndHouses();
    this._buildForest();
    this._buildTrafficAndPeople();
    this._buildPlayerAndTools();
    this._buildTrackPools();
    this._buildSnowParticles();
    this._bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private _addOutdoor(obj: THREE.Object3D): void {
    this.outdoorGroup.add(obj);
  }

  private _addCollider(x: number, z: number, r: number): void {
    this.colliders.push({ x, z, r });
  }

  private _setupLightingAndSky(): void {
    this.hemiLight = new THREE.HemisphereLight(0x2d487a, 0x0e1829, 0.22);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0x8fb2ff, 0.28);
    this.dirLight.position.set(-42, 58, -36);
    this.dirLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isSoftwareGl ? 1024 : 2048;
    this.dirLight.shadow.mapSize.width = shadowSize;
    this.dirLight.shadow.mapSize.height = shadowSize;
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 180;
    const d = 66;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);

    this.moon = createMoon();
    this.moon.position.set(-72, 68, -95);
    this.scene.add(this.moon);

    this.sun = createSun();
    this.sun.position.set(78, -12, -98);
    this.sun.visible = false;
    this.scene.add(this.sun);

    // Stars
    const starGeo = new THREE.BufferGeometry();
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 165;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.05,
      transparent: true,
      opacity: 0.95,
      fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // Dual Green & Cyan Aurora Borealis (preserved!)
    this.aurora = new THREE.Group();
    const aGeo1 = new THREE.PlaneGeometry(210, 34, 28, 5);
    const p1 = aGeo1.attributes.position;
    for (let i = 0; i < p1.count; i++) {
      p1.setZ(i, Math.sin(p1.getX(i) * 0.055) * 12 + Math.cos(p1.getY(i) * 0.2) * 3);
    }
    aGeo1.computeVertexNormals();
    this.auroraMat = new THREE.MeshBasicMaterial({
      color: 0x22ff99,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const r1 = new THREE.Mesh(aGeo1, this.auroraMat);
    r1.position.set(0, 52, -105);
    r1.rotation.x = 0.22;
    this.aurora.add(r1);

    const aGeo2 = new THREE.PlaneGeometry(200, 26, 24, 4);
    const p2 = aGeo2.attributes.position;
    for (let i = 0; i < p2.count; i++) {
      p2.setZ(i, Math.cos(p2.getX(i) * 0.065) * 11);
    }
    aGeo2.computeVertexNormals();
    this.auroraMat2 = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const r2 = new THREE.Mesh(aGeo2, this.auroraMat2);
    r2.position.set(18, 58, -96);
    r2.rotation.set(0.28, -0.18, 0);
    this.aurora.add(r2);
    this.scene.add(this.aurora);
  }

  private _buildTerrainAndRoads(): void {
    const snowTex = makeSnowTexture(26, 26, this.maxAniso);
    const snowBump = makeSnowBumpTexture(26, 26, this.maxAniso);
    const cobbleTex = makeCobbleTexture(6, 6, this.maxAniso);
    const cobbleWalkTex = makeCobbleTexture(2, 4, this.maxAniso);
    const asphaltHTex = makeAsphaltTexture(10, 1, this.maxAniso);
    const asphaltVTex = makeAsphaltTexture(1, 10, this.maxAniso);
    const asphaltHBump = makeAsphaltBumpTexture(10, 1, this.maxAniso);
    const asphaltVBump = makeAsphaltBumpTexture(1, 10, this.maxAniso);
    this.registry.disposables.push(
      snowTex,
      snowBump,
      cobbleTex,
      cobbleWalkTex,
      asphaltHTex,
      asphaltVTex,
      asphaltHBump,
      asphaltVBump,
      this.smokeTex,
    );

    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(195, 195, 1, 48),
      new THREE.MeshStandardMaterial({
        color: 0xf4f8ff,
        map: snowTex,
        bumpMap: snowBump,
        bumpScale: 0.055,
        roughness: 0.78,
      }),
    );
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this._addOutdoor(ground);

    const plazaCircle = new THREE.Mesh(
      new THREE.CylinderGeometry(13.8, 14.2, 0.09, 32),
      new THREE.MeshStandardMaterial({ color: 0x9aa5b8, map: cobbleTex, roughness: 0.72 }),
    );
    plazaCircle.position.y = 0.045;
    plazaCircle.receiveShadow = true;
    this._addOutdoor(plazaCircle);

    const curb = new THREE.Mesh(
      new THREE.TorusGeometry(14.0, 0.22, 7, 36),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }),
    );
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.08;
    this._addOutdoor(curb);

    const walkMat = new THREE.MeshStandardMaterial({
      color: 0x9aa5b8,
      map: cobbleWalkTex,
      roughness: 0.72,
    });
    [
      { x: 0, z: -15.5, w: 4.4, d: 6.5 },
      { x: 0, z: 15.5, w: 4.4, d: 6.5 },
      { x: -15.5, z: 0, w: 6.5, d: 4.4 },
      { x: 15.5, z: 0, w: 6.5, d: 4.4 },
    ].forEach((wk) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(wk.w, 0.085, wk.d), walkMat);
      p.position.set(wk.x, 0.042, wk.z);
      p.receiveShadow = true;
      this._addOutdoor(p);
    });

    // Preserved dark glossy textured asphalt roads with realistic mineral bump relief
    const asphaltH = new THREE.MeshStandardMaterial({
      color: 0x363d4a,
      map: asphaltHTex,
      bumpMap: asphaltHBump,
      bumpScale: 0.038,
      roughness: 0.42,
      metalness: 0.18,
    });
    const asphaltV = new THREE.MeshStandardMaterial({
      color: 0x363d4a,
      map: asphaltVTex,
      bumpMap: asphaltVBump,
      bumpScale: 0.038,
      roughness: 0.42,
      metalness: 0.18,
    });
    const roadW = 5.4; // widened slightly so bus + cars pass comfortably
    const crossSpan = ROAD_OFFSET * 2 + roadW;
    const longSpan = ROAD_HALF_Z * 2 + roadW;

    [
      // Two long straight parallel north-south avenues
      { x: -ROAD_OFFSET, z: 0, w: roadW, d: longSpan, mat: asphaltV },
      { x: ROAD_OFFSET, z: 0, w: roadW, d: longSpan, mat: asphaltV },
      // 4 horizontal cross streets (far north, central north, central south, far south)
      { x: 0, z: -ROAD_HALF_Z, w: crossSpan, d: roadW, mat: asphaltH },
      { x: 0, z: -24, w: crossSpan, d: roadW, mat: asphaltH },
      { x: 0, z: 24, w: crossSpan, d: roadW, mat: asphaltH },
      { x: 0, z: ROAD_HALF_Z, w: crossSpan, d: roadW, mat: asphaltH },
      // Side entry spurs east & west
      { x: -38, z: 0, w: 30, d: 4.4, mat: asphaltH },
      { x: 38, z: 0, w: 30, d: 4.4, mat: asphaltH },
    ].forEach((r) => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.09, r.d), r.mat);
      road.position.set(r.x, 0.045, r.z);
      road.receiveShadow = true;
      this._addOutdoor(road);
    });

    // Central boulevard winter promenade walkways connecting plaza to far north & south
    [
      { x: 0, z: -43, w: 3.4, d: 34 },
      { x: 0, z: 43, w: 3.4, d: 34 },
    ].forEach((wk) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(wk.w, 0.08, wk.d), walkMat);
      p.position.set(wk.x, 0.04, wk.z);
      p.receiveShadow = true;
      this._addOutdoor(p);
    });

    // Yellow dashed centerlines along full 124m dual avenues & cross streets
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, polygonOffset: true, polygonOffsetFactor: -1 });
    const hDashGeo = new THREE.BoxGeometry(1.5, 0.015, 0.16);
    const vDashGeo = new THREE.BoxGeometry(0.16, 0.015, 1.5);
    for (let z = -ROAD_HALF_Z + 3; z <= ROAD_HALF_Z - 3; z += 3.4) {
      [ROAD_OFFSET, -ROAD_OFFSET].forEach((rx) => {
        const d = new THREE.Mesh(vDashGeo, yellowLineMat);
        d.position.set(rx, 0.096, z);
        this._addOutdoor(d);
      });
    }
    for (let x = -ROAD_OFFSET + 3.2; x <= ROAD_OFFSET - 3.2; x += 3.4) {
      [-ROAD_HALF_Z, -24, 24, ROAD_HALF_Z].forEach((rz) => {
        const d = new THREE.Mesh(hDashGeo, yellowLineMat);
        d.position.set(x, 0.096, rz);
        this._addOutdoor(d);
      });
    }
    for (let ext = 27; ext <= 50; ext += 3.4) {
      [ext, -ext].forEach((v) => {
        const dx = new THREE.Mesh(hDashGeo, yellowLineMat);
        dx.position.set(v, 0.096, 0);
        this._addOutdoor(dx);
      });
    }

    // White zebra crosswalks along the entire elongated boulevard
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -1 });
    const addZebra = (cx: number, cz: number, horizontal: boolean) => {
      const geo = new THREE.BoxGeometry(horizontal ? 1.8 : 0.38, 0.016, horizontal ? 0.38 : 1.8);
      for (let s = -2; s <= 2; s++) {
        const st = new THREE.Mesh(geo, whiteMat);
        st.position.set(horizontal ? cx : cx + s * 0.72, 0.098, horizontal ? cz + s * 0.72 : cz);
        this._addOutdoor(st);
      }
    };
    [-ROAD_HALF_Z + 3.8, -45, -27.5, -20.5, 20.5, 27.5, 45, ROAD_HALF_Z - 3.8].forEach((cz) => {
      addZebra(-ROAD_OFFSET, cz, true);
      addZebra(ROAD_OFFSET, cz, true);
    });
    [-17.2, 0, 17.2].forEach((cx) => {
      addZebra(cx, -24, false);
      addZebra(cx, 24, false);
    });
    addZebra(0, -ROAD_HALF_Z, false);
    addZebra(0, ROAD_HALF_Z, false);

    // Frozen pond tucked along outer West boulevard
    const pondGroup = new THREE.Group();
    const pondBorder = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.4, 0.14, 18), this.mats.snowSoft);
    pondBorder.scale.set(1.25, 1, 0.9);
    pondGroup.add(pondBorder);
    const pondIce = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.2, 0.16, 18), this.mats.ice);
    pondIce.scale.set(1.25, 1, 0.9);
    pondGroup.add(pondIce);
    pondGroup.position.set(-48, 0.03, 29);
    this._addOutdoor(pondGroup);
  }

  private _buildLandmarksAndHouses(): void {
    this._addOutdoor(createMountainRing(this.mats));

    this.centralTree = createCentralChristmasTree(this.mats, this.registry);
    this.centralTree.scale.setScalar(1.35);
    this._addOutdoor(this.centralTree);
    this._addCollider(0, 0, 4.5);

    // Reindeer Sleigh parked at plaza
    this.sleighRig = createSantaSleigh(this.mats, this.registry);
    this.sleighRig.group.position.copy(this.sleighPos);
    this.sleighRig.group.rotation.y = this.sleighYaw;
    this._addOutdoor(this.sleighRig.group);

    // Bus Stop along East central avenue
    const busStop = createBusStop(this.mats, this.registry);
    busStop.position.set(ROAD_OFFSET + 4.4, 0, 20);
    busStop.rotation.y = -Math.PI / 2;
    this._addOutdoor(busStop);
    this._addCollider(ROAD_OFFSET + 4.4, 20, 1.4);

    // Clock Post at plaza + Grand North Boulevard Clock Tower
    const clockPost = createClockPost(this.mats, this.registry, this.maxAniso);
    clockPost.position.set(-6.5, 0.08, -6.5);
    this._addOutdoor(clockPost);
    this._addCollider(-6.5, -6.5, 0.7);

    const northClock = createClockPost(this.mats, this.registry, this.maxAniso);
    northClock.scale.setScalar(2.15);
    northClock.position.set(0, 0, -ROAD_HALF_Z - 4.5);
    this._addOutdoor(northClock);
    this._addCollider(0, -ROAD_HALF_Z - 4.5, 1.4);

    [
      { x: -10.8, z: -10.8, ry: Math.PI * 0.25, v: 0 },
      { x: 10.8, z: -10.8, ry: -Math.PI * 0.25, v: 1 },
    ].forEach((mb) => {
      const booth = createMarketBooth(this.mats, mb.v, this.registry);
      booth.position.set(mb.x, 0.08, mb.z);
      booth.rotation.y = mb.ry;
      this._addOutdoor(booth);
      this._addCollider(mb.x, mb.z, 2.0);
    });

    // 3 Fire pits (sprite glow instead of heavy extra PointLights!)
    [
      { x: -7.5, z: 0 },
      { x: 7.5, z: 0 },
      { x: 0, z: -7.5 },
    ].forEach((fp) => {
      const pit = createFirePit(this.mats, this.registry);
      pit.position.set(fp.x, 0.08, fp.z);
      this._addOutdoor(pit);
      this.fireFlames.push(pit.userData as { flame: THREE.Mesh });
      this._addCollider(fp.x, fp.z, 1.0);
    });

    // Benches
    [
      { x: -11.2, z: 0, ry: Math.PI / 2 },
      { x: 11.2, z: 0, ry: -Math.PI / 2 },
      { x: 0, z: -11.2, ry: 0 },
      { x: 0, z: 11.8, ry: Math.PI },
      { x: -7.5, z: -3.2, ry: Math.PI * 0.45 },
      { x: 7.5, z: -3.2, ry: -Math.PI * 0.45 },
    ].forEach((b) => {
      const bench = createBench(this.mats);
      bench.position.set(b.x, 0.08, b.z);
      bench.rotation.y = b.ry;
      this._addOutdoor(bench);
      this._addCollider(b.x, b.z, 0.85);
    });

    // Decorated plaza pines
    [
      [-14.5, -14.5],
      [14.5, -14.5],
      [-14.5, 14.5],
      [14.5, 14.5],
    ].forEach(([px, pz]) => {
      const pt = createPineTree(this.mats, this.registry, 1.12, true);
      pt.position.set(px, 0, pz);
      this._addOutdoor(pt);
      this._addCollider(px, pz, 0.95);
    });

    // Wooden fences
    [
      { x: -10.5, z: -17.2, ry: 0, len: 10 },
      { x: 10.5, z: -17.2, ry: 0, len: 10 },
      { x: -10.5, z: 17.2, ry: 0, len: 10 },
      { x: 10.5, z: 17.2, ry: 0, len: 10 },
      { x: -17.2, z: -10.5, ry: Math.PI / 2, len: 10 },
      { x: -17.2, z: 10.5, ry: Math.PI / 2, len: 10 },
      { x: 17.2, z: -10.5, ry: Math.PI / 2, len: 10 },
      { x: 17.2, z: 10.5, ry: Math.PI / 2, len: 10 },
    ].forEach((f) => {
      const fence = createWoodenFence(this.mats, f.len);
      fence.position.set(f.x, 0, f.z);
      fence.rotation.y = f.ry;
      this._addOutdoor(fence);
    });

    // Snow mounds, rocks, giant ornaments, road signs, street garlands
    [
      [-25, -18, 1.5], [25, -18, 1.6], [-25, 18, 1.5], [25, 18, 1.5],
      [-8, -25, 1.3], [8, -25, 1.4], [-8, 25, 1.4], [8, 25, 1.3],
      [-36, 5, 1.6], [36, -5, 1.7], [-15, -38, 1.5], [15, -38, 1.5],
    ].forEach(([mx, mz, mr]) => {
      const m = createSnowMound(this.mats, mr);
      m.position.set(mx, 0, mz);
      this._addOutdoor(m);
    });
    [
      [-28, 21], [-34, 37], [25, 22], [-26, -37], [27, -37],
    ].forEach(([rx, rz], idx) => {
      const rc = createRockCluster();
      rc.position.set(rx, 0, rz);
      rc.rotation.y = idx * 1.2;
      this._addOutdoor(rc);
    });
    [
      { x: -13.2, z: -15.8, col: 0xff4d6d },
      { x: 13.2, z: -15.8, col: 0x4cc9f0 },
      { x: -13.2, z: 15.8, col: 0xffbe0b },
      { x: 25.5, z: 16.5, col: 0xff4d6d },
      { x: -29.0, z: 18.0, col: 0x38d9a9 },
    ].forEach((orn) => {
      const o = createGiantOrnament(this.mats, orn.col);
      o.position.set(orn.x, 0, orn.z);
      this._addOutdoor(o);
      this._addCollider(orn.x, orn.z, 0.7);
    });
    [
      { x: -3.2, z: -24.5, ry: 0 },
      { x: 3.2, z: 24.5, ry: Math.PI },
      { x: -24.5, z: 3.2, ry: Math.PI / 2 },
      { x: 24.5, z: -3.2, ry: -Math.PI / 2 },
    ].forEach((rs) => {
      const sign = createRoadSign(this.mats);
      sign.position.set(rs.x, 0, rs.z);
      sign.rotation.y = rs.ry;
      this._addOutdoor(sign);
      this._addCollider(rs.x, rs.z, 0.35);
    });
    [
      // Garlands spanning both long dual avenues + central promenade
      { x: -ROAD_OFFSET, z: -45, ry: 0 },
      { x: ROAD_OFFSET, z: -45, ry: 0 },
      { x: -ROAD_OFFSET, z: -31, ry: 0 },
      { x: ROAD_OFFSET, z: -31, ry: 0 },
      { x: -ROAD_OFFSET, z: -12, ry: 0 },
      { x: ROAD_OFFSET, z: -12, ry: 0 },
      { x: -ROAD_OFFSET, z: 12, ry: 0 },
      { x: ROAD_OFFSET, z: 12, ry: 0 },
      { x: -ROAD_OFFSET, z: 31, ry: 0 },
      { x: ROAD_OFFSET, z: 31, ry: 0 },
      { x: -ROAD_OFFSET, z: 45, ry: 0 },
      { x: ROAD_OFFSET, z: 45, ry: 0 },
      { x: 0, z: -36, ry: 0 },
      { x: 0, z: 36, ry: 0 },
    ].forEach((sg) => {
      const g = createStreetGarland(this.mats, 7.6);
      g.position.set(sg.x, 0, sg.z);
      g.rotation.y = sg.ry;
      this._addOutdoor(g);
    });

    // Fountain (south promenade) & Ice Skating Rink (outer east side)
    const fountain = createFountain(this.mats);
    fountain.position.set(0, 0, 41);
    this._addOutdoor(fountain);
    this._addCollider(0, 41, 2.75);

    const rink = createSkatingRink(this.mats);
    rink.scale.set(1.5, 1, 1.5);
    rink.position.set(41, 0, 14);
    this._addOutdoor(rink);
    this._addCollider(41, 14, 1.3);

    const ringGeo = new THREE.TorusGeometry(0.65, 0.08, 8, 18);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 0.78,
    });
    [
      { x: 35.5, z: 10.0 },
      { x: 46.5, z: 10.0 },
      { x: 46.8, z: 18.0 },
      { x: 35.5, z: 18.0 },
      { x: 41.0, z: 18.8 },
    ].forEach((ro, idx) => {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(ro.x, 1.15, ro.z);
      ring.userData = { id: `ring-${idx}`, collected: false, baseY: 1.15 };
      this._addOutdoor(ring);
      this.skateRings.push(ring);
    });

    // Non-house village buildings (bakery stalls, fenced barn, watchtowers flanking long ends)
    const extras = [
      { type: 'bakery', x: -3.8, z: -29.5, ry: Math.PI / 2, r: 1.8 },
      { type: 'bakery', x: 3.8, z: 29.5, ry: -Math.PI / 2, r: 1.8 },
      { type: 'barn', x: -45.0, z: 10.0, ry: Math.PI / 2, r: 2.5 },
      { type: 'watchtower', x: -45.0, z: -60.0, ry: 0, r: 1.7 },
      { type: 'watchtower', x: 45.0, z: -60.0, ry: 0, r: 1.7 },
      { type: 'watchtower', x: -45.0, z: 60.0, ry: 0, r: 1.7 },
      { type: 'watchtower', x: 45.0, z: 60.0, ry: 0, r: 1.7 },
    ];
    extras.forEach((b) => {
      const m =
        b.type === 'bakery'
          ? createBakeryStall(this.mats, this.registry)
          : b.type === 'barn'
            ? createBarn(this.mats)
            : createWatchtower(this.mats);
      m.position.set(b.x, 0, b.z);
      m.rotation.y = b.ry;
      this._addOutdoor(m);
      this._addCollider(b.x, b.z, b.r);
    });

    // All 22 Numbered Cottages (exact layout preserved!)
    HOUSE_CONFIGS.forEach((cfg) => {
      const mesh = createCottage(this.mats, this.registry, cfg.variant, cfg.number, { x: cfg.x, z: cfg.z }, this.maxAniso);
      mesh.position.set(cfg.x, 0, cfg.z);
      mesh.rotation.y = cfg.ry;
      this._addOutdoor(mesh);
      this._addCollider(cfg.x, cfg.z, 2.35);

      const ud = mesh.userData;
      mesh.updateMatrixWorld(true);
      const ladderBottom = (ud.ladderBottomLocal as THREE.Vector3).clone().applyMatrix4(mesh.matrixWorld);
      const ladderTop = (ud.ladderTopLocal as THREE.Vector3).clone().applyMatrix4(mesh.matrixWorld);
      const roofStand = (ud.roofChimneyStandLocal as THREE.Vector3).clone().applyMatrix4(mesh.matrixWorld);
      const chimneyTop = (ud.chimneyTopLocal as THREE.Vector3).clone().applyMatrix4(mesh.matrixWorld);
      const doorOutside = (ud.doorOutsideLocal as THREE.Vector3).clone().applyMatrix4(mesh.matrixWorld);

      this.houses.push({
        id: cfg.id,
        number: cfg.number,
        x: cfg.x,
        z: cfg.z,
        mesh,
        markerMat: ud.markerMat,
        chimneyMarker: ud.chimneyMarker,
        ladderBottom,
        ladderTop,
        roofStand,
        chimneyTop,
        doorOutside,
      });
    });

    // Street lamps lining BOTH full 124m dual avenues + plaza + cross streets + landmarks
    const lampCoords: Array<[number, number]> = [
      // Plaza ring around central tree
      [-7.6, -7.6], [7.6, -7.6], [-7.6, 7.6], [7.6, 7.6],
      [-16.4, -8.5], [-16.4, 8.5], [16.4, -8.5], [16.4, 8.5],
      // Cross street & fountain accents
      [-5.2, 41.0], [5.2, 41.0], [-5.2, -41.0], [5.2, -41.0],
      [-5.2, -56.0], [5.2, -56.0], [-5.2, 56.0], [5.2, 56.0],
      // Skating rink & frozen pond
      [32.8, 8.0], [49.2, 8.0], [32.8, 20.0], [49.2, 20.0],
      [-40.0, 23.0], [-40.0, 35.0],
    ];
    for (let z = -58; z <= 58; z += 14.5) {
      if (Math.abs(z - 24) < 3 || Math.abs(z + 24) < 3) continue;
      lampCoords.push([-ROAD_OFFSET + 4.4, z]);
      lampCoords.push([ROAD_OFFSET - 4.4, z]);
    }
    for (let z = -58; z <= 58; z += 29) {
      lampCoords.push([-ROAD_OFFSET - 4.4, z]);
      lampCoords.push([ROAD_OFFSET + 4.4, z]);
    }
    lampCoords.forEach(([lx, lz]) => {
      const lamp = createStreetLamp(this.mats, this.registry);
      lamp.position.set(lx, 0, lz);
      this._addOutdoor(lamp);
      this._addCollider(lx, lz, 0.35);
    });

    // Warm accent PointLights spaced along the elongated boulevard
    const lightSpots: Array<{ x: number; y: number; z: number; color: number; intensity: number; dist: number }> = [
      { x: 0, y: 4.8, z: 0, color: 0xffd27d, intensity: 2.6, dist: 32 },
      { x: -ROAD_OFFSET, y: 4.2, z: -42, color: 0xffdf8e, intensity: 2.1, dist: 28 },
      { x: ROAD_OFFSET, y: 4.2, z: -42, color: 0xffdf8e, intensity: 2.1, dist: 28 },
      { x: -ROAD_OFFSET, y: 4.2, z: 42, color: 0xffdf8e, intensity: 2.1, dist: 28 },
      { x: ROAD_OFFSET, y: 4.2, z: 42, color: 0xffdf8e, intensity: 2.1, dist: 28 },
      { x: 0, y: 4.0, z: -58, color: 0xffd584, intensity: 2.0, dist: 28 },
      { x: 0, y: 4.0, z: 41, color: 0xffd584, intensity: 1.9, dist: 26 },
      { x: 41.0, y: 3.8, z: 14.0, color: 0xffe4a8, intensity: 1.9, dist: 26 },
    ];
    lightSpots.forEach((ls) => {
      const pl = new THREE.PointLight(ls.color, ls.intensity, ls.dist, 1.4);
      pl.position.set(ls.x, ls.y, ls.z);
      pl.userData.baseIntensity = ls.intensity;
      this._addOutdoor(pl);
      this.streetLights.push(pl);
    });

    // Entrance arches framing the plaza & both ends of the grand boulevard
    [
      { x: 0, z: -17.2, ry: 0 },
      { x: 0, z: 17.2, ry: 0 },
      { x: -17.2, z: 0, ry: Math.PI / 2 },
      { x: 17.2, z: 0, ry: Math.PI / 2 },
      { x: -ROAD_OFFSET, z: -58, ry: 0 },
      { x: ROAD_OFFSET, z: -58, ry: 0 },
      { x: -ROAD_OFFSET, z: 58, ry: 0 },
      { x: ROAD_OFFSET, z: 58, ry: 0 },
    ].forEach((a) => {
      const arch = createFestiveArch(this.mats);
      arch.position.set(a.x, 0, a.z);
      arch.rotation.y = a.ry;
      this._addOutdoor(arch);
    });

    // Snowman targets spread along the elongated village
    [
      { x: 13.5, z: -4.5 },
      { x: -13.5, z: -4.5 },
      { x: 0, z: -32.0 },
      { x: 0, z: -51.0 },
      { x: 0, z: 32.0 },
      { x: 0, z: 52.0 },
    ].forEach((tc, idx) => {
      const sm = createSnowman(this.mats, true);
      sm.position.set(tc.x, 0, tc.z);
      sm.lookAt(0, 0, 0);
      sm.userData = { id: `target-${idx}`, shake: 0 };
      this._addOutdoor(sm);
      this.snowmenTargets.push(sm);
      this._addCollider(tc.x, tc.z, 0.7);
    });

    // Hidden collectible gifts
    INITIAL_GIFT_POSITIONS.forEach((gp) => {
      const g = createGiftBox(this.mats, gp.color, true);
      g.position.set(gp.x, 0, gp.z);
      g.userData = { id: gp.id, collected: false };
      this._addOutdoor(g);
      this.gifts.push(g);
    });
  }

  private _buildForest(): void {
    const positions: Array<{ x: number; z: number; scale: number; rotY: number }> = [];
    const count = 230;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const distX = 52 + Math.random() * 34;
      const distZ = 78 + Math.random() * 40;
      const tx = Math.cos(angle) * distX;
      const tz = Math.sin(angle) * distZ;
      const scale = 0.95 + Math.random() * 1.15;
      positions.push({ x: tx, z: tz, scale, rotY: Math.random() * Math.PI * 2 });
      if (Math.abs(tx) < 66 && Math.abs(tz) < 90) {
        this._addCollider(tx, tz, 0.85 * scale);
      }
    }
    // Natural boulevard pines framing the wide center median between cottages
    [
      [-4.2, -33], [4.2, -46], [-4.2, -55], [4.2, -35],
      [-4.2, 33], [4.2, 46], [-4.2, 55], [4.2, 35],
    ].forEach(([tx, tz]) => {
      positions.push({ x: tx, z: tz, scale: 0.92 + Math.random() * 0.25, rotY: Math.random() * Math.PI * 2 });
      this._addCollider(tx, tz, 0.78);
    });
    this._addOutdoor(buildInstancedForest(this.mats, positions));
  }

  private _buildTrafficAndPeople(): void {
    // 3 Realistic cars + 1 Festive Winter Express City Bus on road loop!
    const carColors = [
      { col: 0x1d4ed8, p: 0.06, tree: true },
      { col: 0x0f766e, p: 0.36, tree: false },
      { col: 0xd97706, p: 0.68, tree: true },
    ];
    carColors.forEach((cc) => {
      const rig = createCar(this.mats, cc.col, cc.tree);
      this._addOutdoor(rig.group);
      this.traffic.push({
        rig,
        progress: cc.p,
        speed: 0.025,
        laneOffset: 1.35,
        pauseTimer: 0,
        honkCooldown: 0,
      });
    });

    const busRig = createBus(this.mats, this.maxAniso);
    this._addOutdoor(busRig.group);
    this.traffic.push({
      rig: busRig,
      progress: 0.52,
      speed: 0.017,
      laneOffset: -1.35,
      pauseTimer: 0,
      honkCooldown: 0,
    });

    // 2 subtle realistic night strollers on opposite edges of the plaza (makes village feel alive!)
    const strollerPalette = [
      { coat: 0x2a6f97, hat: 0xf4a261, scarf: 0xfff3b0, skin: this.mats.skinLight },
      { coat: 0x9d4edd, hat: 0x1d3557, scarf: 0xf8fafc, skin: this.mats.skinMedium },
    ];
    strollerPalette.forEach((sp, i) => {
      const human = createVillagerMesh(this.mats, this.registry, sp.coat, sp.hat, sp.scarf, sp.skin, false);
      this._addOutdoor(human.group);
      this.nightStrollers.push({
        human,
        angle: i * Math.PI,
        radius: 12.2,
        speed: 0.14 + i * 0.03,
      });
    });

    // 12 realistic villagers ready to rush out & catch Santa when MORNING hits!
    const morningPalette = [
      [0x2a9d8f, 0x1d3557, 0xffd166],
      [0xe76f51, 0x3b4d63, 0xfaf0e6],
      [0x457b9d, 0xc92a2a, 0xffd166],
      [0x7b2cbf, 0xf4a261, 0xffffff],
      [0x2b9348, 0xd62828, 0xfaf0e6],
      [0xd97706, 0x1e293b, 0x90e0ef],
    ];
    for (let i = 0; i < 12; i++) {
      const [c, h, s] = morningPalette[i % morningPalette.length];
      const v = createVillagerMesh(
        this.mats,
        this.registry,
        c,
        h,
        s,
        i % 2 === 0 ? this.mats.skinLight : this.mats.skinMedium,
        true,
      );
      v.group.visible = false;
      this._addOutdoor(v.group);
      this.morningVillagers.push(v);
    }
  }

  private _buildPlayerAndTools(): void {
    this.santa = createSantaPlayer(this.mats);
    this.santa.group.position.copy(this.playerPos);
    this.scene.add(this.santa.group);

    // 1st-person held gift (color updates when selecting in Inventory [B], hides after placing!)
    this.fpGiftMesh = new THREE.Group();
    this.fpGiftBoxMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), this.fpGiftBoxMat);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.29, 0.065), this.mats.gold);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.29, 0.335), this.mats.gold);
    this.fpGiftMesh.add(box, r1, r2);
    this.fpGiftMesh.position.set(0.42, -0.36, -0.74);
    this.fpGiftMesh.rotation.set(0.14, -0.45, 0.08);
    this.fpGiftMesh.visible = false;
    this.camera.add(this.fpGiftMesh);

    // 3D floating golden compass arrow above Santa pointing to nearest undelivered house!
    this.compassArrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.56), this.mats.gold);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 4), this.mats.gold);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.44;
    this.compassArrow.add(shaft, tip);
    this.compassArrow.position.set(0, 2.72, 0);
    this.scene.add(this.compassArrow);
  }

  private _buildTrackPools(): void {
    // Boot footprints pool (InstancedMesh)
    const fpTex = makeFootprintTexture();
    this.registry.disposables.push(fpTex);
    const fpGeo = new THREE.PlaneGeometry(0.26, 0.46);
    fpGeo.rotateX(-Math.PI / 2);
    const fpMat = new THREE.MeshBasicMaterial({
      map: fpTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.footprintIM = new THREE.InstancedMesh(fpGeo, fpMat, this.MAX_FOOTPRINTS);
    this.footprintIM.frustumCulled = false;
    this.footprintIM.count = 0;
    this._addOutdoor(this.footprintIM);

    // Sleigh runner track grooves pool (InstancedMesh)
    const stGeo = new THREE.PlaneGeometry(0.18, 0.95);
    stGeo.rotateX(-Math.PI / 2);
    const stMat = new THREE.MeshBasicMaterial({
      color: 0x6b85a8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.sleighTrackIM = new THREE.InstancedMesh(stGeo, stMat, this.MAX_SLEIGH_TRACKS);
    this.sleighTrackIM.frustumCulled = false;
    this.sleighTrackIM.count = 0;
    this._addOutdoor(this.sleighTrackIM);
  }

  private _buildSnowParticles(): void {
    const count = 1500;
    const geo = new THREE.BufferGeometry();
    this.snowPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 140;
      this.snowPositions[i * 3 + 1] = Math.random() * 28;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 190;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const flakeTex = makeSnowflakeTexture();
    this.registry.disposables.push(flakeTex);
    const mat = new THREE.PointsMaterial({
      color: 0xf4f9ff,
      map: flakeTex,
      size: 0.34,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.snowParticles = new THREE.Points(geo, mat);
    this._addOutdoor(this.snowParticles);
  }

  private _bindEvents(): void {
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    this.renderer.domElement.addEventListener('click', this._onCanvasClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);
  }

  private _onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private _onContextRestored = (): void => {
    this.callbacks.onContextRestored?.();
  };

  private _onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private _onCanvasClick = (): void => {
    if (this.uiBlocked || this.morningRevealActive) return;
    if (!this.pointerLocked && typeof this.renderer.domElement.requestPointerLock === 'function') {
      this.requestPointerLock();
    } else if (this.playerMode === 'outdoor' && !this.isRidingSleigh) {
      this.throwSnowball();
    }
  };

  private _onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    const wasProg = this.programmaticUnlock;
    this.programmaticUnlock = false;
    this.pointerLocked = locked;
    this.callbacks.onPointerLockChange(locked, wasProg);
  };

  private _onMouseMove = (e: MouseEvent): void => {
    if (this.uiBlocked || !this.pointerLocked || this.morningRevealActive) return;
    this.camYaw -= e.movementX * 0.0028;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0024, 0.08, 1.15);
  };

  private _onWheel = (e: WheelEvent): void => {
    if (this.uiBlocked) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.014, 7, 56);
  };

  private _onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (this.uiBlocked || this.morningRevealActive) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!this.isRidingSleigh && !e.repeat) {
        this.jump();
      }
    }
    if (e.code === 'KeyE') {
      this.triggerAction();
    }
    if (e.code === 'KeyC') {
      this.toggleViewPerspective();
    }
    if (e.code === 'KeyR' && this.playerMode === 'outdoor') {
      if (this.isRidingSleigh) this._dismountSleigh();
      else if (this.playerPos.distanceTo(this.sleighPos) < 5.2) this._mountSleigh();
    }
  };

  private _onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  // =========================================================
  // PUBLIC API FOR REACT SHELL
  // =========================================================
  public start(): void {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.05, this.clock.getDelta());
      this.elapsed += dt;
      this._update(dt, this.elapsed);
      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) this._afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private _afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public setUiBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.keys = {};
      this.mobileMove = { x: 0, y: 0 };
    }
  }

  public requestPointerLock(): void {
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // ignore sandbox refusal
    }
  }

  public exitPointerLock(programmatic = true): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      this.programmaticUnlock = programmatic;
      document.exitPointerLock?.();
    }
  }

  public setTimeMode(mode: TimeMode): void {
    this.timeMode = mode;
    if (mode === 'day') this.timeOfDay = 0.5;
    else if (mode === 'sunset') this.timeOfDay = 0.78;
    else if (mode === 'night') this.timeOfDay = 0.02;
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weatherMode = mode;
    soundEngine.setStormWind(mode === 'storm' && !this.morningRevealActive);
    this.callbacks.onWindGustChange(mode === 'storm');
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (mode === 'free') this.freeTarget.copy(this.playerPos);
  }

  public toggleViewPerspective(): ViewPerspective {
    this.viewPerspective = this.viewPerspective === 'third' ? 'first' : 'third';
    this.callbacks.onPerspectiveChange(this.viewPerspective);
    return this.viewPerspective;
  }

  public zoomBy(delta: number): void {
    this.camDist = THREE.MathUtils.clamp(this.camDist + delta, 7, 56);
  }

  public setMobileInput(move: { x: number; y: number }): void {
    this.mobileMove = move;
  }

  public setMobileJump(pressed: boolean): void {
    this.keys['Space'] = pressed;
    if (pressed && !this.isRidingSleigh && !this.uiBlocked && !this.morningRevealActive) {
      this.jump();
    }
  }

  public jump(): void {
    if (this.uiBlocked || this.morningRevealActive || this.isRidingSleigh) return;
    if (
      this.playerMode !== 'outdoor' &&
      this.playerMode !== 'on_roof' &&
      this.playerMode !== 'interior'
    ) {
      return;
    }
    if (this.isJumping) return;
    this.isJumping = true;
    this.jumpVel = 7.4;
    soundEngine.playJump();
    if (this.playerMode === 'interior') {
      const inBedroom = this.playerPos.x > 2.2;
      this.houseNoise = Math.min(100, this.houseNoise + (inBedroom ? 26 : 10));
      this.callbacks.onNoiseUpdate(Math.round(this.houseNoise));
    }
  }

  private _resetJump(): void {
    this.jumpHeight = 0;
    this.jumpVel = 0;
    this.isJumping = false;
  }

  private _stepJump(dt: number, groundY: number, onIce = false): boolean {
    if (this.isJumping) {
      this.jumpVel -= 19.5 * dt;
      this.jumpHeight += this.jumpVel * dt;
      if (this.jumpHeight <= 0) {
        this.jumpHeight = 0;
        this.jumpVel = 0;
        this.isJumping = false;
        if (this.playerMode === 'interior') {
          soundEngine.playWoodStep();
        } else {
          if (!onIce) soundEngine.playSnowStep(true);
          this._spawnSparks(
            _v1.set(this.playerPos.x, groundY + 0.12, this.playerPos.z),
            0xeef6ff,
            6,
            2.6,
          );
        }
      }
    }
    this.playerPos.y = groundY + this.jumpHeight;
    return this.isJumping;
  }

  public addLookDelta(dx: number, dy: number): void {
    this.camYaw -= dx * 0.0052;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 1.15);
  }

  public setSelectedGiftType(giftType: GiftTypeId | null): void {
    this.selectedGiftType = giftType;
    if (giftType && this.fpGiftBoxMat) {
      const item = GIFT_MAP[giftType];
      if (item) this.fpGiftBoxMat.color.setHex(item.color);
    }
  }

  public syncSleighCargo(stock: Record<GiftTypeId, number>): void {
    if (!this.sleighRig?.cargoGifts) return;
    const remaining: Record<string, number> = { ...stock };
    // Hide boxes from the top down so visual pile naturally shrinks as gifts are removed
    for (let i = this.sleighRig.cargoGifts.length - 1; i >= 0; i--) {
      const box = this.sleighRig.cargoGifts[i];
      const gt = box.userData.giftType as GiftTypeId | undefined;
      if (!gt) continue;
      if ((remaining[gt] ?? 0) > 0) {
        box.visible = true;
        remaining[gt] -= 1;
      } else {
        box.visible = false;
      }
    }
  }

  public syncCollectedGifts(ids: string[]): void {
    this.collectedGifts = new Set(ids);
    this.gifts.forEach((g) => {
      g.visible = !this.collectedGifts.has(g.userData.id);
    });
  }

  public syncDeliveredHouses(ids: string[]): void {
    this.deliveredHouses = new Set(ids);
    this.houses.forEach((h) => this._updateHouseMarker(h));
  }

  public setTreeLevel(level: number): void {
    const clamped = Math.max(1, Math.min(MAX_TREE_LEVEL, Math.floor(level)));
    this.treeLevel = clamped;
    const t = (clamped - 1) / (MAX_TREE_LEVEL - 1);
    const scale = THREE.MathUtils.lerp(1.3, 1.86, t);
    this.centralTree.scale.setScalar(scale);

    const ud = this.centralTree.userData;
    const levelGroups = ud.levelGroups as Record<number, THREE.Group> | undefined;
    if (levelGroups) {
      for (let lvl = 2; lvl <= MAX_TREE_LEVEL; lvl++) {
        if (levelGroups[lvl]) levelGroups[lvl].visible = clamped >= lvl;
      }
    }
    if (ud.treePointLight) {
      const pl = ud.treePointLight as THREE.PointLight;
      const base = THREE.MathUtils.lerp(2.0, 6.2, t);
      pl.userData.baseIntensity = base;
      pl.intensity = base;
      pl.distance = THREE.MathUtils.lerp(28, 52, t);
    }
    if (ud.star) {
      (ud.star as THREE.Mesh).scale.setScalar(THREE.MathUtils.lerp(1.0, 1.62, t));
    }
  }

  public resetMission(): void {
    this.morningRevealActive = false;
    this.morningProgress = 0;
    this.sun.visible = false;
    this.morningVillagers.forEach((v) => {
      v.group.visible = false;
      if (v.alertSprite) v.alertSprite.visible = false;
    });
    this.nightStrollers.forEach((s) => {
      s.human.group.visible = true;
    });

    this.interiorGroup.visible = false;
    this.outdoorGroup.visible = true;
    this.stars.visible = true;
    this.aurora.visible = true;
    this.playerMode = 'outdoor';
    this.activeHouse = null;
    this.isRidingSleigh = false;
    this._resetJump();
    this.playerPos.set(0, 0, 8.5);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.santa.group.position.copy(this.playerPos);
    this.santa.group.rotation.y = this.playerYaw;
    this.sleighPos.set(7.4, 0, 6.2);
    this.sleighYaw = -Math.PI * 0.28;
    this.sleighRig.group.position.copy(this.sleighPos);
    this.sleighRig.group.rotation.y = this.sleighYaw;
    this.deliveredHouses.clear();
    this.eatenCookieHouses.clear();
    this.speedBoostTimer = 0;
    this.houseNoise = 0;
    this.noiseWarned = false;
    this.footprints = [];
    this.footprintIM.count = 0;
    this.sleighTracks = [];
    this.sleighTrackIM.count = 0;
    this.houses.forEach((h) => this._updateHouseMarker(h));
    this.setTimeMode('night');
    this.callbacks.onSleighStateChange(false);
    this.callbacks.onBoostUpdate(0);
    this.callbacks.onNoiseUpdate(0);
    this.callbacks.onExitHouse();
  }

  public triggerMorningCaught(): void {
    if (this.morningRevealActive) return;
    this.morningRevealActive = true;
    this.morningProgress = 0;
    this.viewPerspective = 'third';
    this.callbacks.onPerspectiveChange('third');
    this.santa.group.visible = true;
    this.fpGiftMesh.visible = false;
    this.compassArrow.visible = false;

    // Bring Santa outside immediately if inside house or flying
    if (this.playerMode === 'interior') {
      this.interiorGroup.visible = false;
      this.outdoorGroup.visible = true;
      this.playerMode = 'outdoor';
      this.activeHouse = null;
      this.callbacks.onExitHouse();
    }
    this.isRidingSleigh = false;
    this._resetJump();
    this.playerPos.set(0, 0, 9.2);
    this.playerYaw = 0;
    this.santa.group.position.copy(this.playerPos);
    this.santa.group.rotation.y = 0;

    // Hide distant strollers and surround Santa with shocked waking villagers!
    this.nightStrollers.forEach((s) => (s.human.group.visible = false));
    const count = this.morningVillagers.length;
    this.morningVillagers.forEach((v, idx) => {
      const a = THREE.MathUtils.lerp(-Math.PI * 0.78, Math.PI * 0.78, idx / (count - 1));
      const radius = 5.2 + (idx % 2) * 1.4;
      v.group.position.set(Math.sin(a) * radius, 0, 9.2 + Math.cos(a) * radius);
      v.group.lookAt(0, 0, 9.2);
      v.group.visible = true;
      if (v.alertSprite) v.alertSprite.visible = true;
    });

    this.sun.visible = true;
    soundEngine.setStormWind(false);
    soundEngine.playMorningReveal();
    this._emitPrompt(null);
  }

  public triggerAction(): void {
    const p = this.currentPrompt;
    if (!p || this.morningRevealActive) return;

    if (p.type === 'open_sleigh') {
      this.callbacks.onOpenSleigh();
      return;
    }
    if (p.type === 'mount_sleigh') {
      this._mountSleigh();
      return;
    }
    if (p.type === 'dismount_sleigh') {
      this._dismountSleigh();
      return;
    }
    if (p.type === 'upgrade_tree') {
      this.callbacks.onUpgradeTree();
      return;
    }
    if (p.type === 'eat_cookies' && this.activeHouse) {
      this._eatCookies(this.activeHouse);
      return;
    }
    if (p.type === 'read_note' && this.activeHouse) {
      soundEngine.playPaperRustle();
      this.callbacks.onReadNote(this.activeHouse.id);
      return;
    }
    if (p.type === 'place_gift' && this.activeHouse) {
      this._tryPlaceGift(this.activeHouse);
      return;
    }
    if (p.type === 'exit_door') {
      this._exitInterior('door');
      return;
    }
    if (p.type === 'exit_chimney') {
      this._exitInterior('chimney');
      return;
    }

    const house = this.houses.find((h) => h.id === p.houseId);
    if (!house) return;
    if (p.type === 'ladder_up') {
      this.activeHouse = house;
      this.playerMode = 'climbing_up';
      this.animT = 0;
    } else if (p.type === 'ladder_down') {
      this.activeHouse = house;
      this.playerMode = 'climbing_down';
      this.animT = 0;
    } else if (p.type === 'enter_chimney') {
      this.activeHouse = house;
      this.playerMode = 'dropping_in';
      this.animT = 0;
    }
  }

  public throwSnowball(): void {
    if (this.throwCooldown > 0 || this.playerMode !== 'outdoor' || this.isRidingSleigh || this.morningRevealActive) {
      return;
    }
    this.throwCooldown = 0.28;
    const mesh = new THREE.Mesh(this.snowballGeo, this.snowballMat);
    mesh.position.set(this.playerPos.x, this.playerPos.y + 1.38, this.playerPos.z);

    let dir: THREE.Vector3;
    if (this.viewPerspective === 'first' || this.pointerLocked) {
      dir = new THREE.Vector3(-Math.sin(this.camYaw), 0.14, -Math.cos(this.camYaw)).normalize();
    } else {
      dir = new THREE.Vector3(Math.sin(this.playerYaw), 0.14, Math.cos(this.playerYaw)).normalize();
    }
    this._addOutdoor(mesh);
    this.snowballs.push({ mesh, vel: dir.multiplyScalar(22), life: 2.0 });
    soundEngine.playSnowballThrow();
  }

  public launchCelebrationFireworks(bursts = 6): void {
    const colors = [0xff4d6d, 0xffd166, 0x4cc9f0, 0x80ed99, 0xf72585];
    for (let i = 0; i < bursts; i++) {
      window.setTimeout(() => {
        if (this.disposed) return;
        const pos = new THREE.Vector3(
          (Math.random() - 0.5) * 32,
          14 + Math.random() * 10,
          (Math.random() - 0.5) * 32,
        );
        this._spawnSparks(pos, colors[i % colors.length], 22, 8.5);
        soundEngine.playCollectGift();
      }, i * 320);
    }
  }

  // =========================================================
  // INTERNAL ACTIONS
  // =========================================================
  private _mountSleigh(): void {
    this.isRidingSleigh = true;
    this._resetJump();
    this.playerPos.copy(this.sleighPos);
    this.playerYaw = this.sleighYaw;
    soundEngine.playSleighBells();
    this.callbacks.onSleighStateChange(true);
  }

  private _dismountSleigh(): void {
    this.isRidingSleigh = false;
    this._resetJump();
    this.playerPos.y = 0;
    this._resolveCollisions(this.playerPos, 1.3);
    this.sleighPos.set(this.playerPos.x, 0, this.playerPos.z);
    this.sleighYaw = this.playerYaw;
    this.sleighRig.group.position.copy(this.sleighPos);
    this.sleighRig.group.rotation.y = this.sleighYaw;

    // Step neatly to the side of the sleigh and resolve wall collisions safely!
    this.playerPos.x += Math.cos(this.playerYaw) * 1.9;
    this.playerPos.z -= Math.sin(this.playerYaw) * 1.9;
    this._resolveCollisions(this.playerPos, 0.55);
    this.santa.group.position.copy(this.playerPos);
    this.callbacks.onSleighStateChange(false);
  }

  private _enterInterior(house: HouseRuntime): void {
    if (this.isRidingSleigh) this._dismountSleigh();
    this.activeHouse = house;
    this.playerMode = 'interior';
    this.houseNoise = 0;
    this.noiseWarned = false;
    this.callbacks.onNoiseUpdate(0);

    this.outdoorGroup.visible = false;
    this.stars.visible = false;
    this.aurora.visible = false;
    this.moon.visible = false;
    this.interiorGroup.visible = true;
    this.compassArrow.visible = false;

    this._resetJump();
    this.playerPos.set(-1.5, 0, -2.0);
    this.santa.group.position.copy(this.playerPos);
    this.santa.group.scale.setScalar(1);

    const ud = this.interiorGroup.userData;
    const delivered = this.deliveredHouses.has(house.id);
    ud.placedGift.visible = delivered;
    ud.giftSpotRing.visible = !delivered;
    if (delivered) {
      const cfg = HOUSE_MAP[house.id];
      const boxMesh = ud.placedGift.children[0] as THREE.Mesh;
      if (boxMesh?.material instanceof THREE.MeshStandardMaterial) {
        boxMesh.material.color.setHex(GIFT_MAP[cfg.giftType].color);
      }
    }
    ud.cookiesGroup.visible = !this.eatenCookieHouses.has(house.id);
    this.callbacks.onEnterHouse(house.id);
  }

  private _exitInterior(via: 'door' | 'chimney'): void {
    const house = this.activeHouse;
    this.interiorGroup.visible = false;
    this.outdoorGroup.visible = true;
    this.stars.visible = true;
    this.aurora.visible = true;
    this.playerMode = 'outdoor';
    this._resetJump();
    this.houseNoise = 0;
    this.callbacks.onNoiseUpdate(0);

    if (house) {
      if (via === 'chimney') {
        this.playerPos.copy(house.ladderBottom);
      } else {
        this.playerPos.copy(house.doorOutside);
      }
      this._resolveCollisions(this.playerPos, 0.55);
    } else {
      this.playerPos.set(0, 0, 8.5);
    }
    this.activeHouse = null;
    this.santa.group.position.copy(this.playerPos);
    this.santa.group.scale.setScalar(1);
    soundEngine.playWoodStep();
    this.callbacks.onExitHouse();
  }

  private _tryPlaceGift(house: HouseRuntime): void {
    if (this.deliveredHouses.has(house.id)) return;
    const cfg = HOUSE_MAP[house.id];
    if (!cfg) return;

    if (!this.selectedGiftType || this.selectedGiftType !== cfg.giftType) {
      soundEngine.playWrongGift();
      this.callbacks.onWrongGift(house.id, cfg.giftType, this.selectedGiftType);
      return;
    }

    this.deliveredHouses.add(house.id);
    this._updateHouseMarker(house);
    const ud = this.interiorGroup.userData;
    const boxMesh = ud.placedGift.children[0] as THREE.Mesh;
    if (boxMesh?.material instanceof THREE.MeshStandardMaterial) {
      boxMesh.material.color.setHex(GIFT_MAP[cfg.giftType].color);
    }
    ud.placedGift.visible = true;
    ud.giftSpotRing.visible = false;
    soundEngine.playGiftPlaced();
    this.callbacks.onDeliverHouse(house.id, cfg.giftType);
  }

  private _eatCookies(house: HouseRuntime): void {
    if (this.eatenCookieHouses.has(house.id)) return;
    this.eatenCookieHouses.add(house.id);
    this.speedBoostTimer = 20;
    this.interiorGroup.userData.cookiesGroup.visible = false;
    soundEngine.playCookieEat();
    this.callbacks.onEatCookies();
  }

  private _updateHouseMarker(h: HouseRuntime): void {
    const done = this.deliveredHouses.has(h.id);
    h.markerMat.color.setHex(done ? 0x38d9a9 : 0xffd166);
    h.markerMat.emissive.setHex(done ? 0x10b981 : 0xffb703);
  }

  private _resolveCollisions(pos: THREE.Vector3, radius: number): void {
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = c.r + radius;
      if (dist < minDist && dist > 0.0001) {
        const push = (minDist - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -WORLD_LIMIT_X, WORLD_LIMIT_X);
    pos.z = THREE.MathUtils.clamp(pos.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z);
  }

  private _spawnSmoke(pos: THREE.Vector3, isBreath = false): void {
    if (this.smokeBursts.length > 68) return;
    const mat = new THREE.SpriteMaterial({
      map: this.smokeTex,
      color: isBreath ? 0xeef6ff : 0xdce6f5,
      transparent: true,
      opacity: isBreath ? 0.32 : 0.46,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const startScale = isBreath ? 0.26 : 0.62;
    sprite.scale.set(startScale, startScale, 1);
    sprite.position.set(
      pos.x + (Math.random() - 0.5) * (isBreath ? 0.08 : 0.22),
      pos.y,
      pos.z + (Math.random() - 0.5) * (isBreath ? 0.08 : 0.22),
    );
    this._addOutdoor(sprite);
    this.smokeBursts.push({
      sprite,
      vel: isBreath
        ? new THREE.Vector3(Math.sin(this.playerYaw) * 0.55, 0.38, Math.cos(this.playerYaw) * 0.55)
        : new THREE.Vector3(this.weatherMode === 'storm' ? 2.3 : 0.42, 1.35 + Math.random() * 0.45, 0.22),
      life: 0,
      maxLife: isBreath ? 1.05 : 2.6,
      startScale,
      maxOpacity: isBreath ? 0.32 : 0.46,
    });
  }

  private _spawnSparks(pos: THREE.Vector3, colorHex: number, count: number, speed: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      this._addOutdoor(m);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      this.sparkBursts.push({
        mesh: m,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed * (0.4 + Math.random() * 0.6),
          Math.cos(phi) * speed * 0.7 + 1.5,
          Math.sin(phi) * Math.sin(theta) * speed * (0.4 + Math.random() * 0.6),
        ),
        life: 0,
        maxLife: 0.7 + Math.random() * 0.6,
      });
    }
  }

  private _stampFootprint(x: number, z: number, yaw: number): void {
    this.footprintSide *= -1;
    const sideOffset = 0.16 * this.footprintSide;
    const fx = x + Math.cos(yaw) * sideOffset;
    const fz = z - Math.sin(yaw) * sideOffset;
    const entry: TrackEntry = { x: fx, z: fz, yaw, life: 0, maxLife: 18 };
    if (this.footprints.length < this.MAX_FOOTPRINTS) {
      this.footprints.push(entry);
    } else {
      this.footprints[this.footprintCursor] = entry;
      this.footprintCursor = (this.footprintCursor + 1) % this.MAX_FOOTPRINTS;
    }
  }

  private _stampSleighTrack(x: number, z: number, yaw: number): void {
    [-0.78, 0.78].forEach((offset) => {
      const tx = x + Math.cos(yaw) * offset;
      const tz = z - Math.sin(yaw) * offset;
      const entry: TrackEntry = { x: tx, z: tz, yaw, life: 0, maxLife: 20 };
      if (this.sleighTracks.length < this.MAX_SLEIGH_TRACKS) {
        this.sleighTracks.push(entry);
      } else {
        this.sleighTracks[this.sleighTrackCursor] = entry;
        this.sleighTrackCursor = (this.sleighTrackCursor + 1) % this.MAX_SLEIGH_TRACKS;
      }
    });
  }

  private _emitPrompt(prompt: ActionPrompt | null): void {
    const key = prompt ? `${prompt.type}:${prompt.houseId || ''}:${prompt.label}` : '';
    if (key === this.lastPromptKey) return;
    this.lastPromptKey = key;
    this.currentPrompt = prompt;
    this.callbacks.onActionPrompt(prompt);
  }

  private _animateHuman(h: ArticulatedHuman, swing: number, waving = false, airborne = false): void {
    if (airborne) {
      h.leftLeg.rotation.x = -0.42;
      h.rightLeg.rotation.x = 0.36;
      h.leftArm.rotation.z = -0.68;
      h.rightArm.rotation.z = 0.68;
      h.leftArm.rotation.x = -0.35;
      h.rightArm.rotation.x = -0.35;
      h.head.rotation.y = 0;
      return;
    }
    h.leftLeg.rotation.x = waving ? 0 : Math.sin(swing) * 0.55;
    h.rightLeg.rotation.x = waving ? 0 : -Math.sin(swing) * 0.55;
    if (waving) {
      h.leftArm.rotation.z = -2.4 + Math.sin(this.elapsed * 9) * 0.35;
      h.rightArm.rotation.z = 2.4 - Math.sin(this.elapsed * 9 + 0.6) * 0.35;
      h.head.rotation.y = Math.sin(this.elapsed * 3.5) * 0.2;
    } else {
      h.leftArm.rotation.z = -0.15;
      h.rightArm.rotation.z = 0.15;
      h.leftArm.rotation.x = -Math.sin(swing) * 0.45;
      h.rightArm.rotation.x = Math.sin(swing) * 0.45;
      h.head.rotation.y = 0;
    }
  }

  // =========================================================
  // MAIN UPDATE LOOP (Zero GC allocations)
  // =========================================================
  private _update(dt: number, elapsed: number): void {
    if (this.throwCooldown > 0) this.throwCooldown -= dt;
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
      this.callbacks.onBoostUpdate(Math.ceil(this.speedBoostTimer));
    }

    this._updateLighting(dt, elapsed);
    this._updateWorldAmbience(dt, elapsed);

    if (this.morningRevealActive) {
      this._updateMorningReveal(dt, elapsed);
      return;
    }

    if (!this.uiBlocked) {
      this._updatePlayerAndControls(dt);
    }

    this._updateTraffic(dt, elapsed);
    this._updateParticlesAndTracks(dt);
    this._updateCamera(dt);

    // Throttled minimap + compass snapshot (~10 Hz)
    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 0.1;
      this._emitMinimapSnapshot();
    }
  }

  private _updateMorningReveal(dt: number, elapsed: number): void {
    this.morningProgress = Math.min(1, this.morningProgress + dt * 0.38);
    const k = THREE.MathUtils.smoothstep(this.morningProgress, 0, 1);

    // Transition deep night sky -> golden peach sunrise -> bright morning!
    _colA.setHex(0x030712);
    _colB.setHex(0xffb478);
    _colC.setHex(0x9ecbff);
    const sky = k < 0.5 ? _colA.lerp(_colB, k * 2) : _colB.lerp(_colC, (k - 0.5) * 2);
    this.scene.background = sky.clone();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(sky);
      this.scene.fog.density = THREE.MathUtils.lerp(0.0046, 0.0038, k);
    }

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.85, 1.08, k);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.06, 0.62, k);

    this.starMat.opacity = Math.max(0, (1 - k * 1.4) * 0.95);
    this.auroraMat.opacity = Math.max(0, (1 - k * 1.6) * 0.48);
    this.auroraMat2.opacity = Math.max(0, (1 - k * 1.6) * 0.34);
    this.moon.visible = k < 0.35;
    this.sun.visible = true;
    this.sun.position.set(78, THREE.MathUtils.lerp(-6, 48, k), -98);

    this.dirLight.position.set(70, THREE.MathUtils.lerp(18, 64, k), -55);
    this.dirLight.intensity = THREE.MathUtils.lerp(0.28, 1.85, k);
    this.dirLight.color.setHex(0xfff1cc);
    this.hemiLight.color.setHex(k < 0.4 ? 0x526b99 : 0x9ecbff);
    this.hemiLight.groundColor.setHex(k < 0.4 ? 0x162238 : 0x4b5c74);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.22, 1.05, k);

    this.mats.lampShared.emissiveIntensity = THREE.MathUtils.lerp(2.2, 0.15, k);
    this.mats.windowShared.emissiveIntensity = THREE.MathUtils.lerp(1.7, 0.2, k);
    this.registry.haloMat.opacity = THREE.MathUtils.lerp(0.65, 0.0, k);
    this.registry.lampGroundMat.opacity = THREE.MathUtils.lerp(0.34, 0.0, k);
    this.streetLights.forEach((pl) => {
      pl.intensity = (pl.userData.baseIntensity as number) * (1 - k * 0.92);
    });

    // Villagers wave excitedly pointing at Santa!
    this.morningVillagers.forEach((v, idx) => {
      this._animateHuman(v, elapsed * 4 + idx, true);
      v.group.position.y = Math.abs(Math.sin(elapsed * 5 + idx)) * 0.24;
    });
    this.santa.leftArm.rotation.z = -1.9;
    this.santa.rightArm.rotation.z = 1.9;
    this.santa.head.rotation.y = Math.sin(elapsed * 2.2) * 0.45;

    // Dramatic slow orbiting morning camera
    const a = elapsed * 0.32;
    _v1.set(Math.sin(a) * 12.5, 5.2, 9.2 + Math.cos(a) * 12.5);
    this.camera.position.lerp(_v1, dt * 3);
    this.camera.lookAt(0, 1.5, 9.2);
  }

  private _updateLighting(dt: number, elapsed: number): void {
    if (this.playerMode === 'interior') {
      this.scene.background = _colA.setHex(0x1a0e0a);
      if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.density = 0;
      this.renderer.toneMappingExposure = 0.98;
      this.scene.environmentIntensity = 0.14;
      this.dirLight.intensity = 0.42;
      this.hemiLight.color.setHex(0xffd2a6);
      this.hemiLight.groundColor.setHex(0x2b1a12);
      this.hemiLight.intensity = 0.52;
      const ud = this.interiorGroup.userData;
      if (ud.flame) {
        ud.flame.scale.y = 0.85 + Math.sin(elapsed * 14) * 0.22;
        ud.flame.scale.x = 0.9 + Math.cos(elapsed * 11) * 0.12;
      }
      if (ud.sleeperChest) {
        ud.sleeperChest.scale.y = 0.55 + Math.sin(elapsed * 2.1) * 0.08;
      }
      if (ud.sleepBubbles) {
        (ud.sleepBubbles as THREE.Mesh[]).forEach((sb) => {
          const t = (elapsed * 0.7 + sb.userData.phase) % 2.4;
          sb.position.y = sb.userData.baseY + t * 0.35;
          (sb.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - (t / 2.4) * 0.85);
        });
      }
      return;
    }

    if (this.morningRevealActive) return;

    if (this.timeMode === 'auto') {
      this.timeOfDay = (this.timeOfDay + dt * 0.01) % 1;
    }

    // 0.0 = deep midnight, 0.25 = dawn, 0.5 = noon, 0.75 = sunset
    const sunAngle = (this.timeOfDay - 0.5) * Math.PI * 2;
    const sunHeight = Math.cos(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.08) / 0.85, 0, 1);
    const nightFactor = 1 - dayFactor;
    const sunsetFactor = Math.max(0, 1 - Math.abs(sunHeight + 0.04) * 3.8);

    _colA.setHex(0x030712);
    _colB.setHex(0xb8dcff);
    _colC.setHex(0xf4845f);
    const sky = _colA.clone().lerp(_colB, dayFactor).lerp(_colC, sunsetFactor * 0.62);
    this.scene.background = sky;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(sky);
      const baseFog = THREE.MathUtils.lerp(0.0046, 0.0038, dayFactor);
      const targetFog = this.weatherMode === 'storm' ? 0.012 : baseFog;
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetFog, 2.2, dt);
    }

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.85, 1.06, dayFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.06, 0.6, dayFactor);

    this.dirLight.position.set(
      Math.sin(sunAngle) * 65,
      Math.max(22, Math.abs(sunHeight) * 58 + 18),
      nightFactor > 0.5 ? -36 : 36,
    );
    this.dirLight.intensity = THREE.MathUtils.lerp(0.28, 1.55, dayFactor);
    this.dirLight.color.setHex(
      sunsetFactor > 0.35 ? 0xffb380 : nightFactor > 0.5 ? 0x8fb2ff : 0xfff5e4,
    );
    this.hemiLight.color.setHex(
      sunsetFactor > 0.35 ? 0xd9967a : nightFactor > 0.5 ? 0x2d487a : 0x9ecbff,
    );
    this.hemiLight.groundColor.setHex(nightFactor > 0.5 ? 0x0e1829 : 0x45566e);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.22, 0.9, dayFactor);

    this.moon.visible = nightFactor > 0.2;
    this.sun.visible = dayFactor > 0.2;
    this.starMat.opacity = Math.max(0, (nightFactor - 0.15) * 1.12);

    const pulse = 0.82 + Math.sin(elapsed * 0.9) * 0.18;
    this.auroraMat.opacity = Math.max(0, (nightFactor - 0.1) * 0.48) * pulse;
    this.auroraMat2.opacity = Math.max(0, (nightFactor - 0.1) * 0.34) * (0.8 + Math.cos(elapsed * 0.7) * 0.2);
    this.aurora.position.x = Math.sin(elapsed * 0.14) * 5;

    const glow = THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.75);
    this.mats.windowShared.emissiveIntensity = 0.25 + glow * 1.45;
    this.mats.lampShared.emissiveIntensity = 0.25 + glow * 1.95;
    this.registry.haloMat.opacity = 0.08 + glow * 0.57;
    this.registry.lampGroundMat.opacity = glow * 0.34;
    this.streetLights.forEach((pl) => {
      pl.intensity = (pl.userData.baseIntensity as number) * (0.12 + glow * 0.88);
    });

    this.registry.twinkleMats.forEach((item) => {
      const p = 0.55 + 0.45 * Math.sin(elapsed * 3.1 + item.phase);
      item.mat.emissiveIntensity = (0.3 + glow * 1.15) * p;
    });
  }

  private _updateWorldAmbience(dt: number, elapsed: number): void {
    // Rotating central star, crown halo (lvl 6+), and magic rings (lvl 9+)
    const star = this.centralTree.userData.star as THREE.Mesh;
    if (star) star.rotation.y = elapsed * 0.85;
    const crown = this.centralTree.userData.crownGroup as THREE.Group | undefined;
    if (crown && crown.visible) {
      crown.rotation.y = -elapsed * 0.65;
      crown.rotation.z = Math.sin(elapsed * 0.9) * 0.14;
    }
    const magicRings = this.centralTree.userData.magicRingsGroup as THREE.Group | undefined;
    if (magicRings && magicRings.visible) {
      magicRings.rotation.y = elapsed * 0.42;
    }

    // Fire pits flicker
    this.fireFlames.forEach((ff, idx) => {
      ff.flame.scale.y = 0.8 + Math.sin(elapsed * 14 + idx * 1.7) * 0.25;
      ff.flame.scale.x = 0.9 + Math.cos(elapsed * 11 + idx) * 0.14;
    });

    // Chimney markers bobbing
    this.houses.forEach((h, idx) => {
      h.chimneyMarker.rotation.y = elapsed * 1.4 + idx * 0.3;
      h.chimneyMarker.position.y = 5.95 + Math.sin(elapsed * 2.5 + idx) * 0.18;
    });

    // Collectible gifts spin & pickup check
    this.gifts.forEach((g) => {
      if (!g.visible) return;
      g.rotation.y = elapsed * 1.3;
      if (this.playerMode === 'outdoor' && this.playerPos.distanceTo(g.position) < 2.1) {
        g.visible = false;
        this.collectedGifts.add(g.userData.id);
        soundEngine.playCollectGift();
        this._spawnSparks(g.position.clone().add(_v2.set(0, 0.7, 0)), 0xffd166, 14, 4.5);
        this.callbacks.onCollectGift(g.userData.id);
      }
    });

    // Skate rings
    this.skateRings.forEach((r) => {
      if (r.userData.collected) return;
      r.rotation.y = elapsed * 1.6;
      r.position.y = r.userData.baseY + Math.sin(elapsed * 2.4) * 0.12;
      if (this.playerMode === 'outdoor' && this.playerPos.distanceTo(r.position) < 1.8) {
        r.userData.collected = true;
        r.visible = false;
        soundEngine.playCollectGift();
        this._spawnSparks(r.position, 0xffd166, 14, 4.5);
        this.callbacks.onCollectSkateRing();
      }
    });

    // Snowman hit shake decay
    this.snowmenTargets.forEach((sm) => {
      if (sm.userData.shake > 0) {
        sm.userData.shake = Math.max(0, sm.userData.shake - dt * 4);
        sm.rotation.z = Math.sin(elapsed * 42) * sm.userData.shake * 0.18;
      } else {
        sm.rotation.z = 0;
      }
    });

    // Night strollers gentle walk around plaza edge
    this.nightStrollers.forEach((st) => {
      if (!st.human.group.visible) return;
      st.angle += st.speed * dt;
      const nx = Math.cos(st.angle) * st.radius;
      const nz = Math.sin(st.angle) * st.radius;
      st.human.group.position.set(nx, 0.08, nz);
      st.human.group.rotation.y = -st.angle;
      this._animateHuman(st.human, elapsed * 5.2);
    });

    // Smoke puffs from chimneys
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0 && this.playerMode === 'outdoor') {
      this.smokeTimer = 0.24;
      const ch = this.registry.chimneys[Math.floor(Math.random() * this.registry.chimneys.length)];
      if (ch) this._spawnSmoke(_v1.set(ch.x, ch.y, ch.z));
    }

    // Snowstorm gust cycle
    if (this.weatherMode === 'storm') {
      this.stormGustPhase += dt * 0.55;
      this.stormGustActive = Math.sin(this.stormGustPhase) > -0.25;
    } else {
      this.stormGustActive = false;
    }

    // 3D Floating Compass Arrow pointing to nearest undelivered house
    const showArrow = this.playerMode === 'outdoor' && this.viewPerspective === 'third' && !this.morningRevealActive;
    const nearest = this._getNearestUndeliveredHouse();
    this.compassArrow.visible = showArrow && !!nearest;
    if (this.compassArrow.visible && nearest) {
      this.compassArrow.position.set(
        this.playerPos.x,
        this.playerPos.y + (this.isRidingSleigh ? 3.2 : 2.75) + Math.sin(elapsed * 4.5) * 0.1,
        this.playerPos.z,
      );
      this.compassArrow.rotation.y = Math.atan2(nearest.x - this.playerPos.x, nearest.z - this.playerPos.z);
    }
  }

  private _updateTraffic(dt: number, elapsed: number): void {
    void elapsed;
    this.traffic.forEach((tr) => {
      if (tr.honkCooldown > 0) tr.honkCooldown -= dt;
      if (tr.pauseTimer > 0) {
        tr.pauseTimer -= dt;
        return;
      }

      // Festive bus pauses briefly at the East Avenue Bus Stop (x ~ ROAD_OFFSET, z ~ 20, progress ~ 0.373)
      const prev = tr.progress;
      tr.progress = (tr.progress + tr.speed * dt) % 1;
      if (tr.rig.isBus && prev < 0.373 && tr.progress >= 0.373) {
        tr.pauseTimer = 3.2;
      }

      const yaw = sampleRoadLoop(tr.progress, tr.laneOffset, _v1);
      tr.rig.group.position.copy(_v1);
      tr.rig.group.rotation.y = yaw;

      // Spin wheels smoothly
      const wheelSpin = tr.speed * dt * (tr.rig.isBus ? 180 : 230);
      for (let i = 0; i < tr.rig.wheels.length; i++) {
        tr.rig.wheels[i].rotation.x += wheelSpin;
      }

      // Honk warning if Santa steps directly in front of the bus/car
      if (this.playerMode === 'outdoor' && !this.isRidingSleigh) {
        const dist = this.playerPos.distanceTo(tr.rig.group.position);
        const minSafe = tr.rig.isBus ? 4.4 : 2.9;
        if (dist < minSafe) {
          if (tr.honkCooldown <= 0) {
            tr.honkCooldown = 2.6;
            soundEngine.playHonk();
          }
          // Gentle push sideways away from road
          _v2.subVectors(this.playerPos, tr.rig.group.position).normalize();
          this.playerPos.x += _v2.x * dt * 5;
          this.playerPos.z += _v2.z * dt * 5;
        }
      }
    });
  }

  private _updatePlayerAndControls(dt: number): void {
    const moveX =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) +
      this.mobileMove.x;
    const moveZ =
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) -
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) +
      this.mobileMove.y;
    const isMoving = Math.abs(moveX) > 0.08 || Math.abs(moveZ) > 0.08;
    const isSprinting = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);

    // 1. Ladder climb up
    if (this.playerMode === 'climbing_up' && this.activeHouse) {
      this.animT += dt * 0.95;
      const k = Math.min(1, this.animT);
      this.playerPos.lerpVectors(this.activeHouse.ladderBottom, this.activeHouse.ladderTop, k);
      this.santa.group.position.copy(this.playerPos);
      this._animateHuman(this.santa, k * 14);
      soundEngine.playWoodStep();
      if (k >= 1) this.playerMode = 'on_roof';
      this._emitPrompt(null);
      return;
    }

    // 2. Ladder climb down
    if (this.playerMode === 'climbing_down' && this.activeHouse) {
      this.animT += dt * 0.95;
      const k = Math.min(1, this.animT);
      this.playerPos.lerpVectors(this.activeHouse.ladderTop, this.activeHouse.ladderBottom, k);
      this.santa.group.position.copy(this.playerPos);
      this._animateHuman(this.santa, k * 14);
      soundEngine.playWoodStep();
      if (k >= 1) this.playerMode = 'outdoor';
      this._emitPrompt(null);
      return;
    }

    // 3. Dropping down chimney
    if (this.playerMode === 'dropping_in' && this.activeHouse) {
      this.animT += dt * 1.15;
      const k = Math.min(1, this.animT);
      this.playerPos.lerpVectors(this.activeHouse.roofStand, this.activeHouse.chimneyTop, Math.min(1, k * 1.5));
      this.playerPos.y -= k * 1.7;
      this.santa.group.position.copy(this.playerPos);
      this.santa.group.scale.setScalar(Math.max(0.25, 1 - k * 0.72));
      if (k >= 1) this._enterInterior(this.activeHouse);
      this._emitPrompt(null);
      return;
    }

    // 4. Inside 2-room cottage interior
    if (this.playerMode === 'interior' && this.activeHouse) {
      const ud = this.interiorGroup.userData;
      if (isMoving) {
        const prevX = this.playerPos.x;
        _v1.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
        _v2.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
        _v3.set(0, 0, 0).addScaledVector(_v1, -moveZ).addScaledVector(_v2, moveX).normalize();
        const speed = isSprinting ? 6.6 : 4.4;
        this.playerPos.x += _v3.x * speed * dt;
        this.playerPos.z += _v3.z * speed * dt;
        this.playerYaw = Math.atan2(_v3.x, _v3.z);

        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, ud.bounds.minX, ud.bounds.maxX);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, ud.bounds.minZ, ud.bounds.maxZ);

        // Partition wall at x=2.0 with doorway z: [-0.45, 0.65]
        const inDoorZ = this.playerPos.z >= -0.45 && this.playerPos.z <= 0.65;
        if (!inDoorZ && this.playerPos.x > 1.55 && this.playerPos.x < 2.45) {
          this.playerPos.x = prevX <= 2.0 ? 1.55 : 2.45;
        }
        if (this.playerPos.x > 1.58 && this.playerPos.x < 2.42) {
          this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -0.45, 0.65);
        }

        // Bed collision in Room 2
        if (this.playerPos.x > 4.05 && this.playerPos.z > -2.15 && this.playerPos.z < 0.15) {
          const dLeft = this.playerPos.x - 4.05;
          const dFront = 0.15 - this.playerPos.z;
          const dBack = this.playerPos.z + 2.15;
          if (dLeft <= dFront && dLeft <= dBack) this.playerPos.x = 4.05;
          else if (dFront <= dBack) this.playerPos.z = 0.15;
          else this.playerPos.z = -2.15;
        }

        this.walkCycle += dt * (isSprinting ? 14 : 9);
        if (!this.isJumping) {
          soundEngine.playWoodStep();
        }
      }
      const inAirInterior = this._stepJump(dt, 0);
      this._animateHuman(this.santa, isMoving ? this.walkCycle : 0, false, inAirInterior);
      this.santa.group.position.copy(this.playerPos);
      this.santa.group.rotation.y = this.playerYaw;

      // Noise stealth mechanic in Room 2!
      const inBedroom = this.playerPos.x > 2.2;
      const dSleeper = Math.hypot(this.playerPos.x - 5.6, this.playerPos.z + 1.0);
      if (inBedroom && isMoving && (isSprinting || dSleeper < 2.6)) {
        this.houseNoise = Math.min(100, this.houseNoise + dt * (isSprinting ? 72 : 38));
      } else {
        this.houseNoise = Math.max(0, this.houseNoise - dt * 28);
      }
      this.callbacks.onNoiseUpdate(Math.round(this.houseNoise));

      if (this.houseNoise >= 55 && !this.noiseWarned) {
        this.noiseWarned = true;
        this.callbacks.onWakeWarning();
      }
      if (this.houseNoise >= 100) {
        soundEngine.playWakeAlert();
        this.callbacks.onWokeSleeper();
        this._exitInterior('door');
        return;
      }

      const dGift = this.playerPos.distanceTo(ud.giftSpotPos);
      const dTable = this.playerPos.distanceTo(ud.tableSpotPos);
      const dDoor = this.playerPos.distanceTo(ud.doorExitPos);
      const dChimney = this.playerPos.distanceTo(ud.chimneyExitPos);
      const cfg = HOUSE_MAP[this.activeHouse.id];
      const alreadyDone = this.deliveredHouses.has(this.activeHouse.id);

      if (dGift < 2.0 && !alreadyDone) {
        const expected = GIFT_MAP[cfg.giftType];
        const selected = this.selectedGiftType ? GIFT_MAP[this.selectedGiftType] : null;
        this._emitPrompt({
          type: 'place_gift',
          houseId: this.activeHouse.id,
          label: selected
            ? `Sovg‘a qo‘yish: ${selected.shortName}`
            : 'Sovg‘a qo‘yish (qo‘l bo‘sh)',
          secondary: `Qog‘ozda: ${expected.name} · [B] Inventar`,
        });
      } else if (dTable < 1.85) {
        if (!this.eatenCookieHouses.has(this.activeHouse.id) && this.playerPos.z < 0.55) {
          this._emitPrompt({
            type: 'eat_cookies',
            houseId: this.activeHouse.id,
            label: 'Sut va pechenye yeyish (+25 tanga va tezlik)',
            secondary: 'Qog‘oz xatni o‘qish uchun stol yoniga yaqinroq boring',
          });
        } else {
          this._emitPrompt({
            type: 'read_note',
            houseId: this.activeHouse.id,
            label: `Qog‘ozdagi xatni o‘qish (#${cfg.number} uy)`,
            secondary: '[B] Inventardan kerakli sovg‘ani tanlang',
          });
        }
      } else if (dDoor < 1.85) {
        this._emitPrompt({
          type: 'exit_door',
          houseId: this.activeHouse.id,
          label: 'Eshikdan tashqariga chiqish',
        });
      } else if (dChimney < 1.85) {
        this._emitPrompt({
          type: 'exit_chimney',
          houseId: this.activeHouse.id,
          label: 'Mo‘ridan tomga/hovliga chiqish',
        });
      } else {
        this._emitPrompt(null);
      }
      return;
    }

    // 5. On cottage roof
    if (this.playerMode === 'on_roof' && this.activeHouse) {
      const h = this.activeHouse;
      if (isMoving) {
        _v1.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
        _v2.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
        _v3.set(0, 0, 0).addScaledVector(_v1, -moveZ).addScaledVector(_v2, moveX).normalize();
        this.playerPos.x += _v3.x * 3.6 * dt;
        this.playerPos.z += _v3.z * 3.6 * dt;
        this.playerYaw = Math.atan2(_v3.x, _v3.z);
        this.walkCycle += dt * 8;
      }
      // Keep near roof ridge between ladderTop and chimney
      const maxR = h.ladderTop.distanceTo(h.roofStand) + 1.0;
      const distCenter = Math.hypot(this.playerPos.x - h.x, this.playerPos.z - h.z);
      if (distCenter > maxR) {
        const pull = maxR / distCenter;
        this.playerPos.x = h.x + (this.playerPos.x - h.x) * pull;
        this.playerPos.z = h.z + (this.playerPos.z - h.z) * pull;
      }
      const distChim = Math.hypot(this.playerPos.x - h.chimneyTop.x, this.playerPos.z - h.chimneyTop.z);
      const roofY = h.ladderTop.y + Math.max(0, 0.85 - distChim * 0.28);
      const inAirRoof = this._stepJump(dt, roofY);
      this._animateHuman(this.santa, isMoving ? this.walkCycle : 0, false, inAirRoof);
      this.santa.group.position.copy(this.playerPos);
      this.santa.group.rotation.y = this.playerYaw;

      if (distChim < 1.9) {
        this._emitPrompt({
          type: 'enter_chimney',
          houseId: h.id,
          label: `#${h.number} uy mo‘risidan ichkariga tushish`,
        });
      } else if (Math.hypot(this.playerPos.x - h.ladderTop.x, this.playerPos.z - h.ladderTop.z) < 2.2) {
        this._emitPrompt({
          type: 'ladder_down',
          houseId: h.id,
          label: 'Narvondan pastga tushish',
        });
      } else {
        this._emitPrompt(null);
      }
      return;
    }

    // 6. Outdoor movement (on foot OR riding/flying reindeer sleigh!)
    const onIce =
      !this.isRidingSleigh &&
      this.playerPos.x >= this.skatingRinkBounds.minX &&
      this.playerPos.x <= this.skatingRinkBounds.maxX &&
      this.playerPos.z >= this.skatingRinkBounds.minZ &&
      this.playerPos.z <= this.skatingRinkBounds.maxZ;

    if (this.cameraMode === 'free') {
      _v1.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      _v2.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      _v3.set(0, 0, 0).addScaledVector(_v1, -moveZ).addScaledVector(_v2, moveX);
      if (_v3.lengthSq() > 0.001) {
        _v3.normalize();
        this.freeTarget.addScaledVector(_v3, dt * (isSprinting ? 26 : 16));
        this.freeTarget.x = THREE.MathUtils.clamp(this.freeTarget.x, -60, 60);
        this.freeTarget.z = THREE.MathUtils.clamp(this.freeTarget.z, -60, 60);
      }
      this._emitPrompt(null);
      return;
    }

    const boostMult = this.speedBoostTimer > 0 ? 1.4 : 1.0;
    const baseSpeed =
      (this.isRidingSleigh ? (isSprinting ? 23.0 : 17.5) : onIce ? 9.8 : isSprinting ? 9.4 : 6.4) * boostMult;

    _v1.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _v2.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _v3.set(0, 0, 0).addScaledVector(_v1, -moveZ).addScaledVector(_v2, moveX);

    if (_v3.lengthSq() > 0.001) {
      _v3.normalize();
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, _v3.x * baseSpeed, dt * (onIce ? 2.8 : 9));
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, _v3.z * baseSpeed, dt * (onIce ? 2.8 : 9));
      this.playerYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
    } else {
      const friction = onIce ? 1.4 : 8.5;
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, 0, dt * friction);
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, 0, dt * friction);
    }

    // Physical Snowstorm Wind Push!
    if (this.stormGustActive) {
      const windPush = this.isRidingSleigh ? 1.15 : this.speedBoostTimer > 0 ? 1.1 : 2.15;
      this.playerPos.x += this.windDir.x * windPush * dt;
      this.playerPos.z += this.windDir.y * windPush * dt;
    }

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;

    const speedMag = Math.hypot(this.playerVel.x, this.playerVel.z);

    if (!(this.isRidingSleigh && this.playerPos.y > 1.8)) {
      this._resolveCollisions(this.playerPos, this.isRidingSleigh ? 0.95 : 0.45);
    } else {
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -WORLD_LIMIT_X, WORLD_LIMIT_X);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z);
    }

    if (this.isRidingSleigh) {
      const wantFly = !!this.keys['Space'];
      const targetY = wantFly ? 6.5 : 0.08;
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetY, 4.2, dt);
      this.sleighRig.group.position.copy(this.playerPos);
      this.sleighRig.group.rotation.y = this.playerYaw;
      // Seat Santa on the front driver bench ahead of the 22-gift stack
      const seatOffsetX = Math.sin(this.playerYaw) * 1.02;
      const seatOffsetZ = Math.cos(this.playerYaw) * 1.02;
      this.santa.group.position.set(
        this.playerPos.x + seatOffsetX,
        this.playerPos.y + 0.72,
        this.playerPos.z + seatOffsetZ,
      );
      this.santa.group.rotation.y = this.playerYaw;
      this._animateHuman(this.santa, 0);

      // Gallop reindeer legs
      const gallop = speedMag > 0.6 || wantFly ? this.elapsed * 11 : 0;
      this.sleighRig.deerLegs.forEach((leg, i) => {
        leg.rotation.x = gallop ? Math.sin(gallop + (i % 4) * 1.4) * 0.65 : 0;
      });

      if (speedMag > 1.2) {
        this.sleighBellTimer -= dt;
        if (this.sleighBellTimer <= 0) {
          this.sleighBellTimer = 0.62;
          soundEngine.playSleighBells();
          this._spawnSparks(_v1.set(this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z), 0xffd166, 3, 2.2);
        }
        // Leave twin sleigh runner tracks on snow!
        if (this.playerPos.y < 0.75 && Math.hypot(this.playerPos.x - this.lastSleighTrackPos.x, this.playerPos.z - this.lastSleighTrackPos.z) > 0.7) {
          this._stampSleighTrack(this.playerPos.x, this.playerPos.z, this.playerYaw);
          this.lastSleighTrackPos.set(this.playerPos.x, 0, this.playerPos.z);
        }
      }
      this.sleighPos.copy(this.playerPos);
      this.sleighYaw = this.playerYaw;
    } else {
      const groundY = onIce ? 0.14 : 0;
      const inAir = this._stepJump(dt, groundY, onIce);
      this.santa.group.position.copy(this.playerPos);
      this.santa.group.rotation.y = this.playerYaw;
      if (inAir) {
        this._animateHuman(this.santa, this.walkCycle, false, true);
      } else if (speedMag > 0.4) {
        this.walkCycle += dt * (isSprinting ? 13 : 9);
        this._animateHuman(this.santa, this.walkCycle);
        if (!onIce) {
          soundEngine.playSnowStep(isSprinting);
          if (Math.hypot(this.playerPos.x - this.lastFootprintPos.x, this.playerPos.z - this.lastFootprintPos.z) > 0.78) {
            this._stampFootprint(this.playerPos.x, this.playerPos.z, this.playerYaw);
            this.lastFootprintPos.set(this.playerPos.x, 0, this.playerPos.z);
          }
        }
      } else {
        this._animateHuman(this.santa, 0);
      }
    }

    // Prompts
    if (this.isRidingSleigh) {
      this._emitPrompt({
        type: 'dismount_sleigh',
        label: 'Chanadan tushish [E] / [R]',
        secondary: '[Space] Uchish · [Shift] Tezlik',
      });
      return;
    }

    if (this.playerPos.distanceTo(this.sleighPos) < 4.6) {
      this._emitPrompt({
        type: 'open_sleigh',
        label: 'Aravadan sovg‘a olish [E]',
        secondary: '[R] Bug‘uli chanaga minish va uchish',
      });
      return;
    }

    // Central Christmas tree upgrade prompt (level 1 -> 10)
    if (this.treeLevel < MAX_TREE_LEVEL && Math.hypot(this.playerPos.x, this.playerPos.z) < 8.4) {
      const nextLvl = this.treeLevel + 1;
      const cost = TREE_UPGRADE_COSTS[this.treeLevel] ?? 450;
      this._emitPrompt({
        type: 'upgrade_tree',
        label: `Archani bezatish (${nextLvl}/${MAX_TREE_LEVEL} · ${cost} tanga)`,
        secondary: 'Yangi bezaklar, chiroqlar va salyut!',
      });
      return;
    }

    let closestHouse: HouseRuntime | null = null;
    let minD = 3.2;
    for (let i = 0; i < this.houses.length; i++) {
      const h = this.houses[i];
      const d = Math.hypot(this.playerPos.x - h.ladderBottom.x, this.playerPos.z - h.ladderBottom.z);
      if (d < minD) {
        minD = d;
        closestHouse = h;
      }
    }
    if (closestHouse) {
      const done = this.deliveredHouses.has(closestHouse.id);
      const cfg = HOUSE_MAP[closestHouse.id];
      this._emitPrompt({
        type: 'ladder_up',
        houseId: closestHouse.id,
        label: done
          ? `#${closestHouse.number} uy narvoniga chiqish (Yetkazilgan)`
          : `#${closestHouse.number} uy narvoniga chiqish`,
        secondary: done ? 'Yana ichkarini ko‘rish mumkin' : `Xat: ${GIFT_MAP[cfg.giftType].name} · [B] Inventar`,
      });
    } else {
      this._emitPrompt(null);
    }
  }

  private _updateParticlesAndTracks(dt: number): void {
    // Snow particles (strong sideways drift during storm!)
    const pos = this.snowPositions;
    const isStorm = this.weatherMode === 'storm';
    const isClear = this.weatherMode === 'clear';
    this.snowParticles.visible = !isClear && this.playerMode !== 'interior';
    if (this.snowParticles.visible) {
      const fallSpeed = isStorm ? 8.2 : 2.3;
      const windX = isStorm ? this.windDir.x * 13.5 : 0.65;
      const windZ = isStorm ? this.windDir.y * 13.5 : 0.2;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] += windX * dt;
        pos[i + 1] -= fallSpeed * dt;
        pos[i + 2] += windZ * dt;
        if (pos[i + 1] < 0) pos[i + 1] = 28;
        if (pos[i] > 70) pos[i] = -70;
        if (pos[i] < -70) pos[i] = 70;
        if (pos[i + 2] > 95) pos[i + 2] = -95;
        if (pos[i + 2] < -95) pos[i + 2] = 95;
      }
      this.snowParticles.geometry.attributes.position.needsUpdate = true;
    }

    // Santa cold winter breath vapor outdoors
    if (this.playerMode === 'outdoor' && !this.morningRevealActive) {
      this.breathTimer -= dt;
      if (this.breathTimer <= 0) {
        const isMovingFast = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
        this.breathTimer = isMovingFast ? 1.2 : 2.15;
        const headOffsetY = this.isRidingSleigh ? 1.98 : 1.54;
        _v1.set(
          this.playerPos.x + Math.sin(this.playerYaw) * 0.28,
          this.playerPos.y + headOffsetY,
          this.playerPos.z + Math.cos(this.playerYaw) * 0.28,
        );
        this._spawnSmoke(_v1, true);
      }
    }

    // Wispy expanding & fading smoke / breath puffs
    for (let i = this.smokeBursts.length - 1; i >= 0; i--) {
      const s = this.smokeBursts[i];
      s.life += dt;
      const ratio = s.life / s.maxLife;
      s.sprite.position.addScaledVector(s.vel, dt);
      const sc = s.startScale * (1 + ratio * 2.2);
      s.sprite.scale.set(sc, sc, 1);
      (s.sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, s.maxOpacity * (1 - ratio));
      if (s.life >= s.maxLife) {
        this.outdoorGroup.remove(s.sprite);
        (s.sprite.material as THREE.SpriteMaterial).dispose();
        this.smokeBursts.splice(i, 1);
      }
    }

    // Spark bursts
    for (let i = this.sparkBursts.length - 1; i >= 0; i--) {
      const s = this.sparkBursts[i];
      s.life += dt;
      s.vel.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.scale.setScalar(Math.max(0.01, 1 - s.life / s.maxLife));
      if (s.life >= s.maxLife) {
        this.outdoorGroup.remove(s.mesh);
        this.sparkBursts.splice(i, 1);
      }
    }

    // Snowballs collision
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      sb.life -= dt;
      sb.vel.y -= 10.5 * dt;
      sb.mesh.position.addScaledVector(sb.vel, dt);

      let hit = false;
      for (let j = 0; j < this.snowmenTargets.length; j++) {
        const sm = this.snowmenTargets[j];
        if (sb.mesh.position.distanceTo(sm.position) < 1.2 && sb.mesh.position.y < 2.3) {
          sm.userData.shake = 1.0;
          this._spawnSparks(sb.mesh.position, 0xffffff, 10, 4);
          soundEngine.playSnowballHit();
          this.callbacks.onSnowballHitTarget();
          hit = true;
          break;
        }
      }
      if (hit || sb.life <= 0 || sb.mesh.position.y < 0.05) {
        this.outdoorGroup.remove(sb.mesh);
        this.snowballs.splice(i, 1);
      }
    }

    // Update footprint InstancedMesh
    for (let i = 0; i < this.footprints.length; i++) {
      const fp = this.footprints[i];
      fp.life += dt;
      const scale = fp.life < fp.maxLife ? 1 - (fp.life / fp.maxLife) * 0.35 : 0.0001;
      _dummy.position.set(fp.x, 0.024, fp.z);
      _dummy.rotation.set(0, fp.yaw, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.footprintIM.setMatrixAt(i, _dummy.matrix);
    }
    this.footprintIM.count = this.footprints.length;
    this.footprintIM.instanceMatrix.needsUpdate = true;

    // Update sleigh runner tracks InstancedMesh
    for (let i = 0; i < this.sleighTracks.length; i++) {
      const st = this.sleighTracks[i];
      st.life += dt;
      const scale = st.life < st.maxLife ? 1 - (st.life / st.maxLife) * 0.4 : 0.0001;
      _dummy.position.set(st.x, 0.026, st.z);
      _dummy.rotation.set(0, st.yaw, 0);
      _dummy.scale.set(1, 1, scale);
      _dummy.updateMatrix();
      this.sleighTrackIM.setMatrixAt(i, _dummy.matrix);
    }
    this.sleighTrackIM.count = this.sleighTracks.length;
    this.sleighTrackIM.instanceMatrix.needsUpdate = true;
  }

  private _updateCamera(dt: number): void {
    const isFirst =
      this.viewPerspective === 'first' &&
      this.cameraMode === 'follow' &&
      this.playerMode !== 'climbing_up' &&
      this.playerMode !== 'climbing_down' &&
      this.playerMode !== 'dropping_in';

    this.santa.group.visible = !isFirst;

    const showHeldGift =
      isFirst &&
      this.selectedGiftType !== null &&
      !this.isRidingSleigh &&
      !this.uiBlocked &&
      !(this.playerMode === 'interior' && this.activeHouse && this.deliveredHouses.has(this.activeHouse.id));

    this.fpGiftMesh.visible = showHeldGift;
    if (showHeldGift) {
      this.fpGiftMesh.position.y = -0.36 + Math.sin(this.walkCycle * 1.8) * 0.02;
    }

    if (isFirst) {
      const eyeY = this.playerPos.y + (this.isRidingSleigh ? 1.82 : 1.56);
      this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
      const lookPitch = THREE.MathUtils.clamp(this.camPitch - 0.42, -0.78, 0.78);
      this.camera.lookAt(
        this.playerPos.x - Math.sin(this.camYaw) * Math.cos(lookPitch) * 10,
        eyeY - Math.sin(lookPitch) * 10,
        this.playerPos.z - Math.cos(this.camYaw) * Math.cos(lookPitch) * 10,
      );
      return;
    }

    const focus =
      this.playerMode === 'interior'
        ? this.playerPos
        : this.cameraMode === 'follow'
          ? this.playerPos
          : this.freeTarget;
    const targetY = focus.y + 1.35;
    const dist = this.playerMode === 'interior' ? Math.min(this.camDist, 9.2) : this.camDist;

    _v1.set(
      focus.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
      targetY + Math.sin(this.camPitch) * dist,
      focus.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist,
    );
    const alpha = 1 - Math.exp(-9 * dt);
    this.camera.position.lerp(_v1, alpha);
    this.camera.lookAt(focus.x, targetY, focus.z);
  }

  private _getNearestUndeliveredHouse(): HouseRuntime | null {
    let best: HouseRuntime | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.houses.length; i++) {
      const h = this.houses[i];
      if (this.deliveredHouses.has(h.id)) continue;
      const d = Math.hypot(h.x - this.playerPos.x, h.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    return best;
  }

  private _emitMinimapSnapshot(): void {
    const nearest = this._getNearestUndeliveredHouse();
    let nearestInfo: MinimapSnapshot['nearestHouse'] = null;
    if (nearest) {
      const cfg = HOUSE_MAP[nearest.id];
      const gift = GIFT_MAP[cfg.giftType];
      const dx = nearest.x - this.playerPos.x;
      const dz = nearest.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      // Relative bearing angle compared to camera forward direction (-sin(camYaw), -cos(camYaw))
      const targetAngle = Math.atan2(dx, dz);
      const forwardAngle = Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
      let rel = ((targetAngle - forwardAngle) * 180) / Math.PI;
      while (rel > 180) rel -= 360;
      while (rel < -180) rel += 360;

      nearestInfo = {
        id: nearest.id,
        number: nearest.number,
        distance: Math.round(dist),
        angleDeg: rel,
        giftType: cfg.giftType,
        giftName: gift.name,
        giftHex: gift.hex,
        childName: cfg.childName,
      };
    }

    const snap: MinimapSnapshot = {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      camYaw: this.camYaw,
      sleighX: this.sleighPos.x,
      sleighZ: this.sleighPos.z,
      ridingSleigh: this.isRidingSleigh,
      insideHouse: this.playerMode === 'interior',
      activeHouseId: this.activeHouse?.id || null,
      vehicles: this.traffic.map((t) => ({
        x: t.rig.group.position.x,
        z: t.rig.group.position.z,
        isBus: t.rig.isBus,
        yaw: t.rig.group.rotation.y,
      })),
      houses: this.houses.map((h) => {
        const cfg = HOUSE_MAP[h.id];
        const gift = GIFT_MAP[cfg.giftType];
        return {
          id: h.id,
          number: h.number,
          x: h.x,
          z: h.z,
          delivered: this.deliveredHouses.has(h.id),
          giftHex: gift.hex,
          giftShort: gift.shortName,
        };
      }),
      nearestHouse: nearestInfo,
    };

    this.callbacks.onMinimapSnapshot(snap);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('wheel', this._onWheel);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    this.renderer.domElement.removeEventListener('click', this._onCanvasClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);

    this.registry.disposables.forEach((d) => d.dispose());
    resetSharedMaterialsCache();
    soundEngine.setStormWind(false);

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
