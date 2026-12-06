/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveModal } from './components/ArchiveModal';
import { CamcorderHUD } from './components/CamcorderHUD';
import {
  BreakerModal,
  ExorcismModal,
  KeypadModal,
  PauseModal,
  SettingsModal,
  SurveyCompleteModal,
} from './components/PuzzleModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { GameEngine } from './game/GameEngine';
import { UiSoundKind } from './game/binauralAudio';
import {
  DEFAULT_SETTINGS,
  DIRECTORS_PASS_STORAGE_KEY,
  NOTES,
  normalizeDifficulty,
  normalizeTouchControls,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from './game/storyData';
import { ActiveModal, GameSettings, HudSnapshot } from './game/types';
import { useFullscreen } from './hooks/useFullscreen';

const INITIAL_HUD: HudSnapshot = {
  isPlaying: false,
  isPaused: false,
  pointerLocked: false,
  zone: 'first_floor',
  zoneTitle: 'Wretchwood State Hospital — First Floor (1F)',
  areaLabel: 'Main Hospital Waiting Hall · Lobby',
  battery: 100,
  spareCells: 3,
  flashlightOn: true,
  hasHeavyTorch: false,
  heavyTorchOn: false,
  nightVisionOn: false,
  lowLightWarning: false,
  directorsPass: false,
  rawVisuals: false,
  zoomLevel: 1.0,
  stamina: 100,
  elapsedTapeSeconds: 0,
  targetPrompt: null,
  targetSubPrompt: null,
  objectiveWhisper: '',
  whisperText: null,
  collectedNotesCount: 0,
  cutBanner: null,
  prologueActive: false,
  prologueCaption: null,
  chapterCard: null,
  onboardingTip: null,
  isReloadingBattery: false,
  batteryReloadProgress: 0,
  difficulty: 'easy',
  hasOpdKey: false,
  hasWard1Key: false,
  hasNursesCard: false,
  hasWard2Key: false,
  hasRestrictedKey: false,
  hasPrisonKey: false,
  hasMedCard: false,
  hasRelayFuse: false,
  hasBoilerFuse: false,
  hasAutopsyKey: false,
  hasMortuaryKey: false,
  hasColdKey: false,
  hasExitKey: false,
  hasCrucifix: false,
  crucifixRaised: false,
  hasSurgicalRecords: false,
  exorcismNotesCount: 0,
  boilerPowerOn: false,
  elizabethWallInspected: false,
  marbasClimaxActive: false,
  marbasExorcised: false,
  room204Investigated: false,
  thorneLabInspected: false,
  ashPitInspected: false,
  elizabethTruthSolved: false,
  elenaTruthSolved: false,
  generatorOn: false,
  servicePowerOn: false,
  autopsyUnlocked: false,
};

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      difficulty: normalizeDifficulty(parsed.difficulty),
      touchControls: normalizeTouchControls(parsed.touchControls),
      rawVisuals: Boolean(parsed.rawVisuals),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredDirectorsPass(): boolean {
  try {
    const val = localStorage.getItem(DIRECTORS_PASS_STORAGE_KEY);
    return val === 'true' || val === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [directorsPass, setDirectorsPass] = useState<boolean>(() => loadStoredDirectorsPass());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [contextLost, setContextLost] = useState(false);
  const [hasSave, setHasSave] = useState<boolean>(() =>
    Boolean(localStorage.getItem(SAVE_STORAGE_KEY))
  );
  const [isTouchDetected, setIsTouchDetected] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return coarse || (navigator.maxTouchPoints ?? 0) > 0;
  });

  const handleFullscreenResize = useCallback(() => {
    engineRef.current?.handleViewportResize();
  }, []);

  const {
    isFullscreen,
    isSupported: canFullscreen,
    toggleFullscreen,
  } = useFullscreen(handleFullscreenResize);

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const onPointerChange = () => {
      if (mq?.matches || (navigator.maxTouchPoints ?? 0) > 0) {
        setIsTouchDetected(true);
      }
    };
    const onFirstTouch = () => {
      setIsTouchDetected(true);
    };
    mq?.addEventListener?.('change', onPointerChange);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      mq?.removeEventListener?.('change', onPointerChange);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  const showTouchControls =
    settings.touchControls === 'on' ||
    (settings.touchControls === 'auto' && isTouchDetected);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, settings, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        setDirectorsPass(snapshot.directorsPass);
      },
      onOpenModal: (nextModal) => {
        setModal(nextModal);
        setHasSave(Boolean(localStorage.getItem(SAVE_STORAGE_KEY)));
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
      onSettingsSync: (synced) => {
        setSettings(synced);
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(synced));
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeModalAndResume = useCallback(() => {
    setModal({ type: 'none' });
    const engine = engineRef.current;
    if (engine && hud.isPlaying) {
      engine.setPaused(false);
      engine.requestPointerLock();
    }
  }, [hud.isPlaying]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    engineRef.current?.updateSettings(next);
  }, []);

  const handleStartNew = useCallback(() => {
    setModal({ type: 'none' });
    engineRef.current?.startNewGame();
    setHasSave(true);
  }, []);

  const handleResume = useCallback(() => {
    setModal({ type: 'none' });
    const ok = engineRef.current?.resumeSavedGame();
    if (!ok) {
      engineRef.current?.startNewGame();
    }
  }, []);

  const handleQuitToTitle = useCallback(() => {
    setModal({ type: 'none' });
    engineRef.current?.returnToTitle();
    setHasSave(Boolean(localStorage.getItem(SAVE_STORAGE_KEY)));
  }, []);

  const handleRedeemDirectorCode = useCallback((code: string): boolean => {
    const ok = engineRef.current?.redeemDirectorCode(code) ?? false;
    if (ok) {
      setDirectorsPass(true);
    }
    return ok;
  }, []);

  const handleDisableDirectorsPass = useCallback(() => {
    engineRef.current?.setDirectorsPass(false);
    setDirectorsPass(false);
  }, []);

  const handlePlayUiSound = useCallback((kind: UiSoundKind) => {
    engineRef.current?.audio.playUiSound(kind);
  }, []);

  const handleTouchMove = useCallback((moveRight: number, moveForward: number, sprinting: boolean) => {
    engineRef.current?.setTouchMove(moveRight, moveForward, sprinting);
  }, []);

  const handleTouchLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyTouchLookDelta(dx, dy);
  }, []);

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#050505]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Title Screen */}
      {!hud.isPlaying && modal.type === 'none' && (
        <TitleScreen
          hasSave={hasSave}
          difficulty={settings.difficulty}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onSelectDifficulty={(difficulty) => handleSettingsChange({ ...settings, difficulty })}
          onStartNew={handleStartNew}
          onResume={handleResume}
          onOpenSettings={() => setModal({ type: 'settings' })}
        />
      )}

      {/* Active Sony Betamovie Viewfinder HUD */}
      {hud.isPlaying && (
        <CamcorderHUD
          hud={hud}
          showTouchControls={showTouchControls}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onOpenArchive={() => {
            if (hud.prologueActive) return;
            engineRef.current?.setPaused(true);
            setModal({ type: 'archive', initialTab: 'blueprint' });
          }}
          onPause={() => {
            engineRef.current?.setPaused(true);
            setModal({ type: 'pause' });
          }}
          onReloadBattery={() => engineRef.current?.reloadBatteryCell()}
          onTriggerCrucifix={() => engineRef.current?.raiseCrucifixOrExorcise()}
          onLockPointer={() => engineRef.current?.requestPointerLock()}
          onSkipPrologue={() => engineRef.current?.skipPrologue()}
          onNextOnboardingTip={() => engineRef.current?.nextOnboardingTip()}
          onDismissOnboardingTip={() => engineRef.current?.dismissOnboardingTip()}
        />
      )}

      {/* Touch Controls Overlay */}
      {hud.isPlaying &&
        !hud.isPaused &&
        !hud.prologueActive &&
        modal.type === 'none' &&
        showTouchControls && (
          <TouchControlsOverlay
            hud={hud}
            onMove={handleTouchMove}
            onLookDelta={handleTouchLookDelta}
            onInteract={() => engineRef.current?.triggerPrimaryInteract()}
            onTriggerCrucifix={() => engineRef.current?.raiseCrucifixOrExorcise()}
            onToggleLamp={() => engineRef.current?.toggleFlashlight()}
            onToggleHeavyTorch={() => engineRef.current?.toggleHeavyTorch()}
            onToggleNightVision={() => engineRef.current?.toggleNightVision()}
            onToggleZoom={() => engineRef.current?.toggleZoom()}
            onReloadBattery={() => engineRef.current?.reloadBatteryCell()}
          />
        )}

      {/* Modals */}
      {modal.type === 'pause' && (
        <PauseModal
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onResume={closeModalAndResume}
          onOpenArchive={() => setModal({ type: 'archive', initialTab: 'blueprint' })}
          onOpenSettings={() => setModal({ type: 'settings' })}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {modal.type === 'settings' && (
        <SettingsModal
          settings={settings}
          directorsPass={directorsPass}
          onCalibrationPing={(side) => engineRef.current?.audio.playCalibrationPing(side)}
          onRedeemDirectorCode={handleRedeemDirectorCode}
          onDisableDirectorsPass={handleDisableDirectorsPass}
          onChange={handleSettingsChange}
          onClose={() => {
            if (hud.isPlaying) {
              setModal({ type: 'pause' });
            } else {
              setModal({ type: 'none' });
            }
          }}
        />
      )}

      {modal.type === 'archive' && engineRef.current && (
        <ArchiveModal
          collectedNoteIds={engineRef.current.getCollectedNotes()}
          currentZone={hud.zone}
          areaLabel={hud.areaLabel}
          hud={hud}
          initialNoteId={modal.initialNoteId}
          initialTab={modal.initialTab}
          directorsPass={directorsPass}
          onWarpWing={(wingId) => {
            setModal({ type: 'none' });
            engineRef.current?.directorWarpToWing(wingId);
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'keypad' && (
        <KeypadModal
          label={modal.label}
          expectedCode={modal.expectedCode}
          hint={modal.hint}
          onPlaySound={handlePlayUiSound}
          onSolved={() => {
            engineRef.current?.solveKeypad(modal.puzzleId);
            closeModalAndResume();
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'breaker' && engineRef.current && (
        <BreakerModal
          initialSwitches={engineRef.current.getBreakerState(modal.puzzleId)}
          title={modal.title}
          description={modal.description}
          solution={modal.solution}
          energizedLabel={modal.energizedLabel}
          offlineLabel={modal.offlineLabel}
          onToggleSwitches={(next) =>
            engineRef.current?.updateBreaker(modal.puzzleId, next) ?? false
          }
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'exorcism' && (
        <ExorcismModal
          onPlaySound={handlePlayUiSound}
          onBanishMarbas={() => {
            engineRef.current?.completeMarbasExorcism();
            closeModalAndResume();
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.type === 'complete' && (
        <SurveyCompleteModal
          notesFound={modal.notesFound}
          totalNotes={NOTES.length}
          timeSeconds={modal.timeSeconds}
          doorsUnlocked={modal.doorsUnlocked}
          elizabethTruthSolved={modal.elizabethTruthSolved}
          elenaTruthSolved={modal.elenaTruthSolved}
          onKeepExploring={closeModalAndResume}
          onRestart={handleStartNew}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black p-6 text-center text-white">
          <div className="max-w-md border border-white/25 bg-[#0a0a0a] p-6 space-y-2">
            <h2 className="font-display text-2xl font-semibold">Signal Interrupted</h2>
            <p className="text-xs text-neutral-400">
              WebGL rendering context was lost. Restoring video feed...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
