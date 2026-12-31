import * as THREE from 'three';
import { GIFT_MAP, HOUSE_CONFIGS } from '../data/gameData';
import {
  makeClockFaceTexture,
  makeExclamationTexture,
  makeHouseSignTexture,
  makeSoftHaloTexture,
  makeStoneBumpTexture,
  makeStoneTexture,
  makeWindowGlowTexture,
  makeWishPaperTexture,
  makeWoodBumpTexture,
  makeWoodTexture,
  makeBusSignTexture,
} from './textures';

export interface SceneRegistry {
  windowMats: THREE.MeshStandardMaterial[];
  lampMats: THREE.MeshStandardMaterial[];
  twinkleMats: Array<{ mat: THREE.MeshStandardMaterial; phase: number }>;
  chimneys: Array<{ x: number; y: number; z: number }>;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
  haloMat: THREE.SpriteMaterial;
  lampGroundMat: THREE.MeshBasicMaterial;
  lampGroundGeo: THREE.CircleGeometry;
  exclamationTex: THREE.CanvasTexture;
}

export interface SharedMaterials {
  snow: THREE.MeshStandardMaterial;
  snowSoft: THREE.MeshStandardMaterial;
  pineDark: THREE.MeshStandardMaterial;
  pineMid: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  ice: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redVelvet: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  blueWall: THREE.MeshStandardMaterial;
  wallRed: THREE.MeshStandardMaterial;
  wallBrown: THREE.MeshStandardMaterial;
  wallSlate: THREE.MeshStandardMaterial;
  windowShared: THREE.MeshStandardMaterial;
  lampShared: THREE.MeshStandardMaterial;
  icicle: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  headlightLens: THREE.MeshStandardMaterial;
  taillightLens: THREE.MeshStandardMaterial;
  headlightCone: THREE.MeshBasicMaterial;
  bulbPool: THREE.MeshStandardMaterial[];
  skinLight: THREE.MeshStandardMaterial;
  skinMedium: THREE.MeshStandardMaterial;
  beardWhite: THREE.MeshStandardMaterial;
}

export function createSceneRegistry(aniso = 4): SceneRegistry {
  const haloTex = makeSoftHaloTexture('#fff3b0');
  const exclTex = makeExclamationTexture();
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: 0xffdf8e,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampGroundMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    color: 0xffd27a,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampGroundGeo = new THREE.CircleGeometry(3.6, 16);

  const windowTex = makeWindowGlowTexture(aniso);
  const bulbCols = [0x4cc9f0, 0xffd166, 0xe63946, 0x38d9a9];
  const windowShared = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: windowTex,
    emissive: 0xffb347,
    emissiveMap: windowTex,
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });
  const lampShared = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xffdf8e,
    emissiveIntensity: 1.45,
    roughness: 0.15,
  });

  const twinkleMats = bulbCols.map((col, i) => ({
    mat: new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    }),
    phase: i * 1.15,
  }));

  void aniso;
  return {
    windowMats: [windowShared],
    lampMats: [lampShared],
    twinkleMats,
    chimneys: [],
    disposables: [
      haloTex,
      exclTex,
      windowTex,
      haloMat,
      lampGroundMat,
      lampGroundGeo,
      windowShared,
      lampShared,
      ...twinkleMats.map((t) => t.mat),
    ],
    haloMat,
    lampGroundMat,
    lampGroundGeo,
    exclamationTex: exclTex,
  };
}

let cachedMats: SharedMaterials | null = null;

export function getSharedMaterials(registry: SceneRegistry, aniso = 4): SharedMaterials {
  if (cachedMats) return cachedMats;

  const woodTexWarm = makeWoodTexture('#8b5a34', 2, 2, aniso);
  const woodTexDark = makeWoodTexture('#4e301b', 2, 2, aniso);
  const woodBump = makeWoodBumpTexture(2, 2, aniso);
  const stoneTex = makeStoneTexture(2, 2, aniso);
  const stoneBump = makeStoneBumpTexture(2, 2, aniso);

  const mats: SharedMaterials = {
    snow: new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8 }),
    snowSoft: new THREE.MeshStandardMaterial({ color: 0xe2ecf8, roughness: 0.84 }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x184f31, roughness: 0.8 }),
    pineMid: new THREE.MeshStandardMaterial({ color: 0x226840, roughness: 0.8 }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x6b4428,
      map: woodTexDark,
      bumpMap: woodBump,
      bumpScale: 0.04,
      roughness: 0.86,
    }),
    woodWarm: new THREE.MeshStandardMaterial({
      color: 0xa47148,
      map: woodTexWarm,
      bumpMap: woodBump,
      bumpScale: 0.038,
      roughness: 0.8,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0xa3aec0,
      map: stoneTex,
      bumpMap: stoneBump,
      bumpScale: 0.065,
      roughness: 0.88,
    }),
    ice: new THREE.MeshPhysicalMaterial({
      color: 0x9cd3ed,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.4,
      transparent: true,
      opacity: 0.88,
    }),
    iron: new THREE.MeshStandardMaterial({ color: 0x232638, roughness: 0.36, metalness: 0.72 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.14, metalness: 0.94 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.86, metalness: 0.06 }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.82,
    }),
    red: new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.58 }),
    redVelvet: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78, metalness: 0.05 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xfaf0e6, roughness: 0.82 }),
    blueWall: new THREE.MeshStandardMaterial({ color: 0x457b9d, roughness: 0.8 }),
    wallRed: new THREE.MeshStandardMaterial({
      color: 0x7e2222,
      map: woodTexWarm,
      bumpMap: woodBump,
      bumpScale: 0.036,
      roughness: 0.82,
    }),
    wallBrown: new THREE.MeshStandardMaterial({
      color: 0x6f3122,
      map: woodTexWarm,
      bumpMap: woodBump,
      bumpScale: 0.036,
      roughness: 0.82,
    }),
    wallSlate: new THREE.MeshStandardMaterial({
      color: 0x3d5168,
      map: woodTexWarm,
      bumpMap: woodBump,
      bumpScale: 0.036,
      roughness: 0.82,
    }),
    windowShared: registry.windowMats[0],
    lampShared: registry.lampMats[0],
    icicle: new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.86,
    }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: 0x111a2b,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.86,
    }),
    headlightLens: new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe49e,
      emissiveIntensity: 2.0,
      roughness: 0.1,
    }),
    taillightLens: new THREE.MeshStandardMaterial({
      color: 0xff2a2a,
      emissive: 0xdc2626,
      emissiveIntensity: 1.7,
      roughness: 0.15,
    }),
    headlightCone: new THREE.MeshBasicMaterial({
      color: 0xfff2bd,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    bulbPool: registry.twinkleMats.map((t) => t.mat),
    skinLight: new THREE.MeshStandardMaterial({ color: 0xf4c7a9, roughness: 0.72 }),
    skinMedium: new THREE.MeshStandardMaterial({ color: 0xe3ad86, roughness: 0.74 }),
    beardWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 }),
  };

  registry.disposables.push(woodTexWarm, woodTexDark, woodBump, stoneTex, stoneBump, ...Object.values(mats));
  cachedMats = mats;
  return mats;
}

export function resetSharedMaterialsCache(): void {
  cachedMats = null;
}

// =========================================================
// REALISTIC COMPOSITE SANTA PLAYER (14+ parts)
// =========================================================
export interface ArticulatedHuman {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  alertSprite?: THREE.Sprite;
}

