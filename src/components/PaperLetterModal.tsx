import { Gift, X } from 'lucide-react';
import { GIFT_MAP, HOUSE_MAP } from '../data/gameData';
import type { GiftTypeId } from '../types/game';

interface PaperLetterModalProps {
  houseId: string | null;
  selectedGiftType: GiftTypeId | null;
  ownedCount: number;
  onEquipGift: (giftType: GiftTypeId) => void;
  onClose: () => void;
}

export function PaperLetterModal({
  houseId,
  selectedGiftType,
  ownedCount,
  onEquipGift,
  onClose,
}: PaperLetterModalProps) {
  if (!houseId) return null;
  const house = HOUSE_MAP[houseId];
  if (!house) return null;
  const gift = GIFT_MAP[house.giftType];
  const alreadyHolding = selectedGiftType === house.giftType && ownedCount > 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4"
      onClick={onClose}
    >
      <div
        className="paper-note relative w-full max-w-md rounded-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-md border border-[#cbb087] text-[#5c4028] hover:bg-[#eadcc1]"
          aria-label="Yopish"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b border-[#d4be98] pb-3 pr-8">
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#8a5d2e]">
            Uy #{house.number} · Bolaning xati
          </div>
          <h3 className="font-display mt-0.5 text-xl font-bold text-[#2c1e12]">
            {house.childName}ning tilagi
          </h3>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed text-[#3a2818]">
          {house.noteMessage}
        </p>

        <div className="mt-5 flex items-center gap-3 rounded-lg border border-[#d4be98] bg-[#efe1c5] p-3">
          <div
            className="relative h-10 w-10 shrink-0 rounded-md border border-black/20"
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
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#7b552c]">Kerakli sovg‘a</div>
            <div className="truncate text-sm font-bold text-[#2c1e12]">{gift.name}</div>
          </div>
        </div>

        {ownedCount <= 0 && (
          <p className="mt-3 rounded-lg border border-[#d4be98] bg-[#f3e6cb] px-3 py-2 text-xs text-[#7b4319]">
            Bu sovg‘a inventaringizda yo‘q. Qorboboning katta aravasiga borib{' '}
            <span className="font-mono-num font-bold">[E]</span> orqali oling.
          </p>
        )}

        <div className="mt-5 flex items-center gap-2.5">
          {ownedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onEquipGift(house.giftType);
                onClose();
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#9f2a2b] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#842021]"
            >
              <Gift className="h-4 w-4" />
              {alreadyHolding ? 'Qo‘lda — davom etish' : `Shu sovg‘ani olish (×${ownedCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg border border-[#cbb087] px-4 py-2.5 text-sm font-medium text-[#4e3620] hover:bg-[#eadcc1] ${
              ownedCount <= 0 ? 'flex-1' : ''
            }`}
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
