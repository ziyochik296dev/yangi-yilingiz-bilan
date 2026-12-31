export type TimeMode = 'auto' | 'day' | 'sunset' | 'night';
export type WeatherMode = 'gentle' | 'storm' | 'clear';
export type CameraMode = 'follow' | 'free';
export type ViewPerspective = 'third' | 'first';
export type MissionStatus = 'idle' | 'playing' | 'won' | 'morning_caught' | 'freeplay';

export type GiftTypeId =
  | 'toy_car'
  | 'doll'
  | 'book'
  | 'sweets'
  | 'scarf'
  | 'music_box'
  | 'skates'
  | 'robot';

export interface GiftItem {
  id: GiftTypeId;
  name: string;
  shortName: string;
  color: number;
  hex: string;
  ribbonHex: string;
  description: string;
}

export interface HouseWishConfig {
  id: string;
  number: number;
  childName: string;
  giftType: GiftTypeId;
  variant: number;
  x: number;
  z: number;
  ry: number;
  noteMessage: string;
}

export interface WorldGiftPosition {
  id: string;
  x: number;
  z: number;
  color: number;
}

export interface ActionPrompt {
  type:
    | 'ladder_up'
    | 'ladder_down'
    | 'enter_chimney'
    | 'place_gift'
    | 'read_note'
    | 'eat_cookies'
    | 'exit_door'
    | 'exit_chimney'
    | 'mount_sleigh'
    | 'dismount_sleigh'
    | 'open_sleigh'
    | 'upgrade_tree';
  houseId?: string;
  label: string;
  secondary?: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  delivered: number;
  totalHouses: number;
  timeUsedSeconds: number;
  coins: number;
  status: 'won' | 'morning_caught';
  dateIso: string;
}

export interface GameSaveState {
  coins: number;
  spirit: number;
  treeLevel: number;
  collectedGifts: string[];
  deliveredHouses: string[];
  cookiesEaten: number;
  snowballHits: number;
  skateRings: number;
  bestTimeSeconds: number | null;
  timeMode: TimeMode;
  weatherMode: WeatherMode;
  muted: boolean;
}

export interface MinimapHousePoint {
  id: string;
  number: number;
  x: number;
  z: number;
  delivered: boolean;
  giftHex: string;
  giftShort: string;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  camYaw: number;
  sleighX: number;
  sleighZ: number;
  ridingSleigh: boolean;
  insideHouse: boolean;
  activeHouseId: string | null;
  vehicles: Array<{ x: number; z: number; isBus: boolean; yaw: number }>;
  houses: MinimapHousePoint[];
  nearestHouse: {
    id: string;
    number: number;
    distance: number;
    angleDeg: number;
    giftType: GiftTypeId;
    giftName: string;
    giftHex: string;
    childName: string;
  } | null;
}

export interface VillageSceneCallbacks {
  onCollectGift: (giftId: string) => void;
  onCollectSkateRing: () => void;
  onSnowballHitTarget: () => void;
  onPointerLockChange: (locked: boolean, wasProgrammatic: boolean) => void;
  onActionPrompt: (prompt: ActionPrompt | null) => void;
  onEnterHouse: (houseId: string) => void;
  onExitHouse: () => void;
  onDeliverHouse: (houseId: string, giftType: GiftTypeId) => void;
  onWrongGift: (houseId: string, expected: GiftTypeId, selected: GiftTypeId | null) => void;
  onReadNote: (houseId: string) => void;
  onEatCookies: () => void;
  onNoiseUpdate: (level: number) => void;
  onWakeWarning: () => void;
  onWokeSleeper: () => void;
  onBoostUpdate: (secondsLeft: number) => void;
  onSleighStateChange: (riding: boolean) => void;
  onOpenSleigh: () => void;
  onPerspectiveChange: (perspective: ViewPerspective) => void;
  onWindGustChange: (active: boolean) => void;
  onMinimapSnapshot: (snap: MinimapSnapshot) => void;
  onUpgradeTree: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}