export function createSantaPlayer(mats: SharedMaterials): ArticulatedHuman {
  const group = new THREE.Group();
  const bootMat = mats.rubber;
  const furMat = mats.beardWhite;
  const coatMat = mats.redVelvet;
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.32, metalness: 0.12 });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.72, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.48, 8), coatMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8), furMat);
    cuff.position.y = -0.45;
    leg.add(cuff);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.24), bootMat);
    boot.position.set(0, -0.58, 0.02);
    boot.castShadow = true;
    leg.add(boot);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), bootMat);
    toe.scale.set(1, 0.75, 1.25);
    toe.position.set(0, -0.63, 0.14);
    leg.add(toe);
    return leg;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  group.add(leftLeg, rightLeg);

  // Coat skirt + torso (beveled realistic silhouette)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.36, 12), coatMat);
  skirt.position.y = 0.74;
  skirt.castShadow = true;
  group.add(skirt);

  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.055, 8, 16), furMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.56;
  group.add(skirtTrim);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.62, 12), coatMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  // Belly volume
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), coatMat);
  belly.scale.set(1.02, 0.92, 0.98);
  belly.position.set(0, 1.0, 0.09);
  group.add(belly);

  // Vertical fur lapel stripe & brass buttons
  const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.08), furMat);
  lapel.position.set(0, 1.12, 0.3);
  group.add(lapel);

  // Leather belt & metallic brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 14), beltMat);
  belt.position.set(0, 0.96, 0.02);
  group.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.06), mats.gold);
  buckle.position.set(0, 0.96, 0.37);
  group.add(buckle);

  // Shoulder mantle fur collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 16), furMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.44;
  group.add(collar);

  // Articulated arms with mittens
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 1.38, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), coatMat);
    arm.add(shoulder);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.44, 8), coatMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 8), furMat);
    cuff.position.y = -0.44;
    arm.add(cuff);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 8), bootMat);
    mitten.position.y = -0.53;
    arm.add(mitten);
    arm.rotation.z = side * -0.18;
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  // Burlap gift sack strapped on back
  const sackMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.94 });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), sackMat);
  sack.scale.set(0.95, 1.25, 0.85);
  sack.position.set(0, 1.18, -0.36);
  sack.castShadow = true;
  group.add(sack);
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 10), mats.gold);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(0, 1.47, -0.34);
  group.add(sackTie);
  const giftPeek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), mats.gold);
  giftPeek.position.set(0.06, 1.54, -0.34);
  giftPeek.rotation.set(0.3, 0.4, 0.2);
  group.add(giftPeek);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), mats.skinLight);
  skull.castShadow = true;
  head.add(skull);

  // Rosy cheeks & nose
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf08080, roughness: 0.78 });
  [-0.1, 0.1].forEach((cx) => {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), cheekMat);
    ch.position.set(cx, -0.02, 0.18);
    head.add(ch);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), cheekMat);
  nose.position.set(0, 0.0, 0.22);
  head.add(nose);

  // Eyes & round brass glasses
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(ex, 0.05, 0.195);
    head.add(eye);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12), mats.gold);
    rim.position.set(ex, 0.05, 0.205);
    head.add(rim);
  });
  const browBridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.01), mats.gold);
  browBridge.position.set(0, 0.055, 0.21);
  head.add(browBridge);

  // Lush layered beard + mustache
  const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 10), furMat);
  beardMain.rotation.x = Math.PI - 0.16;
  beardMain.position.set(0, -0.15, 0.13);
  head.add(beardMain);
  [-0.12, 0.12].forEach((mx) => {
    const must = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), furMat);
    must.scale.set(1.25, 0.65, 0.8);
    must.position.set(mx * 0.65, -0.055, 0.2);
    head.add(must);
  });

  // Velvet Santa hat with drooping tip & fluffy pom
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.052, 8, 16), furMat);
  hatBand.rotation.x = Math.PI / 2 - 0.1;
  hatBand.position.set(0, 0.14, -0.01);
  head.add(hatBand);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.205, 0.44, 10), coatMat);
  hatCone.position.set(0, 0.32, -0.08);
  hatCone.rotation.x = -0.35;
  hatCone.castShadow = true;
  head.add(hatCone);
  const hatTail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 8), coatMat);
  hatTail.position.set(0.08, 0.4, -0.22);
  hatTail.rotation.set(-1.3, 0, -0.4);
  head.add(hatTail);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), furMat);
  pom.position.set(0.14, 0.36, -0.31);
  head.add(pom);

  group.add(head);

  return { group, leftLeg, rightLeg, leftArm, rightArm, head };
}

// =========================================================
// REALISTIC COMPOSITE VILLAGER (10+ parts)
// =========================================================
export function createVillagerMesh(
  mats: SharedMaterials,
  registry: SceneRegistry,
  coatHex: number,
  hatHex: number,
  scarfHex: number,
  skinMat: THREE.MeshStandardMaterial,
  showAlert = false,
): ArticulatedHuman {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.76 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.86 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfHex, roughness: 0.88 });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.72, 0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.56, 8), pantsMat);
    p.position.y = -0.28;
    p.castShadow = true;
    leg.add(p);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.22), mats.rubber);
    boot.position.set(0, -0.64, 0.03);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  group.add(leftLeg, rightLeg);

  // Winter parka torso
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.72, 10), coatMat);
  coat.position.y = 1.08;
  coat.castShadow = true;
  group.add(coat);

  // Scarf wrap + dangling tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 7, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.41;
  group.add(scarf);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.05), scarfMat);
  tail.position.set(0.11, 1.24, 0.21);
  tail.rotation.z = -0.15;
  group.add(tail);

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.26, 1.36, 0);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.5, 8), coatMat);
    sl.position.y = -0.24;
    sl.castShadow = true;
    arm.add(sl);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 7), scarfMat);
    mitt.position.y = -0.5;
    arm.add(mitt);
    arm.rotation.z = side * -0.15;
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.61, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), skinMat);
  nose.position.set(0, -0.01, 0.19);
  head.add(nose);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [-0.065, 0.065].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 5, 5), eyeMat);
    eye.position.set(ex, 0.04, 0.17);
    head.add(eye);
  });

  // Knitted winter beanie + pom
  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatMat,
  );
  beanie.position.y = 0.04;
  head.add(beanie);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.032, 6, 14), hatMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  head.add(rim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.beardWhite);
  pom.position.y = 0.24;
  head.add(pom);

  group.add(head);

  let alertSprite: THREE.Sprite | undefined;
  if (showAlert) {
    const sm = new THREE.SpriteMaterial({ map: registry.exclamationTex, transparent: true });
    alertSprite = new THREE.Sprite(sm);
    alertSprite.position.set(0, 2.38, 0);
    alertSprite.scale.set(0.5, 0.72, 1);
    alertSprite.visible = false;
    group.add(alertSprite);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, head, alertSprite };
}

// =========================================================
// REALISTIC COMPOSITE CAR (14+ parts, clearcoat paint, rotating wheels, headlight beams)
// =========================================================
export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  isBus: boolean;
}

export function createCar(mats: SharedMaterials, bodyHex: number, withRoofTree = false): VehicleRig {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.26,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });

  // Lower chassis body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 3.85), paintMat);
  chassis.position.set(0, 0.62, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Hood slope & trunk accent
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.05), paintMat);
  hood.position.set(0, 0.94, 1.25);
  hood.rotation.x = 0.08;
  group.add(hood);

  // Cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 1.92), paintMat);
  cabin.position.set(0, 1.22, -0.18);
  cabin.castShadow = true;
  group.add(cabin);

  // Snow dusting on roof
  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.72), mats.snow);
  roofSnow.position.set(0, 1.56, -0.18);
  group.add(roofSnow);

  // Tinted windshield, rear glass, side windows
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.5, 0.08), mats.glassDark);
  frontGlass.position.set(0, 1.2, 0.78);
  frontGlass.rotation.x = -0.32;
  group.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.08), mats.glassDark);
  rearGlass.position.set(0, 1.2, -1.14);
  rearGlass.rotation.x = 0.28;
  group.add(rearGlass);

  [-0.79, 0.79].forEach((sx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.58), mats.glassDark);
    win.position.set(sx, 1.21, -0.18);
    group.add(win);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), paintMat);
    mirror.position.set(sx * 1.18, 1.04, 0.65);
    group.add(mirror);
  });

  // Bumpers & front chrome grille
  [1.96, -1.96].forEach((bz) => {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.2, 0.22), mats.rubber);
    bumper.position.set(0, 0.42, bz);
    group.add(bumper);
  });
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.08), mats.chrome);
  grille.position.set(0, 0.62, 1.94);
  group.add(grille);

  // Headlights + soft volumetric light cones + road bounce pool + taillights
  const carPoolGeo = new THREE.CircleGeometry(2.3, 14);
  const carPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b5,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const roadBounce = new THREE.Mesh(carPoolGeo, carPoolMat);
  roadBounce.rotation.x = -Math.PI / 2;
  roadBounce.scale.set(0.85, 1.85, 1);
  roadBounce.position.set(0, 0.11, 5.1);
  group.add(roadBounce);

  [-0.62, 0.62].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), mats.headlightLens);
    hl.position.set(lx, 0.68, 1.95);
    group.add(hl);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 12, 1, true), mats.headlightCone);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(lx, 0.46, 4.5);
    group.add(cone);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), mats.taillightLens);
    tl.position.set(lx, 0.68, -1.95);
    group.add(tl);
  });

  // 4 rotating wheels with alloy hubs
  const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
  rimGeo.rotateZ(Math.PI / 2);

  [
    [-0.9, 1.18],
    [0.9, 1.18],
    [-0.9, -1.18],
    [0.9, -1.18],
  ].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.34, wz);
    const tire = new THREE.Mesh(tireGeo, mats.rubber);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, mats.chrome);
    wg.add(tire, rim);
    group.add(wg);
    wheels.push(wg);
  });

  // Optional festive roof pine tree strapped on top
  if (withRoofTree) {
    const rackTree = new THREE.Group();
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 7), mats.pineDark);
    t1.rotation.x = -Math.PI / 2;
    t1.position.set(0, 0, 0);
    rackTree.add(t1);
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.12), mats.gold);
    rackTree.add(rope);
    rackTree.position.set(0, 1.72, -0.18);
    group.add(rackTree);
  }

  return { group, wheels, isBus: false };
}

