import {
  Camera,
  CloudSnow,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  CameraMode,
  TimeMode,
  ViewPerspective,
  WeatherMode,
} from '../types/game';

interface SettingsModalProps {
  open: boolean;
  timeMode: TimeMode;
  weatherMode: WeatherMode;
  perspective: ViewPerspective;
  cameraMode: CameraMode;
  muted: boolean;
  showTouchControls: boolean;
  onSetTimeMode: (m: TimeMode) => void;
  onSetWeatherMode: (w: WeatherMode) => void;
  onTogglePerspective: () => void;
  onToggleCameraMode: () => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onRestartMission: () => void;
  onResume: () => void;
}

const TIME_OPTIONS: Array<{ id: TimeMode; label: string }> = [
  { id: 'night', label: 'Tun' },
  { id: 'sunset', label: 'Shom' },
  { id: 'day', label: 'Kun' },
  { id: 'auto', label: 'Avto' },
];

const WEATHER_OPTIONS: Array<{ id: WeatherMode; label: string }> = [
  { id: 'gentle', label: 'Yengil qor' },
  { id: 'storm', label: 'Qor bo‘roni' },
  { id: 'clear', label: 'Ochiq' },
];

export function SettingsModal({
  open,
  timeMode,
  weatherMode,
  perspective,
  cameraMode,
  muted,
  showTouchControls,
  onSetTimeMode,
  onSetWeatherMode,
  onTogglePerspective,
  onToggleCameraMode,
  onZoom,
  onToggleMute,
  onToggleTouchControls,
  onRestartMission,
  onResume,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onResume}
    >
      <div
        className="hud-surface flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <h2 className="font-display text-lg font-bold text-white">Sozlamalar</h2>
          <button
            type="button"
            onClick={onResume}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            aria-label="Yopish"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Time of day */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              Osmon vaqti
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetTimeMode(opt.id)}
                  className={`rounded-lg px-2 py-2 font-medium transition-colors ${
                    timeMode === opt.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Weather */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
              <CloudSnow className="h-3.5 w-3.5 text-sky-300" />
              Ob-havo <span className="font-mono-num font-normal text-slate-400">[F]</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetWeatherMode(opt.id)}
                  className={`rounded-lg px-2 py-2 font-medium transition-colors ${
                    weatherMode === opt.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Camera & View */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onTogglePerspective}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-left text-slate-100 hover:bg-white/10"
            >
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-amber-300" />
                {perspective === 'first' ? '1-shaxs' : '3-shaxs'}
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">C</span>
            </button>
            <button
              type="button"
              onClick={onToggleCameraMode}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-left text-slate-100 hover:bg-white/10"
            >
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-sky-300" />
                {cameraMode === 'follow' ? 'Qahramon' : 'Erkin'}
              </span>
              <span className="font-mono-num text-[10px] text-slate-400">V</span>
            </button>
          </div>

          {/* Zoom */}
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2">
            <span className="text-slate-200">Kamera masshtabi</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onZoom(-1)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
                aria-label="Yaqinlashtirish"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onZoom(1)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
                aria-label="Uzoqlashtirish"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 font-medium ${
                !muted
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {muted ? 'O‘chiq' : 'Ovoz'}
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2.5 font-medium ${
                showTouchControls
                  ? 'border-sky-400/40 bg-sky-400/15 text-sky-200'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Sensor
            </button>
          </div>

          {/* Short Controls Key Guide */}
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-[11px] leading-relaxed text-slate-300">
            <span className="font-mono-num text-white">WASD</span> yurish ·{' '}
            <span className="font-mono-num text-white">Shift</span> yugurish ·{' '}
            <span className="font-mono-num text-white">E</span> amal ·{' '}
            <span className="font-mono-num text-white">B</span> inventar ·{' '}
            <span className="font-mono-num text-white">C</span> ko‘rinish ·{' '}
            <span className="font-mono-num text-white">R</span> chana ·{' '}
            <span className="font-mono-num text-white">Space</span> sakrash/uchish ·{' '}
            <span className="font-mono-num text-white">Click/Q</span> qor to‘pi
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={onRestartMission}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Qayta boshlash
          </button>
          <button
            type="button"
            onClick={onResume}
            className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Davom etish
          </button>
        </div>
      </div>
    </div>
  );
}
