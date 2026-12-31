/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { musicEngine } from './audio/musicEngine';
import { soundEngine } from './audio/soundEngine';
import { HUD } from './components/HUD';
import { InventoryModal } from './components/InventoryModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MobileControls } from './components/MobileControls';
import { PaperLetterModal } from './components/PaperLetterModal';
import { SettingsModal } from './components/SettingsModal';
import { WelcomeModal } from './components/WelcomeModal';
import {
  clearLeaderboard,
  countTotalGifts,
  createEmptyGiftCounts,
  createInitialSleighStock,
  formatSeconds,
  GIFT_CATALOG,
  GIFT_MAP,
  HOUSE_MAP,
  loadLeaderboard,
  loadSavedState,
  MAX_TREE_LEVEL,
  saveLeaderboardEntry,
  STORAGE_KEY,
  TOTAL_HOUSES,
  TREE_LEVEL_DESCRIPTIONS,
  TREE_UPGRADE_COSTS,
} from './data/gameData';
import { VillageScene } from './game/VillageScene';
import type {
  ActionPrompt,
  CameraMode,
  GameSaveState,
  GiftTypeId,
  LeaderboardEntry,
  MinimapSnapshot,
  MissionStatus,
  TimeMode,
  ViewPerspective,
  WeatherMode,
} from './types/game';