// =========================================================
// REALISTIC WINTER EXPRESS CITY BUS (red & cream festive bus)
// =========================================================
export function createBus(mats: SharedMaterials, aniso = 4): VehicleRig {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const bodyRed = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    roughness: 0.32,
    metalness: 0.38,
    clearcoat: 0.85,
  });
  const bodyCream = new THREE.MeshStandardMaterial({
    color: 0xf8f1e4,
    roughness: 0.42,
    metalness: 0.12,
  });
  const interiorGlow = new THREE.MeshStandardMaterial({
    color: 0xffe8a3,
    emissive: 0xffb703,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });

  // Main lower red body + upper cream body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.15, 7.6), bodyRed);
  lower.position.set(0, 0.98, 0);
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 1.32, 7.52), bodyCream);
  upper.position.set(0, 2.2, 0);
  upper.castShadow = true;
  group.add(upper);

  // Decorative gold beltline stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.14, 7.64), mats.gold);
  stripe.position.set(0, 1.56, 0);
  group.add(stripe);

  // Roof snow + AC unit + amber marker lights
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.12, 7.2), mats.snow);
  roofCap.position.set(0, 2.91, 0);
  group.add(roofCap);

  const acBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 1.8), bodyCream);
  acBox.position.set(0, 3.04, -0.6);
  group.add(acBox);

  [-0.95, 0, 0.95].forEach((mx) => {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), mats.headlightLens);
    marker.position.set(mx, 2.86, 3.78);
    group.add(marker);
  });

  // Illuminated destination sign "QISHLOQ EKSPRESS"
  const signTex = makeBusSignTexture('QISHLOQ EKSPRESS', aniso);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const destBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.36), signMat);
  destBoard.position.set(0, 2.58, 3.78);
  group.add(destBoard);

  // Panoramic front windshield
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.04, 0.08), mats.glassDark);
  frontGlass.position.set(0, 1.9, 3.77);
  group.add(frontGlass);

  // Warm glowing side passenger windows (both sides)
  [-1.19, 1.19].forEach((sx) => {
    for (let i = 0; i < 4; i++) {
      const wz = -2.4 + i * 1.56;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 1.24), interiorGlow);
      win.position.set(sx, 2.08, wz);
      group.add(win);
    }
    // Side mirror arms
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), mats.iron);
    arm.position.set(sx * 1.12, 2.1, 3.55);
    group.add(arm);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.14), mats.rubber);
    mirror.position.set(sx * 1.24, 1.98, 3.6);
    group.add(mirror);
  });

  // Rear glass
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.88, 0.08), mats.glassDark);
  rearGlass.position.set(0, 2.08, -3.77);
  group.add(rearGlass);

  // Heavy bumpers
  [3.84, -3.84].forEach((bz) => {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.28, 0.24), mats.rubber);
    bumper.position.set(0, 0.56, bz);
    group.add(bumper);
  });

  // Headlights + long volumetric beams + road bounce pool + taillights
  const busBounce = new THREE.Mesh(
    new THREE.CircleGeometry(2.9, 14),
    new THREE.MeshBasicMaterial({
      color: 0xfff0b5,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  busBounce.rotation.x = -Math.PI / 2;
  busBounce.scale.set(0.92, 2.0, 1);
  busBounce.position.set(0, 0.12, 8.2);
  group.add(busBounce);

  [-0.86, 0.86].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), mats.headlightLens);
    hl.position.set(lx, 0.92, 3.82);
    group.add(hl);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 6.4, 12, 1, true), mats.headlightCone);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(lx, 0.62, 7.0);
    group.add(cone);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), mats.taillightLens);
    tl.position.set(lx, 0.96, -3.82);
    group.add(tl);
  });

  // 6 heavy bus wheels
  const tireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.34, 10);
  rimGeo.rotateZ(Math.PI / 2);

  [
    [-1.16, 2.35],
    [1.16, 2.35],
    [-1.16, -1.65],
    [1.16, -1.65],
    [-1.16, -2.75],
    [1.16, -2.75],
  ].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.46, wz);
    const tire = new THREE.Mesh(tireGeo, mats.rubber);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, mats.chrome);
    wg.add(tire, rim);
    group.add(wg);
    wheels.push(wg);
  });

  return { group, wheels, isBus: true };
}

export function createBusStop(mats: SharedMaterials, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  [-1.7, 1.7].forEach((px) => {
    [-0.7, 0.7].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), mats.iron);
      post.position.set(px, 1.25, pz);
      post.castShadow = true;
      group.add(post);
    });
  });
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 0.08), mats.glassDark);
  backPanel.position.set(0, 1.25, -0.7);
  group.add(backPanel);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 2.0), mats.red);
  roof.position.set(0, 2.58, 0);
  roof.castShadow = true;
  group.add(roof);
  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.09, 2.05), mats.snow);
  roofSnow.position.set(0, 2.7, 0);
  group.add(roofSnow);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.55), mats.woodWarm);
  bench.position.set(0, 0.52, -0.35);
  group.add(bench);
  const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), mats.iron);
  signPole.position.set(2.3, 1.4, 0.65);
  group.add(signPole);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), mats.gold);
  signBoard.position.set(2.3, 2.6, 0.65);
  group.add(signBoard);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mats.lampShared);
  lantern.position.set(0, 2.42, 0.2);
  group.add(lantern);
  const halo = new THREE.Sprite(registry.haloMat);
  halo.position.set(0, 2.42, 0.2);
  halo.scale.set(1.3, 1.3, 1);
  group.add(halo);
  return group;
}

// =========================================================
// REALISTIC REINDEER SLEIGH (with animated reindeer legs!)
// =========================================================
export interface SleighRig {
  group: THREE.Group;
  deerLegs: THREE.Object3D[];
  cargoGifts: THREE.Object3D[];
}

export function createSantaSleigh(mats: SharedMaterials, registry: SceneRegistry): SleighRig {
  const group = new THREE.Group();
  const deerLegs: THREE.Object3D[] = [];
  const cargoGifts: THREE.Object3D[] = [];

  // Larger golden runners for big cargo sleigh
  [-1.16, 1.16].forEach((rx) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 4.65), mats.gold);
    runner.position.set(rx, 0.13, 0.05);
    runner.castShadow = true;
    group.add(runner);

    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 14, Math.PI), mats.gold);
    curl.rotation.y = Math.PI / 2;
    curl.position.set(rx, 0.44, 2.34);
    group.add(curl);

    const rearCurl = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 6, 10, Math.PI), mats.gold);
    rearCurl.rotation.y = -Math.PI / 2;
    rearCurl.position.set(rx, 0.3, -2.26);
    group.add(rearCurl);

    [-1.45, 0.0, 1.45].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), mats.gold);
      strut.position.set(rx, 0.35, sz);
      group.add(strut);
    });
  });

  // Wide carriage floor & hollow walled cargo bed
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.22, 3.85), mats.woodDark);
  floor.position.set(0, 0.62, -0.05);
  floor.castShadow = true;
  floor.receiveShadow = true;
  group.add(floor);

  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.72, 0.22), mats.redVelvet);
  frontNose.position.set(0, 1.02, 1.78);
  frontNose.rotation.x = 0.22;
  frontNose.castShadow = true;
  group.add(frontNose);

  // Driver seat bench in the front ahead of the cargo stack
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.24, 0.68), mats.woodDark);
  seat.position.set(0, 0.96, 1.08);
  seat.castShadow = true;
  group.add(seat);
  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 0.62), mats.redVelvet);
  seatCushion.position.set(0, 1.11, 1.08);
  group.add(seatCushion);

  // Side walls framing the cargo hold
  [-1.13, 1.13].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 3.82), mats.redVelvet);
    sideWall.position.set(sx, 1.05, -0.05);
    sideWall.castShadow = true;
    group.add(sideWall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 3.9), mats.gold);
    rail.position.set(sx, 1.44, -0.05);
    group.add(rail);
  });

  // Tall curved rear backrest
  const backRest = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.18, 0.22), mats.redVelvet);
  backRest.position.set(0, 1.32, -1.94);
  backRest.rotation.x = -0.16;
  backRest.castShadow = true;
  group.add(backRest);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.12, 0.26), mats.gold);
  backTrim.position.set(0, 1.9, -2.02);
  group.add(backTrim);

  // Lower golden skirt trim
  const bottomTrim = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.11, 3.92), mats.gold);
  bottomTrim.position.set(0, 0.68, -0.05);
  group.add(bottomTrim);

  // Divider bar between Santa's bench and gift cargo hold
  const divider = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.45, 0.1), mats.woodDark);
  divider.position.set(0, 0.94, 0.68);
  group.add(divider);

  // ALL 22 house gifts neatly stacked INSIDE the sleigh cargo bay!
  // Bottom layer: 4 rows x 3 columns = 12 gifts (indices 0..11)
  // Upper layer: 3 rows x 3 columns + 1 top crown gift = 10 gifts (indices 12..21)
  HOUSE_CONFIGS.forEach((cfg, idx) => {
    const giftMeta = GIFT_MAP[cfg.giftType];
    const g = createGiftBox(mats, giftMeta.color, false);
    if (idx < 12) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const gx = (col - 1) * 0.64;
      const gz = -1.42 + row * 0.56;
      const sc = 0.66 + (idx % 2) * 0.08;
      g.scale.setScalar(sc);
      g.position.set(gx, 0.74, gz);
      g.rotation.y = ((idx * 37) % 10 - 5) * 0.06;
    } else if (idx < 21) {
      const u = idx - 12;
      const col = u % 3;
      const row = Math.floor(u / 3);
      const gx = (col - 1) * 0.61 + (row % 2 === 1 ? 0.05 : -0.04);
      const gz = -1.24 + row * 0.58;
      const sc = 0.62 + (u % 2) * 0.06;
      g.scale.setScalar(sc);
      g.position.set(gx, 1.24, gz);
      g.rotation.y = ((idx * 53) % 12 - 6) * 0.08;
    } else {
      // 22nd crown gift right on top center
      g.scale.setScalar(0.68);
      g.position.set(0, 1.66, -0.68);
      g.rotation.y = 0.25;
    }
    g.userData.giftType = cfg.giftType;
    g.userData.houseId = cfg.id;
    group.add(g);
    cargoGifts.push(g);
  });

  // Glowing front & rear-side sleigh lanterns
  [
    [0, 1.56, 1.9],
    [-1.16, 1.66, -1.86],
    [1.16, 1.66, -1.86],
  ].forEach(([lx, ly, lz], i) => {
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(i === 0 ? 0.16 : 0.12, 8, 8),
      mats.lampShared,
    );
    lantern.position.set(lx, ly, lz);
    group.add(lantern);
    const halo = new THREE.Sprite(registry.haloMat);
    halo.position.set(lx, ly, lz);
    halo.scale.set(i === 0 ? 1.55 : 1.05, i === 0 ? 1.55 : 1.05, 1);
    group.add(halo);
  });

  // Subtle warm fairy light string along top rail
  for (let i = 0; i < 6; i++) {
    const lz = -1.5 + i * 0.6;
    [-1.22, 1.22].forEach((lx) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.lampShared);
      bulb.position.set(lx, 1.46, lz);
      group.add(bulb);
    });
  }

  // Regal 3-reindeer hitch (2 wheelers + 1 glowing-nose lead Rudolph)
  const deerMat = new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.84 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.78 });
  const rudolfNose = new THREE.MeshStandardMaterial({
    color: 0xff2a2a,
    emissive: 0xff0000,
    emissiveIntensity: 1.8,
  });

  const hitchLayout: Array<{ dx: number; dz: number; isRudolph: boolean; scale: number }> = [
    { dx: -0.82, dz: 3.55, isRudolph: false, scale: 1.06 },
    { dx: 0.82, dz: 3.55, isRudolph: false, scale: 1.06 },
    { dx: 0, dz: 5.05, isRudolph: true, scale: 1.12 },
  ];

  hitchLayout.forEach(({ dx, dz, isRudolph, scale }) => {
    const deer = new THREE.Group();
    const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.7, 6, 10), deerMat);
    dBody.rotation.x = Math.PI / 2;
    dBody.position.y = 0.76;
    dBody.castShadow = true;
    deer.add(dBody);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 8), deerMat);
    neck.position.set(0, 1.08, 0.42);
    neck.rotation.x = 0.36;
    deer.add(neck);

    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.25, 0.44), deerMat);
    dHead.position.set(0, 1.29, 0.6);
    deer.add(dHead);

    [-0.1, 0.1].forEach((ax) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), deerMat);
      ear.position.set(ax * 1.4, 1.42, 0.48);
      ear.rotation.z = ax * -4.2;
      deer.add(ear);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.48, 5), antlerMat);
      ant.position.set(ax, 1.56, 0.46);
      ant.rotation.z = ax * -2.2;
      deer.add(ant);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 5), antlerMat);
      tine.position.set(ax * 1.6, 1.62, 0.54);
      tine.rotation.x = 0.6;
      deer.add(tine);
    });

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(isRudolph ? 0.075 : 0.06, 8, 8),
      isRudolph ? rudolfNose : mats.rubber,
    );
    nose.position.set(0, 1.28, 0.83);
    deer.add(nose);

    if (isRudolph) {
      const nHalo = new THREE.Sprite(registry.haloMat);
      nHalo.position.set(0, 1.28, 0.86);
      nHalo.scale.set(0.65, 0.65, 1);
      deer.add(nHalo);
    }

    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 6, 12), mats.red);
    harness.position.set(0, 0.82, 0.32);
    deer.add(harness);

    [
      [-0.14, 0.36],
      [0.14, 0.36],
      [-0.14, -0.36],
      [0.14, -0.36],
    ].forEach(([lx, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.64, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.56, 6), deerMat);
      leg.position.y = -0.28;
      legPivot.add(leg);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 6), mats.rubber);
      hoof.position.y = -0.58;
      legPivot.add(hoof);
      deer.add(legPivot);
      deerLegs.push(legPivot);
    });

    const reinLen = isRudolph ? 3.1 : 1.95;
    const rein = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, reinLen), mats.gold);
    rein.position.set(0, 0.9, -reinLen / 2 - 0.12);
    deer.add(rein);

    deer.position.set(dx, 0, dz);
    deer.scale.setScalar(scale);
    group.add(deer);
  });

  return { group, deerLegs, cargoGifts };
}

