import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cross,
  Delete,
  FileText,
  Headphones,
  Lock,
  Maximize2,
  Minimize2,
  Settings,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import { UiSoundKind } from '../game/binauralAudio';
import {
  DIFFICULTY_CONFIG,
  DIFFICULTY_ORDER,
  EXORCISM_RITE_STANZAS,
  TOUCH_MODE_ORDER,
} from '../game/storyData';
import { GameSettings } from '../game/types';
import { DirectorsPassBox } from './DirectorsPassBox';

/* ============================================================================
   1. KEYPAD MODAL
============================================================================ */
interface KeypadModalProps {
  label: string;
  expectedCode: string;
  hint: string;
  onPlaySound: (kind: UiSoundKind) => void;
  onSolved: () => void;
  onClose: () => void;
}

export const KeypadModal: React.FC<KeypadModalProps> = ({
  label,
  expectedCode,
  hint,
  onPlaySound,
  onSolved,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const digitsRef = useRef(digits);
  digitsRef.current = digits;

  const pressDigit = (d: string) => {
    if (digitsRef.current.length >= 4) return;
    onPlaySound('keypad_beep');
    setErrorMsg(null);
    setDigits((prev) => (prev.length >= 4 ? prev : prev + d));
  };

  const handleSubmit = () => {
    if (digitsRef.current === expectedCode) {
      onSolved();
    } else {
      onPlaySound('locked');
      setErrorMsg('Invalid Code');
      setDigits('');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        e.stopPropagation();
        if (digitsRef.current.length < 4) {
          onPlaySound('keypad_beep');
          setErrorMsg(null);
          setDigits((prev) => (prev.length >= 4 ? prev : prev + e.key));
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        onPlaySound('click');
        setDigits((d) => d.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (digitsRef.current === expectedCode) {
          onSolved();
        } else {
          onPlaySound('locked');
          setErrorMsg('Invalid Code');
          setDigits('');
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expectedCode, onClose, onPlaySound, onSolved]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/90 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-5 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between border-b border-[#1E242B] pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#F59E0B]" />
            <h2 className="font-display text-xl font-semibold text-white">{label}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9CA3AF] hover:text-white"
            aria-label="Close keypad"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border border-[#2C3540] bg-[#050608] py-3 text-center font-mono-osd text-2xl tracking-[0.45em] text-[#F59E0B] tabular-nums">
          {digits.padEnd(4, '_')}
        </div>

        {errorMsg ? (
          <p className="text-center font-mono-osd text-xs text-[#E53935]">{errorMsg}</p>
        ) : (
          <p className="text-center text-xs text-[#9CA3AF]">{hint}</p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pressDigit(n)}
              className="border border-[#232A33] bg-[#14181F] py-3 font-mono-osd text-base text-white hover:border-[#F59E0B] hover:bg-[#1E242B]"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onPlaySound('click');
              setDigits((d) => d.slice(0, -1));
            }}
            className="flex items-center justify-center border border-[#232A33] bg-[#14181F] py-3 text-[#D1D5DB] hover:border-[#F59E0B] hover:text-white"
            aria-label="Backspace"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="border border-[#232A33] bg-[#14181F] py-3 font-mono-osd text-base text-white hover:border-[#F59E0B] hover:bg-[#1E242B]"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center justify-center border border-[#10B981] bg-[#10B981] py-3 font-mono-osd text-xs font-semibold text-black hover:bg-[#34D399]"
            aria-label="Submit code"
          >
            <Check className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. BREAKER CABINET MODAL
============================================================================ */
interface BreakerModalProps {
  initialSwitches: [boolean, boolean, boolean];
  title?: string;
  description?: string;
  solution?: [boolean, boolean, boolean];
  energizedLabel?: string;
  offlineLabel?: string;
  onToggleSwitches: (next: [boolean, boolean, boolean]) => boolean;
  onClose: () => void;
}

export const BreakerModal: React.FC<BreakerModalProps> = ({
  initialSwitches,
  title = 'North Service Spine Breaker Cabinet',
  description = 'Configure the three main relays to energize the Autopsy Wing, Room Z, Mortuary 01, and Cold Storage.',
  solution = [true, false, true],
  energizedLabel = 'Main Relay: ENERGIZED',
  offlineLabel = 'Main Relay: STANDBY',
  onToggleSwitches,
  onClose,
}) => {
  const isSolved = (vals: [boolean, boolean, boolean]) =>
    vals[0] === solution[0] && vals[1] === solution[1] && vals[2] === solution[2];

  const [switches, setSwitches] = useState<[boolean, boolean, boolean]>(initialSwitches);
  const [energized, setEnergized] = useState(isSolved(initialSwitches));

  const flip = (idx: 0 | 1 | 2) => {
    const next: [boolean, boolean, boolean] = [...switches] as [boolean, boolean, boolean];
    next[idx] = !next[idx];
    setSwitches(next);
    const solved = onToggleSwitches(next);
    setEnergized(solved);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/90 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#1E242B] pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#F59E0B] shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-[#9CA3AF] hover:text-white shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#9CA3AF]">{description}</p>

        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {(['Relay I', 'Relay II', 'Relay III'] as const).map((name, idx) => {
            const on = switches[idx];
            return (
              <button
                key={name}
                type="button"
                onClick={() => flip(idx as 0 | 1 | 2)}
                className={`flex flex-col items-center justify-between border p-2.5 sm:p-4 transition-colors ${
                  on
                    ? 'border-[#F59E0B] bg-[#14181F] text-white'
                    : 'border-[#232A33] bg-[#050608] text-[#9CA3AF] hover:border-[#F59E0B]/60'
                }`}
              >
                <span className="font-mono-osd text-[11px] sm:text-xs">{name}</span>
                <div className="my-3 sm:my-4 flex h-14 sm:h-16 w-7 sm:w-8 flex-col justify-between border border-[#2C3540] bg-black p-1">
                  <div className={`h-5 sm:h-6 w-full ${on ? 'bg-[#10B981]' : 'bg-transparent'}`} />
                  <div className={`h-5 sm:h-6 w-full ${!on ? 'bg-[#4B5563]' : 'bg-transparent'}`} />
                </div>
                <span className={`font-mono-osd text-[11px] sm:text-xs font-semibold ${on ? 'text-[#10B981]' : 'text-[#9CA3AF]'}`}>
                  {on ? 'UP / ON' : 'DN / OFF'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#1E242B] pt-4">
          <span className={`font-mono-osd text-xs ${energized ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>
            {energized ? energizedLabel : offlineLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#F59E0B] bg-[#F59E0B] px-4 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-[#FBBF24]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. PAUSE MODAL
============================================================================ */
interface PauseModalProps {
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onResume,
  onOpenArchive,
  onOpenSettings,
  onQuitToTitle,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onResume();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onResume]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/88 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#1E242B] pb-3">
          <div className="font-mono-osd text-xs text-[#F59E0B]">BETAMOVIE PAUSED</div>
          <h2 className="font-display text-3xl font-semibold text-white">Wretchwood State Hospital</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="border border-[#E53935] bg-[#E53935] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#DC2626]"
          >
            Resume Recording
          </button>
          <button
            type="button"
            onClick={onOpenArchive}
            className="inline-flex items-center justify-center gap-2 border border-[#2C3540] bg-[#14181F] px-4 py-2.5 text-sm text-white hover:border-[#F59E0B]"
          >
            <FileText className="h-4 w-4 text-[#F59E0B]" />
            Blueprint &amp; Logs [J]
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center gap-2 border border-[#2C3540] bg-[#14181F] px-4 py-2.5 text-sm text-white hover:border-[#F59E0B]"
          >
            <Settings className="h-4 w-4 text-[#F59E0B]" />
            Settings
          </button>
          {canFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center justify-center gap-2 border border-[#2C3540] bg-[#14181F] px-4 py-2.5 text-sm text-white hover:border-[#F59E0B]"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4" />
                  Enter Fullscreen
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onQuitToTitle}
            className="border border-[#1E242B] px-4 py-2 text-xs font-mono-osd text-[#9CA3AF] hover:border-[#2C3540] hover:text-white"
          >
            Exit to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. SETTINGS MODAL
============================================================================ */
interface SettingsModalProps {
  settings: GameSettings;
  directorsPass: boolean;
  onCalibrationPing: (side: 'left' | 'right' | 'center') => void;
  onRedeemDirectorCode: (code: string) => boolean;
  onDisableDirectorsPass: () => void;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  directorsPass,
  onCalibrationPing,
  onRedeemDirectorCode,
  onDisableDirectorsPass,
  onChange,
  onClose,
}) => {
  const [testedSide, setTestedSide] = useState<string | null>(null);

  const handleTest = (side: 'left' | 'right' | 'center') => {
    onCalibrationPing(side);
    setTestedSide(
      side === 'left'
        ? 'Left channel calibrated'
        : side === 'right'
          ? 'Right channel calibrated'
          : 'Center depth calibrated'
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/90 p-4 text-[#E8E6E1]">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#1E242B] pb-3">
          <h2 className="font-display text-2xl font-semibold text-white">Betamovie Settings</h2>
          <button type="button" onClick={onClose} className="text-[#9CA3AF] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="space-y-2 border-b border-[#1E242B] pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-osd text-xs">
              <span className="text-white">Battery Mode</span>
              <span className="text-[#F59E0B]">
                {DIFFICULTY_CONFIG[settings.difficulty].shortDesc}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Battery Mode">
              {DIFFICULTY_ORDER.map((mode) => {
                const cfg = DIFFICULTY_CONFIG[mode];
                const active = settings.difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...settings, difficulty: mode })}
                    className={`border px-2.5 py-2 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F59E0B] ${
                      active
                        ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                        : 'border-[#232A33] bg-[#14181F] text-[#D1D5DB] hover:border-[#F59E0B]/60 hover:text-white'
                    }`}
                  >
                    {cfg.label} ({cfg.batteryDrainMult.toFixed(1)}x)
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-b border-[#1E242B] pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-osd text-xs">
              <span className="text-white">On-Screen Touch Controls</span>
              <span className="text-[#9CA3AF]">
                {settings.touchControls === 'auto'
                  ? 'Automatic on touch devices'
                  : settings.touchControls === 'on'
                    ? 'Always visible'
                    : 'Hidden'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="On-Screen Touch Controls">
              {TOUCH_MODE_ORDER.map((mode) => {
                const active = settings.touchControls === mode;
                const label = mode === 'auto' ? 'Auto' : mode === 'on' ? 'Always On' : 'Off';
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...settings, touchControls: mode })}
                    className={`border px-2.5 py-2 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F59E0B] ${
                      active
                        ? 'border-[#F59E0B] bg-[#F59E0B] font-semibold text-black'
                        : 'border-[#232A33] bg-[#14181F] text-[#D1D5DB] hover:border-[#F59E0B]/60 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono-osd text-xs">
              <span>Master Volume</span>
              <span className="text-[#F59E0B] tabular-nums">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onChange({ ...settings, masterVolume: Number(e.target.value) })}
              className="w-full accent-[#F59E0B]"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono-osd text-xs">
              <span>Look Sensitivity</span>
              <span className="text-[#F59E0B] tabular-nums">{settings.mouseSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => onChange({ ...settings, mouseSensitivity: Number(e.target.value) })}
              className="w-full accent-[#F59E0B]"
            />
          </label>

          <label
            className={`block space-y-1.5 ${
              directorsPass && settings.rawVisuals ? 'opacity-45' : ''
            }`}
          >
            <div className="flex justify-between font-mono-osd text-xs">
              <span>
                Betamax Magnetic Grain
                {directorsPass && settings.rawVisuals ? ' (Off in Raw Mode)' : ''}
              </span>
              <span className="text-[#F59E0B] tabular-nums">{Math.round(settings.vhsGrain * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.4}
              step={0.05}
              disabled={directorsPass && settings.rawVisuals}
              value={settings.vhsGrain}
              onChange={(e) => onChange({ ...settings, vhsGrain: Number(e.target.value) })}
              className="w-full accent-[#F59E0B] disabled:cursor-not-allowed"
            />
          </label>

          <label
            className={`flex items-center justify-between border-t border-[#1E242B] pt-3 ${
              directorsPass && settings.rawVisuals ? 'opacity-45' : ''
            }`}
          >
            <div>
              <div className="text-sm font-medium text-white">Reduced Flash &amp; Motion</div>
              <div className="text-xs text-[#9CA3AF]">
                Disables subtle camera turn bank &amp; tape tracking tears
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedFlash}
              disabled={directorsPass && settings.rawVisuals}
              onChange={(e) => onChange({ ...settings, reducedFlash: e.target.checked })}
              className="h-4 w-4 accent-[#F59E0B]"
            />
          </label>

          {directorsPass && (
            <div className="flex items-center justify-between gap-3 border-t border-[#1E242B] pt-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <span>Raw Realistic Visuals</span>
                  <span className="border border-[#F59E0B]/45 px-1.5 py-0.5 font-mono-osd text-[10px] text-[#F59E0B]">
                    DIR PASS
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#9CA3AF]">
                  Disables Betamax chroma bleed, scanlines, lens warp &amp; HUD overlays for clean 3D
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rawVisuals}
                onClick={() => onChange({ ...settings, rawVisuals: !settings.rawVisuals })}
                className={`border px-3 py-1.5 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F59E0B] ${
                  settings.rawVisuals
                    ? 'border-[#10B981] bg-[#10B981] font-semibold text-black hover:bg-[#34D399]'
                    : 'border-[#2C3540] bg-[#14181F] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white'
                }`}
              >
                {settings.rawVisuals ? 'ON · RAW' : 'OFF · BETA'}
              </button>
            </div>
          )}

          <div className="space-y-2.5 border-t border-[#1E242B] pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-white">
                <Headphones className="h-4 w-4 text-[#F59E0B] shrink-0" />
                <span>Binaural 3D Audio · Headphones Recommended</span>
              </div>
              <span className="font-mono-osd text-[10px] text-[#34D399]">HRTF STEREO</span>
            </div>
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              Footsteps, doors, and room acoustics pan in 3D around your head. Calibrate both ear
              channels before exploring.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTest('left')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#14181F] px-3 py-1.5 font-mono-osd text-xs text-[#E8E6E1] hover:border-[#F59E0B] hover:bg-[#1E242B] whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Test Left
              </button>
              <button
                type="button"
                onClick={() => handleTest('center')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#14181F] px-3 py-1.5 font-mono-osd text-xs text-[#E8E6E1] hover:border-[#F59E0B] hover:bg-[#1E242B] whitespace-nowrap shrink-0"
              >
                Test Center
              </button>
              <button
                type="button"
                onClick={() => handleTest('right')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#14181F] px-3 py-1.5 font-mono-osd text-xs text-[#E8E6E1] hover:border-[#F59E0B] hover:bg-[#1E242B] whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Test Right
              </button>
              {testedSide && (
                <span className="font-mono-osd text-[11px] text-[#10B981]">{testedSide}</span>
              )}
            </div>
          </div>

          <div className="border-t border-[#1E242B] pt-3">
            <DirectorsPassBox
              active={directorsPass}
              onRedeemCode={onRedeemDirectorCode}
              onDisable={onDisableDirectorsPass}
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-[#1E242B] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#F59E0B] bg-[#F59E0B] px-5 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-[#FBBF24]"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. LATIN EXORCISM RITE MODAL (BASEMENT BOILER ROOM CLIMAX)
============================================================================ */
interface ExorcismModalProps {
  onPlaySound: (kind: UiSoundKind) => void;
  onBanishMarbas: () => void;
  onClose: () => void;
}

export const ExorcismModal: React.FC<ExorcismModalProps> = ({
  onPlaySound,
  onBanishMarbas,
  onClose,
}) => {
  const [verseIdx, setVerseIdx] = useState(0);
  const stanza = EXORCISM_RITE_STANZAS[verseIdx];
  const isFinal = verseIdx >= EXORCISM_RITE_STANZAS.length - 1;

  const advanceVerse = () => {
    if (!isFinal) {
      onPlaySound('crucifix_ward');
      setVerseIdx((v) => Math.min(EXORCISM_RITE_STANZAS.length - 1, v + 1));
    } else {
      onBanishMarbas();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === '1') {
        e.preventDefault();
        e.stopPropagation();
        if (verseIdx < EXORCISM_RITE_STANZAS.length - 1) {
          onPlaySound('crucifix_ward');
          setVerseIdx((v) => Math.min(EXORCISM_RITE_STANZAS.length - 1, v + 1));
        } else {
          onBanishMarbas();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [verseIdx, onBanishMarbas, onClose, onPlaySound]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/92 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto vhs-scroll border border-[#E53935]/70 bg-[#090B0E] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#1E242B] pb-3">
          <div className="flex items-center gap-2">
            <Cross className="h-4 w-4 text-[#F59E0B]" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Father Alvaro’s Latin Exorcism Rite
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9CA3AF] hover:text-white"
            aria-label="Retreat from exorcism"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 font-mono-osd text-[11px]">
          {EXORCISM_RITE_STANZAS.map((s, idx) => (
            <div
              key={s.step}
              className={`flex-1 border px-2 py-1 text-center ${
                idx < verseIdx
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                  : idx === verseIdx
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B] font-semibold'
                    : 'border-[#232A33] bg-[#050608] text-[#6B7280]'
              }`}
            >
              VERSE {idx + 1}
            </div>
          ))}
        </div>

        <div className="border border-[#2C3540] bg-[#0E1217] p-4 sm:p-5 space-y-3">
          <div className="font-mono-osd text-xs tracking-widest text-[#E53935]">
            {stanza.step}
          </div>
          <p className="font-display text-xl sm:text-2xl italic leading-snug text-[#F59E0B]">
            “{stanza.latin}”
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-[#D1D5DB]">
            {stanza.english}
          </p>
          <div className="border-t border-[#1E242B] pt-2.5 font-mono-osd text-[11px] text-[#9CA3AF]">
            {stanza.cue}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#232A33] px-3.5 py-2 font-mono-osd text-xs text-[#9CA3AF] hover:border-[#2C3540] hover:text-white"
          >
            Step Back [Esc]
          </button>
          <button
            type="button"
            onClick={advanceVerse}
            className={`inline-flex items-center gap-2 border px-5 py-2.5 font-mono-osd text-xs font-semibold transition-colors ${
              isFinal
                ? 'border-[#E53935] bg-[#E53935] text-white hover:bg-[#DC2626]'
                : 'border-[#F59E0B] bg-[#F59E0B] text-black hover:bg-[#FBBF24]'
            }`}
          >
            <Cross className="h-3.5 w-3.5" />
            {isFinal ? 'Seal Rite & Banish Marbas [Space]' : 'Speak Latin Verse & Hold Cross [Space]'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. CASE COMPLETE MODAL (ESCAPED WRETCHWOOD WITH BOTH TRUTHS & SURGICAL RECORDS)
============================================================================ */
interface SurveyCompleteModalProps {
  notesFound: number;
  totalNotes: number;
  timeSeconds: number;
  doorsUnlocked: number;
  elizabethTruthSolved: boolean;
  elenaTruthSolved: boolean;
  onKeepExploring: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SurveyCompleteModal: React.FC<SurveyCompleteModalProps> = ({
  notesFound,
  totalNotes,
  timeSeconds,
  doorsUnlocked,
  elizabethTruthSolved,
  elenaTruthSolved,
  onKeepExploring,
  onRestart,
  onQuitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#050608]/92 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-6 space-y-5">
        <div className="border-b border-[#1E242B] pb-3 space-y-1">
          <div className="font-mono-osd text-xs tracking-widest text-[#10B981]">
            WRETCHWOOD CASE ARCHIVE // 1984 ESCAPE COMPLETE
          </div>
          <h2 className="font-display text-3xl font-semibold text-white">
            Both Cover-Ups Exposed
          </h2>
          <p className="text-xs leading-relaxed text-[#9CA3AF]">
            PI Blake Williams banished Marbas from the Boiler Room, secured Elizabeth Franklin’s
            1978 surgical records, and exposed Dr. Aris Thorne’s 1976-Delta crimes against Elena V.
            before escaping Wretchwood State Hospital.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono-osd text-[11px]">
          <div className="border border-[#10B981]/50 bg-[#10B981]/10 p-2.5">
            <div className="text-[10px] text-[#9CA3AF]">1978 ELIZABETH FRANKLIN</div>
            <div className="mt-0.5 font-semibold text-[#10B981]">
              {elizabethTruthSolved ? 'RECORDS & EXORCISM VERIFIED' : 'INCOMPLETE'}
            </div>
          </div>
          <div className="border border-[#10B981]/50 bg-[#10B981]/10 p-2.5">
            <div className="text-[10px] text-[#9CA3AF]">1976-DELTA (ELENA V.)</div>
            <div className="mt-0.5 font-semibold text-[#10B981]">
              {elenaTruthSolved ? 'RM 204, LAB & ASH PIT EXPOSED' : 'INCOMPLETE'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono-osd text-center">
          <div className="border border-[#232A33] bg-[#0E1217] p-3">
            <div className="text-[10px] text-[#9CA3AF]">TAPE TIME</div>
            <div className="mt-1 text-base font-semibold text-white tabular-nums">
              {formatDuration(timeSeconds)}
            </div>
          </div>
          <div className="border border-[#232A33] bg-[#0E1217] p-3">
            <div className="text-[10px] text-[#9CA3AF]">RECORDS</div>
            <div className="mt-1 text-base font-semibold text-[#F59E0B] tabular-nums">
              {notesFound}/{totalNotes}
            </div>
          </div>
          <div className="border border-[#232A33] bg-[#0E1217] p-3">
            <div className="text-[10px] text-[#9CA3AF]">DOORS</div>
            <div className="mt-1 text-base font-semibold text-[#10B981] tabular-nums">
              {doorsUnlocked}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onKeepExploring}
            className="border border-[#F59E0B] bg-[#F59E0B] px-4 py-2.5 font-mono-osd text-xs font-semibold text-black hover:bg-[#FBBF24]"
          >
            Continue Exploring Wretchwood
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="border border-[#2C3540] bg-[#14181F] px-4 py-2.5 font-mono-osd text-xs text-white hover:border-[#F59E0B]"
          >
            Record New Investigation Tape
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="border border-[#1E242B] px-4 py-2 font-mono-osd text-xs text-[#9CA3AF] hover:border-[#2C3540] hover:text-white"
          >
            Exit to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
