import { Play, Trophy } from 'lucide-react';
import { TOTAL_HOUSES } from '../data/gameData';

interface WelcomeModalProps {
  open: boolean;
  onStart: () => void;
  onOpenLeaderboard: () => void;
}

export function WelcomeModal({
  open,
  onStart,
  onOpenLeaderboard,
}: WelcomeModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="hud-surface w-full max-w-lg rounded-2xl p-6 shadow-2xl sm:p-7">
        <div className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          3D Qishki Qishloq Sarguzashti
        </div>
        <h1 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Qorbobo: 22 Uy Missiyasi
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          Vaqt cheklovi yo‘q! Tungi qishloqda erkin sayr qiling, bug‘uli chanada uching, archani
          bezating — xohlasangiz{' '}
          <span className="font-mono-num font-semibold text-white">{TOTAL_HOUSES} ta</span> uyga
          mo‘ridan tushib, xatda yozilgan sovg‘ani archa ostiga qo‘ying.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-slate-200">
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
            <div className="font-semibold text-amber-300">Katta arava & Inventar</div>
            <div className="mt-0.5 text-slate-300">
              Inventar bo‘sh boshlanadi! Hamma sovg‘alar aravada — <span className="font-mono-num text-white">[E]</span> bilan oling.
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
            <div className="font-semibold text-sky-300">Bug‘uli chana</div>
            <div className="mt-0.5 text-slate-300">
              <span className="font-mono-num text-white">[R]</span> minish ·{' '}
              <span className="font-mono-num text-white">[Space]</span> sakrash/uchish ·{' '}
              <span className="font-mono-num text-white">[C]</span> 1-shaxs.
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
            <div className="font-semibold text-emerald-300">Shovqin nazorati</div>
            <div className="mt-0.5 text-slate-300">
              Ikkinchi xonada uxlayotgan kishini uyg‘otmaslikka harakat qiling.
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5">
            <div className="font-semibold text-rose-300">Erkin rejim</div>
            <div className="mt-0.5 text-slate-300">
              Shoshilish yo‘q: xohlasangiz sovg‘a tarqating, xohlasangiz qishloqni aylaning.
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-current" />
            O‘yinni boshlash
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            Rekordlar
          </button>
        </div>
      </div>
    </div>
  );
}
