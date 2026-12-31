import { Trash2, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { formatSeconds } from '../data/gameData';
import type { LeaderboardEntry } from '../types/game';

interface LeaderboardModalProps {
  open: boolean;
  entries: LeaderboardEntry[];
  onClear: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  open,
  entries,
  onClear,
  onClose,
}: LeaderboardModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        className="hud-surface flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Rekordlar jadvali
              </h2>
              <p className="text-[11px] text-slate-400">
                Natijalar ushbu qurilmada saqlanadi
              </p>
            </div>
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

        <div className="flex-1 overflow-y-auto p-5">
          {entries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/15 py-10 text-center text-sm text-slate-400">
              Hali rekordlar yo‘q. 22 ta uyga sovg‘a tarqatib, birinchi natijani qo‘ying!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2 pr-2 font-medium">#</th>
                    <th className="py-2 px-2 font-medium">O‘yinchi</th>
                    <th className="py-2 px-2 font-medium">Uylar</th>
                    <th className="py-2 px-2 font-medium">Vaqt</th>
                    <th className="py-2 px-2 font-medium">Tanga</th>
                    <th className="py-2 pl-2 text-right font-medium">Natija</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {entries.map((entry, i) => (
                    <tr key={entry.id} className={i === 0 ? 'bg-amber-400/[0.07]' : ''}>
                      <td className="py-2.5 pr-2 font-mono-num font-bold text-amber-300">
                        {i + 1}
                      </td>
                      <td className="py-2.5 px-2 font-medium text-white">
                        {entry.playerName}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-slate-200">
                        {entry.delivered}/{entry.totalHouses}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-slate-200">
                        {formatSeconds(entry.timeUsedSeconds)}
                      </td>
                      <td className="py-2.5 px-2 font-mono-num text-amber-200">
                        {entry.coins}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        {entry.status === 'won' ? (
                          <span className="text-emerald-300">G‘alaba</span>
                        ) : (
                          <span className="text-rose-300">Ertalab</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
          <div>
            {entries.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Tozalash
              </button>
            )}
            {confirmClear && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-200">O‘chirilsinmi?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="rounded-md bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
                >
                  Ha
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/15"
                >
                  Yo‘q
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/15"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
