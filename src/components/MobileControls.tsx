import { Briefcase, Eye, Snowflake } from 'lucide-react';
import { useRef, useState } from 'react';

interface MobileControlsProps {
  visible: boolean;
  onMoveChange: (dx: number, dz: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onAction: () => void;
  onThrowSnowball: () => void;
  onTogglePerspective: () => void;
  onOpenInventory: () => void;
  onJumpChange: (pressed: boolean) => void;
}

const RADIUS = 44;

export function MobileControls({
  visible,
  onMoveChange,
  onLookDelta,
  onAction,
  onThrowSnowball,
  onTogglePerspective,
  onOpenInventory,
  onJumpChange,
}: MobileControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef<{ x: number; y: number; id: number } | null>(null);
  const lookLast = useRef<{ x: number; y: number; id: number } | null>(null);

  if (!visible) return null;

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      id: e.pointerId,
    };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOrigin.current || joyOrigin.current.id !== e.pointerId) return;
    let dx = e.clientX - joyOrigin.current.x;
    let dy = e.clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMoveChange(dx / RADIUS, dy / RADIUS);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOrigin.current?.id === e.pointerId) {
      joyOrigin.current = null;
      setKnob({ x: 0, y: 0 });
      onMoveChange(0, 0);
    }
  };

  const handleLookStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookLast.current || lookLast.current.id !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current.x = e.clientX;
    lookLast.current.y = e.clientY;
    onLookDelta(dx, dy);
  };

  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookLast.current?.id === e.pointerId) {
      lookLast.current = null;
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Right-side invisible touch drag look zone */}
      <div
        className="pointer-events-auto fixed top-16 right-0 bottom-28 left-1/2 touch-none"
        onPointerDown={handleLookStart}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
      />

      {/* Left Virtual Joystick */}
      <div
        className="pointer-events-auto fixed bottom-6 left-5 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-white/20 bg-slate-900/50"
        onPointerDown={handleJoyStart}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyEnd}
        onPointerCancel={handleJoyEnd}
      >
        <div
          className="h-12 w-12 rounded-full border border-white/40 bg-white/30"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto fixed right-5 bottom-6 flex flex-col items-end gap-2.5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onOpenInventory}
            className="hud-surface flex h-11 w-11 items-center justify-center rounded-full text-amber-300"
            aria-label="Inventar"
          >
            <Briefcase className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onTogglePerspective}
            className="hud-surface flex h-11 w-11 items-center justify-center rounded-full text-sky-300"
            aria-label="Ko‘rinish"
          >
            <Eye className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onThrowSnowball}
            className="hud-surface flex h-11 w-11 items-center justify-center rounded-full text-white"
            aria-label="Qor to‘pi"
          >
            <Snowflake className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => onJumpChange(true)}
            onPointerUp={() => onJumpChange(false)}
            onPointerCancel={() => onJumpChange(false)}
            className="hud-surface h-12 rounded-full px-4 text-xs font-bold text-white"
          >
            Sakrash
          </button>
          <button
            type="button"
            onClick={onAction}
            className="h-12 min-w-[68px] rounded-full bg-amber-400 px-4 text-sm font-bold text-slate-950 shadow-lg"
          >
            E
          </button>
        </div>
      </div>
    </div>
  );
}
