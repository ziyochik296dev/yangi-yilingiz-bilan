import {
  GameSaveState,
  GiftItem,
  GiftTypeId,
  HouseWishConfig,
  LeaderboardEntry,
  WorldGiftPosition,
} from '../types/game';

export const MISSION_SECONDS = 600; // 10 daqiqa
export const BONUS_SECONDS_PER_HOUSE = 5; // Har bir uy uchun +5 soniya
export const TOTAL_HOUSES = 22;
export const ROAD_OFFSET = 21;
export const ROAD_HALF_Z = 62;
export const WORLD_LIMIT_X = 68;
export const WORLD_LIMIT_Z = 92;
export const WORLD_LIMIT = 92;

export const STORAGE_KEY = 'qishki_qishloq_save_v2';
export const LEADERBOARD_KEY = 'qishki_qishloq_leaderboard_v1';

export const GIFT_CATALOG: GiftItem[] = [
  {
    id: 'toy_car',
    name: 'O‘yinchoq mashina',
    shortName: 'Mashina',
    color: 0xd62828,
    hex: '#d62828',
    ribbonHex: '#ffd166',
    description: 'Qizil metall poyga mashinasi',
  },
  {
    id: 'doll',
    name: 'Chiroyli qo‘g‘irchoq',
    shortName: 'Qo‘g‘irchoq',
    color: 0xe64980,
    hex: '#e64980',
    ribbonHex: '#fff0f6',
    description: 'Qishki libosdagi qo‘g‘irchoq',
  },
  {
    id: 'book',
    name: 'Ertak kitobi',
    shortName: 'Kitob',
    color: 0x1d70b8,
    hex: '#1d70b8',
    ribbonHex: '#ffd166',
    description: 'Rasmli qishki ertaklar kitobi',
  },
  {
    id: 'sweets',
    name: 'Shirinlik qutisi',
    shortName: 'Shirinlik',
    color: 0xf4a261,
    hex: '#f4a261',
    ribbonHex: '#c92a2a',
    description: 'Shokolad va pechenye to‘plami',
  },
  {
    id: 'scarf',
    name: 'Issiq jun sharf',
    shortName: 'Sharf',
    color: 0x2a9d8f,
    hex: '#2a9d8f',
    ribbonHex: '#f8fafc',
    description: 'Yumshoq qishki naqshli sharf',
  },
  {
    id: 'music_box',
    name: 'Musiqiy quti',
    shortName: 'Musiqiy quti',
    color: 0x7950f2,
    hex: '#7950f2',
    ribbonHex: '#ffd166',
    description: 'Yangi yil kuyini chaluvchi quti',
  },
  {
    id: 'skates',
    name: 'Muz konkisi',
    shortName: 'Konki',
    color: 0x0ca678,
    hex: '#0ca678',
    ribbonHex: '#e6fcf5',
    description: 'Yaltiroq oq-yashil konki',
  },
  {
    id: 'robot',
    name: 'Mini robot',
    shortName: 'Robot',
    color: 0x457b9d,
    hex: '#457b9d',
    ribbonHex: '#4cc9f0',
    description: 'Chiroqli aqlli o‘yinchoq robot',
  },
];

export const GIFT_MAP: Record<GiftTypeId, GiftItem> = GIFT_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GiftTypeId, GiftItem>,
);

export function createEmptyGiftCounts(): Record<GiftTypeId, number> {
  return {
    toy_car: 0,
    doll: 0,
    book: 0,
    sweets: 0,
    scarf: 0,
    music_box: 0,
    skates: 0,
    robot: 0,
  };
}

export function createInitialSleighStock(): Record<GiftTypeId, number> {
  const stock = createEmptyGiftCounts();
  for (const h of HOUSE_CONFIGS) {
    stock[h.giftType] += 1;
  }
  return stock;
}

export function countTotalGifts(counts: Record<GiftTypeId, number>): number {
  let total = 0;
  for (const item of GIFT_CATALOG) {
    total += counts[item.id] ?? 0;
  }
  return total;
}

