import { Navigation2 } from 'lucide-react';
import type { MinimapSnapshot } from '../types/game';

interface CompassBarProps {
  snapshot: MinimapSnapshot | null;
}

export function CompassBar({ snapshot }: CompassBarProps) {
  const nearest = snapshot?.nearestHouse;
  if (!snapshot || snapshot.insideHouse || !nearest) return null;

  // Map relative angle (-180..180) to horizontal offset (-44%..44%) inside strip
  const clampedAngle = Math.max(-90, Math.min(90, nearest.angleDeg));
  const offsetPct = (clampedAngle / 90) * 42;

  return (
    <div className="hud-surface pointer-events-none flex min-w-[240px] max-w-[340px] flex-col gap-1 rounded-lg px-3 py-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <Navigation2
            className="h-3.5 w-3.5 shrink-0 text-amber-400"
            style={{ transform: `rotate(${nearest.angleDeg}deg)` }}
          />
          <span className="truncate font-semibold text-white">
            #{nearest.number} {nearest.childName}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-200">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm border border-white/30"
              style={{ backgroundColor: nearest.giftHex }}
            />
            {nearest.giftName}
          </span>
          <span className="font-mono-num text-[11px] font-semibold text-amber-300">
            {Math.round(nearest.distance)}m
          </span>
        </div>
      </div>

      {/* Linear bearing strip */}
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className="absolute top-0 left-1/2 h-full w-px bg-white/35" />
        <div
          className="absolute top-0 h-full w-2.5 -translate-x-1/2 rounded-full bg-amber-400 transition-[left] duration-75"
          style={{ left: `${50 + offsetPct}%` }}
        />
      </div>
    </div>
  );
}