// =========================================================
// PRESERVED COTTAGE (with numbered sign 1..22 & shared materials!)
// =========================================================
export function createCottage(
  mats: SharedMaterials,
  registry: SceneRegistry,
  variant: number,
  houseNumber: number,
  worldPos: { x: number; z: number },
  aniso = 4,
): THREE.Group {
  const group = new THREE.Group();
  const wallMats = [mats.wallRed, mats.wallBrown, mats.wallSlate];
  const wallMat = wallMats[variant % wallMats.length];

  const width = 3.4;
  const depth = 3.0;
  const wallH = 2.2;

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.35, depth + 0.25), mats.stone);
  foundation.position.y = 0.175;
  foundation.receiveShadow = true;
  group.add(foundation);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, depth), wallMat);
  walls.position.y = 0.35 + wallH / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Corner cream pillars
  [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [-width / 2, depth / 2],
    [width / 2, depth / 2],
  ].forEach(([cx, cz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, wallH + 0.1, 8), mats.cream);
    pillar.position.set(cx, 0.35 + wallH / 2, cz);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Pitched roof
  const roofGeo = new THREE.CylinderGeometry(2.12, 2.12, width + 0.65, 3);
  roofGeo.rotateY(Math.PI / 6);
  roofGeo.rotateZ(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, variant === 2 ? mats.woodDark : mats.red);
  roof.position.y = 0.35 + wallH + 0.58;
  roof.scale.set(1, 0.62, 1);
  roof.castShadow = true;
  group.add(roof);

  // Thin snow layer on roof
  const snowFront = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.07, 1.25), mats.snow);
  snowFront.position.set(0, 3.72, 0.68);
  snowFront.rotation.x = 0.821;
  snowFront.receiveShadow = true;
  group.add(snowFront);

  const snowBack = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, 0.07, 1.25), mats.snow);
  snowBack.position.set(-0.52, 3.72, -0.68);
  snowBack.rotation.x = -0.821;
  snowBack.receiveShadow = true;
  group.add(snowBack);

  // Eave icicles & SHARED twinkling bulbs (huge optimization!)
  const eaveZ = 1.82;
  const eaveY = 2.48;
  const bulbGeo = new THREE.SphereGeometry(0.1, 6, 6);
  const icicleGeo = new THREE.ConeGeometry(0.05, 0.42, 4);

  [eaveZ, -eaveZ].forEach((ez, sideIdx) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.08, 0.09), mats.cream);
    trim.position.set(0, eaveY, ez);
    group.add(trim);

    for (let i = 0; i < 8; i++) {
      const bx = -width / 2 - 0.1 + (i / 7) * (width + 0.2);
      const bMat = mats.bulbPool[(i + sideIdx * 3) % mats.bulbPool.length];
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.set(bx, eaveY + 0.11, ez + (ez > 0 ? 0.05 : -0.05));
      group.add(bulb);

      if (ez > 0 && i % 2 === 0) {
        const icicle = new THREE.Mesh(icicleGeo, mats.icicle);
        icicle.rotation.x = Math.PI;
        icicle.scale.y = 0.8 + (i % 3) * 0.25;
        icicle.position.set(bx, eaveY - 0.22, ez + 0.03);
        group.add(icicle);
      }
    }
  });

  // Tall visible stone chimney
  const chimneyX = width * 0.28;
  const chimneyZ = -0.45;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.05, 0.82), mats.stone);
  chimney.position.set(chimneyX, 4.2, chimneyZ);
  chimney.castShadow = true;
  group.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.98), mats.stone);
  chimneyCap.position.set(chimneyX, 5.2, chimneyZ);
  chimneyCap.castShadow = true;
  group.add(chimneyCap);

  const flue = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.08, 0.56),
    new THREE.MeshBasicMaterial({ color: 0x0b0f17 }),
  );
  flue.position.set(chimneyX, 5.29, chimneyZ);
  group.add(flue);

  // Floating status marker above chimney (per-house emissive material so it flips gold -> green!)
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffb703,
    emissiveIntensity: 0.9,
  });
  const chimneyMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), markerMat);
  chimneyMarker.position.set(chimneyX, 5.95, chimneyZ);
  group.add(chimneyMarker);

  // Wooden Ladder
  const ladderGroup = new THREE.Group();
  const ladderLen = 3.15;
  const railGeo = new THREE.BoxGeometry(0.08, ladderLen, 0.08);
  [-0.26, 0.26].forEach((rz) => {
    const rail = new THREE.Mesh(railGeo, mats.woodWarm);
    rail.position.set(0, ladderLen / 2, rz);
    rail.castShadow = true;
    ladderGroup.add(rail);
  });
  for (let r = 0; r < 8; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.56), mats.woodDark);
    rung.position.set(0, 0.3 + r * 0.37, 0);
    ladderGroup.add(rung);
  }
  ladderGroup.position.set(width / 2 + 0.72, 0, chimneyZ);
  ladderGroup.rotation.z = 0.24;
  group.add(ladderGroup);

  registry.chimneys.push({ x: worldPos.x + chimneyX, y: 5.34, z: worldPos.z + chimneyZ });

  // Door + porch steps + porch lantern + wreath + candy canes + barrel
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.32, 0.12), mats.woodDark);
  door.position.set(-0.22, 0.35 + 0.66, depth / 2 + 0.04);
  group.add(door);
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.16), mats.cream);
  doorLintel.position.set(-0.22, 0.35 + 1.36, depth / 2 + 0.05);
  group.add(doorLintel);
  const doorknob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mats.gold);
  doorknob.position.set(0.05, 0.95, depth / 2 + 0.12);
  group.add(doorknob);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), mats.pineDark);
  wreath.position.set(-0.22, 1.24, depth / 2 + 0.12);
  group.add(wreath);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.48), mats.stone);
  step1.position.set(-0.22, 0.08, depth / 2 + 0.26);
  step1.receiveShadow = true;
  group.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.28), mats.woodWarm);
  step2.position.set(-0.22, 0.25, depth / 2 + 0.16);
  group.add(step2);

  const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), mats.windowShared);
  porchLantern.position.set(0.32, 1.55, depth / 2 + 0.14);
  group.add(porchLantern);

  [-0.85, 0.45].forEach((ccx) => {
    const cc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), mats.cream);
    cc.position.set(ccx, 0.44, depth / 2 + 0.34);
    group.add(cc);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.18, 6), mats.red);
    band.position.set(ccx, 0.62, depth / 2 + 0.34);
    group.add(band);
  });

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.68, 8), mats.woodDark);
  barrel.position.set(0.95, 0.34, depth / 2 + 0.46);
  barrel.castShadow = true;
  group.add(barrel);

  // Numbered wooden house sign (1..22)
  const signGroup = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.11), mats.woodDark);
  post.position.y = 0.575;
  post.castShadow = true;
  signGroup.add(post);

  const stex = makeHouseSignTexture(houseNumber, aniso);
  const boardMat = new THREE.MeshStandardMaterial({
    map: stex,
    roughness: 0.68,
    emissive: 0x3b2312,
    emissiveIntensity: 0.45,
  });
  registry.disposables.push(stex, boardMat);

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.08), [
    mats.woodDark,
    mats.woodDark,
    mats.woodDark,
    mats.woodDark,
    boardMat,
    boardMat,
  ]);
  board.position.y = 1.15;
  board.castShadow = true;
  signGroup.add(board);

  const signSnow = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 0.11), mats.snow);
  signSnow.position.y = 1.46;
  signGroup.add(signSnow);
  signGroup.position.set(-1.42, 0, depth / 2 + 0.95);
  group.add(signGroup);

  // Glowing cross-bar windows (shared material!)
  [
    { x: -1.0, y: 1.48, z: depth / 2 + 0.04, ry: 0 },
    { x: 0.95, y: 1.32, z: depth / 2 + 0.04, ry: 0 },
    { x: -0.95, y: 1.48, z: -depth / 2 - 0.04, ry: 0 },
    { x: 0.95, y: 1.48, z: -depth / 2 - 0.04, ry: 0 },
    { x: width / 2 + 0.04, y: 1.48, z: 0, ry: Math.PI / 2 },
    { x: -width / 2 - 0.04, y: 1.48, z: 0, ry: Math.PI / 2 },
  ].forEach((wp) => {
    const winGrp = new THREE.Group();
    winGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.08), mats.cream));
    winGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.1), mats.windowShared));
    winGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.11), mats.woodDark));
    winGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.11), mats.woodDark));
    winGrp.position.set(wp.x, wp.y, wp.z);
    winGrp.rotation.y = wp.ry;
    group.add(winGrp);
  });

  group.userData = {
    chimneyMarker,
    markerMat,
    ladderBottomLocal: new THREE.Vector3(width / 2 + 1.05, 0, chimneyZ),
    ladderTopLocal: new THREE.Vector3(width / 2 - 0.15, 3.15, chimneyZ),
    roofChimneyStandLocal: new THREE.Vector3(chimneyX, 4.0, chimneyZ),
    chimneyTopLocal: new THREE.Vector3(chimneyX, 5.3, chimneyZ),
    doorOutsideLocal: new THREE.Vector3(-0.22, 0, depth / 2 + 1.35),
  };

  return group;
}