const RAW_HOUSE_LAYOUTS: Array<{
  id: string;
  variant: number;
  x: number;
  z: number;
  ry: number;
  childName: string;
  giftType: GiftTypeId;
}> = [
  // Shimoliy uzun bulvar uylari (z = -52..-38)
  { id: 'house-0', variant: 0, x: -32.0, z: -52.0, ry: Math.PI / 2, childName: 'Azizbek', giftType: 'toy_car' },
  { id: 'house-1', variant: 1, x: -10.5, z: -52.0, ry: -Math.PI / 2, childName: 'Madina', giftType: 'doll' },
  { id: 'house-2', variant: 2, x: 10.5, z: -52.0, ry: Math.PI / 2, childName: 'Sardor', giftType: 'book' },
  { id: 'house-3', variant: 0, x: 32.0, z: -52.0, ry: -Math.PI / 2, childName: 'Nilufar', giftType: 'sweets' },
  { id: 'house-4', variant: 1, x: -32.0, z: -38.0, ry: Math.PI / 2, childName: 'Jasur', giftType: 'robot' },
  { id: 'house-5', variant: 2, x: -10.5, z: -38.0, ry: -Math.PI / 2, childName: 'Zilola', giftType: 'music_box' },
  { id: 'house-6', variant: 0, x: 10.5, z: -38.0, ry: Math.PI / 2, childName: 'Behruz', giftType: 'skates' },
  { id: 'house-7', variant: 1, x: 32.0, z: -38.0, ry: -Math.PI / 2, childName: 'Mohira', giftType: 'scarf' },

  // Markaziy maydon atrofidagi uylar (z = -18..+9)
  { id: 'house-8', variant: 2, x: -32.0, z: -18.0, ry: Math.PI / 2, childName: 'Umid', giftType: 'toy_car' },
  { id: 'house-9', variant: 0, x: -32.0, z: -4.5, ry: Math.PI / 2, childName: 'Rayhona', giftType: 'doll' },
  { id: 'house-10', variant: 1, x: -32.0, z: 9.0, ry: Math.PI / 2, childName: 'Dilshod', giftType: 'book' },
  { id: 'house-11', variant: 0, x: 32.0, z: -18.0, ry: -Math.PI / 2, childName: 'Sevara', giftType: 'sweets' },
  { id: 'house-12', variant: 1, x: 32.0, z: -4.5, ry: -Math.PI / 2, childName: 'Farrux', giftType: 'robot' },
  { id: 'house-13', variant: 2, x: 45.0, z: -11.0, ry: -Math.PI / 2, childName: 'Gulnoza', giftType: 'music_box' },

  // Janubiy uzun bulvar uylari (z = +34..+48)
  { id: 'house-14', variant: 0, x: -32.0, z: 34.0, ry: Math.PI / 2, childName: 'Shohruh', giftType: 'skates' },
  { id: 'house-15', variant: 1, x: -10.5, z: 34.0, ry: -Math.PI / 2, childName: 'Laylo', giftType: 'scarf' },
  { id: 'house-16', variant: 2, x: 10.5, z: 34.0, ry: Math.PI / 2, childName: 'Kamron', giftType: 'toy_car' },
  { id: 'house-17', variant: 0, x: 32.0, z: 34.0, ry: -Math.PI / 2, childName: 'Malika', giftType: 'doll' },
  { id: 'house-18', variant: 1, x: -32.0, z: 48.0, ry: Math.PI / 2, childName: 'Otabek', giftType: 'book' },
  { id: 'house-19', variant: 2, x: -10.5, z: 48.0, ry: -Math.PI / 2, childName: 'Shahnoza', giftType: 'sweets' },
  { id: 'house-20', variant: 0, x: 10.5, z: 48.0, ry: Math.PI / 2, childName: 'Bobur', giftType: 'robot' },
  { id: 'house-21', variant: 1, x: 32.0, z: 48.0, ry: -Math.PI / 2, childName: 'Dinora', giftType: 'music_box' },
];

