import {
  Briefcase,
  Coins,
  Gift,
  Settings,
  Trophy,
  Volume2,
  Wind,
  Zap,
} from 'lucide-react';
import { TOTAL_HOUSES } from '../data/gameData';
import type {
  ActionPrompt,
  MinimapSnapshot,
  MissionStatus,
  ViewPerspective,
} from '../types/game';
import { CompassBar } from './CompassBar';

interface HUDProps {
  coins: number;
  deliveredCount: number;
  missionStatus: MissionStatus;
  minimapSnapshot: MinimapSnapshot | null;
  insideHouse: boolean;
  activeHouseNumber: number | null;
  noiseLevel: number;
  ridingSleigh: boolean;
  boostSecondsLeft: number;
  windGustActive: boolean;
  stormActive: boolean;
  toastMessage: { text: string; tone: 'info' | 'good' | 'warn' } | null;
  actionPrompt: ActionPrompt | null;
  pointerLocked: boolean;
  perspective: ViewPerspective;
  onOpenInventory: (tab?: 'gifts' | 'sleigh' | 'houses') => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onTriggerAction: () => void;
}

export function HUD({
  coins,
  deliveredCount,
  missionStatus,
  minimapSnapshot,
  insideHouse,
  activeHouseNumber,
  noiseLevel,
  ridingSleigh,
  boostSecondsLeft,
  windGustActive,
  stormActive,
  toastMessage,
  actionPrompt,
  pointerLocked,
  perspective,
  onOpenInventory,
  onOpenLeaderboard,
  onOpenSettings,
  onTriggerAction,
}: HUDProps) {
  const hideMinimapForReveal = missionStatus === 'morning_caught';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-left: Greeting + Stats */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <div className="font-display text-lg font-extrabold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-2xl">
            Yangi yilingiz bilan!
          </div>
          <div className="hud-surface flex flex-wrap items-center gap-3 rounded-lg px-3 py-2 text-xs sm:gap-4 sm:text-sm">
            <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-amber-300">
              <Coins className="h-4 w-4 text-amber-400" />
              {coins}
            </span>
            <span className="h-4 w-px bg-white/15" />
            <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-white">
              <Gift className="h-4 w-4 text-emerald-400" />
              {deliveredCount}/{TOTAL_HOUSES}
            </span>
          </div>
        </div>

        {/* Top-center: Compass + Contextual Alerts */}
        <div className="hidden flex-1 flex-col items-center gap-2 md:flex">
          {!hideMinimapForReveal && <CompassBar snapshot={minimapSnapshot} />}

          {insideHouse && (
            <div className="hud-surface-warm flex w-64 flex-col gap-1.5 rounded-lg px-3 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-200">
                  Uy #{activeHouseNumber ?? '?'} · Ichkarida
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num text-slate-200">
                  <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                  {Math.round(noiseLevel)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    noiseLevel >= 70
                      ? 'bg-rose-400'
                      : noiseLevel >= 45
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, noiseLevel))}%` }}
                />
              </div>
            </div>
          )}

          {ridingSleigh && !insideHouse && (
            <div className="hud-surface rounded-lg px-3 py-1.5 text-xs text-amber-200">
              Chana: <span className="font-mono-num text-white">WASD</span> boshqarish ·{' '}
              <span className="font-mono-num text-white">Space</span> uchish ·{' '}
              <span className="font-mono-num text-white">Shift</span> tez ·{' '}
              <span className="font-mono-num text-white">E/R</span> tushish
            </div>
          )}

          <div className="flex items-center gap-2">
            {boostSecondsLeft > 0 && (
              <div className="hud-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                Tezlik <span className="font-mono-num">{Math.ceil(boostSecondsLeft)}s</span>
              </div>
            )}
            {(stormActive || windGustActive) && !insideHouse && (
              <div className="hud-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-sky-200">
                <Wind className="h-3.5 w-3.5 text-sky-300" />
                {windGustActive ? 'Kuchli shamol!' : 'Qor bo‘roni'}
              </div>
            )}
          </div>

          {toastMessage && (
            <div
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium shadow-lg ${
                toastMessage.tone === 'good'
                  ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-200'
                  : toastMessage.tone === 'warn'
                  ? 'border-rose-400/45 bg-rose-950/90 text-rose-200'
                  : 'hud-surface text-slate-100'
              }`}
            >
              {toastMessage.text}
            </div>
          )}
        </div>

        {/* Top-right: 3 single-line controls */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenInventory('gifts')}
            className="hud-surface inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium text-white transition-colors hover:border-amber-400/50 hover:bg-slate-800/90"
          >
            <Briefcase className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Inventar</span>
            <span className="font-mono-num text-[11px] text-amber-300">B</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="hud-surface inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium text-white transition-colors hover:border-amber-400/50 hover:bg-slate-800/90"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Rekordlar</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="hud-surface inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium text-white transition-colors hover:border-amber-400/50 hover:bg-slate-800/90"
            aria-label="Sozlamalar"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            <span className="hidden sm:inline">Sozlamalar</span>
          </button>
        </div>
      </div>

      {/* Mobile compact toast */}
      {toastMessage && (
        <div className="flex justify-center md:hidden">
          <div
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              toastMessage.tone === 'good'
                ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-200'
                : toastMessage.tone === 'warn'
                ? 'border-rose-400/45 bg-rose-950/90 text-rose-200'
                : 'hud-surface text-slate-100'
            }`}
          >
            {toastMessage.text}
          </div>
        </div>
      )}

      {/* Center Crosshair */}
      {(pointerLocked || perspective === 'first') && missionStatus === 'playing' && (
        <div className="crosshair" />
      )}

      {/* Bottom Row: Action Prompt */}
      <div className="flex items-end justify-center pb-1">
        {actionPrompt && missionStatus !== 'morning_caught' && (
          <button
            type="button"
            onClick={onTriggerAction}
            className="hud-surface pointer-events-auto flex items-center gap-2.5 rounded-lg border-amber-400/45 px-4 py-2.5 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-slate-800/95"
          >
            <span className="rounded bg-amber-400 px-2 py-0.5 font-mono-num text-xs font-bold text-slate-950">
              E
            </span>
            <span>{actionPrompt.label}</span>
            {actionPrompt.secondary && (
              <span className="hidden text-xs font-normal text-slate-300 sm:inline">
                · {actionPrompt.secondary}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
