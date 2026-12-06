import React, { useEffect, useRef, useState } from 'react';
import { Battery, Cross, Eye, Flashlight, Hand, PersonStanding, Sun, ZoomIn } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface TouchControlsOverlayProps {
  hud: HudSnapshot;
  onMove: (moveRight: number, moveForward: number, sprinting: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onInteract: () => void;
  onTriggerCrucifix: () => void;
  onToggleLamp: () => void;
  onToggleHeavyTorch: () => void;
  onToggleNightVision: () => void;
  onToggleZoom: () => void;
  onReloadBattery: () => void;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  hud,
  onMove,
  onLookDelta,
  onInteract,
  onTriggerCrucifix,
  onToggleLamp,
  onToggleHeavyTorch,
  onToggleNightVision,
  onToggleZoom,
  onReloadBattery,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickTouchIdRef = useRef<number | null>(null);
  const stickCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const moveVecRef = useRef<{ right: number; forward: number }>({ right: 0, forward: 0 });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);

  const stickRadiusRef = useRef<number>(40);

  useEffect(() => {
    if (hud.stamina <= 1) {
      setSprintLocked(false);
    }
  }, [hud.stamina]);

  useEffect(() => {
    onMove(moveVecRef.current.right, moveVecRef.current.forward, sprintLocked);
  }, [sprintLocked, onMove]);

  useEffect(() => {
    return () => {
      stickTouchIdRef.current = null;
      lookTouchRef.current = null;
      moveVecRef.current = { right: 0, forward: 0 };
      onMove(0, 0, false);
    };
  }, [onMove]);

  const updateStickFromTouch = (clientX: number, clientY: number) => {
    const maxRadius = stickRadiusRef.current;
    const dx = clientX - stickCenterRef.current.x;
    const dy = clientY - stickCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
    const kx = dist > maxRadius ? Math.cos(angle) * clampedDist : dx;
    const ky = dist > maxRadius ? Math.sin(angle) * clampedDist : dy;

    setKnobOffset({ x: kx, y: ky });
    const normR = Math.abs(kx) < 4 ? 0 : kx / maxRadius;
    const normF = Math.abs(ky) < 4 ? 0 : -ky / maxRadius;
    moveVecRef.current = { right: normR, forward: normF };
    onMove(normR, normF, sprintLocked);
  };

  const resetStick = () => {
    stickTouchIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    moveVecRef.current = { right: 0, forward: 0 };
    onMove(0, 0, sprintLocked);
  };

  const handleStickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (stickTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch || !stickRef.current) return;
    const rect = stickRef.current.getBoundingClientRect();
    stickRadiusRef.current = Math.max(28, rect.width * 0.36);
    stickCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    stickTouchIdRef.current = touch.identifier;
    setStickActive(true);
    updateStickFromTouch(touch.clientX, touch.clientY);
  };

  const handleStickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (stickTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      const t = e.changedTouches[i];
      if (t.identifier === stickTouchIdRef.current) {
        updateStickFromTouch(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleStickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (stickTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      if (e.changedTouches[i].identifier === stickTouchIdRef.current) {
        resetStick();
        break;
      }
    }
  };

  const handleLookTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    lookTouchRef.current = {
      id: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
    };
  };

  const handleLookTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!lookTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchRef.current.id) {
        const dx = t.clientX - lookTouchRef.current.x;
        const dy = t.clientY - lookTouchRef.current.y;
        lookTouchRef.current.x = t.clientX;
        lookTouchRef.current.y = t.clientY;
        onLookDelta(dx, dy);
        break;
      }
    }
  };

  const handleLookTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!lookTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      if (e.changedTouches[i].identifier === lookTouchRef.current.id) {
        lookTouchRef.current = null;
        break;
      }
    }
  };

  const canInteract = Boolean(hud.targetPrompt);
  const interactText = hud.targetPrompt ?? 'Interact';

  return (
    <div className="pointer-events-none fixed inset-0 z-15">
      {/* Right-half drag-to-look surface (leaves left thumbstick and top HUD clear) */}
      <div
        onTouchStart={handleLookTouchStart}
        onTouchMove={handleLookTouchMove}
        onTouchEnd={handleLookTouchEnd}
        onTouchCancel={handleLookTouchEnd}
        className="pointer-events-auto fixed bottom-0 right-0 top-24 left-[36%] touch-none"
        aria-label="Touch drag area to look around"
      />

      {/* Left Thumb Zone: Sprint Toggle + Analog Movement Thumbstick */}
      <div className="pointer-events-auto fixed bottom-3 left-3 flex flex-col items-start gap-2 sm:bottom-6 sm:left-6">
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          onClick={() => setSprintLocked((prev) => !prev)}
          className={`inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-1.5 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs transition-colors whitespace-nowrap shrink-0 touch-none ${
            sprintLocked
              ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
              : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1]'
          }`}
        >
          <PersonStanding className="h-4 w-4" />
          {sprintLocked ? 'Sprint ON' : 'Sprint'}
        </button>

        <div
          ref={stickRef}
          onTouchStart={handleStickTouchStart}
          onTouchMove={handleStickTouchMove}
          onTouchEnd={handleStickTouchEnd}
          onTouchCancel={handleStickTouchEnd}
          className={`relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border touch-none transition-colors ${
            stickActive
              ? 'border-[#F59E0B]/80 bg-[#090B0E]/78'
              : 'border-[#2C3540] bg-[#090B0E]/60'
          }`}
          aria-label="Movement thumbstick"
        >
          <div className="pointer-events-none h-16 w-16 sm:h-20 sm:w-20 rounded-full border border-white/15" />
          <div
            className={`pointer-events-none absolute h-10 w-10 sm:h-11 sm:w-11 rounded-full border transition-colors ${
              stickActive
                ? 'border-[#F59E0B] bg-[#F59E0B]/90'
                : 'border-[#E8E6E1]/60 bg-[#E8E6E1]/30'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Right Thumb Zone: Primary Interact + Optics Cluster */}
      <div className="pointer-events-auto fixed bottom-3 right-3 flex flex-col items-end gap-1.5 sm:gap-2 sm:bottom-6 sm:right-6">
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          onClick={onInteract}
          disabled={!canInteract}
          className={`inline-flex min-h-[44px] sm:min-h-[48px] min-w-[114px] sm:min-w-[124px] max-w-[175px] sm:max-w-[200px] items-center justify-center gap-1.5 sm:gap-2 border px-3 sm:px-4 py-2 font-mono-osd text-[11px] sm:text-xs transition-colors touch-none ${
            canInteract
              ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black active:bg-[#FBBF24]'
              : 'border-[#232A33] bg-[#090B0E]/70 text-[#6B7280]'
          }`}
        >
          <Hand className="h-4 w-4 shrink-0" />
          <span className="truncate">{interactText}</span>
        </button>

        <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onClick={onToggleLamp}
            className={`inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs whitespace-nowrap shrink-0 touch-none ${
              hud.flashlightOn
                ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1]'
            }`}
          >
            <Flashlight className="h-3.5 w-3.5" />
            Lamp
          </button>

          {hud.hasHeavyTorch && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
              }}
              onClick={onToggleHeavyTorch}
              className={`inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs whitespace-nowrap shrink-0 touch-none ${
                hud.heavyTorchOn
                  ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                  : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Torch
            </button>
          )}

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onClick={onToggleNightVision}
            className={`inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs whitespace-nowrap shrink-0 touch-none ${
              hud.nightVisionOn
                ? 'border-[#10B981] bg-[#10B981] font-semibold text-black'
                : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            IR
          </button>

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onClick={onToggleZoom}
            className={`inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs whitespace-nowrap shrink-0 touch-none ${
              hud.zoomLevel > 1.2
                ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1]'
            }`}
          >
            <ZoomIn className="h-3.5 w-3.5" />
            Zoom
          </button>

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onClick={onReloadBattery}
            disabled={hud.isReloadingBattery || (hud.spareCells <= 0 && !hud.directorsPass)}
            className="inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border border-[#2C3540] bg-[#090B0E]/82 px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs text-[#E8E6E1] active:border-[#F59E0B] disabled:opacity-45 whitespace-nowrap shrink-0 touch-none"
          >
            <Battery className="h-3.5 w-3.5 text-[#10B981]" />
            {hud.isReloadingBattery ? 'Swap' : 'Cell'}
          </button>

          {hud.hasCrucifix && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
              }}
              onClick={onTriggerCrucifix}
              className={`inline-flex min-h-[42px] sm:min-h-[44px] min-w-[66px] sm:min-w-[74px] items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 sm:py-2 font-mono-osd text-[11px] sm:text-xs whitespace-nowrap shrink-0 touch-none ${
                hud.marbasClimaxActive && !hud.marbasExorcised
                  ? 'border-[#E53935] bg-[#E53935] font-semibold text-white'
                  : hud.crucifixRaised
                    ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                    : 'border-[#F59E0B]/60 bg-[#090B0E]/82 text-[#F59E0B]'
              }`}
            >
              <Cross className="h-3.5 w-3.5" />
              Crucifix
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
