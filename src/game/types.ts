export type ZoneId =
  | 'first_floor'
  | 'inpatient_wing'
  | 'forensic_wing'
  | 'second_floor'
  | 'mental_ward'
  | 'ward_01'
  | 'ward_02'
  | 'prison'
  | 'basement'
  | 'basement_service'
  | 'autopsy'
  | 'mortuary';

export type FloorSurface = 'gravel' | 'wood' | 'tile' | 'water' | 'concrete';

export type DifficultyMode = 'easy' | 'normal' | 'hard';

export type TouchControlMode = 'auto' | 'on' | 'off';

export type InteractableKind =
  | 'note'
  | 'battery'
  | 'item'
  | 'door'
  | 'swing_door'
  | 'cell_gate'
  | 'elevator_door'
  | 'elevator_panel'
  | 'keypad'
  | 'breaker'
  | 'fuse_box'
  | 'lore_inspect'
  | 'light_switch'
  | 'generator';

export interface NoteRecord {
  id: string;
  code: string;
  title: string;
  author: string;
  date: string;
  zone: ZoneId;
  body: string[];
  clueHighlight?: string;
}

export interface ChapterCardData {
  number: string;
  title: string;
  subtitle: string;
}

export interface GameSettings {
  difficulty: DifficultyMode;
  touchControls: TouchControlMode;
  masterVolume: number;
  mouseSensitivity: number;
  vhsGrain: number;
  reducedFlash: boolean;
  showControlsHint: boolean;
  rawVisuals: boolean;
}

export interface SaveData {
  zone: ZoneId | string;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  returnPos?: [number, number, number];
  returnYaw?: number;
  battery: number;
  spareCells: number;
  elapsedTapeSeconds: number;
  flashlightOn: boolean;
  heavyTorchOn?: boolean;
  nightVisionOn: boolean;
  collectedNotes: string[];
  inventoryItems: string[];
  unlockedDoors: string[];
  solvedPuzzles: string[];
  visitedChapters: Array<ZoneId | string>;
  breakerState: [boolean, boolean, boolean];
  activeLightSwitches?: string[];
  generatorOn?: boolean;
  directorsPass: boolean;
  difficulty?: DifficultyMode;
}

export interface OnboardingTipData {
  stepLabel: string;
  title: string;
  detail: string;
}

export interface HudSnapshot {
  isPlaying: boolean;
  isPaused: boolean;
  pointerLocked: boolean;
  zone: ZoneId;
  zoneTitle: string;
  areaLabel: string;
  battery: number;
  spareCells: number;
  flashlightOn: boolean;
  hasHeavyTorch: boolean;
  heavyTorchOn: boolean;
  nightVisionOn: boolean;
  lowLightWarning: boolean;
  directorsPass: boolean;
  rawVisuals: boolean;
  zoomLevel: number;
  stamina: number;
  elapsedTapeSeconds: number;
  targetPrompt: string | null;
  targetSubPrompt: string | null;
  objectiveWhisper: string;
  whisperText: string | null;
  collectedNotesCount: number;
  cutBanner: string | null;
  prologueActive: boolean;
  prologueCaption: string | null;
  chapterCard: ChapterCardData | null;
  onboardingTip: OnboardingTipData | null;
  isReloadingBattery: boolean;
  batteryReloadProgress: number;
  difficulty: DifficultyMode;
  hasOpdKey: boolean;
  hasWard1Key: boolean;
  hasNursesCard: boolean;
  hasWard2Key: boolean;
  hasRestrictedKey: boolean;
  hasPrisonKey: boolean;
  hasMedCard: boolean;
  hasRelayFuse: boolean;
  hasBoilerFuse: boolean;
  hasAutopsyKey: boolean;
  hasMortuaryKey: boolean;
  hasColdKey: boolean;
  hasExitKey: boolean;
  hasCrucifix: boolean;
  crucifixRaised: boolean;
  hasSurgicalRecords: boolean;
  exorcismNotesCount: number;
  boilerPowerOn: boolean;
  elizabethWallInspected: boolean;
  marbasClimaxActive: boolean;
  marbasExorcised: boolean;
  room204Investigated: boolean;
  thorneLabInspected: boolean;
  ashPitInspected: boolean;
  elizabethTruthSolved: boolean;
  elenaTruthSolved: boolean;
  generatorOn: boolean;
  servicePowerOn: boolean;
  autopsyUnlocked: boolean;
}

export type ActiveModal =
  | { type: 'none' }
  | { type: 'pause' }
  | { type: 'settings' }
  | { type: 'archive'; initialNoteId?: string; initialTab?: 'blueprint' | 'records' }
  | { type: 'keypad'; puzzleId: string; label: string; expectedCode: string; hint: string }
  | {
      type: 'breaker';
      puzzleId: string;
      title?: string;
      description?: string;
      solution?: [boolean, boolean, boolean];
      energizedLabel?: string;
      offlineLabel?: string;
    }
  | {
      type: 'exorcism';
      marbasZone: ZoneId;
    }
  | {
      type: 'complete';
      notesFound: number;
      timeSeconds: number;
      doorsUnlocked: number;
      elizabethTruthSolved: boolean;
      elenaTruthSolved: boolean;
    };