// =========================================================
// 2-ROOM HOUSE INTERIOR (with Paper Wish Letter + Milk & Cookies + Sleeping Villager!)
// =========================================================
export function createHouseInterior(mats: SharedMaterials, registry: SceneRegistry, aniso = 4): THREE.Group {
  const group = new THREE.Group();
  const roomW = 12.5;
  const roomD = 8.0;
  const wallH = 4.2;
  const centerX = 1.25;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), mats.woodWarm);
  floor.position.set(centerX, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Room 1 rug & Room 2 rug
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0x9b2226, roughness: 0.95 }),
  );
  rug.position.set(-1.5, 0.02, 0.2);
  rug.receiveShadow = true;
  group.add(rug);

  const bedRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.04, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.95 }),
  );
  bedRug.position.set(5.1, 0.02, 0.1);
  group.add(bedRug);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xede0d4, roughness: 0.9 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, wallH, 0.25), wallMat);
  backWall.position.set(centerX, wallH / 2, -roomD / 2);
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, wallH, roomD), wallMat);
  leftWall.position.set(-5.0, wallH / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, wallH, roomD), wallMat);
  rightWall.position.set(7.5, wallH / 2, 0);
  group.add(rightWall);

  // Partition wall separating Room 1 & Room 2
  const divWallN = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 3.2), wallMat);
  divWallN.position.set(2.0, wallH / 2, -2.4);
  group.add(divWallN);
  const divWallS = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 3.0), wallMat);
  divWallS.position.set(2.0, wallH / 2, 2.5);
  group.add(divWallS);
  const divLintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 1.8), wallMat);
  divLintel.position.set(2.0, 3.45, 0.1);
  group.add(divLintel);

  [-0.82, 1.02].forEach((pz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.7, 0.12), mats.woodDark);
    post.position.set(2.0, 1.35, pz);
    group.add(post);
  });
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.96), mats.woodDark);
  topFrame.position.set(2.0, 2.72, 0.1);
  group.add(topFrame);

  const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 1.55), mats.woodWarm);
  openDoor.position.set(2.75, 1.275, -0.78);
  openDoor.rotation.y = Math.PI / 2 - 0.15;
  group.add(openDoor);

  // Room 1 fireplace & lights
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.3, 0.85), mats.stone);
  hearth.position.set(-1.5, 1.15, -roomD / 2 + 0.45);
  group.add(hearth);
  const firebox = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.25, 0.7),
    new THREE.MeshBasicMaterial({ color: 0x1a1412 }),
  );
  firebox.position.set(-1.5, 0.65, -roomD / 2 + 0.62);
  group.add(firebox);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 0.65, 6),
    new THREE.MeshBasicMaterial({ color: 0xff7b00 }),
  );
  flame.position.set(-1.5, 0.42, -roomD / 2 + 0.65);
  group.add(flame);

  const fireLight = new THREE.PointLight(0xff8c42, 2.4, 14, 1.4);
  fireLight.position.set(-1.5, 1.4, -roomD / 2 + 1.5);
  group.add(fireLight);

  const ambientRoom = new THREE.PointLight(0xffe8c2, 1.2, 16);
  ambientRoom.position.set(-1.5, 3.6, 0.5);
  group.add(ambientRoom);

  const mantle = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.0), mats.woodDark);
  mantle.position.set(-1.5, 2.32, -roomD / 2 + 0.48);
  group.add(mantle);

  [-2.2, -1.5, -0.8].forEach((sx, idx) => {
    const sock = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.42, 0.12),
      idx === 1 ? mats.pineMid : mats.red,
    );
    sock.position.set(sx, 2.02, -roomD / 2 + 0.92);
    group.add(sock);
  });

  // Indoor Christmas tree & gift spot
  const indoorTree = createPineTree(mats, registry, 1.0, true);
  indoorTree.position.set(0.75, 0, -2.0);
  group.add(indoorTree);

  const giftSpotRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  giftSpotRing.rotation.x = -Math.PI / 2;
  giftSpotRing.position.set(0.25, 0.04, -0.75);
  group.add(giftSpotRing);

  const placedGift = createGiftBox(mats, 0xe63946, false);
  placedGift.position.set(0.25, 0, -0.75);
  placedGift.visible = false;
  group.add(placedGift);

  // Armchair + Table with MILK/COOKIES + PAPER WISH NOTE!
  const chairBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 1.2), mats.red);
  chairBase.position.set(-3.6, 0.325, -1.2);
  group.add(chairBase);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.3), mats.red);
  chairBack.position.set(-3.6, 0.9, -1.65);
  group.add(chairBack);

  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.65, 14), mats.woodWarm);
  table.position.set(-3.3, 0.325, 0.55);
  group.add(table);

  // Cookies & Milk plate
  const cookiesGroup = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  );
  plate.position.set(-0.22, 0.02, -0.14);
  cookiesGroup.add(plate);
  [
    [-0.26, 0.05, -0.18],
    [-0.16, 0.05, -0.1],
    [-0.22, 0.08, -0.12],
  ].forEach(([cx, cy, cz]) => {
    const cookie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.85 }),
    );
    cookie.position.set(cx, cy, cz);
    cookiesGroup.add(cookie);
  });
  const milk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.06, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.22 }),
  );
  milk.position.set(0.06, 0.11, -0.18);
  cookiesGroup.add(milk);
  cookiesGroup.position.set(-3.3, 0.66, 0.55);
  group.add(cookiesGroup);

  // Paper Wish Letter lying on the table with glowing beacon!
  const paperTex = makeWishPaperTexture(aniso);
  registry.disposables.push(paperTex);
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.8,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.22,
  });
  const paperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.44), paperMat);
  paperMesh.position.set(-3.08, 0.67, 0.78);
  paperMesh.rotation.y = 0.35;
  group.add(paperMesh);

  const paperHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.6, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  paperHalo.rotation.x = -Math.PI / 2;
  paperHalo.position.set(-3.3, 0.04, 0.55);
  group.add(paperHalo);

  // Exit rings
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.25), mats.woodDark);
  doorFrame.position.set(-3.2, 1.15, roomD / 2 - 0.12);
  group.add(doorFrame);

  const doorExitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.85, 20),
    new THREE.MeshBasicMaterial({ color: 0x4cc9f0, side: THREE.DoubleSide }),
  );
  doorExitRing.rotation.x = -Math.PI / 2;
  doorExitRing.position.set(-3.2, 0.04, roomD / 2 - 0.8);
  group.add(doorExitRing);

  const chimneyExitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.85, 20),
    new THREE.MeshBasicMaterial({ color: 0xff8c42, side: THREE.DoubleSide }),
  );
  chimneyExitRing.rotation.x = -Math.PI / 2;
  chimneyExitRing.position.set(-1.5, 0.04, -roomD / 2 + 1.65);
  group.add(chimneyExitRing);

  // Room 2 (Bedroom)
  const bedroomLight = new THREE.PointLight(0x9ec5ff, 0.9, 11, 1.5);
  bedroomLight.position.set(5.2, 3.2, 0.2);
  group.add(bedroomLight);

  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 0.85), mats.woodDark);
  wardrobe.position.set(6.4, 1.3, -3.3);
  group.add(wardrobe);

  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), mats.woodWarm);
  nightstand.position.set(6.7, 0.325, -2.25);
  group.add(nightstand);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb703, emissiveIntensity: 0.75 }),
  );
  lampShade.position.set(6.7, 0.85, -2.25);
  group.add(lampShade);

  const bedWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.0, 1.2),
    new THREE.MeshBasicMaterial({ color: 0x1e3a5f }),
  );
  bedWin.position.set(7.38, 2.2, 1.6);
  group.add(bedWin);

  // Bed & Sleeping Villager
  const bedGroup = new THREE.Group();
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 1.5), mats.woodWarm);
  bedFrame.position.set(0, 0.22, 0);
  bedGroup.add(bedFrame);
  const headBoard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 1.56), mats.woodDark);
  headBoard.position.set(1.12, 0.54, 0);
  bedGroup.add(headBoard);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 1.38), mats.cream);
  mattress.position.set(-0.02, 0.46, 0);
  bedGroup.add(mattress);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.15, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
  );
  pillow.position.set(0.76, 0.6, 0);
  bedGroup.add(pillow);
  const quiltMat = new THREE.MeshStandardMaterial({ color: 0x2a6f97, roughness: 0.88 });
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 1.34), quiltMat);
  quilt.position.set(-0.24, 0.63, 0);
  bedGroup.add(quilt);
  const sleeperChest = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), quiltMat);
  sleeperChest.scale.set(1.5, 0.55, 1.15);
  sleeperChest.position.set(0.12, 0.74, 0);
  bedGroup.add(sleeperChest);
  const sleeperHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.skinLight);
  sleeperHead.position.set(0.72, 0.74, 0);
  bedGroup.add(sleeperHead);
  const nightCap = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.42, 8), mats.red);
  nightCap.rotation.z = -1.35;
  nightCap.position.set(0.92, 0.78, 0);
  bedGroup.add(nightCap);
  const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), mats.snow);
  capPom.position.set(1.1, 0.81, 0);
  bedGroup.add(capPom);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b2d42 });
  [-0.08, 0.08].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.06), eyeMat);
    eye.position.set(0.54, 0.77, ez);
    bedGroup.add(eye);
  });

  const sleepBubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 + i * 0.025, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.75 }),
    );
    sb.position.set(0.66, 1.08 + i * 0.28, 0);
    sb.userData = { baseY: 1.08 + i * 0.28, phase: i * 1.4 };
    bedGroup.add(sb);
    sleepBubbles.push(sb);
  }
  bedGroup.position.set(5.6, 0, -1.0);
  group.add(bedGroup);

  group.userData = {
    flame,
    cookiesGroup,
    paperMesh,
    paperHalo,
    sleeperChest,
    sleepBubbles,
    giftSpotRing,
    placedGift,
    giftSpotPos: new THREE.Vector3(0.25, 0, -0.75),
    tableSpotPos: new THREE.Vector3(-3.3, 0, 0.55),
    doorExitPos: new THREE.Vector3(-3.2, 0, roomD / 2 - 0.8),
    chimneyExitPos: new THREE.Vector3(-1.5, 0, -roomD / 2 + 1.65),
    bounds: { minX: -4.35, maxX: 6.9, minZ: -2.8, maxZ: 3.3 },
  };

  return group;
}

