import React from 'react';
import { Maximize2, Minimize2, Play, RotateCcw, Settings } from 'lucide-react';
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER } from '../game/storyData';
import { DifficultyMode } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  difficulty: DifficultyMode;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStartNew: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  difficulty,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onSelectDifficulty,
  onStartNew,
  onResume,
  onOpenSettings,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex h-[100dvh] w-[100dvw] flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden overscroll-contain vhs-scroll p-3.5 sm:p-6 lg:px-10 lg:py-7 text-[#E8E6E1]"
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(9,11,14,0.93) 0%, rgba(9,11,14,0.74) 48%, rgba(9,11,14,0.24) 100%), repeating-linear-gradient(to bottom, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 3px)',
      }}
    >
      {/* Sony Betamovie Viewfinder outer corner framing brackets */}
      <div className="pointer-events-none fixed inset-2.5 sm:inset-5">
        <div className="absolute left-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-l-2 border-t-2 border-[#E8E6E1]/45" />
        <div className="absolute right-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-r-2 border-t-2 border-[#E8E6E1]/45" />
        <div className="absolute bottom-0 left-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-l-2 border-[#E8E6E1]/45" />
        <div className="absolute bottom-0 right-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-r-2 border-[#E8E6E1]/45" />
      </div>

      {/* Top Sony Betamovie Standby Bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2.5 border-b border-[#232A33] px-1 pb-3">
        <div className="min-w-0 space-y-0.5 font-mono-osd">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs tracking-widest text-white">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span
                className="inline-block h-2 w-2 bg-[#E53935] shadow-[0_0_8px_rgba(229,57,53,0.8)]"
                aria-hidden="true"
              />
              STBY
            </span>
            <span className="text-[#4B5563]">|</span>
            <span className="text-[#F59E0B]">CASE 1978 // WRETCHWOOD</span>
            <span className="text-[#4B5563]">·</span>
            <span>SONY BETAMOVIE</span>
            <span className="hidden text-[#4B5563] sm:inline">|</span>
            <span className="hidden text-[#34D399] sm:inline">S-BETA · NTSC COLOR</span>
          </div>
          <div className="truncate text-[10px] sm:text-[11px] tracking-wider text-[#9CA3AF]">
            WRETCHWOOD STATE HOSPITAL · CASE TAPE SURVEY (1978–1984)
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#2C3540] bg-[#090B0E]/85 px-3 py-1.5 font-mono-osd text-[11px] sm:text-xs text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:bg-[#14181F] focus-visible:outline-2 focus-visible:outline-[#F59E0B] whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Fullscreen
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#2C3540] bg-[#090B0E]/85 px-3.5 py-1.5 font-mono-osd text-[11px] sm:text-xs text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:bg-[#14181F] focus-visible:outline-2 focus-visible:outline-[#F59E0B] whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5 text-[#F59E0B]" />
            Settings
          </button>
        </div>
      </div>

      {/* Main Responsive Two-Column Layout */}
      <div className="relative mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-6 px-1 lg:grid-cols-12 lg:gap-8">
        {/* Left Column: Title, Investigation Premise & Primary Play CTAs */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-2.5">
            <div className="font-mono-osd text-[11px] sm:text-xs tracking-[0.2em] text-[#F59E0B] uppercase">
              1984 Investigation · PI Blake Williams
            </div>
            <h1
              className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl xl:text-6xl"
              style={{ textWrap: 'balance' }}
            >
              Wretchwood State Hospital
            </h1>
            <p className="max-w-lg text-xs leading-relaxed text-[#D1D5DB] sm:text-sm">
              In 1984, Private Investigator Blake Williams enters the pitch-black ruins of
              Wretchwood State Hospital (1F, 2F &amp; Basement) with his Sony Betamovie camcorder
              and Father Alvaro Mendez’s diary to uncover what really happened to 13-year-old
              Elizabeth Franklin in February 1978—and the buried 1976-Delta cover-up of Elena V.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#E53935] bg-[#E53935] px-5 py-2.5 font-mono-osd text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Recording &amp; Investigate
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#2C3540] bg-[#090B0E]/88 px-5 py-2.5 font-mono-osd text-xs sm:text-sm font-medium text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:bg-[#14181F] focus-visible:outline-2 focus-visible:outline-[#F59E0B] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-[#F59E0B]" />
                Resume Case Tape
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Battery Mode & Investigation Brief */}
        <div className="space-y-3.5 lg:col-span-5">
          {/* Battery Mode Selector */}
          <div className="border border-[#2C3540] bg-[#090B0E]/88 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-mono-osd text-xs font-medium tracking-wider text-white">
                Battery Mode
              </span>
              <span className="font-mono-osd text-[11px] text-[#F59E0B]">
                {DIFFICULTY_CONFIG[difficulty].shortDesc}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Battery Mode">
              {DIFFICULTY_ORDER.map((mode) => {
                const cfg = DIFFICULTY_CONFIG[mode];
                const active = difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectDifficulty(mode)}
                    className={`min-h-[38px] border px-1.5 sm:px-3 py-1.5 font-mono-osd text-[11px] sm:text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F59E0B] ${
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

          {/* Concise Field Investigation Summary */}
          <div className="border border-[#232A33] bg-[#090B0E]/85 p-3.5 sm:p-4 space-y-2 text-xs text-[#D1D5DB]">
            <div className="font-mono-osd text-[11px] tracking-wider text-[#F59E0B] uppercase">
              Case Brief &amp; Betamovie Rig
            </div>
            <p className="leading-relaxed text-[#9CA3AF]">
              Restore partial power with missing fuses, recover the Brass Crucifix (1F Staff
              Lockers) and Alvaro’s two Latin exorcism notes, expose both Elizabeth’s 1978 death
              and Patient 1976-Delta inside Room 204, Thorne’s Basement Lab &amp; the Mortuary Ash
              Pit, banish Marbas with (C), and escape with the surgical records.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Sony Betamovie Controls Legend */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[#232A33] px-1 pt-3 font-mono-osd text-[11px] sm:text-xs text-[#9CA3AF]">
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1">
          <span>WASD: Move</span>
          <span aria-hidden="true">·</span>
          <span>Mouse / Touch: Look</span>
          <span aria-hidden="true">·</span>
          <span>E / Tap: Interact</span>
          <span aria-hidden="true">·</span>
          <span>F: Lamp</span>
          <span aria-hidden="true">·</span>
          <span>Q: Torch</span>
          <span aria-hidden="true">·</span>
          <span>N: IR</span>
          <span aria-hidden="true">·</span>
          <span>Z: Zoom</span>
          <span aria-hidden="true">·</span>
          <span>C: Crucifix</span>
          <span aria-hidden="true">·</span>
          <span>J: Case Map &amp; Diary</span>
          <span aria-hidden="true">·</span>
          <span>H: Menu</span>
        </div>
        <span className="text-[#F59E0B] whitespace-nowrap">1F · 2F · BASEMENT</span>
      </div>
    </div>
  );
};
