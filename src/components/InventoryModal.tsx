import { ArrowDownToLine, Check, Coins, Gift, Home, Package, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  countTotalGifts,
  GIFT_CATALOG,
  GIFT_MAP,
  HOUSE_CONFIGS,
  INITIAL_GIFT_POSITIONS,
  MAX_TREE_LEVEL,
  TOTAL_HOUSES,
  TREE_LEVEL_DESCRIPTIONS,
  TREE_UPGRADE_COSTS,
} from '../data/gameData';
import type { GiftTypeId } from '../types/game';

interface InventoryModalProps {
  open: boolean;
  initialTab?: 'gifts' | 'sleigh' | 'houses';
  selectedGiftType: GiftTypeId | null;
  inventoryCounts: Record<GiftTypeId, number>;
  sleighStock: Record<GiftTypeId, number>;
  nearSleigh: boolean;
  deliveredHouses: string[];
  collectedGifts: string[];
  cookiesEaten: number;
  boostSecondsLeft: number;
  activeHouseId: string | null;
  coins: number;
  treeLevel: number;
  onSelectGift: (giftType: GiftTypeId) => void;
  onTakeFromSleigh: (giftType: GiftTypeId) => void;
  onTakeAllFromSleigh: () => void;
  onUpgradeTree: () => void;
  onClose: () => void;
}