// =========================================================
// TREES, INSTANCED FOREST & PRESERVED LANDMARKS
// =========================================================
export function createPineTree(
  mats: SharedMaterials,
  registry: SceneRegistry,
  scale = 1,
  decorated = false,
): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.25, 7), mats.woodDark);
  trunk.position.y = 0.62;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = [
    { r: 1.45, h: 1.65, y: 1.45 },
    { r: 1.18, h: 1.45, y: 2.25 },
    { r: 0.9, h: 1.25, y: 2.95 },
    { r: 0.6, h: 1.05, y: 3.55 },
  ];
  tiers.forEach((t, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), idx % 2 === 0 ? mats.pineDark : mats.pineMid);
    cone.position.y = t.y;
    cone.rotation.y = idx * 0.38;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.78, t.h * 0.38, 8), mats.snow);
    cap.position.y = t.y + t.h * 0.32;
    cap.rotation.y = idx * 0.38;
    group.add(cap);
  });

  if (decorated) {
    const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + (i % 3) * 0.35;
      const tierIdx = i % 3;
      const bulb = new THREE.Mesh(bulbGeo, mats.bulbPool[i % mats.bulbPool.length]);
      bulb.position.set(
        Math.cos(angle) * (1.15 - tierIdx * 0.25),
        1.25 + tierIdx * 0.85,
        Math.sin(angle) * (1.15 - tierIdx * 0.25),
      );
      group.add(bulb);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.gold);
    star.position.y = 4.25;
    group.add(star);
  }

  group.scale.setScalar(scale);
  void registry;
  return group;
}

export function buildInstancedForest(
  mats: SharedMaterials,
  positions: Array<{ x: number; z: number; scale: number; rotY: number }>,
): THREE.Group {
  const forestGroup = new THREE.Group();
  const count = positions.length;

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.25, 6);
  const t1Geo = new THREE.ConeGeometry(1.45, 1.65, 7);
  const t2Geo = new THREE.ConeGeometry(1.12, 1.45, 7);
  const t3Geo = new THREE.ConeGeometry(0.75, 1.2, 7);
  const s1Geo = new THREE.ConeGeometry(1.12, 0.62, 7);
  const s2Geo = new THREE.ConeGeometry(0.84, 0.54, 7);

  const trunkIM = new THREE.InstancedMesh(trunkGeo, mats.woodDark, count);
  const t1IM = new THREE.InstancedMesh(t1Geo, mats.pineDark, count);
  const t2IM = new THREE.InstancedMesh(t2Geo, mats.pineMid, count);
  const t3IM = new THREE.InstancedMesh(t3Geo, mats.pineDark, count);
  const s1IM = new THREE.InstancedMesh(s1Geo, mats.snow, count);
  const s2IM = new THREE.InstancedMesh(s2Geo, mats.snow, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  positions.forEach((p, i) => {
    const s = p.scale;
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(s);

    dummy.position.set(p.x, 0.62 * s, p.z);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, 1.45 * s, p.z);
    dummy.updateMatrix();
    t1IM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, 2.38 * s, p.z);
    dummy.updateMatrix();
    t2IM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, 3.22 * s, p.z);
    dummy.updateMatrix();
    t3IM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, 1.98 * s, p.z);
    dummy.updateMatrix();
    s1IM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, 2.86 * s, p.z);
    dummy.updateMatrix();
    s2IM.setMatrixAt(i, dummy.matrix);

    const tint = 0.88 + (i % 5) * 0.05;
    color.setRGB(tint, tint, tint);
    t1IM.setColorAt(i, color);
  });

  [trunkIM, t1IM, t2IM, t3IM, s1IM, s2IM].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.receiveShadow = true;
    forestGroup.add(im);
  });

  return forestGroup;
}