interface ToastState {
  text: string;
  tone: 'info' | 'good' | 'warn';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<VillageScene | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [save, setSave] = useState<GameSaveState>(() => loadSavedState());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());

  // Mission state
  const [missionStatus, setMissionStatus] = useState<MissionStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [playerName, setPlayerName] = useState<string>('Qorbobo');
  const [scoreSavedForRun, setScoreSavedForRun] = useState<boolean>(false);

  // Live scene UI state
  const [inventoryCounts, setInventoryCounts] = useState<Record<GiftTypeId, number>>(() =>
    createEmptyGiftCounts(),
  );
  const [sleighStock, setSleighStock] = useState<Record<GiftTypeId, number>>(() =>
    createInitialSleighStock(),
  );
  const [selectedGiftType, setSelectedGiftType] = useState<GiftTypeId | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [perspective, setPerspective] = useState<ViewPerspective>('third');
  const [pointerLocked, setPointerLocked] = useState<boolean>(false);
  const [actionPrompt, setActionPrompt] = useState<ActionPrompt | null>(null);
  const [insideHouse, setInsideHouse] = useState<boolean>(false);
  const [activeHouseId, setActiveHouseId] = useState<string | null>(null);
  const [noiseLevel, setNoiseLevel] = useState<number>(0);
  const [ridingSleigh, setRidingSleigh] = useState<boolean>(false);
  const [boostSecondsLeft, setBoostSecondsLeft] = useState<number>(0);
  const [windGustActive, setWindGustActive] = useState<boolean>(false);
  const [minimapSnapshot, setMinimapSnapshot] = useState<MinimapSnapshot | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Modals & preferences
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(true);
  const [inventoryOpen, setInventoryOpen] = useState<boolean>(false);
  const [inventoryTab, setInventoryTab] = useState<'gifts' | 'sleigh' | 'houses'>('gifts');
  const [paperHouseId, setPaperHouseId] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false,
  );

  const anyModalOpen =
    welcomeOpen || inventoryOpen || paperHouseId !== null || leaderboardOpen || settingsOpen;

  const showToast = useCallback((text: string, tone: ToastState['tone'] = 'info', ms = 3200) => {
    setToast({ text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, ms);
  }, []);

  // Persist save state (coins, tree level, settings, collected gifts, stats)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore quota errors
    }
  }, [save]);

  // Keep refs for callbacks inside VillageScene
  const saveRef = useRef(save);
  saveRef.current = save;
  const missionStatusRef = useRef(missionStatus);
  missionStatusRef.current = missionStatus;
  const upgradeTreeRef = useRef<() => void>(() => {});

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new VillageScene(container, {
      onCollectGift: (giftId) => {
        soundEngine.playCollectGift();
        setSave((prev) => {
          if (prev.collectedGifts.includes(giftId)) return prev;
          return {
            ...prev,
            coins: prev.coins + 25,
            spirit: Math.min(100, prev.spirit + 5),
            collectedGifts: [...prev.collectedGifts, giftId],
          };
        });
        showToast('Yo‘qolgan sovg‘a topildi! +25 tanga', 'good');
      },
      onCollectSkateRing: () => {
        soundEngine.playGiftPlaced();
        setSave((prev) => ({
          ...prev,
          coins: prev.coins + 15,
          skateRings: prev.skateRings + 1,
        }));
        showToast('Muz halqasi! +15 tanga', 'good', 2000);
      },
      onSnowballHitTarget: () => {
        soundEngine.playSnowballHit();
        setSave((prev) => ({
          ...prev,
          coins: prev.coins + 10,
          snowballHits: prev.snowballHits + 1,
        }));
        showToast('Aniq zarba! +10 tanga', 'good', 1800);
      },
      onPointerLockChange: (locked) => {
        setPointerLocked(locked);
      },
      onActionPrompt: (prompt) => {
        setActionPrompt(prompt);
      },
      onEnterHouse: (houseId) => {
        setInsideHouse(true);
        setActiveHouseId(houseId);
        setNoiseLevel(0);
        const house = HOUSE_MAP[houseId];
        if (house) {
          showToast(
            `Uy #${house.number}: Stoldagi qog‘oz xatni o‘qib, sovg‘ani archa ostiga qo‘ying`,
            'info',
            3600,
          );
        }
      },
      onExitHouse: () => {
        setInsideHouse(false);
        setActiveHouseId(null);
        setNoiseLevel(0);
      },
      onDeliverHouse: (houseId, giftType) => {
        soundEngine.playGiftPlaced();
        const gift = GIFT_MAP[giftType];
        const house = HOUSE_MAP[houseId];

        setInventoryCounts((prev) => {
          const next = { ...prev, [giftType]: Math.max(0, (prev[giftType] ?? 0) - 1) };
          if (next[giftType] <= 0) {
            const fallback = GIFT_CATALOG.find((g) => (next[g.id] ?? 0) > 0)?.id ?? null;
            setSelectedGiftType(fallback);
            sceneRef.current?.setSelectedGiftType(fallback);
          }
          return next;
        });

        setSave((prev) => {
          if (prev.deliveredHouses.includes(houseId)) return prev;
          const nextDelivered = [...prev.deliveredHouses, houseId];
          const nextCoins = prev.coins + 50;
          const nextSpirit = Math.min(100, prev.spirit + 6);

          if (nextDelivered.length >= TOTAL_HOUSES && missionStatusRef.current === 'playing') {
            setMissionStatus('won');
            setScoreSavedForRun(false);
            sceneRef.current?.exitPointerLock(true);
            sceneRef.current?.launchCelebrationFireworks(8);
            soundEngine.playVictory();
          }

          return {
            ...prev,
            coins: nextCoins,
            spirit: nextSpirit,
            deliveredHouses: nextDelivered,
          };
        });

        showToast(
          `#${house?.number ?? '?'} uyga "${gift.name}" yetkazildi! +50 tanga`,
          'good',
          3400,
        );
      },
      onWrongGift: (houseId, expected, selected) => {
        soundEngine.playWrongGift();
        const house = HOUSE_MAP[houseId];
        const expName = GIFT_MAP[expected]?.name ?? expected;
        if (!selected) {
          showToast(
            `Qo‘lingizda sovg‘a yo‘q! #${house?.number ?? '?'} uy "${expName}" so‘ragan — aravadan oling ([E]).`,
            'warn',
            4400,
          );
          return;
        }
        const selName = GIFT_MAP[selected]?.name ?? selected;
        showToast(
          `#${house?.number ?? '?'} uy "${expName}" so‘ragan (qo‘lda: ${selName}). [B] bilan almashtiring!`,
          'warn',
          4200,
        );
      },
      onReadNote: (houseId) => {
        soundEngine.playPaperRustle();
        sceneRef.current?.exitPointerLock(true);
        sceneRef.current?.setUiBlocked(true);
        setPaperHouseId(houseId);
      },
      onEatCookies: () => {
        soundEngine.playCookieEat();
        setSave((prev) => ({
          ...prev,
          coins: prev.coins + 25,
          cookiesEaten: prev.cookiesEaten + 1,
        }));
        showToast('Sut va pechenye! +25 tanga va 20s tezlik', 'good');
      },
      onNoiseUpdate: (level) => {
        setNoiseLevel(level);
      },
      onWakeWarning: () => {
        showToast('Ehtiyot bo‘ling! Sekinroq yuring, uy egasi uyg‘onmoqda!', 'warn', 2600);
      },
      onWokeSleeper: () => {
        soundEngine.playWakeAlert();
        showToast('Uxlab yotgan kishi uyg‘ondi! Tashqariga chiqarildingiz', 'warn', 3400);
      },
      onBoostUpdate: (secondsLeft) => {
        setBoostSecondsLeft(secondsLeft);
      },
      onSleighStateChange: (riding) => {
        setRidingSleigh(riding);
        if (riding) {
          soundEngine.playSleighBells();
          showToast('Bug‘uli chana! Space — uchish, Shift — tezlik, R — tushish', 'info', 3000);
        }
      },
      onOpenSleigh: () => {
        sceneRef.current?.exitPointerLock(true);
        setSettingsOpen(false);
        setLeaderboardOpen(false);
        setPaperHouseId(null);
        setInventoryTab('sleigh');
        setInventoryOpen(true);
      },
      onPerspectiveChange: (next) => {
        setPerspective(next);
      },
      onWindGustChange: (active) => {
        setWindGustActive(active);
      },
      onMinimapSnapshot: (snap) => {
        setMinimapSnapshot(snap);
      },
      onUpgradeTree: () => {
        upgradeTreeRef.current();
      },
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });

    sceneRef.current = scene;
    scene.setTimeMode('night');
    scene.setWeatherMode(saveRef.current.weatherMode);
    scene.setSelectedGiftType(null);
    scene.syncSleighCargo(createInitialSleighStock());
    scene.syncCollectedGifts(saveRef.current.collectedGifts);
    scene.syncDeliveredHouses(saveRef.current.deliveredHouses);
    scene.setTreeLevel(saveRef.current.treeLevel);
    scene.setUiBlocked(true);
    scene.start();

    soundEngine.setMuted(saveRef.current.muted);
    musicEngine.setMuted(saveRef.current.muted);

    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      musicEngine.stopMusic();
      soundEngine.dispose();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [showToast]);

  // Keep scene blocked state synced with modals / end screens
  useEffect(() => {
    const blocked =
      anyModalOpen || missionStatus === 'morning_caught' || missionStatus === 'won';
    sceneRef.current?.setUiBlocked(blocked);
  }, [anyModalOpen, missionStatus]);

  // Track relaxed session elapsed time only for optional victory leaderboard
  useEffect(() => {
    if (missionStatus !== 'playing' || anyModalOpen) return;

    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
    }, 1000);

    return () => window.clearInterval(id);
  }, [missionStatus, anyModalOpen]);

  // Keep 3D gifts stacked inside sleigh synchronized with remaining sleigh stock
  useEffect(() => {
    sceneRef.current?.syncSleighCargo(sleighStock);
  }, [sleighStock]);

  const inventoryCountsRef = useRef(inventoryCounts);
  inventoryCountsRef.current = inventoryCounts;

  const handleSelectGift = useCallback(
    (giftType: GiftTypeId) => {
      if ((inventoryCountsRef.current[giftType] ?? 0) <= 0) {
        soundEngine.playWrongGift();
        const gift = GIFT_MAP[giftType];
        showToast(
          `"${gift.name}" inventarda yo‘q — Qorbobo aravasidan oling ([E]).`,
          'warn',
          2800,
        );
        return;
      }
      setSelectedGiftType(giftType);
      sceneRef.current?.setSelectedGiftType(giftType);
      const gift = GIFT_MAP[giftType];
      showToast(`Qo‘ldagi sovg‘a: ${gift.name}`, 'info', 1800);
    },
    [showToast],
  );

  const handleTakeFromSleigh = useCallback(
    (giftType: GiftTypeId) => {
      const available = sleighStock[giftType] ?? 0;
      if (available <= 0) return;
      soundEngine.playCollectGift();
      setSleighStock((prev) => ({
        ...prev,
        [giftType]: Math.max(0, (prev[giftType] ?? 0) - 1),
      }));
      setInventoryCounts((prev) => ({
        ...prev,
        [giftType]: (prev[giftType] ?? 0) + 1,
      }));
      setSelectedGiftType(giftType);
      sceneRef.current?.setSelectedGiftType(giftType);
      const gift = GIFT_MAP[giftType];
      showToast(`Aravadan "${gift.name}" olindi!`, 'good', 2200);
    },
    [showToast, sleighStock],
  );

  const handleTakeAllFromSleigh = useCallback(() => {
    const total = countTotalGifts(sleighStock);
    if (total <= 0) return;
    soundEngine.playCollectGift();
    setInventoryCounts((prev) => {
      const next = { ...prev };
      for (const item of GIFT_CATALOG) {
        next[item.id] = (next[item.id] ?? 0) + (sleighStock[item.id] ?? 0);
      }
      return next;
    });
    const firstAvailable = GIFT_CATALOG.find((g) => (sleighStock[g.id] ?? 0) > 0)?.id ?? null;
    if (!selectedGiftType && firstAvailable) {
      setSelectedGiftType(firstAvailable);
      sceneRef.current?.setSelectedGiftType(firstAvailable);
    }
    setSleighStock(createEmptyGiftCounts());
    showToast(`Barcha ${total} ta sovg‘a inventarga olindi!`, 'good', 2800);
  }, [selectedGiftType, showToast, sleighStock]);

  const handleUpgradeTree = useCallback(() => {
    const current = saveRef.current;
    if (current.treeLevel >= MAX_TREE_LEVEL) {
      showToast(`Archa allaqachon eng yuqori (${MAX_TREE_LEVEL}/${MAX_TREE_LEVEL}) darajada!`, 'info', 2200);
      return;
    }
    const cost = TREE_UPGRADE_COSTS[current.treeLevel] ?? 450;
    if (current.coins < cost) {
      showToast(`Yetarli tanga yo‘q! Kerak: ${cost} tanga (sizda: ${current.coins})`, 'warn', 2800);
      soundEngine.playWrongGift();
      return;
    }
    const nextLevel = current.treeLevel + 1;
    setSave((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - cost),
      spirit: Math.min(100, prev.spirit + 8),
      treeLevel: nextLevel,
    }));
    sceneRef.current?.setTreeLevel(nextLevel);
    sceneRef.current?.launchCelebrationFireworks(
      nextLevel === MAX_TREE_LEVEL ? 10 : nextLevel >= 6 ? 5 : 3,
    );
    soundEngine.playVictory();
    const desc = TREE_LEVEL_DESCRIPTIONS[nextLevel] ?? 'Yangi bayram bezaklari qo‘shildi!';
    showToast(
      `Archa ${nextLevel}/${MAX_TREE_LEVEL}-darajaga bezatildi! ${desc}`,
      'good',
      3800,
    );
  }, [showToast]);
  upgradeTreeRef.current = handleUpgradeTree;

  const handleStartMission = useCallback(() => {
    setWelcomeOpen(false);
    setInventoryOpen(false);
    setPaperHouseId(null);
    setLeaderboardOpen(false);
    setSettingsOpen(false);
    setElapsedSeconds(0);
    setScoreSavedForRun(false);
    setInsideHouse(false);
    setActiveHouseId(null);
    setNoiseLevel(0);
    setRidingSleigh(false);
    setBoostSecondsLeft(0);
    const fullSleigh = createInitialSleighStock();
    setInventoryCounts(createEmptyGiftCounts());
    setSleighStock(fullSleigh);
    setSelectedGiftType(null);
    setSave((prev) => ({ ...prev, deliveredHouses: [], timeMode: 'night' }));

    const scene = sceneRef.current;
    if (scene) {
      scene.setTimeMode('night');
      scene.setWeatherMode(save.weatherMode);
      scene.setSelectedGiftType(null);
      scene.syncSleighCargo(fullSleigh);
      scene.syncDeliveredHouses([]);
      scene.resetMission();
      scene.setUiBlocked(false);
      if (!showTouchControls) {
        scene.requestPointerLock();
      }
    }

    setMissionStatus('playing');
    soundEngine.setMuted(save.muted);
    musicEngine.setMuted(save.muted);
    musicEngine.startMusic();
    showToast('Inventar bo‘sh! Hamma 22 ta sovg‘a Qorbobo aravasida — borib [E] bosing', 'info', 4200);
  }, [save.muted, save.weatherMode, showToast, showTouchControls]);

  const handleSaveScore = useCallback(() => {
    if (scoreSavedForRun) return;
    const status = missionStatus === 'won' ? 'won' : 'morning_caught';
    const updated = saveLeaderboardEntry({
      playerName: playerName.trim() || 'Qorbobo',
      delivered: save.deliveredHouses.length,
      totalHouses: TOTAL_HOUSES,
      timeUsedSeconds: elapsedSeconds,
      coins: save.coins,
      status,
    });
    setLeaderboard(updated);
    setScoreSavedForRun(true);
    showToast('Natija rekordlar jadvaliga saqlandi!', 'good');
  }, [elapsedSeconds, missionStatus, playerName, save.coins, save.deliveredHouses.length, scoreSavedForRun, showToast]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const muted = !prev.muted;
      soundEngine.setMuted(muted);
      musicEngine.setMuted(muted);
      if (!muted && missionStatus === 'playing') {
        musicEngine.startMusic();
      }
      return { ...prev, muted };
    });
  }, [missionStatus]);

  const handleSetTimeMode = useCallback((mode: TimeMode) => {
    setSave((prev) => ({ ...prev, timeMode: mode }));
    sceneRef.current?.setTimeMode(mode);
  }, []);

  const handleSetWeatherMode = useCallback((mode: WeatherMode) => {
    setSave((prev) => ({ ...prev, weatherMode: mode }));
    sceneRef.current?.setWeatherMode(mode);
  }, []);

  const handleCycleWeather = useCallback(() => {
    const order: WeatherMode[] = ['gentle', 'storm', 'clear'];
    const next = order[(order.indexOf(save.weatherMode) + 1) % order.length];
    handleSetWeatherMode(next);
    const label =
      next === 'storm' ? 'Qor bo‘roni' : next === 'clear' ? 'Ochiq osmon' : 'Yengil qor';
    showToast(`Ob-havo: ${label}`, 'info', 2000);
  }, [handleSetWeatherMode, save.weatherMode, showToast]);

  const handleToggleCameraMode = useCallback(() => {
    setCameraMode((prev) => {
      const next = prev === 'follow' ? 'free' : 'follow';
      sceneRef.current?.setCameraMode(next);
      showToast(next === 'free' ? 'Erkin kamera' : 'Qahramon kamerasi', 'info', 1600);
      return next;
    });
  }, [showToast]);

  const handleTogglePerspective = useCallback(() => {
    sceneRef.current?.toggleViewPerspective();
  }, []);

  const handleOpenInventory = useCallback((tab: 'gifts' | 'sleigh' | 'houses' = 'gifts') => {
    sceneRef.current?.exitPointerLock(true);
    setInventoryTab(tab);
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setPaperHouseId(null);
    setInventoryOpen(true);
  }, []);

  const handleResumeLock = useCallback(() => {
    if (missionStatus === 'playing' && !showTouchControls) {
      sceneRef.current?.requestPointerLock();
    }
  }, [missionStatus, showTouchControls]);

  // App-level keyboard shortcuts (avoid duplicating E/C/R/Space handled by VillageScene)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Escape') {
        if (paperHouseId !== null) {
          setPaperHouseId(null);
          handleResumeLock();
        } else if (inventoryOpen) {
          setInventoryOpen(false);
          handleResumeLock();
        } else if (leaderboardOpen) {
          setLeaderboardOpen(false);
          if (missionStatus === 'playing') handleResumeLock();
        } else if (settingsOpen) {
          setSettingsOpen(false);
          handleResumeLock();
        } else if (!welcomeOpen && missionStatus === 'playing') {
          sceneRef.current?.exitPointerLock(true);
          setSettingsOpen(true);
        }
        return;
      }

      if (welcomeOpen || missionStatus === 'morning_caught' || missionStatus === 'won') return;

      if (e.code === 'KeyB') {
        e.preventDefault();
        if (inventoryOpen) {
          setInventoryOpen(false);
          handleResumeLock();
        } else {
          handleOpenInventory('gifts');
        }
      } else if (e.code === 'KeyV') {
        handleToggleCameraMode();
      } else if (e.code === 'KeyF') {
        handleCycleWeather();
      } else if (e.code === 'KeyM') {
        handleToggleMute();
      } else if (e.code.startsWith('Digit')) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (idx >= 0 && idx < GIFT_CATALOG.length) {
          handleSelectGift(GIFT_CATALOG[idx].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleCycleWeather,
    handleOpenInventory,
    handleResumeLock,
    handleSelectGift,
    handleToggleCameraMode,
    handleToggleMute,
    inventoryOpen,
    leaderboardOpen,
    missionStatus,
    paperHouseId,
    settingsOpen,
    welcomeOpen,
  ]);

  const activeHouseNumber = activeHouseId ? HOUSE_MAP[activeHouseId]?.number ?? null : null;
  const nearSleigh = actionPrompt?.type === 'open_sleigh';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-[#060b19] ${
        pointerLocked && !anyModalOpen ? 'canvas-locked' : ''
      }`}
    >
      {/* Isolated Three.js Mount */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        onClick={() => {
          if (
            missionStatus === 'playing' &&
            !anyModalOpen &&
            !showTouchControls &&
            !pointerLocked
          ) {
            sceneRef.current?.requestPointerLock();
          }
        }}
      />

      {/* Active HUD */}
      {!welcomeOpen && (
        <HUD
          coins={save.coins}
          deliveredCount={save.deliveredHouses.length}
          missionStatus={missionStatus}
          minimapSnapshot={minimapSnapshot}
          insideHouse={insideHouse}
          activeHouseNumber={activeHouseNumber}
          noiseLevel={noiseLevel}
          ridingSleigh={ridingSleigh}
          boostSecondsLeft={boostSecondsLeft}
          windGustActive={windGustActive}
          stormActive={save.weatherMode === 'storm'}
          toastMessage={toast}
          actionPrompt={actionPrompt}
          pointerLocked={pointerLocked}
          perspective={perspective}
          onOpenInventory={handleOpenInventory}
          onOpenLeaderboard={() => {
            sceneRef.current?.exitPointerLock(true);
            setSettingsOpen(false);
            setInventoryOpen(false);
            setLeaderboardOpen(true);
          }}
          onOpenSettings={() => {
            sceneRef.current?.exitPointerLock(true);
            setInventoryOpen(false);
            setLeaderboardOpen(false);
            setSettingsOpen(true);
          }}
          onTriggerAction={() => sceneRef.current?.triggerAction()}
        />
      )}

      {/* Mobile Touch Controls */}
      {!welcomeOpen && !anyModalOpen && missionStatus === 'playing' && (
        <MobileControls
          visible={showTouchControls}
          onMoveChange={(dx, dz) => sceneRef.current?.setMobileInput({ x: dx, y: dz })}
          onLookDelta={(dx, dy) => sceneRef.current?.addLookDelta(dx, dy)}
          onAction={() => sceneRef.current?.triggerAction()}
          onThrowSnowball={() => sceneRef.current?.throwSnowball()}
          onTogglePerspective={handleTogglePerspective}
          onOpenInventory={() => handleOpenInventory('gifts')}
          onJumpChange={(pressed) => sceneRef.current?.setMobileJump(pressed)}
        />
      )}

      {/* Welcome Modal */}
      <WelcomeModal
        open={welcomeOpen}
        onStart={handleStartMission}
        onOpenLeaderboard={() => {
          setLeaderboardOpen(true);
        }}
      />

      {/* Inventory Modal (B) */}
      <InventoryModal
        open={inventoryOpen}
        initialTab={inventoryTab}
        selectedGiftType={selectedGiftType}
        inventoryCounts={inventoryCounts}
        sleighStock={sleighStock}
        nearSleigh={nearSleigh}
        deliveredHouses={save.deliveredHouses}
        collectedGifts={save.collectedGifts}
        cookiesEaten={save.cookiesEaten}
        boostSecondsLeft={boostSecondsLeft}
        activeHouseId={activeHouseId}
        coins={save.coins}
        treeLevel={save.treeLevel}
        onSelectGift={handleSelectGift}
        onTakeFromSleigh={handleTakeFromSleigh}
        onTakeAllFromSleigh={handleTakeAllFromSleigh}
        onUpgradeTree={handleUpgradeTree}
        onClose={() => {
          setInventoryOpen(false);
          handleResumeLock();
        }}
      />

      {/* Paper Wish Letter Modal */}
      <PaperLetterModal
        houseId={paperHouseId}
        selectedGiftType={selectedGiftType}
        ownedCount={
          paperHouseId && HOUSE_MAP[paperHouseId]
            ? inventoryCounts[HOUSE_MAP[paperHouseId].giftType] ?? 0
            : 0
        }
        onEquipGift={handleSelectGift}
        onClose={() => {
          setPaperHouseId(null);
          handleResumeLock();
        }}
      />

      {/* Leaderboard Modal */}
      <LeaderboardModal
        open={leaderboardOpen}
        entries={leaderboard}
        onClear={() => {
          clearLeaderboard();
          setLeaderboard([]);
          showToast('Rekordlar tozalandi', 'info', 2000);
        }}
        onClose={() => {
          setLeaderboardOpen(false);
          if (!welcomeOpen && missionStatus === 'playing') handleResumeLock();
        }}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        timeMode={save.timeMode}
        weatherMode={save.weatherMode}
        perspective={perspective}
        cameraMode={cameraMode}
        muted={save.muted}
        showTouchControls={showTouchControls}
        onSetTimeMode={handleSetTimeMode}
        onSetWeatherMode={handleSetWeatherMode}
        onTogglePerspective={handleTogglePerspective}
        onToggleCameraMode={handleToggleCameraMode}
        onZoom={(delta) => sceneRef.current?.zoomBy(delta * 4)}
        onToggleMute={handleToggleMute}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onRestartMission={handleStartMission}
        onResume={() => {
          setSettingsOpen(false);
          handleResumeLock();
        }}
      />

      {/* Victory Overlay */}
      {missionStatus === 'won' && !leaderboardOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4">
          <div className="hud-surface w-full max-w-md rounded-2xl border-emerald-400/40 p-6 text-center shadow-2xl">
            <Trophy className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="font-display mt-2 text-2xl font-bold text-white">
              Tabriklaymiz, Qorbobo!
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Barcha <span className="font-mono-num font-bold text-white">{TOTAL_HOUSES} ta</span>{' '}
              uyga sovg‘alar muvaffaqiyatli yetkazildi!
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs">
              <div>
                <div className="text-slate-400">Sarflangan vaqt</div>
                <div className="font-mono-num mt-0.5 text-sm font-bold text-white">
                  {formatSeconds(elapsedSeconds)}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Tanga</div>
                <div className="font-mono-num mt-0.5 text-sm font-bold text-amber-300">
                  {save.coins}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {!scoreSavedForRun ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={24}
                    placeholder="Ismingiz"
                    className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveScore}
                    className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Saqlash
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/15 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-400/25"
                >
                  <Trophy className="h-4 w-4" />
                  Rekordlarni ko‘rish
                </button>
              )}

              <button
                type="button"
                onClick={handleStartMission}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
              >
                <RotateCcw className="h-4 w-4" />
                Yana o‘ynash
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Notice */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 text-center">
          <div className="hud-surface max-w-sm rounded-xl p-5">
            <h3 className="font-display text-lg font-bold text-white">Grafika qayta tiklanmoqda</h3>
            <p className="mt-1.5 text-xs text-slate-300">
              3D tasvir vaqtincha to‘xtadi. Bir necha soniya kuting yoki sahifani yangilang.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