export function InventoryModal({
  open,
  initialTab = 'gifts',
  selectedGiftType,
  inventoryCounts,
  sleighStock,
  nearSleigh,
  deliveredHouses,
  collectedGifts,
  cookiesEaten,
  boostSecondsLeft,
  activeHouseId,
  coins,
  treeLevel,
  onSelectGift,
  onTakeFromSleigh,
  onTakeAllFromSleigh,
  onUpgradeTree,
  onClose,
}: InventoryModalProps) {
  const [tab, setTab] = useState<'gifts' | 'sleigh' | 'houses'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const deliveredSet = new Set(deliveredHouses);
  const activeGift = selectedGiftType ? GIFT_MAP[selectedGiftType] : null;
  const totalInv = countTotalGifts(inventoryCounts);
  const totalSleigh = countTotalGifts(sleighStock);

  const ownedGifts = GIFT_CATALOG.filter((g) => (inventoryCounts[g.id] ?? 0) > 0);
  const sleighGifts = GIFT_CATALOG.filter((g) => (sleighStock[g.id] ?? 0) > 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        className="hud-surface flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Qorbobo Inventari{' '}
              <span className="font-mono-num text-xs font-normal text-amber-300">[B]</span>
            </h2>
            <p className="text-xs text-slate-300">
              Qo‘ldagi sovg‘a:{' '}
              {activeGift ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm border border-white/30"
                    style={{ backgroundColor: activeGift.hex }}
                  />
                  {activeGift.name} (×{inventoryCounts[activeGift.id] ?? 0})
                </span>
              ) : (
                <span className="font-medium text-slate-400">Yo‘q (bo‘sh)</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            aria-label="Yopish"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('gifts')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === 'gifts'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Gift className="h-4 w-4" />
              Inventar ({totalInv})
            </button>
            <button
              type="button"
              onClick={() => setTab('sleigh')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === 'sleigh'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Package className="h-4 w-4" />
              Arava ({totalSleigh})
            </button>
            <button
              type="button"
              onClick={() => setTab('houses')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === 'houses'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Home className="h-4 w-4" />
              Uylar ({deliveredHouses.length}/{TOTAL_HOUSES})
            </button>
          </div>

          <div className="hidden items-center gap-3 text-xs text-slate-300 sm:flex">
            <span className="font-mono-num">
              <Package className="mr-1 inline h-3.5 w-3.5 text-sky-300" />
              {collectedGifts.length}/{INITIAL_GIFT_POSITIONS.length}
            </span>
            <span className="font-mono-num">Pechenye: {cookiesEaten}</span>
            {boostSecondsLeft > 0 && (
              <span className="font-mono-num text-amber-300">
                Tezlik: {Math.ceil(boostSecondsLeft)}s
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'gifts' && (
            <>
              {ownedGifts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-5 py-9 text-center">
                  <Gift className="mx-auto h-9 w-9 text-slate-400" />
                  <h3 className="mt-2.5 text-sm font-bold text-white">
                    Inventaringiz hozircha bo‘sh
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-300">
                    Barcha <span className="font-mono-num font-semibold text-white">{totalSleigh} ta</span>{' '}
                    sovg‘a Qorboboning katta aravasi ichida! Aravaga borib{' '}
                    <span className="font-mono-num font-semibold text-amber-300">[E]</span> bosing
                    va kerakli sovg‘alarni oling.
                  </p>
                  {nearSleigh && totalSleigh > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab('sleigh')}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                    >
                      <ArrowDownToLine className="h-4 w-4" />
                      Aravadan sovg‘a olish ({totalSleigh})
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {ownedGifts.map((gift) => {
                      const count = inventoryCounts[gift.id] ?? 0;
                      const isSelected = gift.id === selectedGiftType;
                      return (
                        <button
                          key={gift.id}
                          type="button"
                          onClick={() => {
                            onSelectGift(gift.id);
                            onClose();
                          }}
                          className={`group flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                            isSelected
                              ? 'border-amber-400 bg-amber-400/15'
                              : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="flex w-full items-start justify-between">
                            <div
                              className="relative h-10 w-10 rounded-md border border-white/25 shadow-inner"
                              style={{ backgroundColor: gift.hex }}
                            >
                              <span
                                className="absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2"
                                style={{ backgroundColor: gift.ribbonHex }}
                              />
                              <span
                                className="absolute right-0 left-0 top-1/2 h-1.5 -translate-y-1/2"
                                style={{ backgroundColor: gift.ribbonHex }}
                              />
                            </div>
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300">
                              ×{count}
                            </span>
                          </div>
                          <div className="mt-2.5 flex w-full items-center justify-between gap-1">
                            <span className="truncate text-sm font-semibold text-white">
                              {gift.name}
                            </span>
                            {isSelected && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
                            {gift.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs text-slate-400">
                    Qo‘lingizga olish uchun sovg‘a ustiga bosing. Yana kerak bo‘lsa Qorbobo
                    aravasidan oling.
                  </p>
                </>
              )}

              {/* Central Christmas Tree Decoration Upgrade (1..10) */}
              <div className="mt-4 flex flex-col gap-2.5 rounded-lg border border-amber-400/25 bg-amber-400/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    Markaziy archa ·{' '}
                    <span className="font-mono-num text-amber-300">
                      {treeLevel}/{MAX_TREE_LEVEL}
                    </span>{' '}
                    daraja
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {treeLevel < MAX_TREE_LEVEL
                      ? `${treeLevel + 1}-daraja: ${TREE_LEVEL_DESCRIPTIONS[treeLevel + 1] ?? 'Yangi bezaklar va yorug‘lik.'}`
                      : 'Archa afsonaviy 10/10 darajada — butun qishloq porlab turibdi!'}
                  </p>
                  <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-[width] duration-200"
                      style={{ width: `${(treeLevel / MAX_TREE_LEVEL) * 100}%` }}
                    />
                  </div>
                </div>

                {treeLevel < MAX_TREE_LEVEL ? (
                  <button
                    type="button"
                    disabled={coins < (TREE_UPGRADE_COSTS[treeLevel] ?? 450)}
                    onClick={onUpgradeTree}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      coins >= (TREE_UPGRADE_COSTS[treeLevel] ?? 450)
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'cursor-not-allowed bg-white/10 text-slate-400'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    Bezatish ({TREE_UPGRADE_COSTS[treeLevel] ?? 450} tanga)
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-300">
                    <Check className="h-4 w-4" />
                    Maksimal
                  </span>
                )}
              </div>
            </>
          )}

          {tab === 'sleigh' && (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.08] px-3.5 py-2.5 text-xs">
                <div className="text-amber-100">
                  {nearSleigh
                    ? 'Siz Qorbobo aravasi yonidasiz! Kerakli sovg‘ani bosing yoki hammasini oling.'
                    : 'Sovg‘a olish uchun Qorboboning katta aravasiga yaqin boring ([E]).'}
                </div>
                {nearSleigh && totalSleigh > 0 && (
                  <button
                    type="button"
                    onClick={onTakeAllFromSleigh}
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                    Hammasini olish ({totalSleigh})
                  </button>
                )}
              </div>

              {sleighGifts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 py-10 text-center text-sm text-slate-400">
                  Aravadagi hamma sovg‘alar olingan! Ular inventaringizda yoki uylarga yetkazilgan.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {sleighGifts.map((gift) => {
                    const count = sleighStock[gift.id] ?? 0;
                    return (
                      <button
                        key={gift.id}
                        type="button"
                        disabled={!nearSleigh}
                        onClick={() => onTakeFromSleigh(gift.id)}
                        className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                          nearSleigh
                            ? 'border-white/15 bg-white/[0.05] hover:border-amber-400 hover:bg-amber-400/10'
                            : 'cursor-not-allowed border-white/10 bg-white/[0.02] opacity-70'
                        }`}
                      >
                        <div className="flex w-full items-start justify-between">
                          <div
                            className="relative h-10 w-10 rounded-md border border-white/25 shadow-inner"
                            style={{ backgroundColor: gift.hex }}
                          >
                            <span
                              className="absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2"
                              style={{ backgroundColor: gift.ribbonHex }}
                            />
                            <span
                              className="absolute right-0 left-0 top-1/2 h-1.5 -translate-y-1/2"
                              style={{ backgroundColor: gift.ribbonHex }}
                            />
                          </div>
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-sky-200">
                            ×{count}
                          </span>
                        </div>
                        <div className="mt-2.5 w-full truncate text-sm font-semibold text-white">
                          {gift.name}
                        </div>
                        <div className="mt-1 text-[11px] text-amber-300">
                          {nearSleigh ? '+1 inventarga olish' : 'Arava ichida'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'houses' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2 pr-2 font-medium">#</th>
                    <th className="py-2 px-2 font-medium">Bola</th>
                    <th className="py-2 px-2 font-medium">So‘ralgan sovg‘a</th>
                    <th className="py-2 px-2 font-medium">Holat</th>
                    <th className="py-2 pl-2 text-right font-medium">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {HOUSE_CONFIGS.map((house) => {
                    const gift = GIFT_MAP[house.giftType];
                    const isDelivered = deliveredSet.has(house.id);
                    const isCurrent = activeHouseId === house.id;
                    const invCount = inventoryCounts[house.giftType] ?? 0;
                    const sleighCount = sleighStock[house.giftType] ?? 0;
                    const isSelected = selectedGiftType === house.giftType && invCount > 0;
                    return (
                      <tr
                        key={house.id}
                        className={`${
                          isCurrent
                            ? 'bg-sky-400/10'
                            : isDelivered
                            ? 'opacity-65'
                            : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <td className="py-2 pr-2 font-mono-num font-semibold text-white">
                          #{house.number}
                        </td>
                        <td className="py-2 px-2 text-slate-100">{house.childName}</td>
                        <td className="py-2 px-2">
                          <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-sm border border-white/30"
                              style={{ backgroundColor: gift.hex }}
                            />
                            {gift.name}
                          </span>
                        </td>
                        <td className="py-2 px-2">
                          {isDelivered ? (
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <Check className="h-3.5 w-3.5" />
                              Yetkazildi
                            </span>
                          ) : invCount > 0 ? (
                            <span className="text-emerald-300">Inventarda (×{invCount})</span>
                          ) : (
                            <span className="text-amber-300">Aravada ({sleighCount})</span>
                          )}
                        </td>
                        <td className="py-2 pl-2 text-right">
                          {!isDelivered && invCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectGift(house.giftType);
                                onClose();
                              }}
                              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                isSelected
                                  ? 'bg-emerald-500/20 text-emerald-200'
                                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              }`}
                            >
                              {isSelected ? 'Qo‘lda' : 'Olish'}
                            </button>
                          )}
                          {!isDelivered && invCount === 0 && nearSleigh && sleighCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onTakeFromSleigh(house.giftType)}
                              className="rounded-md bg-sky-400 px-2.5 py-1 text-[11px] font-medium text-slate-950 hover:bg-sky-300"
                            >
                              Aravadan olish
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