export function createCentralChristmasTree(mats: SharedMaterials, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.45, 16), mats.stone);
  base.position.y = 0.22;
  base.receiveShadow = true;
  group.add(base);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 2.4, 8), mats.woodDark);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = [
    { r: 3.1, h: 3.0, y: 2.8 },
    { r: 2.55, h: 2.6, y: 4.5 },
    { r: 1.95, h: 2.3, y: 6.05 },
    { r: 1.35, h: 1.95, y: 7.4 },
    { r: 0.78, h: 1.5, y: 8.55 },
  ];
  tiers.forEach((t, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 12), idx % 2 === 0 ? mats.pineDark : mats.pineMid);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const snow = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.76, t.h * 0.34, 12), mats.snow);
    snow.position.y = t.y + t.h * 0.33;
    group.add(snow);
  });

  const bulbGeo = new THREE.SphereGeometry(0.18, 7, 7);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 6;
    const h = 1.9 + (i / 36) * 6.5;
    const r = 2.95 - (i / 36) * 2.25;
    const b = new THREE.Mesh(bulbGeo, mats.bulbPool[i % mats.bulbPool.length]);
    b.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    group.add(b);
  }

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), mats.gold);
  star.position.y = 9.55;
  group.add(star);

  const giftCols = [0xd62828, 0x2a9d8f, 0xf4a261, 0x457b9d, 0x9b5de5];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const g = createGiftBox(mats, giftCols[i % giftCols.length], false);
    g.scale.setScalar(0.95);
    g.position.set(Math.cos(a) * 2.15, 0.44, Math.sin(a) * 2.15);
    g.rotation.y = a;
    group.add(g);
  }

  // Shared upgrade materials & geometries (levels 2 -> 10)
  const tinselMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffb703,
    emissiveIntensity: 0.7,
    metalness: 0.82,
    roughness: 0.18,
  });
  const magicCyanMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.82,
    roughness: 0.15,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.78,
    metalness: 0.55,
    roughness: 0.12,
  });
  const ornGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const extraBulbGeo = new THREE.SphereGeometry(0.2, 8, 8);
  const crystalGeo = new THREE.OctahedronGeometry(0.28, 0);
  const lanternPostGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6);
  const lanternOrbGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const ornColors = [0xe63946, 0xffd166, 0x4cc9f0, 0xf72585];
  const ornMats = ornColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.18, metalness: 0.78 }),
  );
  registry.disposables.push(
    tinselMat,
    magicCyanMat,
    crystalMat,
    ornGeo,
    extraBulbGeo,
    crystalGeo,
    lanternPostGeo,
    lanternOrbGeo,
    ...ornMats,
  );

  const levelGroups: Record<number, THREE.Group> = {};
  const makeLayer = (lvl: number): THREE.Group => {
    const g = new THREE.Group();
    g.visible = false;
    group.add(g);
    levelGroups[lvl] = g;
    return g;
  };

  // Level 2: 24 glossy colorful ornaments
  const l2 = makeLayer(2);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const a = t * Math.PI * 8 + 0.4;
    const h = 2.0 + t * 6.3;
    const r = 3.05 - t * 2.22;
    const orn = new THREE.Mesh(ornGeo, ornMats[i % ornMats.length]);
    orn.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    l2.add(orn);
  }

  // Level 3: 3 glowing golden garland rings
  const l3 = makeLayer(3);
  [
    { r: 2.75, y: 2.65 },
    { r: 2.05, y: 4.45 },
    { r: 1.38, y: 6.2 },
  ].forEach((rc) => {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(rc.r, 0.085, 8, 28), tinselMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = rc.y;
    l3.add(torus);
  });

  // Level 4: 6 extra large wrapped gift boxes around base
  const l4 = makeLayer(4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const g = createGiftBox(mats, giftCols[(i + 2) % giftCols.length], false);
    g.scale.setScalar(1.12);
    g.position.set(Math.cos(a) * 2.65, 0.44, Math.sin(a) * 2.65);
    g.rotation.y = a + 0.5;
    l4.add(g);
  }

  // Level 5: 32 extra twinkling festive bulbs
  const l5 = makeLayer(5);
  for (let i = 0; i < 32; i++) {
    const t = i / 32;
    const a = t * Math.PI * 10 + 1.1;
    const h = 1.7 + t * 6.9;
    const r = 3.16 - t * 2.38;
    const b = new THREE.Mesh(extraBulbGeo, mats.bulbPool[(i + 1) % mats.bulbPool.length]);
    b.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    l5.add(b);
  }

  // Level 6: Radiant spinning crown halo around top star
  const l6 = makeLayer(6);
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 9.55;
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 8, 28), tinselMat);
  crownGroup.add(crownHalo);
  const crownHalo2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 8, 28), tinselMat);
  crownHalo2.rotation.x = Math.PI / 2;
  crownGroup.add(crownHalo2);
  const topSprite = new THREE.Sprite(registry.haloMat);
  topSprite.scale.set(4.5, 4.5, 1);
  crownGroup.add(topSprite);
  l6.add(crownGroup);

  // Level 7: Ring of 10 glowing golden base lanterns
  const l7 = makeLayer(7);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const post = new THREE.Mesh(lanternPostGeo, mats.iron);
    post.position.set(Math.cos(a) * 3.12, 0.85, Math.sin(a) * 3.12);
    l7.add(post);
    const orb = new THREE.Mesh(lanternOrbGeo, mats.lampShared);
    orb.position.set(Math.cos(a) * 3.12, 1.38, Math.sin(a) * 3.12);
    l7.add(orb);
  }

  // Level 8: 18 sparkling ice-crystal star ornaments
  const l8 = makeLayer(8);
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const a = t * Math.PI * 6 + 0.7;
    const h = 2.4 + t * 5.8;
    const r = 3.0 - t * 2.1;
    const cr = new THREE.Mesh(crystalGeo, crystalMat);
    cr.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    cr.rotation.set(i * 0.4, i * 0.7, 0.3);
    l8.add(cr);
  }

  // Level 9: Orbiting magical cyan-gold light rings
  const l9 = makeLayer(9);
  const magicRingsGroup = new THREE.Group();
  const mr1 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.06, 8, 40), magicCyanMat);
  mr1.rotation.x = Math.PI / 2 - 0.18;
  mr1.position.y = 3.4;
  magicRingsGroup.add(mr1);
  const mr2 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.06, 8, 36), tinselMat);
  mr2.rotation.x = Math.PI / 2 + 0.2;
  mr2.position.y = 6.0;
  magicRingsGroup.add(mr2);
  l9.add(magicRingsGroup);

  // Level 10 (Legendary!): 40 extra golden lights, towering gifts & grand top burst
  const l10 = makeLayer(10);
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 12;
    const h = 1.65 + t * 7.25;
    const r = 3.22 - t * 2.46;
    const gb = new THREE.Mesh(extraBulbGeo, i % 2 === 0 ? tinselMat : mats.lampShared);
    gb.scale.setScalar(0.85);
    gb.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    l10.add(gb);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const g = createGiftBox(mats, giftCols[(i + 4) % giftCols.length], false);
    g.scale.setScalar(1.32);
    g.position.set(Math.cos(a) * 2.35, 0.92, Math.sin(a) * 2.35);
    g.rotation.y = a;
    l10.add(g);
  }
  const grandBurst = new THREE.Sprite(registry.haloMat);
  grandBurst.position.y = 9.55;
  grandBurst.scale.set(6.5, 6.5, 1);
  l10.add(grandBurst);

  const treePointLight = new THREE.PointLight(0xffcf70, 2.2, 30, 1.4);
  treePointLight.position.set(0, 5.5, 0);
  treePointLight.userData = { baseIntensity: 2.2 };
  group.add(treePointLight);

  group.userData = { star, treePointLight, levelGroups, crownGroup, magicRingsGroup };
  return group;
}

export function createGiftBox(mats: SharedMaterials, colorHex: number, floating = false): THREE.Group {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.1 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.56, 0.65), boxMat);
  box.position.y = 0.28;
  box.castShadow = true;
  group.add(box);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.13), mats.gold);
  r1.position.y = 0.28;
  group.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.58, 0.68), mats.gold);
  r2.position.y = 0.28;
  group.add(r2);
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.12, 0.035, 24, 6), mats.gold);
  bow.position.y = 0.64;
  group.add(bow);

  if (floating) {
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;
    group.add(halo);
  }
  return group;
}

export function createStreetLamp(mats: SharedMaterials, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.5, 8), mats.iron);
  base.position.y = 0.25;
  group.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.0, 8), mats.iron);
  pole.position.y = 1.75;
  pole.castShadow = true;
  group.add(pole);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 4), mats.iron);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 3.72;
  group.add(cap);
  const lanternBox = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.4), mats.lampShared);
  lanternBox.position.y = 3.38;
  group.add(lanternBox);

  const halo = new THREE.Sprite(registry.haloMat);
  halo.position.y = 3.38;
  halo.scale.set(3.4, 3.4, 1);
  group.add(halo);

  const groundGlow = new THREE.Mesh(registry.lampGroundGeo, registry.lampGroundMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.05;
  group.add(groundGlow);
  return group;
}

export function createFestiveArch(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  [-2.6, 2.6].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.4, 0.38), mats.woodDark);
    post.position.set(px, 2.2, 0);
    post.castShadow = true;
    group.add(post);
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 20, Math.PI), mats.pineDark);
  arch.position.set(0, 4.1, 0);
  group.add(arch);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.bulbPool[i % mats.bulbPool.length]);
    bulb.position.set(Math.cos(a) * 2.6, 4.1 + Math.sin(a) * 2.6, 0.18);
    group.add(bulb);
  }
  return group;
}

export function createBakeryStall(mats: SharedMaterials, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 2.4), mats.woodWarm);
  base.position.y = 0.5;
  base.castShadow = true;
  group.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.2), mats.woodDark);
  back.position.set(0, 1.9, -1.1);
  group.add(back);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 2.9), mats.red);
  roof.position.set(0, 2.9, 0);
  roof.rotation.x = 0.14;
  group.add(roof);
  const snow = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.09, 2.95), mats.snow);
  snow.position.set(0, 3.04, 0);
  snow.rotation.x = 0.14;
  group.add(snow);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.1), mats.windowShared);
  win.position.set(0, 1.9, -0.96);
  group.add(win);
  const halo = new THREE.Sprite(registry.haloMat);
  halo.position.set(0, 2.4, 1.0);
  halo.scale.set(2.8, 2.8, 1);
  group.add(halo);
  return group;
}

export function createMarketBooth(mats: SharedMaterials, variant: number, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 2.1), mats.woodWarm);
  base.position.y = 0.475;
  base.castShadow = true;
  group.add(base);
  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.14), mats.woodDark);
  backBoard.position.set(0, 1.6, -0.95);
  group.add(backBoard);
  [
    [-1.45, -0.9],
    [1.45, -0.9],
    [-1.45, 0.9],
    [1.45, 0.9],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.45, 0.15), mats.woodDark);
    post.position.set(px, 1.225, pz);
    group.add(post);
  });
  const c1 = variant === 0 ? mats.red : mats.blueWall;
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 2.55), i % 2 === 0 ? c1 : mats.cream);
    stripe.position.set(-1.4 + i * 0.56, 2.5, 0.08);
    stripe.rotation.x = 0.16;
    group.add(stripe);
  }
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mats.bulbPool[i % mats.bulbPool.length]);
    b.position.set(-1.2 + i * 0.6, 2.22, 1.12);
    group.add(b);
  }
  const gift = createGiftBox(mats, variant === 0 ? 0xe63946 : 0x2a9d8f, false);
  gift.scale.setScalar(0.65);
  gift.position.set(-0.7, 0.96, 0.45);
  group.add(gift);
  const halo = new THREE.Sprite(registry.haloMat);
  halo.position.set(0, 2.1, 1.1);
  halo.scale.set(2.4, 2.4, 1);
  group.add(halo);
  return group;
}

