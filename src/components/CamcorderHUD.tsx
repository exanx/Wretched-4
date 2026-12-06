import React, { useEffect, useState } from 'react';
import {
  Battery,
  Check,
  ChevronDown,
  ChevronRight,
  Cross,
  Eye,
  FileText,
  Flashlight,
  KeyRound,
  Maximize2,
  Menu,
  Minimize2,
  Pause,
  Sun,
} from 'lucide-react';
import { DIFFICULTY_CONFIG, NOTES } from '../game/storyData';
import { HudSnapshot } from '../game/types';

interface CamcorderHUDProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenArchive: () => void;
  onPause: () => void;
  onReloadBattery: () => void;
  onTriggerCrucifix: () => void;
  onLockPointer: () => void;
  onSkipPrologue: () => void;
  onNextOnboardingTip: () => void;
  onDismissOnboardingTip: () => void;
}

function formatTapeCounter(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export const CamcorderHUD: React.FC<CamcorderHUDProps> = ({
  hud,
  showTouchControls,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onOpenArchive,
  onPause,
  onReloadBattery,
  onTriggerCrucifix,
  onLockPointer,
  onSkipPrologue,
  onNextOnboardingTip,
  onDismissOnboardingTip,
}) => {
  const [sideMenuOpen, setSideMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.prologueActive || hud.isPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyH') {
        setSideMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.prologueActive, hud.isPaused]);

  const segments = 5;
  const filledBattery = Math.ceil((hud.battery / 100) * segments);
  const rawVisuals = hud.directorsPass && hud.rawVisuals;
  const batteryWarning = !hud.directorsPass && (hud.battery <= 25 || hud.isReloadingBattery);

  const wingChecklist = [
    { label: 'Crucifix [C]', done: hud.hasCrucifix },
    { label: `Rite (${hud.exorcismNotesCount}/2)`, done: hud.exorcismNotesCount >= 2 },
    { label: 'Surg. Records', done: hud.hasSurgicalRecords },
    { label: 'Boiler Wall', done: hud.elizabethWallInspected },
    { label: 'Banish Marbas', done: hud.marbasExorcised },
    { label: 'Room 204 Log', done: hud.room204Investigated },
    { label: 'Thorne Lab', done: hud.thorneLabInspected },
    { label: 'Ash Pit', done: hud.ashPitInspected },
    { label: 'Backup Gen', done: hud.generatorOn },
    { label: 'OPD / Ward 01', done: hud.hasOpdKey && hud.hasWard1Key },
    { label: 'Nurses / W2', done: hud.hasNursesCard && hud.hasWard2Key },
    { label: 'Restr. Wing Key', done: hud.hasRestrictedKey },
    { label: 'Detention Key', done: hud.hasPrisonKey },
    { label: '30A / 20A Fuse', done: hud.hasRelayFuse && hud.hasBoilerFuse },
    { label: 'Relays / Lab', done: hud.servicePowerOn && hud.boilerPowerOn },
    { label: 'Exit Key', done: hud.hasExitKey },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex h-[100dvh] w-[100dvw] flex-col justify-between overflow-hidden p-2.5 sm:p-4 md:p-6 text-[#E8E6E1]">
      {/* Sony Betamovie Optical TTL Viewfinder Brackets */}
      {!rawVisuals && (
        <div className="pointer-events-none fixed inset-2 sm:inset-4 md:inset-6">
          <div className="absolute left-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-l-2 border-t-2 border-[#E8E6E1]/45" />
          <div className="absolute right-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-r-2 border-t-2 border-[#E8E6E1]/45" />
          <div className="absolute bottom-0 left-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-l-2 border-[#E8E6E1]/45" />
          <div className="absolute bottom-0 right-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-r-2 border-[#E8E6E1]/45" />
        </div>
      )}

      {/* Top HUD Stack (Sony Betamovie Optical TTL Viewfinder) */}
      <div className="flex flex-col gap-1.5">
        {rawVisuals && showTouchControls && !hud.prologueActive && (
          <div
            className="pointer-events-auto flex justify-end px-1 pt-0.5"
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause and Settings"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#2C3540] bg-[#090B0E]/85 px-2.5 py-1 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white whitespace-nowrap shrink-0"
            >
              <Pause className="h-3.5 w-3.5 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Top Sony Betamovie Viewfinder Strip */}
        {!rawVisuals && (
          <div className="flex items-start justify-between gap-2 sm:gap-4 px-1 pt-0.5 sm:px-2 sm:pt-1">
            {/* Top-Left: REC LED + TTL Indicator LEDs (L / W / BATT) + Tape Counter + Menu */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3 font-mono-osd text-xs sm:text-sm tracking-wider text-[#E8E6E1]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <span
                      className="inline-block h-2.5 w-2.5 bg-[#E53935] shadow-[0_0_8px_rgba(229,57,53,0.85)]"
                      aria-hidden="true"
                    />
                    REC
                  </span>
                  <span className="text-[#4B5563]">·</span>
                  <span className="tabular-nums text-[#E8E6E1]">{formatTapeCounter(hud.elapsedTapeSeconds)}</span>
                  <span className="text-[#4B5563]">·</span>
                  <span className="text-[11px] sm:text-xs text-[#F59E0B] tabular-nums whitespace-nowrap">
                    {hud.zoomLevel > 1.05 ? `${hud.zoomLevel.toFixed(1)}X` : '6X ZOOM'}
                  </span>
                  <span className="hidden sm:inline text-[#4B5563]">·</span>
                  <span className="hidden sm:inline text-[11px] tracking-widest text-[#9CA3AF]">
                    WSH-84
                  </span>

                  {/* Optical TTL Viewfinder LED Cluster */}
                  <div className="inline-flex items-center gap-1.5 border border-[#232A33] bg-[#090B0E]/80 px-1.5 py-0.5 text-[10px] tracking-widest">
                    <span
                      title="Low-Light Warning LED"
                      className={`inline-flex items-center gap-1 ${
                        hud.lowLightWarning ? 'text-[#F59E0B] font-semibold' : 'text-[#4B5563]'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          hud.lowLightWarning
                            ? 'bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.9)]'
                            : 'bg-[#2C3540]'
                        }`}
                      />
                      L
                    </span>
                    <span className="text-[#2C3540]">|</span>
                    <span
                      title="White Balance LED"
                      className={`inline-flex items-center gap-1 ${
                        hud.nightVisionOn ? 'text-[#10B981] font-semibold' : 'text-[#34D399]/80'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          hud.nightVisionOn
                            ? 'bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.9)]'
                            : 'bg-[#10B981]/65'
                        }`}
                      />
                      W
                    </span>
                    <span className="text-[#2C3540]">|</span>
                    <span
                      title="NiCd Battery Status LED"
                      className={`inline-flex items-center gap-1 ${
                        batteryWarning ? 'text-[#E53935] font-semibold' : 'text-[#6B7280]'
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          batteryWarning
                            ? 'bg-[#E53935] shadow-[0_0_6px_rgba(229,57,53,0.9)]'
                            : 'bg-[#2C3540]'
                        }`}
                      />
                      BATT
                    </span>
                  </div>
                </div>

                <div className="font-mono-osd text-[10px] sm:text-xs leading-tight text-[#D1D5DB] break-words">
                  <span className="text-[#F59E0B]">
                    {hud.zone === 'forensic_wing'
                      ? 'WRETCHWOOD · FORENSICS'
                      : hud.zone === 'inpatient_wing'
                        ? 'WRETCHWOOD · INPATIENT'
                        : hud.zone === 'ward_01'
                          ? 'WRETCHWOOD · WARD 01'
                          : hud.zone === 'ward_02'
                            ? 'WRETCHWOOD · WARD 02'
                            : hud.zone === 'prison'
                              ? 'WRETCHWOOD · DETENTION'
                              : hud.zone === 'autopsy'
                                ? 'WRETCHWOOD · OR & ROOM Z'
                                : hud.zone === 'mortuary'
                                  ? 'WRETCHWOOD · MORTUARY'
                                  : hud.zone === 'basement'
                                    ? 'WRETCHWOOD · BASEMENT'
                                    : hud.zone === 'basement_service'
                                      ? 'WRETCHWOOD · B1-EAST'
                                      : hud.zone === 'second_floor'
                                        ? 'WRETCHWOOD · 2F'
                                        : hud.zone === 'mental_ward'
                                          ? 'WRETCHWOOD · PSYCH 2A/2B'
                                          : 'WRETCHWOOD · FLOOR 1F'}
                  </span>{' '}
                  · {hud.areaLabel} · {DIFFICULTY_CONFIG[hud.difficulty].label.toUpperCase()}
                </div>
              </div>

              {!hud.prologueActive && (
                <div
                  className="pointer-events-auto relative inline-block pt-0.5"
                  onTouchStart={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-expanded={sideMenuOpen}
                    onClick={() => setSideMenuOpen((prev) => !prev)}
                    className={`inline-flex min-h-[36px] sm:min-h-[34px] items-center gap-1.5 border px-2.5 py-1 font-mono-osd text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                      sideMenuOpen
                        ? 'border-[#F59E0B] bg-[#090B0E]/95 text-white'
                        : 'border-[#2C3540] bg-[#090B0E]/82 text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white'
                    }`}
                  >
                    <Menu className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                    <span className="tabular-nums">
                      Case · Logs {hud.collectedNotesCount}/{NOTES.length}
                    </span>
                    {!showTouchControls && <span className="hidden sm:inline text-[#9CA3AF]">[H]</span>}
                    {sideMenuOpen ? (
                      <ChevronDown className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                    ) : (
                      <ChevronRight className="h-3 w-3 shrink-0 text-[#9CA3AF]" />
                    )}
                  </button>

                  {sideMenuOpen && (
                    <div
                      className="absolute left-0 top-full z-30 mt-1.5 w-[272px] sm:w-[306px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E]/95 p-2.5 sm:p-3 space-y-2.5"
                      onTouchStart={(e) => e.stopPropagation()}
                    >
                      {/* Objective Readout */}
                      <div className="space-y-0.5 text-left font-mono-osd">
                        <div className="text-[10px] tracking-wider text-[#F59E0B] tabular-nums">
                          PI Blake Williams · Logs {hud.collectedNotesCount}/{NOTES.length}
                        </div>
                        <p className="text-[11px] sm:text-xs leading-snug text-[#E8E6E1]">
                          {hud.objectiveWhisper || 'Investigate Wretchwood State Hospital.'}
                        </p>
                      </div>

                      {/* Dual Truth Status */}
                      <div className="grid grid-cols-2 gap-1.5 border-t border-[#1E242B] pt-2 font-mono-osd text-[10px]">
                        <div
                          className={`border px-2 py-1.5 ${
                            hud.elizabethTruthSolved
                              ? 'border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981]'
                              : 'border-[#232A33] bg-[#050608]/80 text-[#9CA3AF]'
                          }`}
                        >
                          <div className="font-semibold">1978 ELIZABETH</div>
                          <div>{hud.elizabethTruthSolved ? 'TRUTH EXPOSED' : 'INCOMPLETE'}</div>
                        </div>
                        <div
                          className={`border px-2 py-1.5 ${
                            hud.elenaTruthSolved
                              ? 'border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981]'
                              : 'border-[#232A33] bg-[#050608]/80 text-[#9CA3AF]'
                          }`}
                        >
                          <div className="font-semibold">1976-DELTA ELENA</div>
                          <div>{hud.elenaTruthSolved ? 'TRUTH EXPOSED' : 'INCOMPLETE'}</div>
                        </div>
                      </div>

                      {/* Case Evidence & Wing Access */}
                      <div className="border-t border-[#1E242B] pt-2 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-mono-osd text-[10px] tracking-wider text-[#9CA3AF]">
                          <KeyRound className="h-3 w-3 text-[#F59E0B]" />
                          <span>EVIDENCE, KEYS &amp; POWER</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 font-mono-osd text-[10px]">
                          {wingChecklist.map((entry) => (
                            <div
                              key={entry.label}
                              className={`flex items-center gap-1 border px-1.5 py-1 ${
                                entry.done
                                  ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#E8E6E1]'
                                  : 'border-[#1E242B] bg-[#050608]/75 text-[#6B7280]'
                              }`}
                            >
                              <Check
                                className={`h-3 w-3 shrink-0 ${
                                  entry.done ? 'text-[#10B981]' : 'text-[#2C3540]'
                                }`}
                              />
                              <span className="truncate">{entry.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Utility Controls */}
                      <div className="flex flex-col gap-1.5 border-t border-[#1E242B] pt-2 font-mono-osd text-[11px] sm:text-xs">
                        {hud.hasCrucifix && (
                          <button
                            type="button"
                            onClick={() => {
                              setSideMenuOpen(false);
                              onTriggerCrucifix();
                            }}
                            className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#F59E0B]/50 bg-[#14181F] px-2.5 py-1 text-[#F59E0B] transition-colors hover:border-[#F59E0B] hover:text-white whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Cross className="h-3.5 w-3.5 shrink-0" />
                              Raise Brass Crucifix
                            </span>
                            {!showTouchControls && <span className="text-[#9CA3AF]">[C]</span>}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSideMenuOpen(false);
                            onOpenArchive();
                          }}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                            Blueprint, Diary &amp; Logs
                          </span>
                          <span className="tabular-nums text-[#9CA3AF]">
                            {hud.collectedNotesCount}/{NOTES.length}
                            {!showTouchControls ? ' [J]' : ''}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={onReloadBattery}
                          disabled={hud.isReloadingBattery || (hud.spareCells <= 0 && !hud.directorsPass)}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white disabled:opacity-45 whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Battery className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                            {hud.isReloadingBattery ? 'Swapping Cell...' : 'Reload NiCd Cell'}
                          </span>
                          <span className="tabular-nums text-[#9CA3AF]">
                            {hud.directorsPass ? 'INF' : `${hud.spareCells}`}
                            {!showTouchControls ? ' [R]' : ''}
                          </span>
                        </button>

                        {canFullscreen && (
                          <button
                            type="button"
                            onClick={onToggleFullscreen}
                            className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#F59E0B] hover:text-white whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {isFullscreen ? (
                                <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSideMenuOpen(false);
                            onPause();
                          }}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-[#232A33] bg-[#14181F] px-2.5 py-1 text-[#E8E6E1] transition-colors hover:border-[#E53935] hover:text-white whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Pause className="h-3.5 w-3.5 shrink-0 text-[#E53935]" />
                            Pause
                          </span>
                          {!showTouchControls && <span className="text-[#9CA3AF]">[Esc]</span>}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Top-Right: Betamovie Optics, Crucifix & NiCd Battery */}
            <div className="flex shrink-0 flex-col items-end gap-1 sm:gap-1.5 font-mono-osd text-[10px] sm:text-xs">
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-3">
                {hud.directorsPass && (
                  <>
                    <span className="text-[#F59E0B] font-semibold">DIR PASS</span>
                    <span className="text-[#4B5563]">/</span>
                  </>
                )}
                {hud.hasCrucifix && (
                  <>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hud.crucifixRaised
                          ? 'text-[#F59E0B] font-semibold'
                          : hud.marbasClimaxActive && !hud.marbasExorcised
                            ? 'text-[#E53935] font-semibold'
                            : 'text-[#D1D5DB]'
                      }`}
                    >
                      <Cross className="h-3.5 w-3.5" />
                      {hud.crucifixRaised ? 'CRUCIFIX RAISED' : 'CRUCIFIX [C]'}
                    </span>
                    <span className="text-[#4B5563]">/</span>
                  </>
                )}
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.flashlightOn ? 'text-[#F59E0B] font-semibold' : 'text-[#9CA3AF]'
                  }`}
                >
                  <Flashlight className="h-3.5 w-3.5" />
                  {hud.flashlightOn ? 'LAMP ON' : 'LAMP OFF'}
                </span>
                {hud.hasHeavyTorch && (
                  <>
                    <span className="text-[#4B5563]">/</span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hud.heavyTorchOn ? 'text-[#F59E0B] font-semibold' : 'text-[#9CA3AF]'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      {hud.heavyTorchOn ? 'TORCH ON' : 'TORCH OFF'}
                    </span>
                  </>
                )}
                <span className="text-[#4B5563]">/</span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.nightVisionOn ? 'text-[#10B981] font-semibold' : 'text-[#9CA3AF]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {hud.nightVisionOn ? 'IR GAIN ON' : 'IR OFF'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Battery className={`h-4 w-4 ${batteryWarning ? 'text-[#E53935]' : 'text-[#9CA3AF]'}`} />
                <div className="flex items-center gap-0.5 border border-[#2C3540] bg-[#090B0E]/75 p-0.5">
                  {Array.from({ length: segments }).map((_, idx) => {
                    const segFill = hud.isReloadingBattery
                      ? Math.max(0, Math.min(1, (hud.battery / 100) * segments - idx))
                      : idx < filledBattery
                        ? 1
                        : 0;
                    const barColor =
                      hud.battery <= 25 ? 'bg-[#E53935]' : hud.battery <= 50 ? 'bg-[#F59E0B]' : 'bg-[#10B981]';
                    return (
                      <div key={idx} className="relative h-2.5 w-3 bg-[#1E242B] overflow-hidden">
                        <div
                          className={`h-full ${barColor} transition-[width] duration-75`}
                          style={{ width: `${Math.round(segFill * 100)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <span className="w-9 text-right text-white tabular-nums">
                  {hud.directorsPass ? 'INF' : `${hud.battery}%`}
                </span>
                <span className="text-[#9CA3AF]">
                  {hud.directorsPass
                    ? '(pass)'
                    : hud.isReloadingBattery
                      ? '(swapping)'
                      : `(${hud.spareCells} cells)`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Marbas Boiler Room Climax Prompt */}
        {hud.marbasClimaxActive && !hud.marbasExorcised && !hud.prologueActive && !hud.chapterCard && (
          <div className="pointer-events-auto flex justify-center px-1">
            <button
              type="button"
              onClick={onTriggerCrucifix}
              onTouchStart={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 border border-[#E53935] bg-[#090B0E]/92 px-3.5 py-1.5 font-mono-osd text-[11px] sm:text-xs font-semibold tracking-wider text-[#F59E0B] hover:bg-[#14181F]"
            >
              <Cross className="h-3.5 w-3.5 text-[#E53935]" />
              <span>
                MARBAS CONFRONTATION — PRESS [C] TO RAISE CRUCIFIX &amp; RECITE EXORCISM RITE
              </span>
            </button>
          </div>
        )}

        {/* Transient Level / Action Banner */}
        {!rawVisuals && hud.cutBanner && !hud.prologueActive && (
          <div className="pointer-events-none flex justify-center px-1">
            <div className="border border-[#232A33] bg-[#090B0E]/85 px-3 py-1 font-mono-osd text-[11px] sm:text-xs tracking-widest text-[#E8E6E1]">
              {hud.cutBanner}
            </div>
          </div>
        )}
      </div>

      {/* Center Reticle / Target Prompt / Chapter Card / Prologue */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6">
        {hud.prologueActive ? (
          <div className="max-w-lg border border-[#2C3540] bg-[#090B0E]/90 px-6 py-5 text-center space-y-3">
            <p className="font-mono-osd text-sm tracking-wide text-[#E8E6E1]">
              {hud.prologueCaption}
            </p>
            <button
              type="button"
              onClick={onSkipPrologue}
              className="pointer-events-auto border border-[#2C3540] bg-[#14181F] px-3.5 py-2 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
            >
              {showTouchControls ? 'Tap · Skip Intro' : 'Click or Space · Skip Intro'}
            </button>
          </div>
        ) : hud.chapterCard ? (
          <div className="max-w-md border-y border-[#F59E0B]/55 bg-[#090B0E]/90 px-10 py-6 text-center space-y-1.5">
            <div className="font-mono-osd text-xs tracking-[0.25em] text-[#F59E0B] uppercase">
              {hud.chapterCard.number}
            </div>
            <div className="font-display text-3xl font-semibold text-white md:text-4xl">
              {hud.chapterCard.title}
            </div>
            <div className="font-mono-osd text-xs text-[#D1D5DB]">
              {hud.chapterCard.subtitle}
            </div>
          </div>
        ) : (
          <>
            <div
              className={`h-1.5 w-1.5 transition-transform duration-150 ${
                hud.targetPrompt ? 'scale-150 bg-[#F59E0B]' : 'bg-[#E8E6E1]/65'
              }`}
            />
            {hud.crucifixRaised && (
              <div className="mt-3 border border-[#F59E0B]/70 bg-[#090B0E]/90 px-3 py-1 font-mono-osd text-[11px] tracking-widest text-[#F59E0B]">
                CRUX SACRA SIT MIHI LUX · BRASS CRUCIFIX RAISED
              </div>
            )}
            {hud.targetPrompt && (
              <div className="mt-5 border border-[#2C3540] bg-[#090B0E]/90 px-4 py-2 text-center">
                <div className="font-mono-osd text-xs font-medium text-white">
                  {showTouchControls ? '' : 'Click / E · '}
                  {hud.targetPrompt}
                </div>
                {hud.targetSubPrompt && (
                  <div className="mt-0.5 text-[11px] text-[#D1D5DB]">
                    {hud.targetSubPrompt}
                  </div>
                )}
              </div>
            )}
            {!showTouchControls && !hud.pointerLocked && !hud.isPaused && (
              <div className="pointer-events-auto mt-14 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onLockPointer}
                  className="border border-[#2C3540] bg-[#090B0E]/88 px-3.5 py-1.5 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
                >
                  Click Viewport to Lock Mouse (or Drag to Look)
                </button>
                {rawVisuals && (
                  <button
                    type="button"
                    onClick={onPause}
                    className="border border-[#2C3540] bg-[#090B0E]/88 px-3 py-1.5 font-mono-osd text-[11px] text-[#E8E6E1] hover:border-[#F59E0B] hover:text-white"
                  >
                    Menu / Settings [Esc]
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Onboarding Tip & Whisper */}
      <div
        className={`flex flex-col items-center gap-2 px-1 sm:px-2 ${
          showTouchControls ? 'pb-36 sm:pb-32' : 'pb-1'
        }`}
      >
        {hud.onboardingTip && !hud.prologueActive && !hud.chapterCard && (
          <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2.5 border border-[#2C3540] bg-[#090B0E]/92 px-3.5 py-2 text-xs">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 font-mono-osd text-[11px] text-[#D1D5DB]">
                <span className="font-semibold text-[#F59E0B]">{hud.onboardingTip.stepLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{hud.onboardingTip.title}</span>
              </div>
              <p className="text-xs leading-snug text-[#D1D5DB]">{hud.onboardingTip.detail}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNextOnboardingTip}
                className="border border-[#F59E0B]/70 bg-[#14181F] px-2.5 py-1 font-mono-osd text-[11px] text-white hover:border-[#F59E0B] hover:bg-[#1E242B] whitespace-nowrap shrink-0"
              >
                {hud.onboardingTip.stepLabel.startsWith('GUIDE 3') ? 'Done' : 'Next Tip'}
              </button>
              <button
                type="button"
                onClick={onDismissOnboardingTip}
                className="border border-[#232A33] px-2.5 py-1 font-mono-osd text-[11px] text-[#9CA3AF] hover:border-[#E8E6E1] hover:text-white whitespace-nowrap shrink-0"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {hud.whisperText && (
          <div className="max-w-lg border border-[#2C3540] bg-[#090B0E]/90 px-4 py-2 text-center text-xs text-[#E8E6E1]">
            {hud.whisperText}
          </div>
        )}
      </div>
    </div>
  );
};