export const HOUSE_CONFIGS: HouseWishConfig[] = RAW_HOUSE_LAYOUTS.map((h, idx) => {
  const num = idx + 1;
  const gift = GIFT_MAP[h.giftType];
  return {
    ...h,
    number: num,
    noteMessage: `Assalomu alaykum, Qorbobo! Men #${num} uyda yashaydigan ${h.childName}man. Bu yil juda yaxshi bola bo‘ldim — iltimos, archa ostiga "${gift.name}" qoldiring. Rahmat!`,
  };
});

export const HOUSE_MAP: Record<string, HouseWishConfig> = HOUSE_CONFIGS.reduce(
  (acc, h) => {
    acc[h.id] = h;
    return acc;
  },
  {} as Record<string, HouseWishConfig>,
);

export const INITIAL_GIFT_POSITIONS: WorldGiftPosition[] = [
  { id: 'gift-1', x: -3.5, z: -54, color: 0xe63946 },
  { id: 'gift-2', x: 3.5, z: -32, color: 0x2a9d8f },
  { id: 'gift-3', x: -42, z: -12, color: 0xf4a261 },
  { id: 'gift-4', x: 43, z: 28, color: 0x457b9d },
  { id: 'gift-5', x: -3.5, z: 54, color: 0x9b5de5 },
  { id: 'gift-6', x: 3.5, z: 31, color: 0xe76f51 },
  { id: 'gift-7', x: -42, z: 45, color: 0xf72585 },
  { id: 'gift-8', x: 42, z: -45, color: 0x06d6a0 },
];

export const MAX_TREE_LEVEL = 10;

export const TREE_UPGRADE_COSTS: Record<number, number> = {
  1: 50,
  2: 80,
  3: 110,
  4: 150,
  5: 190,
  6: 240,
  7: 300,
  8: 370,
  9: 450,
};

export const TREE_LEVEL_DESCRIPTIONS: Record<number, string> = {
  2: '24 ta yaltiroq rangli o‘yinchoq sharlar.',
  3: '3 ta oltin yarqiragan halqa-girlyanda.',
  4: 'Archa ostida 6 ta katta sovg‘a qutisi.',
  5: '32 ta qo‘shimcha miltillovchi chiroqlar.',
  6: 'Aylanuvchi oltin toj halqasi va nur.',
  7: 'Archa atrofida 10 ta oltin fonus.',
  8: '18 ta porlovchi muz-yulduz bezaklari.',
  9: 'Aylanuvchi moviy-oltin sehrli nur halqalari.',
  10: 'Afsonaviy archa: 40 ta zarhal chiroq, gigant sovg‘alar va katta salyut!',
};

export const DEFAULT_SAVE_STATE: GameSaveState = {
  coins: 150,
  spirit: 25,
  treeLevel: 1,
  collectedGifts: [],
  deliveredHouses: [],
  cookiesEaten: 0,
  snowballHits: 0,
  skateRings: 0,
  bestTimeSeconds: null,
  timeMode: 'night',
  weatherMode: 'gentle',
  muted: false,
};

export function loadSavedState(): GameSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE_STATE };
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    return {
      ...DEFAULT_SAVE_STATE,
      ...parsed,
      deliveredHouses: [],
      timeMode: 'night',
    };
  } catch {
    return { ...DEFAULT_SAVE_STATE };
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortLeaderboard(parsed.slice(0, 50));
  } catch {
    return [];
  }
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.delivered !== a.delivered) return b.delivered - a.delivered;
    if (a.delivered === a.totalHouses && b.delivered === b.totalHouses) {
      return a.timeUsedSeconds - b.timeUsedSeconds;
    }
    return b.coins - a.coins;
  });
}

export function saveLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id' | 'dateIso'>): LeaderboardEntry[] {
  const cleanName = entry.playerName.trim().slice(0, 24) || 'Qorbobo';
  const nextEntry: LeaderboardEntry = {
    ...entry,
    playerName: cleanName,
    id: `lb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    dateIso: new Date().toISOString(),
  };
  const updated = sortLeaderboard([...loadLeaderboard(), nextEntry]).slice(0, 20);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function clearLeaderboard(): void {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // ignore
  }
}

export function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.round(sec));
  const m = String(Math.floor(clamped / 60)).padStart(2, '0');
  const s = String(clamped % 60).padStart(2, '0');
  return `${m}:${s}`;
}