export function createFirePit(mats: SharedMaterials, registry: SceneRegistry): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.stone);
    stone.position.set(Math.cos(a) * 0.8, 0.16, Math.sin(a) * 0.8);
    group.add(stone);
  }
  const embers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.6, 0.08, 12),
    new THREE.MeshBasicMaterial({ color: 0xff5400 }),
  );
  embers.position.y = 0.06;
  group.add(embers);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.78, 7),
    new THREE.MeshBasicMaterial({ color: 0xff9e00 }),
  );
  flame.position.y = 0.48;
  group.add(flame);
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.5, 6),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
  );
  innerFlame.position.y = 0.4;
  group.add(innerFlame);
  const halo = new THREE.Sprite(registry.haloMat);
  halo.position.y = 0.7;
  halo.scale.set(2.8, 2.8, 1);
  group.add(halo);
  group.userData = { flame };
  return group;
}

export function createClockPost(mats: SharedMaterials, registry: SceneRegistry, aniso = 4): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.7, 8), mats.stone);
  base.position.y = 0.35;
  group.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.3, 8), mats.iron);
  pole.position.y = 2.1;
  pole.castShadow = true;
  group.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), mats.iron);
  head.position.y = 4.05;
  group.add(head);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.75, 4), mats.red);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.88;
  group.add(roof);

  const faceTex = makeClockFaceTexture(aniso);
  registry.disposables.push(faceTex);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    emissive: 0xffd166,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  [
    [0, 0.49, 0],
    [0, -0.49, Math.PI],
    [0.49, 0, Math.PI / 2],
    [-0.49, 0, -Math.PI / 2],
  ].forEach(([fx, fz, ry]) => {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.37, 16), faceMat);
    face.position.set(fx, 4.05, fz);
    face.rotation.y = ry;
    group.add(face);
  });
  return group;
}

export function createSkatingRink(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const ice = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.12, 8.6), mats.ice);
  ice.position.y = 0.06;
  ice.receiveShadow = true;
  group.add(ice);
  const borderN = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.55, 0.35), mats.woodWarm);
  borderN.position.set(0, 0.27, -4.4);
  const borderS = borderN.clone();
  borderS.position.z = 4.4;
  const borderW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 9.1), mats.woodWarm);
  borderW.position.set(-5.85, 0.27, 0);
  const borderE = borderW.clone();
  borderE.position.x = 5.85;
  group.add(borderN, borderS, borderW, borderE);

  const centerTree = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.3, 8), mats.pineDark);
  centerTree.position.y = 1.25;
  group.add(centerTree);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.gold);
  star.position.y = 2.55;
  group.add(star);
  return group;
}

export function createFountain(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.65, 16), mats.stone);
  basin.position.y = 0.32;
  basin.receiveShadow = true;
  group.add(basin);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.55, 16), mats.ice);
  water.position.y = 0.38;
  group.add(water);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 2.1, 10), mats.stone);
  pillar.position.y = 1.1;
  group.add(pillar);
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.5, 0.35, 12), mats.stone);
  topBowl.position.y = 2.15;
  group.add(topBowl);
  return group;
}

export function createBarn(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.0, 3.8), mats.red);
  body.position.y = 1.5;
  body.castShadow = true;
  group.add(body);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 5.0, 3), mats.woodDark);
  roof.rotation.y = Math.PI / 6;
  roof.rotation.z = -Math.PI / 2;
  roof.scale.set(1, 0.55, 1);
  roof.position.y = 3.75;
  group.add(roof);
  const snow = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.14, 2.5), mats.snow);
  snow.position.set(0, 4.15, 0.72);
  snow.rotation.x = 0.78;
  group.add(snow);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 0.1), mats.cream);
  door.position.set(0, 1.0, 1.92);
  group.add(door);
  return group;
}

export function createWatchtower(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 5.6, 8), mats.stone);
  base.position.y = 2.8;
  base.castShadow = true;
  group.add(base);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.2, 8), mats.red);
  roof.position.y = 6.6;
  group.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.15), mats.windowShared);
  win.position.set(0, 4.3, 1.45);
  group.add(win);
  return group;
}

export function createBench(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.52), mats.woodWarm);
  seat.position.y = 0.48;
  seat.castShadow = true;
  group.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.08), mats.woodWarm);
  back.position.set(0, 0.82, -0.22);
  back.rotation.x = -0.15;
  group.add(back);
  [-0.65, 0.65].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.48), mats.iron);
    leg.position.set(lx, 0.24, 0);
    group.add(leg);
  });
  return group;
}

export function createSnowman(mats: SharedMaterials, withTargetRing = false): THREE.Group {
  const group = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 10), mats.snow);
  b1.position.y = 0.48;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), mats.snow);
  b2.position.y = 1.15;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.snow);
  b3.position.y = 1.66;
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.28, 6),
    new THREE.MeshStandardMaterial({ color: 0xff7b00 }),
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 1.66, 0.34);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 12), mats.red);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8), mats.iron);
  hat.position.y = 2.02;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 8), mats.iron);
  brim.position.y = 1.88;
  group.add(b1, b2, b3, carrot, scarf, hat, brim);

  if (withTargetRing) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.82, 16),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);
  }
  return group;
}

export function createMountainRing(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const count = 30;
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c677d, roughness: 0.95, flatShading: true });
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.06;
    const distX = 92 + (i % 3) * 10;
    const distZ = 128 + (i % 3) * 11;
    const h = 25 + (i % 4) * 7.0;
    const r = 16 + (i % 3) * 4.5;
    const mGroup = new THREE.Group();
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    peak.position.y = h / 2 - 0.5;
    mGroup.add(peak);
    const capH = h * 0.46;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.47, capH, 7), mats.snow);
    snowCap.position.y = h - capH / 2 - 0.45;
    mGroup.add(snowCap);
    mGroup.position.set(Math.cos(angle) * distX, 0, Math.sin(angle) * distZ);
    mGroup.rotation.y = i * 1.1;
    group.add(mGroup);
  }
  return group;
}

export function createWoodenFence(mats: SharedMaterials, length = 10): THREE.Group {
  const group = new THREE.Group();
  const posts = Math.max(2, Math.round(length / 2.2) + 1);
  for (let i = 0; i < posts; i++) {
    const px = -length / 2 + (i / (posts - 1)) * length;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), mats.woodDark);
    post.position.set(px, 0.525, 0);
    group.add(post);
    const snowTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.18), mats.snow);
    snowTop.position.set(px, 1.07, 0);
    group.add(snowTop);
  }
  [0.36, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.1, 0.08), mats.woodWarm);
    rail.position.set(0, ry, 0);
    group.add(rail);
  });
  return group;
}

export function createSnowMound(mats: SharedMaterials, radius = 1.6): THREE.Mesh {
  const mound = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 7), mats.snow);
  mound.scale.set(1.25, 0.28, 1.0);
  mound.position.y = -0.04;
  mound.receiveShadow = true;
  return mound;
}

export function createRockCluster(): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.9, flatShading: true });
  [
    { x: 0, z: 0, r: 0.65 },
    { x: 0.7, z: 0.3, r: 0.42 },
    { x: -0.5, z: 0.4, r: 0.38 },
  ].forEach((rk) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rk.r, 0), rockMat);
    rock.scale.set(1.2, 0.75, 1.0);
    rock.position.set(rk.x, rk.r * 0.35, rk.z);
    group.add(rock);
  });
  return group;
}

export function createGiantOrnament(mats: SharedMaterials, color: number): THREE.Group {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 12, 10),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, roughness: 0.24, metalness: 0.35 }),
  );
  ball.position.y = 0.58;
  ball.castShadow = true;
  group.add(ball);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 8), mats.gold);
  cap.position.y = 1.24;
  group.add(cap);
  return group;
}

export function createRoadSign(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6), mats.iron);
  pole.position.y = 1.15;
  group.add(pole);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 14), mats.red);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 2.15;
  group.add(disc);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.09), mats.cream);
  bar.position.y = 2.15;
  group.add(bar);
  return group;
}

export function createStreetGarland(mats: SharedMaterials, span = 7.2): THREE.Group {
  const group = new THREE.Group();
  [-span / 2, span / 2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6), mats.iron);
    post.position.set(px, 2.2, 0);
    group.add(post);
  });
  const bulbs = 11;
  const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);
  for (let i = 0; i < bulbs; i++) {
    const t = i / (bulbs - 1);
    const bulb = new THREE.Mesh(bulbGeo, mats.bulbPool[i % mats.bulbPool.length]);
    bulb.position.set(-span / 2 + t * span, 4.25 - Math.sin(t * Math.PI) * 0.55, 0);
    group.add(bulb);
  }
  return group;
}

export function createMoon(): THREE.Group {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false }),
    ),
  );
  group.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(8.8, 16, 16),
      new THREE.MeshBasicMaterial({
        color: 0xcbe4ff,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  const outerTex = makeSoftHaloTexture('#bcd9ff');
  const outerGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: outerTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  outerGlow.scale.set(38, 38, 1);
  group.add(outerGlow);
  return group;
}

export function createSun(): THREE.Group {
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(7.2, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false }),
    ),
  );
  group.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  return group;
}
