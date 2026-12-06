import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BinauralAudioEngine } from './binauralAudio';
import {
  CHAPTER_CARDS,
  DIFFICULTY_CONFIG,
  DIRECTORS_PASS_CODE,
  DIRECTORS_PASS_STORAGE_KEY,
  EXORCISM_NOTE_IDS,
  NOTES,
  normalizeDifficulty,
  SAVE_STORAGE_KEY,
  STARTING_NOTE_IDS,
  ZONE_METADATA,
} from './storyData';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ActiveModal,
  ChapterCardData,
  FloorSurface,
  GameSettings,
  HudSnapshot,
  OnboardingTipData,
  SaveData,
  ZoneId,
} from './types';
import { VhsRenderPipeline } from './vhsRenderer';
import {
  AabbCollider,
  buildZoneWorld,
  BuiltZone,
  SwingingDoor,
  WorldInteractable,
} from './worldBuilder';

const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _rayCenter = new THREE.Vector2(0, 0);
const _offBulbColor = new THREE.Color(0x0b0d0e);
const _litBulbColor = new THREE.Color();
const _finalBulbColor = new THREE.Color();
const _strobeOffBulbColor = new THREE.Color(0x330707);

export type FloorWingWarpId =
  | 'entrance'
  | 'doctor_rooms'
  | 'patient_wing'
  | 'private_nursing'
  | 'forensic_spine'
  | 'ward1'
  | 'ward2'
  | 'prison'
  | 'medicine'
  | 'autopsy'
  | 'cold_storage'
  | 'basement'
  | 'basement_service'
  | 'second_floor'
  | 'second_floor_psych'
  | 'second_floor_wards'
  | 'mental_ward_cells';

const WING_WARP_COORDS: Record<
  FloorWingWarpId,
  { zone: ZoneId; pos: [number, number, number]; yaw: number; label: string }
> = {
  entrance: { zone: 'first_floor', pos: [2.4, 1.65, 16.2], yaw: 0, label: 'Grand Lobby & Waiting Hall' },
  doctor_rooms: { zone: 'first_floor', pos: [2.0, 1.65, -8.8], yaw: 0, label: 'Floor 1F · Doctor Foyer' },
  patient_wing: { zone: 'inpatient_wing', pos: [-12.2, 1.65, -17.3], yaw: 0, label: 'Inpatient Wing (Rooms 1–12)' },
  private_nursing: { zone: 'inpatient_wing', pos: [-29.9, 1.65, -17.3], yaw: 0, label: 'Private Nursing Suites 1–4' },
  forensic_spine: { zone: 'forensic_wing', pos: [0, 1.65, -2.0], yaw: 0, label: 'Standalone Forensic Wing' },
  ward1: { zone: 'ward_01', pos: [9.3, 1.65, -2.7], yaw: Math.PI / 2, label: 'Ward 01 Male' },
  ward2: { zone: 'ward_02', pos: [-9.3, 1.65, -4.7], yaw: -Math.PI / 2, label: 'Ward 02 Female' },
  prison: { zone: 'prison', pos: [12.2, 1.65, 0], yaw: Math.PI / 2, label: 'Prisoner Detention Block' },
  medicine: { zone: 'first_floor', pos: [-12.8, 1.65, -2.9], yaw: 0, label: 'Medicine Storage Room 01' },
  autopsy: { zone: 'autopsy', pos: [-9.2, 1.65, 0], yaw: -Math.PI / 2, label: 'Autopsy & Room Z' },
  cold_storage: { zone: 'mortuary', pos: [6.2, 1.65, 0], yaw: -Math.PI / 2, label: 'Cold Storage' },
  basement: { zone: 'basement', pos: [23.1, 5.25, 0], yaw: Math.PI / 2, label: 'Hospital Basement' },
  basement_service: { zone: 'basement_service', pos: [13.0, 1.65, 11.9], yaw: 0, label: 'Sub-Level B1-East (Supply & Freight)' },
  second_floor: { zone: 'second_floor', pos: [7.4, 1.65, 8.3], yaw: Math.PI / 2, label: 'Floor 2X · Elevator Cab' },
  second_floor_psych: { zone: 'second_floor', pos: [13.2, 1.65, 2.2], yaw: -Math.PI / 2, label: 'Floor 2X · Psychiatry & EEG' },
  second_floor_wards: { zone: 'mental_ward', pos: [-15.8, 1.65, 1.5], yaw: -Math.PI / 2, label: 'Mental Ward · Dayroom & Airlock' },
  mental_ward_cells: { zone: 'mental_ward', pos: [3.2, 1.65, -10.0], yaw: -Math.PI / 2, label: 'Mental Ward · Seclusion 2B-1..6' },
};

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onContextLost: (lost: boolean) => void;
  onSettingsSync?: (settings: GameSettings) => void;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly vhsPipeline: VhsRenderPipeline;
  private readonly textures: ProceduralTextureSet;
  public readonly audio: BinauralAudioEngine;
  private readonly raycaster = new THREE.Raycaster();
  private envMapTex: THREE.Texture | null = null;

  private readonly camcorderSpot: THREE.SpotLight;
  private readonly camcorderSpillSpot: THREE.SpotLight;
  private readonly camcorderFillLight: THREE.PointLight;
  private readonly heavyTorchSpot: THREE.SpotLight;
  private readonly heavyTorchSpill: THREE.SpotLight;
  private readonly camcorderTarget = new THREE.Object3D();
  private readonly ambientLight: THREE.HemisphereLight;

  private currentZone: BuiltZone | null = null;
  private settings: GameSettings;

  // Player & Runtime State
  private isPlaying = false;
  private isPaused = false;
  private pointerLocked = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private zoneId: ZoneId = 'first_floor';
  private playerPos = new THREE.Vector3(2.4, 1.65, 16.2);
  private yaw = 0;
  private pitch = 0;
  private prevYawForBank = 0;
  private rollBank = 0;
  private bobPhase = 0;
  private stepDistAccum = 0;
  private sprintExhausted = false;
  private sprintFovOffset = 0;

  private battery = 100;
  private spareCells = 3;
  private batteryReloading = false;
  private batteryReloadTimer = 0;
  private readonly batteryReloadDuration = 2.2;
  private batteryReloadStartPct = 0;
  private preReloadFlashlight = true;
  private preReloadHeavyTorch = false;
  private preReloadNightVision = false;
  private flashlightOn = true;
  private heavyTorchOn = false;
  private nightVisionOn = false;
  private zoomLevel = 1.0;
  private targetZoom = 1.0;
  private stamina = 100;
  private elapsedTapeSeconds = 0;

  private collectedNotes = new Set<string>();
  private inventoryItems = new Set<string>();
  private unlockedDoors = new Set<string>();
  private solvedPuzzles = new Set<string>();
  private visitedChapters = new Set<ZoneId>();
  private breakerState: [boolean, boolean, boolean] = [false, false, false];
  private activeLightSwitches = new Set<string>();
  private manuallyOffCircuits = new Set<string>();
  private generatorOn = false;
  private hauntCueTimer = 14;
  private newbornCryTimer = 10;
  private crucifixRaisedTimer = 0;
  private marbasClimaxActive = false;
  private marbasClimaxCueTimer = 5;
  private activeMarbasSightingId: string | null = null;
  private marbasSightingTimer = 0;
  private directorsPass = false;
  private autosaveAccum = 0;

  // Overlays
  private prologueActive = false;
  private prologueTimer = 0;
  private prologueCaption: string | null = null;
  private chapterCard: ChapterCardData | null = null;
  private chapterCardTimer = 0;
  private onboardingStep = -1;
  private onboardingStepTimer = 0;
  private activeWhisper: string | null = null;
  private activeWhisperTimer = 0;
  private cutBanner: string | null = null;
  private cutBannerTimer = 0;
  private manualCutTear = 0;
  private hoveredInteractable: WorldInteractable | null = null;
  private firstFloorReturnPos = new THREE.Vector3(2.4, 1.65, 16.2);
  private firstFloorReturnYaw = 0;
  private elevatorRide: {
    timer: number;
    duration: number;
    humPlayed: boolean;
    switched: boolean;
    doorOpened: boolean;
    targetZone: ZoneId;
    destPos: [number, number, number];
    destYaw: number;
    destDoorId: string;
    bannerText: string;
    arrivalWhisper: string;
    triggerChapter: boolean;
    shakeY: number;
    shakeRoll: number;
  } | null = null;
  private zoneTransition: {
    phase: 'out' | 'in';
    timer: number;
    durationOut: number;
    durationIn: number;
    targetZone: ZoneId;
    targetPos?: THREE.Vector3;
    targetYaw?: number;
    cutBannerText?: string;
    whisperText?: string;
    triggerChapter?: boolean;
  } | null = null;

  private keys = new Set<string>();
  private touchMoveF = 0;
  private touchMoveR = 0;
  private touchSprinting = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;
  private raycastAccum = 0;
  private frameId = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = {
      ...initialSettings,
      difficulty: normalizeDifficulty(initialSettings.difficulty),
    };
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.directorsPass = this.loadStoredDirectorsPass();
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.borderColor = '#e8e1e1';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x010202);
    this.scene.fog = new THREE.FogExp2(0x010202, 0.026);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMapTex;
    this.scene.environmentIntensity = 0.008;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.08, 120);
    this.camera.rotation.order = 'YXZ';

    this.ambientLight = new THREE.HemisphereLight(0xdce6f0, 0x161412, 0.004);
    this.scene.add(this.ambientLight);

    // Sony Betamovie Halogen Lamp + Peripheral Spill + Fill
    this.camcorderSpot = new THREE.SpotLight(0xfff5e4, 7.5, 22, Math.PI / 3.8, 0.58, 1.45);
    this.camcorderSpot.castShadow = false;
    this.scene.add(this.camcorderSpot, this.camcorderTarget);
    this.camcorderSpot.target = this.camcorderTarget;

    this.camcorderSpillSpot = new THREE.SpotLight(0xf6eedf, 2.2, 13, Math.PI / 2.2, 0.85, 1.45);
    this.camcorderSpillSpot.castShadow = false;
    this.camcorderSpillSpot.target = this.camcorderTarget;
    this.scene.add(this.camcorderSpillSpot);

    this.camcorderFillLight = new THREE.PointLight(0xeef5f8, 1.1, 6.2, 1.7);
    this.scene.add(this.camcorderFillLight);

    // Heavy Inspection Torch [Q]
    this.heavyTorchSpot = new THREE.SpotLight(0xfff6e5, 0, 32, Math.PI / 4.2, 0.45, 1.25);
    this.heavyTorchSpot.castShadow = false;
    this.heavyTorchSpot.target = this.camcorderTarget;
    this.scene.add(this.heavyTorchSpot);

    this.heavyTorchSpill = new THREE.SpotLight(0xfff3de, 0, 18, Math.PI / 2.1, 0.8, 1.3);
    this.heavyTorchSpill.castShadow = false;
    this.heavyTorchSpill.target = this.camcorderTarget;
    this.scene.add(this.heavyTorchSpill);

    this.vhsPipeline = new VhsRenderPipeline(width / height);
    this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.audio = new BinauralAudioEngine();
    this.audio.setMasterVolume(this.settings.masterVolume);

    this.raycaster.layers.set(1);
    this.raycaster.far = 4.2;

    this.loadZone('first_floor', true);
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('mousemove', this.handleMouseMove);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('mousemove', this.handleMouseMove);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  public handleViewportResize(): void {
    this.handleResize();
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.vhsPipeline.updateInternalSize(w / h);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  public requestPointerLock(): void {
    if (!this.isPlaying || this.isPaused) return;
    const el = this.renderer.domElement;
    if (document.pointerLockElement !== el && el.requestPointerLock) {
      try {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore browser gesture requirement errors
      }
    }
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.pointerLocked = false;
  }

  private handleMouseDown = (e: MouseEvent): void => {
    if (!this.isPlaying || this.isPaused) return;
    this.audio.resume();

    if (this.prologueActive) {
      if (e.button === 0) {
        this.skipPrologue(true);
      }
      return;
    }

    if (e.button === 2) {
      this.toggleZoom();
      return;
    }

    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.draggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.requestPointerLock();
      }
      if (this.hoveredInteractable) {
        this.interactWith(this.hoveredInteractable);
      }
    }
  };

  private handleMouseUp = (): void => {
    this.draggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;

    const sens = 0.0021 * this.settings.mouseSensitivity / Math.max(1, this.zoomLevel * 0.72);
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.32, 1.32);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.yaw -= dx * sens * 1.15;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * 1.15, -1.32, 1.32);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.isPlaying && !this.isPaused) {
        e.preventDefault();
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'pause' });
      }
      return;
    }

    if (!this.isPlaying || this.isPaused) return;

    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    if (this.prologueActive) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        this.skipPrologue(true);
      }
      return;
    }

    this.keys.add(e.code);

    if (e.code === 'KeyE') {
      e.preventDefault();
      this.triggerPrimaryInteract();
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.toggleFlashlight();
    } else if (e.code === 'KeyQ') {
      e.preventDefault();
      this.toggleHeavyTorch();
    } else if (e.code === 'KeyN') {
      e.preventDefault();
      this.toggleNightVision();
    } else if (e.code === 'KeyZ') {
      e.preventDefault();
      this.toggleZoom();
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.reloadBatteryCell();
    } else if (e.code === 'KeyC') {
      e.preventDefault();
      this.raiseCrucifixOrExorcise();
    } else if (e.code === 'KeyJ' || e.code === 'Tab') {
      e.preventDefault();
      this.setPaused(true);
      this.callbacks.onOpenModal({ type: 'archive' });
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public setTouchMove(moveRight: number, moveForward: number, sprinting: boolean): void {
    this.touchMoveR = THREE.MathUtils.clamp(moveRight, -1, 1);
    this.touchMoveF = THREE.MathUtils.clamp(moveForward, -1, 1);
    this.touchSprinting = sprinting;
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;
    const sens = 0.0038 * this.settings.mouseSensitivity / Math.max(1, this.zoomLevel * 0.72);
    this.yaw -= dx * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.32, 1.32);
  }

  public toggleFlashlight(): void {
    if (!this.isPlaying || this.isPaused || this.batteryReloading) return;
    if (!this.flashlightOn && this.battery <= 0.5 && !this.directorsPass) {
      this.audio.playUiSound('locked');
      this.showWhisper('Betamovie battery empty. Swap a NiCd cell [R].');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.audio.playUiSound('flashlight_toggle');
    this.emitHud();
  }

  public toggleHeavyTorch(): void {
    if (!this.isPlaying || this.isPaused || this.batteryReloading) return;
    if (!this.inventoryItems.has('item_heavy_torch') && !this.directorsPass) {
      this.showWhisper('Heavy Inspection Torch not yet collected (Cell Guards Room).');
      return;
    }
    if (!this.heavyTorchOn && this.battery <= 0.5 && !this.directorsPass) {
      this.audio.playUiSound('locked');
      this.showWhisper('Betamovie battery empty. Swap a NiCd cell [R].');
      return;
    }
    this.heavyTorchOn = !this.heavyTorchOn;
    this.audio.playUiSound('flashlight_toggle');
    this.emitHud();
  }

  public toggleNightVision(): void {
    if (!this.isPlaying || this.isPaused || this.batteryReloading) return;
    if (!this.nightVisionOn && this.battery <= 0.5 && !this.directorsPass) {
      this.audio.playUiSound('locked');
      this.showWhisper('Insufficient battery for IR Gain.');
      return;
    }
    this.nightVisionOn = !this.nightVisionOn;
    this.audio.playUiSound('nv_toggle');
    this.emitHud();
  }

  public toggleZoom(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.targetZoom = this.targetZoom > 1.3 ? 1.0 : 2.1;
    this.audio.playUiSound('click');
    this.emitHud();
  }

  public triggerPrimaryInteract(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.audio.resume();
    if (this.prologueActive) {
      this.skipPrologue(false);
      return;
    }
    if (this.hoveredInteractable) {
      this.interactWith(this.hoveredInteractable);
    }
  }

  public raiseCrucifixOrExorcise(): void {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;
    const hasCrucifix = this.inventoryItems.has('item_crucifix') || this.directorsPass;
    if (!hasCrucifix) {
      this.audio.playUiSound('locked');
      this.showWhisper('Collect the Brass Crucifix from the 1F Staff Lockers (East Lobby Alcove) first.');
      return;
    }

    this.crucifixRaisedTimer = 2.4;
    this.audio.playUiSound('crucifix_ward');
    this.manualCutTear = Math.max(this.manualCutTear, 0.14);

    if (
      this.zoneId === 'basement' &&
      this.marbasClimaxActive &&
      !this.solvedPuzzles.has('marbas_exorcised')
    ) {
      const hasAllRiteNotes =
        EXORCISM_NOTE_IDS.every((id) => this.collectedNotes.has(id)) || this.directorsPass;
      if (!hasAllRiteNotes) {
        this.showWhisper(
          'Crucifix raised, yet Marbas laughs! Recover both halves of Father Alvaro’s Latin Exorcism Notes (Room Z & Room 204) to banish him.',
          5.2
        );
        this.emitHud();
        return;
      }
      this.setPaused(true);
      this.callbacks.onOpenModal({ type: 'exorcism', marbasZone: 'basement' });
      this.emitHud();
      return;
    }

    const zone = this.currentZone;
    if (zone && this.activeMarbasSightingId && zone.marbasAnchors[this.activeMarbasSightingId]) {
      const anchor = zone.marbasAnchors[this.activeMarbasSightingId];
      anchor.visible = false;
      this.solvedPuzzles.add(`saw_${this.activeMarbasSightingId}`);
      this.audio.playSpatialCue('marbas_snarl', anchor.position, 0.85);
      this.activeMarbasSightingId = null;
      this.marbasSightingTimer = 0;
      this.showWhisper('The Brass Crucifix sears the mimicry—Marbas dissolves in static.');
    } else {
      this.showWhisper('Brass Crucifix raised.');
    }
    this.emitHud();
  }

  public completeMarbasExorcism(): void {
    this.solvedPuzzles.add('marbas_exorcised');
    this.marbasClimaxActive = false;
    const zone = this.currentZone;
    if (zone) {
      if (zone.marbasAnchors.marbas_boiler_climax) {
        zone.marbasAnchors.marbas_boiler_climax.visible = false;
      }
      if (zone.tableauAnchors.tableau_elizabeth) {
        zone.tableauAnchors.tableau_elizabeth.visible = true;
      }
    }
    this.audio.playUiSound('exorcism_banish');
    this.manualCutTear = 0.28;
    this.showWhisper(
      'Marbas recoils behind the mortar! Elizabeth Franklin’s soul rests in heaven — secure her Surgical Records & escape.',
      5.8
    );
    this.syncCurrentZoneState();
    this.saveCheckpoint();
    this.emitHud();
  }

  private isElizabethTruthSolved(): boolean {
    return (
      (this.inventoryItems.has('item_surgical_records') &&
        this.solvedPuzzles.has('elizabeth_wall_inspected') &&
        this.solvedPuzzles.has('marbas_exorcised')) ||
      this.directorsPass
    );
  }

  private isElenaTruthSolved(): boolean {
    return (
      (this.collectedNotes.has('note_204_visitation') &&
        this.collectedNotes.has('note_thorne_diary') &&
        this.collectedNotes.has('note_thorne_ledger') &&
        this.solvedPuzzles.has('ash_pit_inspected')) ||
      this.directorsPass
    );
  }

  public skipPrologue(fromUserGesture = true): void {
    if (!this.prologueActive) return;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.pitch = 0;
    this.onboardingStep = 0;
    this.onboardingStepTimer = 9.0;
    this.triggerChapterCard('first_floor');
    this.showWhisper(
      'Power is dead. Check Father Alvaro’s Diary [J], collect the Brass Crucifix in 1F Staff Lockers, and search Reception for the OPD Key.',
      5.2
    );
    if (fromUserGesture) {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  public dismissOnboardingTip(): void {
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;
    this.emitHud();
  }

  public nextOnboardingTip(): void {
    if (this.onboardingStep < 0) return;
    if (this.onboardingStep >= 2) {
      this.onboardingStep = -1;
      this.onboardingStepTimer = 0;
    } else {
      this.onboardingStep += 1;
      this.onboardingStepTimer = 9.5;
    }
    this.emitHud();
  }

  private triggerChapterCard(zoneId: ZoneId): void {
    if (this.visitedChapters.has(zoneId)) return;
    this.visitedChapters.add(zoneId);
    this.chapterCard = CHAPTER_CARDS[zoneId];
    this.chapterCardTimer = 3.2;
    this.audio.playUiSound('chapter_sting');
    this.emitHud();
  }

  private loadStoredDirectorsPass(): boolean {
    try {
      const raw = localStorage.getItem(DIRECTORS_PASS_STORAGE_KEY);
      return raw === 'true' || raw === '1';
    } catch {
      return false;
    }
  }

  public isDirectorsPassActive(): boolean {
    return this.directorsPass;
  }

  private grantDirectorsPassAccess(): void {
    for (const note of NOTES) {
      this.collectedNotes.add(note.id);
    }
    for (const itemId of [
      'item_opd_key',
      'item_ward1_key',
      'item_nurses_card',
      'item_ward2_key',
      'item_restricted_key',
      'item_prison_key',
      'item_med_card',
      'item_relay_fuse',
      'item_boiler_fuse',
      'item_heavy_torch',
      'item_crucifix',
      'item_surgical_records',
      'item_autopsy_key',
      'item_mortuary_key',
      'item_cold_key',
      'item_exit_key',
      'item_elevator_key',
      'item_2f_director_key',
    ]) {
      this.inventoryItems.add(itemId);
    }
    for (const doorId of [
      'swing_opd_door',
      'door_ward1_enter',
      'swing_nurses_door',
      'door_ward2_enter',
      'swing_restricted_wing_door',
      'door_forensic_enter',
      'door_prison_enter',
      'swing_prison_door',
      'swing_med_door',
      'door_autopsy_enter',
      'door_mortuary_enter',
      'swing_cold_door',
      'door_basement_enter',
      'door_entrance_exit',
      'swing_2f_director_door',
      'door_mental_ward_enter',
      'door_mental_ward_exit',
    ]) {
      this.unlockedDoors.add(doorId);
    }
    this.solvedPuzzles.add('service_breaker');
    this.solvedPuzzles.add('keypad_autopsy');
    this.solvedPuzzles.add('basement_fuse_box');
    this.solvedPuzzles.add('elizabeth_wall_inspected');
    this.solvedPuzzles.add('ash_pit_inspected');
    this.solvedPuzzles.add('marbas_exorcised');
    this.breakerState = [true, false, true];
    this.generatorOn = true;
    for (const cid of [
      'circuit_generator',
      'circuit_lobby',
      'circuit_patient_wing',
      'circuit_forensic',
      'circuit_opd',
      'circuit_nurses',
      'circuit_ward1',
      'circuit_ward2',
      'circuit_prison',
      'circuit_autopsy',
      'circuit_mortuary',
      'circuit_basement',
      'circuit_basement_boiler',
      'circuit_b1e_east',
      'circuit_b1e_west',
      'circuit_2f_admin',
      'circuit_2f_psych',
      'circuit_2f_wards',
      'circuit_mw_dayroom',
      'circuit_mw_wards',
      'circuit_mw_seclusion',
    ]) {
      this.activeLightSwitches.add(cid);
    }
    this.manuallyOffCircuits.clear();
    this.spareCells = Math.max(9, this.spareCells);
    this.stamina = 100;
    this.sprintExhausted = false;
    this.syncCurrentZoneState();
  }

  private syncCurrentZoneState(): void {
    const zone = this.currentZone;
    if (!zone) return;

    const powerReady = this.generatorOn || this.directorsPass;

    if (this.directorsPass) {
      for (const item of zone.interactables) {
        if ((item.kind === 'note' || item.kind === 'item' || item.kind === 'battery') && !item.collected) {
          item.collected = true;
          item.mesh.visible = false;
          item.hitBox.layers.disableAll();
        }
      }
      for (const door of zone.swingingDoors) {
        if (door.locked) {
          door.locked = false;
          door.interactable.label = door.interactable.label.replace(' [Locked]', '');
          door.interactable.subLabel = door.isOpen ? 'Close Door' : 'Open Door';
        }
      }
    }

    const forensicPortal = zone.interactables.find((i) => i.id === 'door_forensic_enter');
    if (forensicPortal) {
      const unlocked =
        this.directorsPass ||
        this.unlockedDoors.has('door_forensic_enter') ||
        this.unlockedDoors.has('swing_restricted_wing_door');
      const hasBrk = this.solvedPuzzles.has('service_breaker') || this.directorsPass;
      const hasRKey = this.inventoryItems.has('item_restricted_key') || this.directorsPass;
      if (unlocked) {
        forensicPortal.label = 'Restricted Forensic Wing';
        forensicPortal.subLabel = 'Enter Standalone Forensic & Detention Wing';
      } else if (hasBrk && hasRKey) {
        forensicPortal.label = 'Restricted Forensic Wing [Ready]';
        forensicPortal.subLabel = 'Unlock with Restricted Wing Key & Breaker Power';
      } else if (!hasBrk && !hasRKey) {
        forensicPortal.label = 'Restricted Forensic Wing [Locked]';
        forensicPortal.subLabel =
          'Locked — Requires Rear Foyer Breaker Power & Restricted Wing Key (Nurses’ Station Records)';
      } else if (!hasBrk) {
        forensicPortal.label = 'Restricted Forensic Wing [Unpowered]';
        forensicPortal.subLabel =
          'Key Ready — Energize Rear Doctor Foyer Breaker Cabinet (I UP · II DN · III UP)';
      } else {
        forensicPortal.label = 'Restricted Forensic Wing [Locked]';
        forensicPortal.subLabel =
          'Breaker Ready — Find Restricted Wing Key in Nurses’ Station Records';
      }
    }

    const genItem = zone.interactables.find((i) => i.id === 'gen_main');
    if (genItem) {
      genItem.label = powerReady
        ? 'Auxiliary Diesel Generator [RUNNING]'
        : 'Auxiliary Diesel Generator [OFFLINE]';
      genItem.subLabel = powerReady
        ? 'Unstable Backup Power Active — Wall Switches Enabled'
        : 'Pull Crank Lever to Restore Emergency Building Power';
      const pilotMat = genItem.mesh.userData.pilotMat as THREE.MeshBasicMaterial | undefined;
      if (pilotMat) {
        pilotMat.color.setHex(powerReady ? 0x34d399 : 0x7f1d1d);
      }
      const leverMesh = genItem.mesh.userData.leverMesh as THREE.Object3D | undefined;
      if (leverMesh) {
        leverMesh.rotation.x = powerReady ? -0.45 : 0.45;
      }
    }

    for (const sw of zone.lightSwitches) {
      const breakerReady =
        !sw.requiresBreakerId || this.solvedPuzzles.has(sw.requiresBreakerId) || this.directorsPass;
      if (!powerReady && sw.requiresGenerator) {
        sw.interactable.subLabel = 'Power Out — Start Backup Generator (East Alcove)';
      } else if (!breakerReady) {
        sw.interactable.subLabel = 'Requires Service Spine Breaker Power';
      } else {
        sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';
      }
    }

    const hasWard1 =
      this.inventoryItems.has('item_ward1_key') ||
      this.unlockedDoors.has('door_ward1_enter') ||
      this.directorsPass;
    const ward1Portal = zone.interactables.find((i) => i.id === 'door_ward1_enter');
    if (ward1Portal && hasWard1) {
      ward1Portal.label = 'Ward 01 Male';
      ward1Portal.subLabel = 'Enter Ward 01 Male';
    }

    const hasWard2 =
      this.inventoryItems.has('item_ward2_key') ||
      this.unlockedDoors.has('door_ward2_enter') ||
      this.directorsPass;
    const ward2Portal = zone.interactables.find((i) => i.id === 'door_ward2_enter');
    if (ward2Portal && hasWard2) {
      ward2Portal.label = 'Ward 02 Female';
      ward2Portal.subLabel = 'Enter Ward 02 Female';
    }

    const hasPrison =
      this.inventoryItems.has('item_prison_key') ||
      this.unlockedDoors.has('door_prison_enter') ||
      this.unlockedDoors.has('swing_prison_door') ||
      this.directorsPass;
    const prisonPortal = zone.interactables.find((i) => i.id === 'door_prison_enter');
    if (prisonPortal && hasPrison) {
      prisonPortal.label = 'Prisoner Detention Block';
      prisonPortal.subLabel = 'Enter Cells 1–8, Control Booth & Sanatory';
    }

    const serviceReady = this.solvedPuzzles.has('service_breaker') || this.directorsPass;
    const keypadReady = this.solvedPuzzles.has('keypad_autopsy') || this.directorsPass;
    const hasAutopsyKey = this.inventoryItems.has('item_autopsy_key') || this.directorsPass;
    const autopsyReady =
      this.unlockedDoors.has('door_autopsy_enter') ||
      (serviceReady && keypadReady && hasAutopsyKey) ||
      this.directorsPass;
    const autopsyPortal = zone.interactables.find((i) => i.id === 'door_autopsy_enter');
    if (autopsyPortal && autopsyReady) {
      autopsyPortal.label = 'Autopsy & Prepare Room';
      autopsyPortal.subLabel = 'Enter Autopsy Wing & Room Z';
    }

    const mortuaryReady =
      this.unlockedDoors.has('door_mortuary_enter') ||
      this.inventoryItems.has('item_mortuary_key') ||
      this.directorsPass;
    const mortuaryPortal = zone.interactables.find((i) => i.id === 'door_mortuary_enter');
    if (mortuaryPortal && mortuaryReady) {
      mortuaryPortal.label = 'Mortuary 01 & Cold Storage';
      mortuaryPortal.subLabel = 'Enter Mortuary 01';
    }

    const hasExit = this.inventoryItems.has('item_exit_key') || this.directorsPass;
    const exitDoor = zone.interactables.find((i) => i.id === 'door_entrance_exit');
    if (exitDoor && hasExit) {
      exitDoor.label = 'Main Entrance Exit Doors';
      exitDoor.subLabel =
        this.isElizabethTruthSolved() && this.isElenaTruthSolved()
          ? 'Escape Wretchwood State Hospital with Case Evidence'
          : 'Exit Key Found — Uncover Both Elizabeth (1978) & Elena V. (1976-Delta) Truths';
    }

    const boilerFuseReady = this.solvedPuzzles.has('basement_fuse_box') || this.directorsPass;
    const boilerFuseBox = zone.interactables.find((i) => i.id === 'basement_fuse_box');
    if (boilerFuseBox) {
      const fLed = boilerFuseBox.mesh.userData.ledMat as THREE.MeshBasicMaterial | undefined;
      if (fLed) {
        fLed.color.setHex(boilerFuseReady ? 0x62e894 : 0xe06d44);
      }
      boilerFuseBox.subLabel = boilerFuseReady
        ? '20A Boiler Circuit Fuse Seated — Partial Power Restored'
        : this.inventoryItems.has('item_boiler_fuse')
          ? 'Install 20A Boiler Circuit Fuse to Energize Boiler & Thorne Lab'
          : 'Missing 20A Boiler Circuit Fuse (Medicine Storage Room 01)';
    }

    const boilerWallInspect = zone.interactables.find((i) => i.id === 'inspect_boiler_wall');
    if (boilerWallInspect) {
      boilerWallInspect.subLabel = this.solvedPuzzles.has('marbas_exorcised')
        ? '1978 Brickwork Sealing Elizabeth Franklin — Marbas Banished'
        : this.solvedPuzzles.has('elizabeth_wall_inspected')
          ? 'Elizabeth’s body lies behind this mortar — Confront Marbas [C]'
          : 'Examine crooked 1978 brickwork & seepage';
    }

    const ashPitInspect = zone.interactables.find((i) => i.id === 'inspect_ash_pit');
    if (ashPitInspect) {
      ashPitInspect.subLabel =
        this.solvedPuzzles.has('ash_pit_inspected') || this.directorsPass
          ? 'Bolted grate over ash & fetal remains (Elena V., 1976)'
          : 'Examine bolted drainage grate & spilled ash';
    }

    if (zone.tableauAnchors.tableau_elizabeth) {
      zone.tableauAnchors.tableau_elizabeth.visible =
        this.solvedPuzzles.has('marbas_exorcised') || this.directorsPass;
    }
    if (zone.tableauAnchors.tableau_elena) {
      zone.tableauAnchors.tableau_elena.visible =
        this.solvedPuzzles.has('ash_pit_inspected') || this.directorsPass;
    }

    const breakerCabinet = zone.interactables.find((i) => i.id === 'breaker_service_cabinet');
    if (breakerCabinet) {
      const brkPilot = breakerCabinet.mesh.userData.pilotMat as THREE.MeshBasicMaterial | undefined;
      if (brkPilot) {
        brkPilot.color.setHex(serviceReady ? 0x62e894 : 0xe06d44);
      }
      if (serviceReady) {
        breakerCabinet.subLabel = 'Main Relay: ENERGIZED';
      } else if (this.inventoryItems.has('item_relay_fuse')) {
        breakerCabinet.subLabel = 'Install 30A Fuse & Set Main Relay (I UP · II DN · III UP)';
      }
    }

    const elevPanel = zone.interactables.find((i) => i.id === 'elevator_floor_panel');
    if (elevPanel) {
      const hasKey = this.inventoryItems.has('item_elevator_key');
      elevPanel.subLabel =
        this.directorsPass || (powerReady && hasKey)
          ? 'Engage Lift to Floor 2F (Room 204, Admin & Mental Ward)'
          : !powerReady
            ? 'Requires Backup Generator Power (East Utility Plant)'
            : 'Requires 2F Elevator Override Key (Utility Plant Bench)';
    }

    const serviceElevPanel = zone.interactables.find((i) => i.id === 'service_elev_panel_1f');
    if (serviceElevPanel) {
      serviceElevPanel.subLabel = powerReady
        ? 'Descend to Sub-Level B1-East (Central Supply & Archives)'
        : 'Requires Backup Generator Power (East Utility Plant)';
    }

    const keypad = zone.interactables.find((i) => i.id === 'keypad_autopsy');
    if (keypad) {
      const kLed = keypad.mesh.userData.ledMat as THREE.MeshBasicMaterial | undefined;
      if (kLed) {
        kLed.color.setHex(keypadReady ? 0x5ee090 : 0xd98e3b);
      }
      keypad.subLabel = !serviceReady
        ? 'Offline — Energize Service Spine Breaker Cabinet First'
        : keypadReady
          ? 'Code 4812 Verified'
          : 'Enter 4-Digit Code (Doctor Room 3 Board)';
    }
  }

  public directorWarpToWing(wingId: FloorWingWarpId): void {
    if (!this.directorsPass || !this.isPlaying) return;
    const target = WING_WARP_COORDS[wingId];
    if (!target) return;
    this.audio.resume();
    this.prologueActive = false;
    this.prologueCaption = null;
    this.zoneTransition = null;
    this.elevatorRide = null;
    this.audio.playUiSound('unlock');
    if (wingId === 'ward1') {
      this.firstFloorReturnPos.set(-15.95, 1.65, 5.2);
      this.firstFloorReturnYaw = -Math.PI / 2;
    } else if (wingId === 'ward2') {
      this.firstFloorReturnPos.set(15.35, 1.65, 3.2);
      this.firstFloorReturnYaw = Math.PI / 2;
    } else if (wingId === 'prison') {
      this.firstFloorReturnPos.set(5.7, 1.65, -55.0);
      this.firstFloorReturnYaw = -Math.PI / 2;
    } else if (wingId === 'autopsy') {
      this.firstFloorReturnPos.set(8.15, 1.65, -58.5);
      this.firstFloorReturnYaw = Math.PI / 2;
    } else if (wingId === 'cold_storage') {
      this.firstFloorReturnPos.set(8.15, 1.65, -40.5);
      this.firstFloorReturnYaw = Math.PI / 2;
    } else if (wingId === 'basement') {
      this.firstFloorReturnPos.set(25.5, -1.95, -15.3);
      this.firstFloorReturnYaw = Math.PI;
    } else if (wingId === 'basement_service') {
      this.firstFloorReturnPos.set(8.7, 1.65, -9.1);
      this.firstFloorReturnYaw = Math.PI;
    } else if (
      wingId === 'second_floor' ||
      wingId === 'second_floor_psych' ||
      wingId === 'second_floor_wards' ||
      wingId === 'mental_ward_cells'
    ) {
      this.firstFloorReturnPos.set(13.2, 1.65, 10.9);
      this.firstFloorReturnYaw = Math.PI / 2;
    }
    if (this.zoneId !== target.zone) {
      this.loadZone(target.zone, false);
    }
    this.playerPos.set(target.pos[0], target.pos[1], target.pos[2]);
    this.yaw = target.yaw;
    this.pitch = 0;
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(this.pitch, this.yaw, this.rollBank);
    this.cutBanner = `${ZONE_METADATA[target.zone].title.toUpperCase()} // ${target.label.toUpperCase()}`;
    this.cutBannerTimer = 1.8;
    this.manualCutTear = 0.22;
    this.showWhisper(`Director’s Pass warp: ${target.label}.`);
    this.isPaused = false;
    this.saveCheckpoint();
    this.requestPointerLock();
    this.emitHud();
  }

  public setDirectorsPass(enabled: boolean): void {
    this.directorsPass = enabled;
    try {
      localStorage.setItem(DIRECTORS_PASS_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota issues
    }
    if (enabled) {
      this.grantDirectorsPassAccess();
      this.battery = 100;
      this.batteryReloading = false;
      this.audio.playUiSound('unlock');
      if (this.isPlaying) {
        this.showWhisper('Director’s Pass active: all doors unlocked, all logs & gear granted.');
      }
    } else {
      this.audio.playUiSound('click');
      if (this.isPlaying) {
        this.showWhisper('Director’s Pass disabled.');
      }
    }
    this.saveCheckpoint();
    this.emitHud();
  }

  public redeemDirectorCode(code: string): boolean {
    if (code.trim().toLowerCase() === DIRECTORS_PASS_CODE) {
      this.setDirectorsPass(true);
      return true;
    }
    this.audio.playUiSound('locked');
    return false;
  }

  public reloadBatteryCell(): void {
    if (this.batteryReloading) return;
    if (this.directorsPass) {
      this.battery = 100;
      this.showWhisper('Director’s Pass active: unlimited camcorder power.');
      this.emitHud();
      return;
    }
    if (this.spareCells <= 0) {
      this.audio.playUiSound('locked');
      this.showWhisper('No spare NiCd cells remaining.');
      return;
    }
    if (this.battery >= 92) {
      this.showWhisper('Betamovie battery cell is already charged.');
      return;
    }
    this.batteryReloading = true;
    this.batteryReloadTimer = 0;
    this.batteryReloadStartPct = this.battery;
    this.preReloadFlashlight = this.flashlightOn;
    this.preReloadHeavyTorch = this.heavyTorchOn;
    this.preReloadNightVision = this.nightVisionOn;
    this.flashlightOn = false;
    this.heavyTorchOn = false;
    this.nightVisionOn = false;
    this.audio.playUiSound('click');
    this.showWhisper('Swapping spare NiCd battery cell...');
    this.emitHud();
  }

  private isRawVisualsActive(): boolean {
    return this.directorsPass && Boolean(this.settings.rawVisuals);
  }

  public updateSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      difficulty: normalizeDifficulty(next.difficulty),
      rawVisuals: Boolean(next.rawVisuals),
    };
    this.audio.setMasterVolume(next.masterVolume);
    this.vhsPipeline.uniforms.uGrain.value = next.vhsGrain;
    if (this.isRawVisualsActive()) {
      this.cutBanner = null;
      this.manualCutTear = 0;
      this.sprintFovOffset = 0;
      this.rollBank = 0;
    }
    if (this.isPlaying) {
      this.saveCheckpoint();
    }
    this.emitHud();
  }

  public startNewGame(): void {
    this.audio.init();
    this.audio.resume();
    this.isPlaying = true;
    this.isPaused = false;
    this.battery = 100;
    this.spareCells = 3;
    this.batteryReloading = false;
    this.flashlightOn = true;
    this.heavyTorchOn = false;
    this.nightVisionOn = false;
    this.zoomLevel = 1.0;
    this.targetZoom = 1.0;
    this.stamina = 100;
    this.sprintExhausted = false;
    this.elapsedTapeSeconds = 0;

    this.collectedNotes.clear();
    for (const id of STARTING_NOTE_IDS) {
      this.collectedNotes.add(id);
    }
    this.inventoryItems.clear();
    this.unlockedDoors.clear();
    this.solvedPuzzles.clear();
    this.visitedChapters.clear();
    this.breakerState = [false, false, false];
    this.generatorOn = false;
    this.hauntCueTimer = 14;
    this.newbornCryTimer = 10;
    this.crucifixRaisedTimer = 0;
    this.marbasClimaxActive = false;
    this.activeMarbasSightingId = null;
    this.marbasSightingTimer = 0;
    this.activeLightSwitches = new Set();
    this.manuallyOffCircuits.clear();

    if (this.directorsPass) {
      this.grantDirectorsPassAccess();
    }

    this.loadZone('first_floor', true);
    this.firstFloorReturnPos.set(2.8, 1.65, 10.8);
    this.firstFloorReturnYaw = 0;
    this.zoneTransition = null;
    this.prologueActive = true;
    this.prologueTimer = 0;
    this.prologueCaption = '1984 // WRETCHWOOD STATE HOSPITAL — CASE TAPE SURVEY';
    this.chapterCard = null;
    this.onboardingStep = -1;

    this.saveCheckpoint();
    this.requestPointerLock();
    this.emitHud();
  }

  public resumeSavedGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return false;
      const save = JSON.parse(raw) as SaveData;
      this.audio.init();
      this.audio.resume();

      let validZone: ZoneId =
        save.zone === 'inpatient_wing' ||
        save.zone === 'forensic_wing' ||
        save.zone === 'ward_01' ||
        save.zone === 'ward_02' ||
        save.zone === 'prison' ||
        save.zone === 'autopsy' ||
        save.zone === 'mortuary' ||
        save.zone === 'basement' ||
        save.zone === 'basement_service' ||
        save.zone === 'second_floor' ||
        save.zone === 'mental_ward'
          ? save.zone
          : 'first_floor';

      let migratedLegacyForensic = false;
      let migratedSealedFreight = false;
      if (validZone === 'first_floor' && Array.isArray(save.playerPos) && save.playerPos.length === 3) {
        const [sx, , sz] = save.playerPos;
        const inBasementStairwell = sx >= 24.0 && sx <= 27.0 && sz <= -10.0 && sz >= -16.6;
        if (!inBasementStairwell && ((sz < -10.5 && sx >= 6.0) || (sx >= 4.4 && sx < 7.0 && sz < -50.0))) {
          validZone = 'forensic_wing';
          migratedLegacyForensic = true;
        } else if (sz < 9.6) {
          const inInpatientBounds = sx <= -6.0 && sz <= -7.5 && (sx <= -14.8 || sz <= -8.2);
          if (inInpatientBounds) {
            validZone = 'inpatient_wing';
          } else if (sx >= 16.8 && sx <= 20.0 && sz >= -5.6 && sz < -1.8) {
            migratedSealedFreight = true;
          }
        }
      }

      this.battery = THREE.MathUtils.clamp(save.battery ?? 100, 10, 100);
      this.spareCells = Math.max(0, save.spareCells ?? 2);
      this.elapsedTapeSeconds = Math.max(0, save.elapsedTapeSeconds ?? 0);
      this.flashlightOn = save.flashlightOn ?? true;
      this.heavyTorchOn = Boolean(save.heavyTorchOn);
      this.nightVisionOn = Boolean(save.nightVisionOn);
      this.collectedNotes = new Set(save.collectedNotes ?? []);
      for (const id of STARTING_NOTE_IDS) {
        this.collectedNotes.add(id);
      }
      this.inventoryItems = new Set(save.inventoryItems ?? []);
      this.unlockedDoors = new Set(save.unlockedDoors ?? []);
      this.solvedPuzzles = new Set(save.solvedPuzzles ?? []);
      this.crucifixRaisedTimer = 0;
      this.marbasClimaxActive = false;
      this.activeMarbasSightingId = null;
      this.marbasSightingTimer = 0;
      this.visitedChapters = new Set(
        (save.visitedChapters ?? []).filter(
          (z): z is ZoneId =>
            z === 'first_floor' ||
            z === 'inpatient_wing' ||
            z === 'forensic_wing' ||
            z === 'ward_01' ||
            z === 'ward_02' ||
            z === 'prison' ||
            z === 'autopsy' ||
            z === 'mortuary' ||
            z === 'basement' ||
            z === 'basement_service' ||
            z === 'second_floor' ||
            z === 'mental_ward'
        )
      );
      this.breakerState = save.breakerState ?? [false, false, false];
      this.generatorOn = Boolean(save.generatorOn);
      this.activeLightSwitches = new Set(save.activeLightSwitches ?? []);
      this.manuallyOffCircuits.clear();
      if (save.difficulty) {
        const syncedDifficulty = normalizeDifficulty(save.difficulty);
        if (syncedDifficulty !== this.settings.difficulty) {
          this.settings = { ...this.settings, difficulty: syncedDifficulty };
          this.callbacks.onSettingsSync?.(this.settings);
        }
      }
      if (save.directorsPass) {
        this.directorsPass = true;
      }
      if (this.directorsPass) {
        this.grantDirectorsPassAccess();
      }

      if (Array.isArray(save.returnPos) && save.returnPos.length === 3) {
        this.firstFloorReturnPos.set(save.returnPos[0], save.returnPos[1], save.returnPos[2]);
        this.firstFloorReturnYaw = save.returnYaw ?? 0;
      } else if (validZone === 'ward_01') {
        this.firstFloorReturnPos.set(-13.35, 1.65, 5.2);
        this.firstFloorReturnYaw = -Math.PI / 2;
      } else if (validZone === 'ward_02') {
        this.firstFloorReturnPos.set(13.35, 1.65, 3.2);
        this.firstFloorReturnYaw = Math.PI / 2;
      } else if (validZone === 'forensic_wing' || validZone === 'prison' || validZone === 'autopsy' || validZone === 'mortuary') {
        this.firstFloorReturnPos.set(8.7, 1.65, -9.1);
        this.firstFloorReturnYaw = Math.PI;
      } else if (validZone === 'basement') {
        this.firstFloorReturnPos.set(24.0, -1.95, -15.3);
        this.firstFloorReturnYaw = Math.PI;
      } else if (validZone === 'basement_service') {
        this.firstFloorReturnPos.set(8.7, 1.65, -9.1);
        this.firstFloorReturnYaw = Math.PI;
      } else if (validZone === 'second_floor' || validZone === 'mental_ward') {
        this.firstFloorReturnPos.set(13.2, 1.65, 10.9);
        this.firstFloorReturnYaw = Math.PI / 2;
      } else {
        this.firstFloorReturnPos.set(2.8, 1.65, 10.8);
        this.firstFloorReturnYaw = 0;
      }

      this.isPlaying = true;
      this.isPaused = false;
      this.prologueActive = false;
      this.prologueCaption = null;
      this.zoneTransition = null;
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
      this.keys.clear();
      this.touchMoveF = 0;
      this.touchMoveR = 0;
      this.touchSprinting = false;
      this.hoveredInteractable = null;
      this.zoomLevel = 1.0;
      this.targetZoom = 1.0;
      this.stamina = 100;
      this.sprintExhausted = false;
      this.cutBanner = null;
      this.cutBannerTimer = 0;
      this.chapterCard = null;
      this.chapterCardTimer = 0;
      this.onboardingStep = -1;

      this.loadZone(validZone, false);
      if (migratedLegacyForensic) {
        this.playerPos.set(0, 1.65, -2.0);
        this.yaw = 0;
        this.pitch = 0;
      } else if (migratedSealedFreight) {
        this.playerPos.set(18.4, 1.65, -0.7);
        this.yaw = Math.PI;
        this.pitch = 0;
      } else if (Array.isArray(save.playerPos) && save.playerPos.length === 3) {
        const [sx, sy, sz] = save.playerPos;
        const inDoctorsLounge = sx >= -4.2 && sx <= 5.8 && sz >= -17.5 && sz < -10.5;
        const inBasementStairwell = sx >= 24.0 && sx <= 27.0 && sz <= -10.0 && sz >= -16.6;
        const inNwVestibule = sx >= -18.2 && sx <= -14.8 && sz >= -7.5 && sz <= 0.4;
        if (
          validZone === 'first_floor' &&
          sz < 9.6 &&
          !inNwVestibule &&
          !inDoctorsLounge &&
          !inBasementStairwell &&
          (sx < -17.4 ||
            (sx < -14.8 && (sz > 0.4 || sz < -7.5)) ||
            (sx >= -14.8 && sx < -8.2 && sz < -7.5))
        ) {
          this.playerPos.set(-16.5, 1.65, -0.7);
          this.yaw = 0;
          this.pitch = 0;
        } else if (validZone === 'first_floor' && sx >= 18.5 && sx <= 29.5 && sz > 0.3 && sz <= 2.2) {
          this.playerPos.set(24.0, 1.65, -1.6);
          this.yaw = save.yaw ?? 0;
          this.pitch = 0;
        } else {
          this.playerPos.set(sx, sy, sz);
          this.yaw = save.yaw ?? 0;
          this.pitch = save.pitch ?? 0;
        }
      }
      this.camera.position.copy(this.playerPos);
      this.camera.rotation.set(this.pitch, this.yaw, this.rollBank);
      this.showWhisper(`Resumed at ${ZONE_METADATA[validZone].title}.`);
      this.requestPointerLock();
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public returnToTitle(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.zoneTransition = null;
    this.batteryReloading = false;
    this.batteryReloadTimer = 0;
    this.keys.clear();
    this.touchMoveF = 0;
    this.touchMoveR = 0;
    this.touchSprinting = false;
    this.hoveredInteractable = null;
    this.zoomLevel = 1.0;
    this.targetZoom = 1.0;
    this.stamina = 100;
    this.sprintExhausted = false;
    this.activeWhisper = null;
    this.activeWhisperTimer = 0;
    this.cutBanner = null;
    this.cutBannerTimer = 0;
    this.chapterCard = null;
    this.chapterCardTimer = 0;
    this.onboardingStep = -1;
    this.exitPointerLock();
    this.loadZone('first_floor', true);
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.keys.clear();
      this.exitPointerLock();
    }
    this.emitHud();
  }

  public getCollectedNotes(): string[] {
    return Array.from(this.collectedNotes);
  }

  public getBreakerState(_puzzleId: string): [boolean, boolean, boolean] {
    return [...this.breakerState] as [boolean, boolean, boolean];
  }

  public updateBreaker(puzzleId: string, next: [boolean, boolean, boolean]): boolean {
    this.audio.playUiSound('breaker_flip');
    if (puzzleId === 'service_breaker') {
      this.breakerState = [...next] as [boolean, boolean, boolean];
      const solved = next[0] === true && next[1] === false && next[2] === true;
      if (solved && !this.solvedPuzzles.has('service_breaker')) {
        this.solvedPuzzles.add('service_breaker');
        if (this.generatorOn || this.directorsPass) {
          this.activeLightSwitches.add('circuit_forensic');
          this.activeLightSwitches.add('circuit_autopsy');
          this.activeLightSwitches.add('circuit_mortuary');
          this.manuallyOffCircuits.delete('circuit_forensic');
          this.manuallyOffCircuits.delete('circuit_autopsy');
          this.manuallyOffCircuits.delete('circuit_mortuary');
        }
        this.audio.playUiSound('unlock');
        if (this.currentZone) {
          const brk = this.currentZone.interactables.find((i) => i.id === 'breaker_service_cabinet');
          if (brk) {
            brk.subLabel = 'Main Relay: ENERGIZED';
          }
          if (this.generatorOn || this.directorsPass) {
            for (const sw of this.currentZone.lightSwitches) {
              if (sw.circuitId === 'circuit_forensic') {
                sw.isOn = true;
                sw.leverPivot.rotation.x = 0.55;
                sw.indicatorMat.color.setHex(0xf5ecd5);
                sw.interactable.subLabel = 'Turn Lights OFF';
              }
            }
            for (const fl of this.currentZone.flickerLights) {
              if (
                !fl.permanentlyDead &&
                (fl.circuitId === 'circuit_forensic' ||
                  fl.circuitId === 'circuit_autopsy' ||
                  fl.circuitId === 'circuit_mortuary')
              ) {
                fl.active = true;
                fl.cutoutTimer = 0;
                if (fl.flickerMode === 'fluorescent') {
                  fl.restrikeTimer = 0.25 + Math.random() * 0.55;
                }
              }
            }
          }
        }
        this.syncCurrentZoneState();
        this.showWhisper(
          'Main Relay energized! Restricted Forensic Wing Double Door (pair with Key), Autopsy Keypad & Forensic Spine powered.'
        );
        this.saveCheckpoint();
        this.emitHud();
      }
      return solved;
    }
    return false;
  }

  public solveKeypad(puzzleId: string): void {
    if (puzzleId === 'keypad_autopsy') {
      this.solvedPuzzles.add('keypad_autopsy');
      this.audio.playUiSound('unlock');
      this.syncCurrentZoneState();
      this.showWhisper('Autopsy Wing Keypad verified (4812). Proceed to the Autopsy Wing doors.');
      this.saveCheckpoint();
      this.emitHud();
    }
  }

  private loadZone(zoneId: ZoneId, useDefaultSpawn: boolean): void {
    if (this.currentZone) {
      this.scene.remove(this.currentZone.root);
      this.currentZone.dispose();
      this.currentZone = null;
    }

    this.zoneId = zoneId;
    const built = buildZoneWorld(
      zoneId,
      this.textures,
      {
        collectedNotes: this.collectedNotes,
        inventoryItems: this.inventoryItems,
        unlockedDoors: this.unlockedDoors,
        solvedPuzzles: this.solvedPuzzles,
        activeLightSwitches: this.activeLightSwitches,
        generatorOn: this.generatorOn || this.directorsPass,
        directorsPass: this.directorsPass,
      },
      this.isSoftwareGl
    );
    this.currentZone = built;
    this.scene.add(built.root);

    this.ambientLight.intensity = built.ambientIntensity;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = built.fogDensity;
    }

    if (useDefaultSpawn) {
      this.playerPos.copy(built.spawnPos);
      this.yaw = built.spawnYaw;
      this.pitch = 0;
    }

    this.syncCurrentZoneState();
    this.hoveredInteractable = null;
  }

  private saveCheckpoint(): void {
    if (!this.isPlaying) return;
    const data: SaveData = {
      zone: this.zoneId,
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      yaw: this.yaw,
      pitch: this.pitch,
      returnPos: [this.firstFloorReturnPos.x, this.firstFloorReturnPos.y, this.firstFloorReturnPos.z],
      returnYaw: this.firstFloorReturnYaw,
      battery: Math.round(this.battery),
      spareCells: this.spareCells,
      elapsedTapeSeconds: Math.floor(this.elapsedTapeSeconds),
      flashlightOn: this.flashlightOn,
      heavyTorchOn: this.heavyTorchOn,
      nightVisionOn: this.nightVisionOn,
      collectedNotes: Array.from(this.collectedNotes),
      inventoryItems: Array.from(this.inventoryItems),
      unlockedDoors: Array.from(this.unlockedDoors),
      solvedPuzzles: Array.from(this.solvedPuzzles),
      visitedChapters: Array.from(this.visitedChapters),
      breakerState: [...this.breakerState] as [boolean, boolean, boolean],
      activeLightSwitches: Array.from(this.activeLightSwitches),
      generatorOn: this.generatorOn,
      directorsPass: this.directorsPass,
      difficulty: this.settings.difficulty,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }

  private showWhisper(text: string, duration = 4.4): void {
    this.activeWhisper = text;
    this.activeWhisperTimer = duration;
    this.emitHud();
  }

  private interactWith(item: WorldInteractable): void {
    if (item.collected) return;

    if (item.kind === 'note') {
      const noteId = item.targetId || item.id;
      this.collectedNotes.add(noteId);
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.audio.playUiSound('tape_insert');
      const noteObj = NOTES.find((n) => n.id === noteId);
      this.showWhisper(`Logged ${noteObj ? noteObj.code : 'Record'}: ${noteObj ? noteObj.title : item.label}`);
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'archive',
        initialNoteId: noteId,
        initialTab: 'records',
      });
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'battery') {
      this.spareCells += 1;
      this.inventoryItems.add(item.id);
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.audio.playUiSound('battery_load');
      this.showWhisper(`Collected NiCd cell (${this.spareCells} spare). Press [R] to swap.`);
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'item') {
      this.inventoryItems.add(item.id);
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.audio.playUiSound('unlock');

      const pickupMessages: Record<string, string> = {
        item_opd_key: 'Collected OPD Room Key — unlocks OPD Exam Suite west of the Outpatient Concourse.',
        item_ward1_key: 'Collected Ward 01 Key — unlocks Ward 01 Male (South-West Wing).',
        item_nurses_card: 'Collected Nurses’ Station Keycard — unlocks Nurses’ Station Records (East).',
        item_ward2_key: 'Collected Ward 02 Key — unlocks Ward 02 Female (South-East Wing).',
        item_restricted_key: 'Collected Restricted Wing Key — pair with Rear Foyer Breaker Power to unlock the Restricted Forensic Corridor behind Doctor Rooms.',
        item_prison_key: 'Collected Prisoner Block Gate Key — unlocks Detention Block off the North Forensic Spine.',
        item_med_card: 'Collected Medicine Storage Keycard — unlocks Medicine Storage Room 01 (North-West Cross-Corridor).',
        item_relay_fuse: 'Collected 30A Main Relay Fuse — bring to the Rear Doctor Foyer Breaker Cabinet.',
        item_boiler_fuse: 'Collected 20A Boiler Circuit Fuse — powers the Basement Boiler & Thorne Lab fuse box.',
        item_heavy_torch: 'Collected Heavy Inspection Torch — toggle high-output beam with [Q].',
        item_crucifix: 'Collected Brass Crucifix — press [C] to ward off Marbas’s illusions.',
        item_surgical_records: 'Collected Elizabeth Franklin’s Surgical Records (1978) — proof of Dr. Thorne’s unauthorized craniotomy.',
        item_autopsy_key: 'Collected Autopsy Wing Passkey — pair with keypad 4812 & breaker power.',
        item_mortuary_key: 'Collected Mortuary 01 Key — unlocks Mortuary 01 (North-East Wing).',
        item_cold_key: 'Collected Cold Storage Key — unlocks Cold Storage (Eastern Terminus).',
        item_exit_key: 'Collected Main Entrance Exit Key — expose both 1978 & 1976-Delta truths, then exit South.',
        item_elevator_key: 'Collected 2F Elevator Override Key — use the Patient Elevator panel once building power is restored.',
        item_2f_director_key: 'Collected Superintendent’s Suite Brass Key — unlocks Dr. Aris Thorne’s Executive Suite (2F North).',
      };

      if (item.id === 'item_heavy_torch') {
        this.heavyTorchOn = true;
      }
      this.showWhisper(pickupMessages[item.id] ?? `Collected ${item.label.replace('Collect ', '')}.`);
      this.syncCurrentZoneState();
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'generator') {
      if (this.generatorOn || this.directorsPass) {
        this.audio.playUiSound('click');
        this.showWhisper('Auxiliary Diesel Generator is already running (building power unstable).');
        return;
      }
      this.generatorOn = true;
      this.activeLightSwitches.add('circuit_generator');
      this.activeLightSwitches.add('circuit_lobby');
      this.manuallyOffCircuits.delete('circuit_generator');
      this.manuallyOffCircuits.delete('circuit_lobby');
      this.audio.playUiSound('alarm_klaxon');
      if (this.currentZone) {
        for (const sw of this.currentZone.lightSwitches) {
          if (sw.circuitId === 'circuit_lobby' || sw.circuitId === 'circuit_generator') {
            sw.isOn = true;
            sw.leverPivot.rotation.x = 0.55;
            sw.indicatorMat.color.setHex(0xf5ecd5);
            sw.interactable.subLabel = 'Turn Lights OFF';
          } else if (!sw.requiresBreakerId || this.solvedPuzzles.has(sw.requiresBreakerId)) {
            sw.indicatorMat.color.setHex(0x3b2220);
          }
        }
        for (const fl of this.currentZone.flickerLights) {
          if (
            !fl.permanentlyDead &&
            (fl.circuitId === 'circuit_generator' || fl.circuitId === 'circuit_lobby' || !fl.circuitId)
          ) {
            fl.active = true;
            fl.cutoutTimer = 0;
            if (fl.flickerMode === 'fluorescent') {
              fl.restrikeTimer = 0.25 + Math.random() * 0.55;
            }
          }
        }
      }
      this.syncCurrentZoneState();
      this.showWhisper(
        'Backup Generator cranked! Lobby & corridor power restored — circuits are erratic and burnt bulbs remain dead.'
      );
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'light_switch') {
      const sw = this.currentZone?.lightSwitches.find((s) => s.id === item.id);
      if (!sw) return;
      if (sw.requiresGenerator && !this.generatorOn && !this.directorsPass) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Building power is out — start the Auxiliary Diesel Generator in the East Utility Alcove.'
        );
        return;
      }
      if (
        sw.requiresBreakerId &&
        !this.solvedPuzzles.has(sw.requiresBreakerId) &&
        !this.directorsPass
      ) {
        this.audio.playUiSound('locked');
        this.showWhisper('No power — install 30A Fuse & energize Service Spine Breaker Cabinet.');
        return;
      }
      sw.isOn = !sw.isOn;
      if (sw.isOn) {
        this.activeLightSwitches.add(sw.circuitId);
        this.manuallyOffCircuits.delete(sw.circuitId);
      } else {
        this.activeLightSwitches.delete(sw.circuitId);
        this.manuallyOffCircuits.add(sw.circuitId);
      }
      sw.leverPivot.rotation.x = sw.isOn ? 0.55 : -0.55;
      sw.indicatorMat.color.setHex(sw.isOn ? 0xf5ecd5 : 0x3b2220);
      sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';
      if (this.currentZone) {
        for (const fl of this.currentZone.flickerLights) {
          if (fl.circuitId === sw.circuitId && !fl.permanentlyDead) {
            fl.active = sw.isOn;
            fl.cutoutTimer = 0;
            fl.sputterTimer = 0;
            if (sw.isOn && fl.flickerMode === 'fluorescent') {
              fl.restrikeTimer = 0.25 + Math.random() * 0.55;
            } else {
              fl.restrikeTimer = 0;
            }
          }
        }
      }
      this.audio.playUiSound('breaker_flip');
      this.showWhisper(`${sw.interactable.label}: ${sw.isOn ? 'ON' : 'OFF'}.`);
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'swing_door') {
      const door = this.currentZone?.swingingDoors.find((d) => d.id === item.id);
      if (!door) return;
      this.handleSwingingDoor(door);
      return;
    }

    if (item.kind === 'cell_gate') {
      const doorId = item.targetId || item.id;
      const door = this.currentZone?.slidingDoors.find((d) => d.id === doorId);
      if (!door) return;
      door.isOpen = !door.isOpen;
      door.targetSlide = door.isOpen ? door.slideDist : 0;
      door.collider.active = !door.isOpen;
      door.interactable.subLabel = door.isOpen ? 'Slide Cell Gate Close' : 'Slide Cell Gate Open';
      this.audio.playUiSound(door.isOpen ? 'unlock' : 'click');
      this.showWhisper(`${door.interactable.label} ${door.isOpen ? 'slides open' : 'locks shut'}.`);
      this.emitHud();
      return;
    }

    if (item.kind === 'elevator_door') {
      const doorId = item.targetId || item.id;
      const door = this.currentZone?.slidingDoors.find((d) => d.id === doorId);
      if (!door) return;
      door.isOpen = !door.isOpen;
      door.targetSlide = door.isOpen ? door.slideDist : 0;
      door.collider.active = !door.isOpen;
      const isServiceGate =
        doorId === 'sliding_service_elevator_1f' || doorId === 'sliding_service_elevator_b1e';
      door.interactable.subLabel = door.isOpen
        ? isServiceGate
          ? 'Close Freight Gates'
          : 'Close Elevator Doors'
        : isServiceGate
          ? 'Open Freight Gates'
          : 'Open Elevator Doors';
      this.audio.playUiSound(door.isOpen ? 'elevator_gate' : 'click');
      if (door.isOpen) {
        if (doorId === 'sliding_service_elevator_b1e') {
          this.showWhisper('Freight elevator gates rattle open into Sub-Level B1-East.');
        } else if (doorId === 'sliding_service_elevator_1f') {
          if (this.directorsPass || this.generatorOn) {
            this.showWhisper('Staff Freight Elevator gates open — B1-East hydraulic hoist is energized.');
          } else {
            this.showWhisper('Pried Staff Freight Elevator gates open — start the Utility Plant generator to operate.');
          }
        } else if (this.zoneId === 'second_floor') {
          this.showWhisper('Elevator doors slide open into Floor 2X Lobby.');
        } else if (this.directorsPass || (this.generatorOn && this.inventoryItems.has('item_elevator_key'))) {
          this.showWhisper('Patient Elevator doors open — Floor 2X hoist is energized.');
        } else if (this.generatorOn) {
          this.showWhisper('Patient Elevator doors open — Floor 2 keyswitch requires the 2F Override Key.');
        } else {
          this.showWhisper('Pried Patient Elevator doors open — building power is out.');
        }
      }
      this.emitHud();
      return;
    }

    if (item.kind === 'elevator_panel') {
      if (this.elevatorRide || this.zoneTransition) return;

      const isService1F = item.id === 'service_elev_panel_1f';
      const isServiceB1E = item.id === 'service_elev_panel_b1e' || this.zoneId === 'basement_service';

      if (isService1F) {
        if (!this.directorsPass && !this.generatorOn) {
          this.audio.playUiSound('locked');
          this.showWhisper('Freight hoist offline — start the Auxiliary Diesel Generator inside the Power & Utility Plant.');
          return;
        }
        const door = this.currentZone?.slidingDoors.find((d) => d.id === 'sliding_service_elevator_1f');
        if (door && door.isOpen) {
          door.isOpen = false;
          door.targetSlide = 0;
          door.collider.active = true;
          door.interactable.subLabel = 'Open Freight Gates';
        }
        // Center player cleanly inside the departing Forensic Airlock freight cab before gates close
        this.playerPos.set(5.1, 1.65, -3.6);
        this.camera.position.copy(this.playerPos);
        this.hoveredInteractable = null;
        this.audio.playUiSound('elevator_gate');
        this.firstFloorReturnPos.set(8.7, 1.65, -9.1);
        this.firstFloorReturnYaw = Math.PI;
        this.elevatorRide = {
          timer: 0,
          duration: 2.35,
          humPlayed: false,
          switched: false,
          doorOpened: false,
          targetZone: 'basement_service',
          destPos: [13.0, 1.65, 11.9],
          destYaw: 0,
          destDoorId: 'sliding_service_elevator_b1e',
          bannerText: 'SUB-LEVEL B1-EAST // SUPPLY, ARCHIVES & FREIGHT ANNEX',
          arrivalWhisper: 'Arrived at Sub-Level B1-East — isolated from the Boiler Plant.',
          triggerChapter: true,
          shakeY: 0,
          shakeRoll: 0,
        };
        this.showWhisper('Descending to Sub-Level B1-East (Supply & Freight Annex)...');
        this.emitHud();
        return;
      }

      if (isServiceB1E) {
        const door = this.currentZone?.slidingDoors.find((d) => d.id === 'sliding_service_elevator_b1e');
        if (door && door.isOpen) {
          door.isOpen = false;
          door.targetSlide = 0;
          door.collider.active = true;
          door.interactable.subLabel = 'Open Freight Gates';
        }
        // Center player cleanly inside the departing B1-East freight cab before gates close
        this.playerPos.set(13.0, 1.65, 11.9);
        this.camera.position.copy(this.playerPos);
        this.hoveredInteractable = null;
        this.audio.playUiSound('elevator_gate');
        this.elevatorRide = {
          timer: 0,
          duration: 2.35,
          humPlayed: false,
          switched: false,
          doorOpened: false,
          targetZone: 'forensic_wing',
          destPos: [5.1, 1.65, -3.6],
          destYaw: Math.PI / 2,
          destDoorId: 'sliding_service_elevator_1f',
          bannerText: 'FORENSIC WING // AIRLOCK FREIGHT LIFT',
          arrivalWhisper: 'Returned to the Forensic Wing Airlock (Floor 1F).',
          triggerChapter: false,
          shakeY: 0,
          shakeRoll: 0,
        };
        this.showWhisper('Ascending to Forensic Wing Airlock (Floor 1F)...');
        this.emitHud();
        return;
      }

      if (this.zoneId === 'first_floor') {
        if (!this.directorsPass && !this.generatorOn) {
          this.audio.playUiSound('locked');
          this.showWhisper('Elevator hoist offline — start the Auxiliary Diesel Generator in the East Utility Plant.');
          return;
        }
        if (!this.directorsPass && !this.inventoryItems.has('item_elevator_key')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Floor 2 keyswitch locked — find the 2F Elevator Override Key on the Utility Plant workbench.');
          return;
        }
      }

      // Close cab doors and begin mechanical lift transition (Patient Elevator 1F <-> 2F)
      const doorId = this.zoneId === 'second_floor' ? 'sliding_elevator_door_2f' : 'sliding_elevator_door';
      const door = this.currentZone?.slidingDoors.find((d) => d.id === doorId);
      if (door && door.isOpen) {
        door.isOpen = false;
        door.targetSlide = 0;
        door.collider.active = true;
        door.interactable.subLabel = 'Open Elevator Doors';
      }
      const goingTo2F = this.zoneId !== 'second_floor';
      // Center player cleanly inside the departing patient elevator cab before doors close
      if (goingTo2F) {
        this.playerPos.set(15.6, 1.65, 10.9);
        this.firstFloorReturnPos.set(13.2, 1.65, 10.9);
        this.firstFloorReturnYaw = Math.PI / 2;
      } else {
        this.playerPos.set(7.4, 1.65, 8.3);
      }
      this.camera.position.copy(this.playerPos);
      this.hoveredInteractable = null;
      this.audio.playUiSound('elevator_gate');
      this.elevatorRide = {
        timer: 0,
        duration: 2.25,
        humPlayed: false,
        switched: false,
        doorOpened: false,
        targetZone: goingTo2F ? 'second_floor' : 'first_floor',
        destPos: goingTo2F ? [7.4, 1.65, 8.3] : [15.6, 1.65, 10.9],
        destYaw: Math.PI / 2,
        destDoorId: goingTo2F ? 'sliding_elevator_door_2f' : 'sliding_elevator_door',
        bannerText: goingTo2F
          ? 'FLOOR 2X // MENTAL WARDS, PSYCHIATRY & ADMIN'
          : 'GRAND LOBBY // STRETCHER ELEVATOR VESTIBULE',
        arrivalWhisper: goingTo2F
          ? 'Arrived at Floor 2X — Mental Wards, Psychiatry & Admin.'
          : 'Returned to Floor 1F Grand Lobby Elevator.',
        triggerChapter: goingTo2F,
        shakeY: 0,
        shakeRoll: 0,
      };
      this.showWhisper(goingTo2F ? 'Ascending to Floor 2X...' : 'Descending to Floor 1F Grand Lobby...');
      this.emitHud();
      return;
    }

    if (item.kind === 'keypad') {
      if (!this.solvedPuzzles.has('service_breaker') && !this.directorsPass) {
        this.audio.playUiSound('locked');
        this.showWhisper('Keypad offline — energize the Service Spine Breaker Cabinet first.');
        return;
      }
      this.audio.playUiSound('click');
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'keypad',
        puzzleId: 'keypad_autopsy',
        label: 'Autopsy Wing Keypad',
        expectedCode: '4812',
        hint: '4-digit code displayed on the Pathology Board in Doctor Room 3 (Neurology)',
      });
      return;
    }

    if (item.kind === 'breaker') {
      if (!this.inventoryItems.has('item_relay_fuse') && !this.directorsPass) {
        this.audio.playUiSound('locked');
        this.showWhisper('Relay socket empty — find the 30A Main Relay Fuse in Medicine Storage Room 01.');
        return;
      }
      this.audio.playUiSound('click');
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'breaker',
        puzzleId: 'service_breaker',
        title: 'Rear Doctor Foyer Breaker Cabinet',
        description:
          '30A Fuse installed. Set the three main breakers per Medicine Storage CASE-07 (I UP · II DN · III UP) to energize the Restricted Double Doors (pair with Restricted Wing Key) and the North Forensic Spine.',
        solution: [true, false, true],
        energizedLabel: 'Main Relay: ENERGIZED',
        offlineLabel: 'Main Relay: STANDBY',
      });
      return;
    }

    if (item.kind === 'fuse_box') {
      if (item.id === 'basement_fuse_box') {
        if (this.solvedPuzzles.has('basement_fuse_box') || this.directorsPass) {
          this.audio.playUiSound('click');
          this.showWhisper('20A Boiler Circuit Fuse seated — Boiler Plant & Dr. Thorne’s Hidden Lab energized.');
          return;
        }
        if (!this.inventoryItems.has('item_boiler_fuse')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Fuse slot empty — find the 20A Boiler Circuit Fuse in Medicine Storage Room 01.');
          return;
        }
        this.solvedPuzzles.add('basement_fuse_box');
        this.activeLightSwitches.add('circuit_basement_boiler');
        this.manuallyOffCircuits.delete('circuit_basement_boiler');
        if (this.currentZone) {
          for (const fl of this.currentZone.flickerLights) {
            if (fl.circuitId === 'circuit_basement_boiler' && !fl.permanentlyDead) {
              fl.active = true;
              fl.cutoutTimer = 0;
              if (fl.flickerMode === 'fluorescent') {
                fl.restrikeTimer = 0.25 + Math.random() * 0.55;
              }
            }
          }
        }
        this.audio.playUiSound('unlock');
        this.syncCurrentZoneState();
        this.showWhisper('20A Fuse installed! Boiler Plant & Dr. Thorne’s Hidden Lab lights energized.');
        this.saveCheckpoint();
        this.emitHud();
      }
      return;
    }

    if (item.kind === 'lore_inspect') {
      if (item.id === 'inspect_boiler_wall') {
        this.solvedPuzzles.add('elizabeth_wall_inspected');
        this.audio.playSpatialCue('brick_scrape', { x: -15.5, y: 1.3, z: 0 }, 0.9);
        if (!this.solvedPuzzles.has('marbas_exorcised')) {
          this.marbasClimaxActive = true;
          const climaxAnchor = this.currentZone?.marbasAnchors.marbas_boiler_climax;
          if (climaxAnchor) {
            climaxAnchor.visible = true;
          }
          this.audio.playSpatialCue('marbas_snarl', { x: -8.1, y: 1.2, z: 0.15 }, 0.95);
          this.audio.playSpatialCue('marbas_child_voice', { x: -8.1, y: 1.2, z: 0.15 }, 0.85);
          this.manualCutTear = 0.35;
          this.showWhisper(
            'Fresh 1978 mortar... Elizabeth’s corpse is sealed behind this brick! Marbas emerges — press [C] to raise the Crucifix!',
            6.0
          );
        } else {
          this.showWhisper('1978 brickwork sealing Elizabeth Franklin’s corpse — Marbas is banished.');
        }
        this.syncCurrentZoneState();
        this.saveCheckpoint();
        this.emitHud();
        return;
      }

      if (item.id === 'inspect_ash_pit') {
        this.solvedPuzzles.add('ash_pit_inspected');
        const tableau = this.currentZone?.tableauAnchors.tableau_elena;
        if (tableau) {
          tableau.visible = true;
        }
        this.audio.playSpatialCue('newborn_cry', { x: 1.8, y: 0.7, z: 6.18 }, 0.78);
        this.showWhisper(
          'Bone ash & medical tags beneath the bolted grate — Patient 1976-Delta (Elena V.) and fetal disposal verified.',
          5.8
        );
        this.syncCurrentZoneState();
        this.saveCheckpoint();
        this.emitHud();
        return;
      }
    }

    if (item.kind === 'door') {
      this.handleExitPortal(item);
    }
  }

  private handleSwingingDoor(door: SwingingDoor): void {
    if (door.locked) {
      if (door.id === 'swing_restricted_wing_door') {
        const hasBrk = this.solvedPuzzles.has('service_breaker') || this.directorsPass;
        const hasRKey = this.inventoryItems.has('item_restricted_key') || this.directorsPass;
        if (hasBrk && hasRKey) {
          door.locked = false;
          this.unlockedDoors.add(door.id);
          door.interactable.label = door.interactable.label.replace(' [Locked]', '');
          this.audio.playUiSound('unlock');
          this.showWhisper(`Unlocked ${door.interactable.label}.`);
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper(
            !hasBrk && !hasRKey
              ? 'Restricted Wings sealed — Energize Rear Foyer Breaker Cabinet AND collect Restricted Wing Key in Nurses’ Station.'
              : !hasBrk
                ? 'Restricted Wings unpowered — Install 30A Fuse in Rear Doctor Foyer Breaker Cabinet (I UP · II DN · III UP).'
                : 'Restricted Wings locked — Collect Restricted Wing Key in Nurses’ Station Records.'
          );
          return;
        }
      } else {
        const req = door.requiredItem;
        if (this.directorsPass || (req && this.inventoryItems.has(req))) {
          door.locked = false;
          this.unlockedDoors.add(door.id);
          door.interactable.label = door.interactable.label.replace(' [Locked]', '');
          this.audio.playUiSound('unlock');
          this.showWhisper(`Unlocked ${door.interactable.label}.`);
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper(door.interactable.subLabel || 'Door is locked.');
          return;
        }
      }
    }

    door.isOpen = !door.isOpen;
    const swingDir = door.swingDir ?? 1;
    door.targetAngle = door.isOpen ? 1.54 * swingDir : 0;
    door.collider.active = false;
    door.interactable.subLabel = door.isOpen ? 'Close Door' : 'Open Door';
    this.audio.playUiSound('click');
    this.saveCheckpoint();
    this.emitHud();
  }

  private beginZoneTransition(
    targetZone: ZoneId,
    targetPos?: THREE.Vector3,
    targetYaw?: number,
    cutBannerText?: string,
    whisperText?: string,
    triggerChapter = false
  ): void {
    if (this.zoneTransition) return;
    this.hoveredInteractable = null;
    this.manualCutTear = 0.24;
    this.zoneTransition = {
      phase: 'out',
      timer: 0,
      durationOut: 0.2,
      durationIn: 0.22,
      targetZone,
      targetPos,
      targetYaw,
      cutBannerText,
      whisperText,
      triggerChapter,
    };
  }

  private handleExitPortal(item: WorldInteractable): void {
    if (this.zoneTransition) return;

    if (item.id === 'door_entrance_exit') {
      const hasExitKey = this.inventoryItems.has('item_exit_key') || this.directorsPass;
      if (!hasExitKey) {
        this.audio.playUiSound('locked');
        this.showWhisper('Main Entrance Exit locked — retrieve the Main Entrance Exit Key from Cold Storage.');
        return;
      }
      const elizabethSolved = this.isElizabethTruthSolved();
      const elenaSolved = this.isElenaTruthSolved();
      if (!elizabethSolved) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Case incomplete — collect Elizabeth’s Surgical Records (Room Z/OR), inspect the Bricked Boiler Wall, and banish Marbas [C].',
          5.5
        );
        return;
      }
      if (!elenaSolved) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'Case incomplete — expose Patient 1976-Delta (Room 204 Log, Thorne’s Basement Lab Diary & Ledger, and Mortuary Ash Pit).',
          5.5
        );
        return;
      }
      this.audio.playUiSound('unlock');
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'complete',
        notesFound: this.collectedNotes.size,
        timeSeconds: Math.floor(this.elapsedTapeSeconds),
        doorsUnlocked: this.unlockedDoors.size,
        elizabethTruthSolved: elizabethSolved,
        elenaTruthSolved: elenaSolved,
      });
      return;
    }

    const inpatientPortals: Record<
      string,
      { zone: ZoneId; pos: [number, number, number]; yaw: number; banner: string; whisper: string; chapter?: boolean }
    > = {
      door_inpatient_enter: {
        zone: 'inpatient_wing',
        pos: [-16.5, 1.65, -8.9],
        yaw: 0,
        banner: 'INPATIENT CARE WING // ROOMS 1–12, SUITES, REHAB & ISO-12',
        whisper: 'Entered the standalone NW Inpatient & Nursing Care Wing.',
        chapter: true,
      },
      door_inpatient_exit: {
        zone: 'first_floor',
        pos: [-16.5, 1.65, -6.1],
        yaw: Math.PI,
        banner: 'FLOOR 1F // NW INPATIENT VESTIBULE',
        whisper: 'Returned to First Floor (NW Access Vestibule).',
      },
    };
    const pairedPortal = inpatientPortals[item.id];
    if (pairedPortal) {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        pairedPortal.zone,
        new THREE.Vector3(pairedPortal.pos[0], pairedPortal.pos[1], pairedPortal.pos[2]),
        pairedPortal.yaw,
        pairedPortal.banner,
        pairedPortal.whisper,
        Boolean(pairedPortal.chapter)
      );
      return;
    }

    if (item.id === 'door_ward1_enter') {
      const hasAccess =
        this.directorsPass ||
        this.unlockedDoors.has('door_ward1_enter') ||
        this.inventoryItems.has('item_ward1_key');
      if (!hasAccess) {
        this.audio.playUiSound('locked');
        this.showWhisper('Ward 01 Male locked — retrieve the Ward 01 Key from the OPD Room.');
        return;
      }
      const firstUnlock = !this.unlockedDoors.has('door_ward1_enter');
      this.unlockedDoors.add('door_ward1_enter');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.firstFloorReturnPos.set(-15.95, 1.65, 5.2);
      this.firstFloorReturnYaw = -Math.PI / 2;
      this.beginZoneTransition(
        'ward_01',
        undefined,
        undefined,
        'WARD 01 MALE // 8-BED BAY & BATH WING',
        firstUnlock
          ? 'Unlocked Ward 01 Male. Search the nursing desk for the Nurses’ Station Keycard.'
          : 'Entered Ward 01 Male.',
        true
      );
      return;
    }

    if (item.id === 'door_ward2_enter') {
      const hasAccess =
        this.directorsPass ||
        this.unlockedDoors.has('door_ward2_enter') ||
        this.inventoryItems.has('item_ward2_key');
      if (!hasAccess) {
        this.audio.playUiSound('locked');
        this.showWhisper('Ward 02 Female locked — find the Ward 02 Key in Nurses’ Station Records.');
        return;
      }
      const firstUnlock = !this.unlockedDoors.has('door_ward2_enter');
      this.unlockedDoors.add('door_ward2_enter');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.firstFloorReturnPos.set(15.35, 1.65, 3.2);
      this.firstFloorReturnYaw = Math.PI / 2;
      this.beginZoneTransition(
        'ward_02',
        undefined,
        undefined,
        'WARD 02 FEMALE // 8-BED BAY & BATH WING',
        firstUnlock
          ? 'Unlocked Ward 02 Female. Search the nursing desk for the Medicine Storage Keycard.'
          : 'Entered Ward 02 Female.',
        true
      );
      return;
    }

    if (item.id === 'door_forensic_enter') {
      const alreadyUnlocked =
        this.directorsPass ||
        this.unlockedDoors.has('door_forensic_enter') ||
        this.unlockedDoors.has('swing_restricted_wing_door');
      if (!alreadyUnlocked) {
        const hasBreaker = this.solvedPuzzles.has('service_breaker');
        const hasKey = this.inventoryItems.has('item_restricted_key');
        if (!hasBreaker && !hasKey) {
          this.audio.playUiSound('locked');
          this.showWhisper(
            'Forensic Wing sealed — energize the Rear Doctor Foyer Breaker Cabinet and bring the Restricted Wing Key (Nurses’ Station Records).'
          );
          return;
        }
        if (!hasBreaker) {
          this.audio.playUiSound('locked');
          this.showWhisper(
            'Electromagnetic lock unpowered — energize the Rear Doctor Foyer Breaker Cabinet (I UP · II DN · III UP).'
          );
          return;
        }
        if (!hasKey) {
          this.audio.playUiSound('locked');
          this.showWhisper(
            'Breaker energized, deadbolt locked — retrieve the Restricted Wing Key from Nurses’ Station Records.'
          );
          return;
        }
      }
      const firstUnlock =
        !this.unlockedDoors.has('door_forensic_enter') &&
        !this.unlockedDoors.has('swing_restricted_wing_door');
      this.unlockedDoors.add('door_forensic_enter');
      this.unlockedDoors.add('swing_restricted_wing_door');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.firstFloorReturnPos.set(8.7, 1.65, -9.1);
      this.firstFloorReturnYaw = Math.PI;
      this.beginZoneTransition(
        'forensic_wing',
        new THREE.Vector3(0, 1.65, -2.0),
        0,
        'FORENSIC WING // STANDALONE PAVILION',
        firstUnlock
          ? 'Unlocked the Restricted Forensic Wing Airlock. Cold steel-tiled corridors stretch north toward Mortuary, Autopsy, and Detention.'
          : 'Entered the Standalone Forensic Wing.',
        true
      );
      return;
    }

    if (item.id === 'door_forensic_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'first_floor',
        new THREE.Vector3(8.7, 1.65, -9.1),
        Math.PI,
        'FLOOR 1F // REAR DOCTOR FOYER',
        'Returned to Floor 1F Rear Doctor Foyer.'
      );
      return;
    }

    if (item.id === 'door_prison_enter') {
      const hasAccess =
        this.directorsPass ||
        this.unlockedDoors.has('door_prison_enter') ||
        this.unlockedDoors.has('swing_prison_door') ||
        this.inventoryItems.has('item_prison_key');
      if (!hasAccess) {
        this.audio.playUiSound('locked');
        this.showWhisper('Prisoner Block locked — find the Prisoner Block Gate Key in Inpatient Wing Room 7.');
        return;
      }
      const firstUnlock = !this.unlockedDoors.has('door_prison_enter');
      this.unlockedDoors.add('door_prison_enter');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.beginZoneTransition(
        'prison',
        undefined,
        undefined,
        'PRISONER BLOCK // CELLS 1-8, GUARDS & SANATORY',
        firstUnlock
          ? 'Unlocked Prisoner Detention Block. Search the glass Guards Control Booth for the Heavy Inspection Torch [Q].'
          : 'Entered Prisoner Detention Block.',
        true
      );
      return;
    }

    if (item.id === 'door_autopsy_enter') {
      if (!this.directorsPass && !this.unlockedDoors.has('door_autopsy_enter')) {
        if (!this.solvedPuzzles.has('service_breaker')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Autopsy Wing unpowered — energize the Rear Foyer Breaker Cabinet first.');
          return;
        }
        if (!this.solvedPuzzles.has('keypad_autopsy')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Autopsy Wing keypad locked — enter code 4812 beside the door.');
          return;
        }
        if (!this.inventoryItems.has('item_autopsy_key')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Autopsy Wing locked — find the Autopsy Wing Passkey in Medicine Storage Room 01.');
          return;
        }
      }
      const firstUnlock = !this.unlockedDoors.has('door_autopsy_enter');
      this.unlockedDoors.add('door_autopsy_enter');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.beginZoneTransition(
        'autopsy',
        undefined,
        undefined,
        'AUTOPSY WING // PREPARE ROOM & ROOM Z',
        firstUnlock
          ? 'Unlocked Autopsy & Prepare Room. Inspect Room Z for the Mortuary 01 Key.'
          : 'Entered Autopsy Wing.',
        true
      );
      return;
    }

    if (item.id === 'door_mortuary_enter') {
      const hasAccess =
        this.directorsPass ||
        this.unlockedDoors.has('door_mortuary_enter') ||
        this.inventoryItems.has('item_mortuary_key');
      if (!hasAccess) {
        this.audio.playUiSound('locked');
        this.showWhisper('Mortuary 01 locked — retrieve the Mortuary 01 Key from Room Z (Autopsy Wing).');
        return;
      }
      const firstUnlock = !this.unlockedDoors.has('door_mortuary_enter');
      this.unlockedDoors.add('door_mortuary_enter');
      this.audio.playUiSound(firstUnlock ? 'unlock' : 'click');
      this.beginZoneTransition(
        'mortuary',
        undefined,
        undefined,
        'MORTUARY 01 // COLD STORAGE',
        firstUnlock
          ? 'Unlocked Mortuary 01. Find the Cold Storage Key to breach the freezer chamber.'
          : 'Entered Mortuary 01.',
        true
      );
      return;
    }

    if (item.id === 'door_ward1_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'first_floor',
        new THREE.Vector3(-15.95, 1.65, 5.2),
        -Math.PI / 2,
        'FLOOR 1F // WEST CORRIDOR',
        'Returned to Floor 1F West Corridor.'
      );
      return;
    }

    if (item.id === 'door_ward2_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'first_floor',
        new THREE.Vector3(15.35, 1.65, 3.2),
        Math.PI / 2,
        'FLOOR 1F // EAST CORRIDOR',
        'Returned to Floor 1F East Corridor.'
      );
      return;
    }

    if (item.id === 'door_prison_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'forensic_wing',
        new THREE.Vector3(-3.6, 1.65, -43.25),
        -Math.PI / 2,
        'FORENSIC WING // DETENTION VESTIBULE',
        'Returned to Forensic Wing Detention Security Vestibule.'
      );
      return;
    }

    if (item.id === 'door_basement_enter') {
      this.unlockedDoors.add('door_basement_enter');
      this.audio.playUiSound('click');
      this.firstFloorReturnPos.set(25.5, -1.95, -15.3);
      this.firstFloorReturnYaw = Math.PI;
      this.beginZoneTransition(
        'basement',
        undefined,
        undefined,
        'HOSPITAL BASEMENT // BOILER, TUNNELS & LAUNDRY',
        'Descended stairwell into the Hospital Sub-Level Basement.',
        true
      );
      return;
    }

    if (item.id === 'door_basement_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'first_floor',
        new THREE.Vector3(25.5, -1.95, -15.3),
        Math.PI,
        'FLOOR 1F // POWER & UTILITY PLANT',
        'Ascended stairwell to Power & Utility Plant.'
      );
      return;
    }

    if (item.id === 'door_mental_ward_enter') {
      this.unlockedDoors.add('door_mental_ward_enter');
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'mental_ward',
        undefined,
        undefined,
        'MENTAL WARD // DAYROOM, ECT & SECLUSION 2B',
        'Entered the Standalone Mental Ward (2A & 2B).',
        true
      );
      return;
    }

    if (item.id === 'door_mental_ward_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'second_floor',
        new THREE.Vector3(-8.8, 1.65, 1.5),
        -Math.PI / 2,
        'FLOOR 2X // CENTRAL ADMIN & PSYCHIATRY',
        'Returned to Floor 2X Central Admin.'
      );
      return;
    }

    if (item.id === 'door_autopsy_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'forensic_wing',
        new THREE.Vector3(0.35, 1.65, -46.5),
        Math.PI / 2,
        'FORENSIC WING // SERVICE SPINE',
        'Returned to Standalone Forensic Service Spine.'
      );
      return;
    }

    if (item.id === 'door_mortuary_exit') {
      this.audio.playUiSound('click');
      this.beginZoneTransition(
        'forensic_wing',
        new THREE.Vector3(0.35, 1.65, -34.5),
        Math.PI / 2,
        'FORENSIC WING // SERVICE SPINE',
        'Returned to Standalone Forensic Service Spine.'
      );
    }
  }

  private resolveAreaLabel(x: number, z: number): string {
    if (this.zoneId === 'forensic_wing') {
      if (x >= 3.2 && z >= -5.2 && z <= -2.0) return 'Staff Freight Elevator Cab (1F ↔ B1-E)';
      if (z >= -6.0) return 'Forensic Airlock & Security Vestibule';
      if (x > 1.8 && x <= 8.0 && z >= -18.0 && z <= -10.5) return 'Coroner’s Office & Records';
      if (x > 8.0 && z >= -18.0 && z <= -10.5) return 'Evidence & Specimen Vault';
      if (x > 1.8 && z >= -26.5 && z <= -20.5) return 'Body Intake & Bio-Decontam Bay';
      if (x < -1.8 && z >= -47.0 && z <= -39.5) return 'Detention Security Vestibule';
      return 'Restricted Forensic Service Spine';
    }
    if (this.zoneId === 'ward_01') {
      return x < -11.0 ? 'Ward 1 Bathrooms' : 'Ward 01 Male';
    }
    if (this.zoneId === 'ward_02') {
      return x > 11.0 ? 'Ward 2 Bathrooms' : 'Ward 02 Female';
    }
    if (this.zoneId === 'prison') {
      if (x < -14.0) return 'Cell Guards Control Booth';
      if (x >= 4.6 && z >= 3.2) return 'Prisoner Sanatory Room';
      if (z <= -3.2) {
        if (x < -9.5) return 'Solitary Cell 5';
        if (x < -5.0) return 'Cell 6';
        if (x < -0.5) return 'Cell 7';
        return 'Cell 8';
      }
      if (z >= 3.2) {
        if (x < -9.5) return 'Cell 4';
        if (x < -5.0) return 'Cell 3';
        if (x < -0.5) return 'Cell 2';
        return 'Cell 1';
      }
      if (x >= 4.0) return 'East Entry Hall';
      return 'Grand Cell Hall';
    }
    if (this.zoneId === 'autopsy') {
      return x > 5.0 ? 'Room Z Observation Office' : 'Autopsy & Prepare Room';
    }
    if (this.zoneId === 'mortuary') {
      if (x > 4.0) return 'Cold Storage Freezer';
      if (x >= -0.4 && z >= 4.2) return 'Mortuary Ash Pit & Crawlspace';
      return 'Mortuary 01';
    }
    if (this.zoneId === 'basement') {
      if (x >= 15.6 && z >= -1.35 && z <= 1.35) return 'Stairwell to Floor 1F';
      if (x >= 13.5 && z >= -3.2 && z <= 3.2) return 'Basement Stairwell Landing';
      if (x >= -2.0 && z >= -3.2 && z <= 3.2) return 'Main Pipe Spine';
      if (x < -11.5 && z >= -2.5 && z <= 2.5) return 'Bricked-Up Boiler Wall (1978)';
      if (x < -9.5 && z <= -8.0) return 'Clinical Incinerator Alcove';
      if (x < -2.0) return 'Central Boiler & Chiller Plant';
      if (x >= 2.0 && z > 3.2) return 'Central Laundry & Linen Chute';
      if (x >= 10.0 && z < -8.0) return 'Dr. Thorne’s Hidden Basement Lab';
      if (x >= 10.0 && z < -3.2) return 'Basement Maintenance Shop';
      return 'Sub-Level Pipe & Sump Tunnels';
    }
    if (this.zoneId === 'basement_service') {
      if (x >= 11.4 && x <= 14.6 && z >= 10.0) return 'Staff Service / Freight Elevator Cab';
      if (x >= 14.6 && z >= 10.0) return 'Chemical & Cold Solvent Storage';
      if (x >= 8.0 && z >= 2.6) return 'Freight Lift Vestibule & Receiving Bay';
      if (x >= 0.0 && x < 8.0 && z >= 2.6) return 'Orderly Break & Locker Alcove';
      if (x >= -9.0 && x < 0.0 && z >= 2.6) return 'Electrical Switchgear & Pump Annex';
      if (x >= -18.0 && x < -9.0 && z >= 2.6) return 'Flooded Sump & Drainage Passage';
      if (x >= 10.0 && z <= -2.6) return 'Freight Ramp & Street Roll-Up Dock';
      if (x >= 0.0 && x < 10.0 && z <= -2.6) return 'Bulk Medical & Sterile Supply Depot';
      if (x >= -10.0 && x < 0.0 && z <= -2.6) return 'Sealed Patient Records & Microfilm Vault';
      if (x < -10.0 && z <= -2.6) return 'Decommissioned Equipment & Gurney Yard';
      if (x < -18.0) return 'Sealed 1974 Concrete Bulkhead';
      return 'Central Sub-Level Service Gallery';
    }
    if (this.zoneId === 'second_floor') {
      if (x >= 6.2 && x <= 8.6 && z >= 7.2 && z <= 9.4) return '2F Patient Elevator Cab';
      if (x >= -6.2 && x <= 6.2 && z >= 5.0) return '2F Elevator Lobby & Reception';
      if (x >= -7.5 && x <= 1.6 && z <= -9.5) return 'Supt. Dr. Thorne’s Executive Suite';
      if (x >= -7.5 && x <= 1.6 && z < -2.0) return 'Stenography & Typist Pool';
      if (x > 1.6 && x <= 9.0 && z < -2.0) return 'Records & Billing Archive';
      if (x >= 23.0 && z < -1.5) return 'EEG Examination & Restraint Bay';
      if (x >= 23.0) return 'EEG Observation Control Room';
      if (x > 9.0 && z < -0.5) {
        if (x < 13.6) return 'Room 204 · Dr. Thorne’s Private Ward';
        if (x < 18.2) return 'Psychiatry · Dr. Kessler’s Office';
        return 'Psychiatry · Dr. Mercer’s Office';
      }
      if (x > 9.0) return 'East Psychiatry Suite Corridor';
      if (x < -7.5) return 'Mental Ward Security Airlock';
      return '2F Central Administrative Spine';
    }
    if (this.zoneId === 'mental_ward') {
      if (x < -10.5) return 'Mental Ward Security Airlock';
      if (x <= -1.5 && z < -9.5) return 'ECT & Restraint Treatment Suite';
      if (x <= -1.5 && z < -2.0) return 'Nurses’ Observation Station';
      if (x > -1.5 && x < 2.5 && z < -2.0) return 'Ward 2B Cross-Corridor';
      if (x >= 21.5 && z < -2.0) return 'Hydrotherapy & Wet-Pack Bay';
      if (x >= 17.5 && x < 21.5 && z <= -12.0) return 'Restraint & Sterile Linen Room';
      if (x >= 17.5 && x < 21.5 && z < -2.0) return 'Ward 2B East Connector';
      if (x >= 2.5 && x < 17.5 && z <= -12.0) {
        if (x < 7.5) return 'Seclusion Cell 2B-1';
        if (x < 12.5) return 'Seclusion Cell 2B-2';
        return 'Seclusion Cell 2B-3';
      }
      if (x >= 2.5 && x < 17.5 && z >= -8.0 && z < -2.0) {
        if (x < 7.5) return 'Seclusion Cell 2B-4';
        if (x < 12.5) return 'Seclusion Cell 2B-5';
        return 'Seclusion Cell 2B-6';
      }
      if (x >= 2.5 && x < 17.5 && z < -2.0) return 'Ward 2B Seclusion Gallery';
      if (x >= 6.5 && z >= -2.0) return 'Ward 2A Acute Inpatient Bay';
      return 'Patient Dayroom Lounge';
    }

    if (this.zoneId === 'first_floor' && z >= 9.6) {
      if (x >= -17.4 && x < -14.2 && z >= 13.0 && z <= 16.8) return 'Men’s Public Restroom';
      if (x >= -14.2 && x < -11.0 && z >= 13.0 && z <= 16.8) return 'Women’s Public Restroom';
      if (x < -11.0) return 'West Lobby & Restroom Alcove';
      if (x >= 11.0 && x <= 14.0 && z >= 13.6 && z <= 17.4) return 'Security & Information Office';
      if (x > 14.0 && x <= 16.8 && z >= 13.6 && z <= 17.4) return 'Staff Lockers Room (B-12)';
      if (x >= 14.4 && x <= 16.8 && z >= 9.6 && z <= 12.2) return 'Patient Elevator Cab';
      if (x > 11.0) return 'East Stretcher Elevator Vestibule';
      return 'Main Hospital Waiting Hall · Lobby';
    }

    if (this.zoneId === 'inpatient_wing') {
      if (x >= -18.2 && x <= -14.8 && z >= -12.0 && z <= -7.5) return 'NW Inpatient Access Corridor';
      if (x >= -14.8 && x < -11.9 && z >= -12.0 && z <= -8.2) return 'Clean Linen & Sterile Supply';
      if (x >= -11.9 && x <= -9.0 && z >= -12.0 && z <= -8.2) return 'Soiled Utility & Med Prep';
      if (x >= -31.6 && x <= -23.6 && z >= -12.0 && z <= -5.8) return 'Family Visiting Lounge';
      if (x >= -39.6 && x < -31.6 && z >= -15.5 && z <= -8.5) return 'Physical Therapy & Rehabilitation';
      if (x >= -22.4 && x <= -18.4 && z >= -18.0 && z <= -14.0) return 'Central Inpatient Nursing Station';
      if (x >= -9.0 && x <= -6.0 && z >= -15.5 && z <= -12.0) return 'Patient Wing Shared Bath & Shower';
      if (x >= -31.6 && x < -9.0 && z >= -15.5 && z <= -12.0) return 'Inpatient Nursing Concourse';
      if (x >= -13.8 && x <= -10.6 && z >= -42.5 && z < -15.5) return 'General Patient Corridor (Rooms 1–12)';
      if (x >= -18.4 && x < -13.8 && z >= -42.5 && z < -15.5) {
        if (z > -20.0) return 'Patient Room 1';
        if (z > -24.5) return 'Patient Room 2';
        if (z > -29.0) return 'Patient Room 3';
        if (z > -33.5) return 'Patient Room 4';
        if (z > -38.0) return 'Patient Room 9';
        return 'Patient Room 10';
      }
      if (x > -10.6 && x <= -6.0 && z >= -42.5 && z < -15.5) {
        if (z > -20.0) return 'Patient Room 5';
        if (z > -24.5) return 'Patient Room 6';
        if (z > -29.0) return 'Patient Room 7';
        if (z > -33.5) return 'Patient Room 8';
        if (z > -38.0) return 'Patient Room 11';
        return 'Patient Room 12';
      }
      if (x >= -33.0 && x <= -26.8 && z >= -37.5 && z < -34.5) return 'Isolation Scrub Anteroom';
      if (x >= -35.0 && x <= -24.8 && z >= -41.5 && z < -37.5) return 'Isolation Suite ISO-12';
      if (x >= -31.6 && x <= -28.2 && z >= -34.5 && z < -15.5) return 'Private Nursing Suites Corridor';
      if (x >= -37.4 && x < -31.6 && z >= -34.5 && z < -15.5) {
        if (z >= -22.3) return 'Private Nursing Suite 1';
        if (z >= -25.0) return 'Suite 1 En-Suite Bath';
        if (z >= -31.8) return 'Private Nursing Suite 2';
        return 'Suite 2 En-Suite Bath';
      }
      if (x > -28.2 && x <= -22.4 && z >= -34.5 && z < -15.5) {
        if (z >= -22.3) return 'Private Nursing Suite 3';
        if (z >= -25.0) return 'Suite 3 En-Suite Bath';
        if (z >= -31.8) return 'Private Nursing Suite 4';
        return 'Suite 4 En-Suite Bath';
      }
      return 'Inpatient Nursing Concourse';
    }

    if (x >= 24.3 && x <= 26.7 && z < -10.1 && z >= -16.4) {
      return 'Basement Stairwell (Utility Plant)';
    }

    if (x >= 20.0 && x <= 31.0 && z >= -10.1 && z <= 0.4) {
      return 'Power & Utility Plant';
    }

    if (z >= 0.4 && z < 9.6) {
      if (x >= -4.6 && x < -0.6 && z >= 4.6) return 'Triage Nurse Intake (Glass Window)';
      if (x >= -0.6 && x <= 4.6 && z >= 4.6) return 'Admissions Counter (Glass Window)';
      if (x >= -14.8 && x <= -6.2 && z <= 5.4) return 'OPD Exam Suite (Intake & Bays A/B)';
      if (x >= 6.2 && x <= 11.4 && z <= 4.8) return 'Nurses’ Station Records';
      if (x > 11.4 && x <= 14.6 && z <= 4.8) return 'Outpatient Pharmacy & Dispensary';
      if (x < -14.8) return 'West Outpatient Corridor';
      if (x > 14.6) return 'East Outpatient Corridor';
      return 'Outpatient Concourse';
    }

    if (x >= 16.8 && z >= -1.8 && z <= 0.4) {
      return 'East Service Corridor';
    }

    if (x >= -18.2 && x < -14.8 && z >= -7.5 && z < -1.8) {
      return 'NW Inpatient Wing Vestibule';
    }

    if (x >= -14.8 && x < -10.8 && z >= -7.5 && z < -1.8) {
      return 'Medicine Storage Room 01';
    }

    if (x >= -10.8 && x < -8.2 && z >= -7.5 && z < -1.8) {
      return 'Outpatient Blood & X-Ray Lab';
    }

    if (x >= -8.2 && x <= 7.0 && z >= -7.5 && z < -1.8) {
      if (x < -4.4) return 'Doctor Room 1 (Diagnostics)';
      if (x < -0.6) return 'Doctor Room 2 (Radiology)';
      if (x < 3.2) return 'Doctor Room 3 (Neurology)';
      return 'Doctor Room 4 (Cardiology)';
    }

    if (x >= 10.4 && x <= 15.6 && z >= -7.5 && z < -1.8) {
      return 'Outpatient Cast & Vitals Clinic';
    }

    if (x >= 7.0 && x <= 10.4 && z >= -10.5 && z < -1.8) {
      return 'East Clinical Access Passage';
    }

    if (x >= -8.2 && x <= 10.4 && z >= -10.5 && z < -7.5) {
      return 'Rear Doctor Foyer · Forensic Portal';
    }

    if (x >= -4.2 && x <= 5.8 && z >= -17.5 && z < -10.5) {
      return 'Doctors’ Lounge & Staff Suite';
    }

    if (x >= -18.2 && x <= 16.8 && z >= -1.8 && z < 0.4) {
      return 'North Cross-Corridor';
    }

    return 'Outpatient Corridor';
  }

  private computeFloorYAt(x: number, z: number): number {
    if (this.zoneId === 'first_floor' && x >= 24.3 && x <= 26.7 && z <= -10.1 && z >= -16.4) {
      const t = THREE.MathUtils.clamp((-10.1 - z) / 4.8, 0, 1);
      return -3.6 * t;
    }
    if (this.zoneId === 'basement' && x >= 15.6 && x <= 24.5 && z >= -1.35 && z <= 1.35) {
      const t = THREE.MathUtils.clamp((x - 15.6) / 6.4, 0, 1);
      return 3.6 * t;
    }
    return 0;
  }

  private computeTargetEyeY(): number {
    return this.computeFloorYAt(this.playerPos.x, this.playerPos.z) + 1.65;
  }

  private static readonly DOOR_PLAYER_RADIUS = 0.28;

  private isPositionBlocked(x: number, z: number, colliders: AabbCollider[]): boolean {
    const r = 0.34;
    for (const c of colliders) {
      if (!c.active) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private closestPointOnSegment2D(
    px: number,
    pz: number,
    ax: number,
    az: number,
    bx: number,
    bz: number
  ): { cx: number; cz: number; dist: number } {
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq)) : 0;
    const cx = ax + abx * t;
    const cz = az + abz * t;
    return { cx, cz, dist: Math.hypot(px - cx, pz - cz) };
  }

  private isDoorVerticallyRelevant(door: SwingingDoor): boolean {
    const feetY = this.playerPos.y - 1.65;
    return feetY >= door.baseY - 0.5 && feetY <= door.baseY + door.height;
  }

  private getDoorLeafHit(
    x: number,
    z: number,
    door: SwingingDoor
  ): { cx: number; cz: number; dist: number; minDist: number; theta: number; isSecond: boolean } | null {
    if (!this.isDoorVerticallyRelevant(door)) return null;
    const inset = 0.04;
    const len = Math.max(inset + 0.05, door.leafWidth - 0.01);
    const minDist = GameEngine.DOOR_PLAYER_RADIUS + door.leafHalfThickness;

    let best: { cx: number; cz: number; dist: number; minDist: number; theta: number; isSecond: boolean } | null = null;

    const testLeaf = (px: number, pz: number, theta: number, isSecond: boolean): void => {
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const ax = px + cosT * inset;
      const az = pz - sinT * inset;
      const bx = px + cosT * len;
      const bz = pz - sinT * len;
      const hit = this.closestPointOnSegment2D(x, z, ax, az, bx, bz);
      if (hit.dist < minDist && (!best || hit.dist < best.dist)) {
        best = { cx: hit.cx, cz: hit.cz, dist: hit.dist, minDist, theta, isSecond };
      }
    };

    testLeaf(door.pivot.position.x, door.pivot.position.z, door.baseRotY + door.currentAngle, false);
    if (door.secondPivot && door.secondBaseRotY !== undefined) {
      testLeaf(
        door.secondPivot.position.x,
        door.secondPivot.position.z,
        door.secondBaseRotY - door.currentAngle,
        true
      );
    }

    return best;
  }

  private getMinDoorLeafDistance(x: number, z: number, door: SwingingDoor): number {
    const inset = 0.04;
    const len = Math.max(inset + 0.05, door.leafWidth - 0.01);
    const calc = (px: number, pz: number, theta: number): number => {
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      return this.closestPointOnSegment2D(
        x,
        z,
        px + cosT * inset,
        pz - sinT * inset,
        px + cosT * len,
        pz - sinT * len
      ).dist;
    };
    let dMin = calc(door.pivot.position.x, door.pivot.position.z, door.baseRotY + door.currentAngle);
    if (door.secondPivot && door.secondBaseRotY !== undefined) {
      dMin = Math.min(
        dMin,
        calc(door.secondPivot.position.x, door.secondPivot.position.z, door.secondBaseRotY - door.currentAngle)
      );
    }
    return dMin;
  }

  private findBlockingSwingingDoor(
    x: number,
    z: number,
    doors: SwingingDoor[],
    ignoreDoorId?: string,
    fromX?: number,
    fromZ?: number
  ): { door: SwingingDoor; cx: number; cz: number; dist: number; minDist: number; theta: number; isSecond: boolean } | null {
    let worst: {
      door: SwingingDoor;
      cx: number;
      cz: number;
      dist: number;
      minDist: number;
      theta: number;
      isSecond: boolean;
    } | null = null;
    for (const door of doors) {
      if (ignoreDoorId && door.id === ignoreDoorId) continue;
      const hit = this.getDoorLeafHit(x, z, door);
      if (!hit) continue;
      // If the player started slightly overlapping this leaf, permit movement that strictly separates from it
      if (fromX !== undefined && fromZ !== undefined) {
        const curDist = this.getMinDoorLeafDistance(fromX, fromZ, door);
        if (curDist < hit.minDist - 0.001 && hit.dist > curDist + 0.0002) {
          continue;
        }
      }
      if (!worst || hit.dist < worst.dist) {
        worst = { door, ...hit };
      }
    }
    return worst;
  }

  private isWorldPositionBlocked(
    x: number,
    z: number,
    colliders: AabbCollider[],
    doors: SwingingDoor[],
    ignoreDoorId?: string,
    fromX?: number,
    fromZ?: number
  ): boolean {
    if (this.isPositionBlocked(x, z, colliders)) return true;
    return this.findBlockingSwingingDoor(x, z, doors, ignoreDoorId, fromX, fromZ) !== null;
  }

  private resolveSwingingDoorPush(
    door: SwingingDoor,
    prevAngle: number,
    nextAngle: number,
    colliders: AabbCollider[],
    allDoors: SwingingDoor[]
  ): boolean {
    let px = this.playerPos.x;
    let pz = this.playerPos.z;
    let moved = false;

    for (let iter = 0; iter < 2; iter++) {
      const hit = this.getDoorLeafHit(px, pz, door);
      if (!hit) break;

      const vx = px - hit.cx;
      const vz = pz - hit.cz;
      let nx: number;
      let nz: number;
      if (hit.dist > 1e-4) {
        nx = vx / hit.dist;
        nz = vz / hit.dist;
      } else {
        const dTheta = (hit.isSecond ? -1 : 1) * (nextAngle - prevAngle);
        const dir = dTheta >= 0 ? 1 : -1;
        nx = -Math.sin(hit.theta) * dir;
        nz = -Math.cos(hit.theta) * dir;
      }

      const pushDist = hit.minDist - hit.dist + 0.008;
      const candidates: Array<[number, number]> = [
        [px + nx * pushDist, pz + nz * pushDist],
      ];
      if (Math.abs(nx) > 0.15) {
        candidates.push([px + Math.sign(nx) * Math.min(0.32, pushDist / Math.abs(nx)), pz]);
      }
      if (Math.abs(nz) > 0.15) {
        candidates.push([px, pz + Math.sign(nz) * Math.min(0.32, pushDist / Math.abs(nz))]);
      }

      let resolved = false;
      for (const [tx, tz] of candidates) {
        if (Math.hypot(tx - px, tz - pz) > 0.36) continue;
        if (this.isWorldPositionBlocked(tx, tz, colliders, allDoors, door.id)) continue;
        const postDist = this.getMinDoorLeafDistance(tx, tz, door);
        if (postDist >= hit.minDist - 0.003 || postDist > hit.dist + 0.004) {
          px = tx;
          pz = tz;
          moved = true;
          resolved = true;
          break;
        }
      }

      if (!resolved) {
        return false;
      }
    }

    // Final safety check against both leaves after push
    if (this.getDoorLeafHit(px, pz, door)) {
      return false;
    }

    if (moved) {
      this.playerPos.x = px;
      this.playerPos.z = pz;
    }
    return true;
  }

  private resolveFloorSurface(x: number, z: number): FloorSurface {
    const zone = this.currentZone;
    if (!zone) return 'tile';
    for (const sz of zone.surfaceZones) {
      if (x >= sz.minX && x <= sz.maxX && z >= sz.minZ && z <= sz.maxZ) {
        return sz.surface;
      }
    }
    return zone.defaultSurface;
  }

  private isPlayerInLitRoom(): boolean {
    const zone = this.currentZone;
    if (!zone) return false;
    for (const fl of zone.flickerLights) {
      if (fl.permanentlyDead || fl.light.intensity <= 0.45) continue;
      if (fl.roomBounds) {
        for (const b of fl.roomBounds) {
          if (
            this.playerPos.x >= b.minX &&
            this.playerPos.x <= b.maxX &&
            this.playerPos.z >= b.minZ &&
            this.playerPos.z <= b.maxZ
          ) {
            return true;
          }
        }
      } else if (fl.light.position.distanceTo(this.playerPos) < 9.5) {
        return true;
      }
    }
    return false;
  }

  private updatePlayer(dt: number): void {
    const zone = this.currentZone;
    if (!zone) return;

    let moveF = this.touchMoveF;
    let moveR = this.touchMoveR;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

    const len = Math.hypot(moveF, moveR);
    if (len > 1) {
      moveF /= len;
      moveR /= len;
    }

    const wantSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprinting) &&
      len > 0.1 &&
      !this.sprintExhausted;

    if (wantSprint && !this.directorsPass) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
      if (this.stamina <= 0.5) {
        this.sprintExhausted = true;
      }
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 26);
      if (this.sprintExhausted && this.stamina >= 28) {
        this.sprintExhausted = false;
      }
    }

    const speed = wantSprint ? 5.6 : 3.55;
    _forwardVec.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _rightVec.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const dx = (_forwardVec.x * moveF + _rightVec.x * moveR) * speed * dt;
    const dz = (_forwardVec.z * moveF + _rightVec.z * moveR) * speed * dt;

    let movedDist = 0;
    const startX = this.playerPos.x;
    const startZ = this.playerPos.z;
    const stepMag = Math.hypot(dx, dz);
    if (stepMag > 0.0001) {
      const targetX = startX + dx;
      const targetZ = startZ + dz;
      const staticFullBlocked = this.isPositionBlocked(targetX, targetZ, zone.colliders);
      const doorHit = !staticFullBlocked
        ? this.findBlockingSwingingDoor(targetX, targetZ, zone.swingingDoors, undefined, startX, startZ)
        : null;

      if (!staticFullBlocked && !doorHit) {
        this.playerPos.x = targetX;
        this.playerPos.z = targetZ;
        movedDist = stepMag;
      } else {
        let slidAlongLeaf = false;
        if (doorHit && doorHit.dist > 1e-4) {
          const nx = (targetX - doorHit.cx) / doorHit.dist;
          const nz = (targetZ - doorHit.cz) / doorHit.dist;
          const tx = -nz;
          const tz = nx;
          const proj = dx * tx + dz * tz;
          if (Math.abs(proj) > 0.0001) {
            const sx = startX + tx * proj;
            const sz = startZ + tz * proj;
            if (!this.isWorldPositionBlocked(sx, sz, zone.colliders, zone.swingingDoors, undefined, startX, startZ)) {
              this.playerPos.x = sx;
              this.playerPos.z = sz;
              movedDist = Math.abs(proj);
              slidAlongLeaf = true;
            }
          }
        }

        if (!slidAlongLeaf) {
          if (Math.abs(dx) > 0.0001) {
            const nx = this.playerPos.x + dx;
            if (
              !this.isWorldPositionBlocked(
                nx,
                this.playerPos.z,
                zone.colliders,
                zone.swingingDoors,
                undefined,
                this.playerPos.x,
                this.playerPos.z
              )
            ) {
              movedDist += Math.abs(dx);
              this.playerPos.x = nx;
            }
          }
          if (Math.abs(dz) > 0.0001) {
            const nz = this.playerPos.z + dz;
            if (
              !this.isWorldPositionBlocked(
                this.playerPos.x,
                nz,
                zone.colliders,
                zone.swingingDoors,
                undefined,
                this.playerPos.x,
                this.playerPos.z
              )
            ) {
              movedDist += Math.abs(dz);
              this.playerPos.z = nz;
            }
          }
        }
      }
    }

    const targetEyeY = this.computeTargetEyeY();
    if (movedDist > 0.0005) {
      this.bobPhase += dt * (wantSprint ? 13.5 : 8.5);
      this.stepDistAccum += movedDist;
      const stepStride = wantSprint ? 1.75 : 1.35;
      if (this.stepDistAccum >= stepStride) {
        this.stepDistAccum = 0;
        const surface = this.resolveFloorSurface(this.playerPos.x, this.playerPos.z);
        this.audio.playFootstep(
          surface,
          { x: this.playerPos.x, y: this.playerPos.y - 1.65, z: this.playerPos.z },
          wantSprint ? 0.36 : 0.22
        );
      }
    }
    const bobOffset = movedDist > 0.0005 ? Math.sin(this.bobPhase) * (wantSprint ? 0.048 : 0.028) : 0;
    this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetEyeY + bobOffset, 12, dt);

    const targetFovOff = wantSprint && !this.isRawVisualsActive() ? 5.5 : 0;
    this.sprintFovOffset = THREE.MathUtils.damp(this.sprintFovOffset, targetFovOff, 8, dt);

    let yawDiff = this.yaw - this.prevYawForBank;
    if (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.prevYawForBank = this.yaw;
    const targetBank = this.isRawVisualsActive()
      ? 0
      : THREE.MathUtils.clamp(yawDiff * 1.4, -0.04, 0.04);
    this.rollBank = THREE.MathUtils.damp(this.rollBank, targetBank, 10, dt);
  }

  private updateBatteryAndOptics(dt: number): void {
    if (this.batteryReloading) {
      this.batteryReloadTimer += dt;
      const p = THREE.MathUtils.clamp(this.batteryReloadTimer / this.batteryReloadDuration, 0, 1);
      this.battery = THREE.MathUtils.lerp(this.batteryReloadStartPct, 100, p);
      if (this.batteryReloadTimer >= this.batteryReloadDuration) {
        this.batteryReloading = false;
        this.batteryReloadTimer = 0;
        this.battery = 100;
        this.spareCells = Math.max(0, this.spareCells - 1);
        this.flashlightOn = this.preReloadFlashlight;
        this.heavyTorchOn = this.preReloadHeavyTorch;
        this.nightVisionOn = this.preReloadNightVision;
        this.audio.playUiSound('battery_load');
        this.showWhisper(`NiCd cell installed (${this.spareCells} spare remaining).`);
        this.saveCheckpoint();
        this.emitHud();
      }
    } else if (!this.directorsPass) {
      const diffMult = DIFFICULTY_CONFIG[this.settings.difficulty].batteryDrainMult;
      let drain = 0.05;
      if (this.flashlightOn) drain += 0.34;
      if (this.heavyTorchOn) drain += 0.52;
      if (this.nightVisionOn) drain += 0.42;
      this.battery = Math.max(0, this.battery - drain * diffMult * dt);
      if (this.battery <= 0.1) {
        this.flashlightOn = false;
        this.heavyTorchOn = false;
        this.nightVisionOn = false;
      }
    } else {
      this.battery = 100;
    }

    this.zoomLevel = THREE.MathUtils.damp(this.zoomLevel, this.targetZoom, 10, dt);
    const baseFov = 68 / this.zoomLevel + this.sprintFovOffset;
    if (Math.abs(this.camera.fov - baseFov) > 0.05) {
      this.camera.fov = baseFov;
      this.camera.updateProjectionMatrix();
    }

    const shakeY = this.elevatorRide ? this.elevatorRide.shakeY : 0;
    const shakeRoll = this.elevatorRide ? this.elevatorRide.shakeRoll : 0;
    this.camera.position.set(this.playerPos.x, this.playerPos.y + shakeY, this.playerPos.z);
    this.camera.rotation.set(this.pitch, this.yaw, this.rollBank + shakeRoll);

    this.camera.getWorldDirection(_forwardVec);
    this.camcorderSpot.position.copy(this.playerPos);
    this.camcorderSpillSpot.position.copy(this.playerPos);
    this.heavyTorchSpot.position.copy(this.playerPos);
    this.heavyTorchSpill.position.copy(this.playerPos);
    this.camcorderTarget.position.copy(this.playerPos).addScaledVector(_forwardVec, 6.0);
    this.camcorderFillLight.position.copy(this.playerPos).addScaledVector(_forwardVec, 0.4);

    const lowFactor = this.battery < 10 && !this.directorsPass ? 0.55 + Math.random() * 0.45 : 1.0;
    this.camcorderSpot.intensity = this.flashlightOn ? 7.8 * lowFactor : 0;
    this.camcorderSpillSpot.intensity = this.flashlightOn ? 2.4 * lowFactor : 0;
    this.camcorderFillLight.intensity = this.flashlightOn
      ? 0.68 * lowFactor
      : this.heavyTorchOn
        ? 0.38 * lowFactor
        : 0;

    this.heavyTorchSpot.intensity = this.heavyTorchOn ? 14.5 * lowFactor : 0;
    this.heavyTorchSpill.intensity = this.heavyTorchOn ? 4.2 * lowFactor : 0;
  }

  private updateWorldAnimations(dt: number): void {
    const zone = this.currentZone;
    if (!zone) return;

    for (const d of zone.swingingDoors) {
      const prevAngle = d.currentAngle;
      const nextAngle = THREE.MathUtils.damp(prevAngle, d.targetAngle, 10, dt);
      const angleDelta = Math.abs(nextAngle - prevAngle);
      d.currentAngle = nextAngle;

      if (angleDelta > 0.0004 && !this.elevatorRide && !this.zoneTransition) {
        const ok = this.resolveSwingingDoorPush(d, prevAngle, nextAngle, zone.colliders, zone.swingingDoors);
        if (!ok) {
          d.currentAngle = prevAngle;
        }
      }

      d.pivot.rotation.y = d.baseRotY + d.currentAngle;
      if (d.secondPivot && d.secondBaseRotY !== undefined) {
        d.secondPivot.rotation.y = d.secondBaseRotY - d.currentAngle;
      }

      if (!d.isDouble && Math.abs(d.currentAngle - prevAngle) > 0.0001) {
        const rotY = d.baseRotY + d.currentAngle;
        d.interactable.hitBox.position.set(
          d.pivot.position.x + Math.cos(rotY) * (d.leafWidth * 0.5),
          d.worldPos.y,
          d.pivot.position.z - Math.sin(rotY) * (d.leafWidth * 0.5)
        );
        d.interactable.hitBox.rotation.y = rotY;
      }
    }

    for (const sd of zone.slidingDoors) {
      sd.currentSlide = THREE.MathUtils.damp(sd.currentSlide, sd.targetSlide, 8, dt);
      if (sd.axis === 'z') {
        sd.leftLeaf.position.z = sd.leftClosedCoord - sd.currentSlide;
        if (sd.rightLeaf && sd.rightClosedCoord !== undefined) {
          sd.rightLeaf.position.z = sd.rightClosedCoord + sd.currentSlide;
        }
      } else {
        sd.leftLeaf.position.x = sd.leftClosedCoord - sd.currentSlide;
        if (sd.rightLeaf && sd.rightClosedCoord !== undefined) {
          sd.rightLeaf.position.x = sd.rightClosedCoord + sd.currentSlide;
        }
      }
    }

    const raw = this.isRawVisualsActive();
    const powerOnline = this.generatorOn || this.directorsPass;
    let nearbyLit = false;

    for (const fl of zone.flickerLights) {
      const canRunFull = !fl.permanentlyDead && fl.active && (!fl.requiresGenerator || powerOnline);
      const isSwitchedOff = Boolean(fl.circuitId && this.manuallyOffCircuits.has(fl.circuitId));
      const canEmergencyGlow =
        !fl.permanentlyDead &&
        !canRunFull &&
        !isSwitchedOff &&
        (fl.emergencyIntensity ?? 0) > 0;

      if ((fl.buzzCooldown ?? 0) > 0) {
        fl.buzzCooldown = Math.max(0, (fl.buzzCooldown ?? 0) - dt);
      }

      if (!canRunFull && !canEmergencyGlow) {
        fl.light.intensity = 0;
        if (fl.bulbMat) {
          fl.bulbMat.color.copy(_offBulbColor);
        }
        if (fl.floorPoolMesh && fl.floorPoolMat) {
          fl.floorPoolMat.opacity = 0;
          fl.floorPoolMesh.visible = false;
        }
        continue;
      }

      if (canEmergencyGlow) {
        const w = Math.sin(this.elapsed * (fl.speed * 0.65) + fl.phase);
        const emergMult = 0.9 + w * 0.08;
        fl.light.intensity = (fl.emergencyIntensity ?? 0.6) * emergMult;
        if (fl.bulbMat) {
          _litBulbColor.setHex(fl.litColorHex ?? 0xf6ebd2).multiplyScalar(0.32 * emergMult);
          fl.bulbMat.color.copy(_litBulbColor);
        }
        if (fl.floorPoolMesh && fl.floorPoolMat) {
          fl.floorPoolMat.opacity = (fl.floorPoolBaseOpacity ?? 0.16) * 0.28 * emergMult;
          fl.floorPoolMesh.visible = fl.floorPoolMat.opacity > 0.005;
        }
        if (fl.light.intensity > 0.45 && fl.light.position.distanceTo(this.playerPos) < 11.5) {
          nearbyLit = true;
        }
        continue;
      }

      if ((fl.cutoutTimer ?? 0) > 0) {
        fl.cutoutTimer = Math.max(0, (fl.cutoutTimer ?? 0) - dt);
        fl.light.intensity = 0;
        if (fl.bulbMat) {
          fl.bulbMat.color.copy(_offBulbColor);
        }
        if (fl.floorPoolMesh && fl.floorPoolMat) {
          fl.floorPoolMat.opacity = 0;
          fl.floorPoolMesh.visible = false;
        }
        if (fl.cutoutTimer === 0 && fl.flickerMode === 'fluorescent') {
          fl.restrikeTimer = 0.3 + Math.random() * 0.45;
        }
        continue;
      }

      if (fl.unstableFlicker && this.isPlaying && !raw) {
        fl.nextCutoutCooldown = (fl.nextCutoutCooldown ?? 16) - dt;
        if (fl.nextCutoutCooldown <= 0) {
          fl.cutoutTimer = 3.2 + Math.random() * 8.3;
          fl.nextCutoutCooldown = 14 + Math.random() * 28;
          if (fl.light.position.distanceTo(this.playerPos) < 14) {
            this.audio.playSpatialCue('static_pop', fl.light.position, 0.55);
          }
          fl.light.intensity = 0;
          if (fl.bulbMat) {
            fl.bulbMat.color.copy(_offBulbColor);
          }
          if (fl.floorPoolMesh && fl.floorPoolMat) {
            fl.floorPoolMat.opacity = 0;
            fl.floorPoolMesh.visible = false;
          }
          continue;
        }

        fl.nextSputterCooldown = (fl.nextSputterCooldown ?? 8) - dt;
        if (fl.nextSputterCooldown <= 0) {
          fl.sputterTimer = 0.28 + Math.random() * 0.58;
          fl.nextSputterCooldown = 4.5 + Math.random() * 13.5 * (fl.ballastHealth ?? 0.7);
        }
      }

      let mult = 1.0;
      const mode = fl.flickerMode ?? (fl.strobePulse ? 'strobe' : fl.steady ? 'steady' : 'fluorescent');

      if (mode === 'strobe' || fl.strobePulse) {
        if (raw) {
          mult = 0.7;
          if (fl.bulbMat) {
            fl.bulbMat.color.setHex(fl.litColorHex ?? 0xff3b30);
          }
        } else {
          const pulse = Math.pow(Math.max(0, Math.sin(this.elapsed * fl.speed)), 6);
          mult = 0.14 + pulse * 0.92;
          if (fl.bulbMat) {
            if (pulse > 0.25) {
              fl.bulbMat.color.setHex(fl.litColorHex ?? 0xff3b30);
            } else {
              fl.bulbMat.color.copy(_strobeOffBulbColor);
            }
          }
        }
      } else if ((fl.restrikeTimer ?? 0) > 0 && !raw) {
        const rem = Math.max(0, (fl.restrikeTimer ?? 0) - dt);
        fl.restrikeTimer = rem;
        const arc =
          Math.sin(this.elapsed * 42 + fl.phase) * 0.45 +
          Math.sin(this.elapsed * 71 + fl.phase * 1.9) * 0.35;
        const warmup = 1.0 - THREE.MathUtils.clamp(rem / 0.8, 0, 1);
        mult = arc > 0.08 ? THREE.MathUtils.clamp(0.45 + warmup * 0.55, 0.2, 1.05) : 0.04;
        if (
          this.isPlaying &&
          (fl.buzzCooldown ?? 0) <= 0 &&
          fl.light.position.distanceTo(this.playerPos) < 12
        ) {
          this.audio.playSpatialCue('fluorescent_buzz', fl.light.position, 0.42);
          fl.buzzCooldown = 1.6;
        }
      } else if ((fl.sputterTimer ?? 0) > 0 && !raw) {
        fl.sputterTimer = Math.max(0, (fl.sputterTimer ?? 0) - dt);
        const burst =
          Math.sin(this.elapsed * 37 + fl.phase * 1.4) +
          Math.sin(this.elapsed * 61 + fl.phase * 2.7) * 0.5;
        mult = burst > 0.2 ? 0.84 : burst > -0.35 ? 0.36 : 0.11;
        if (
          mode === 'fluorescent' &&
          this.isPlaying &&
          (fl.buzzCooldown ?? 0) <= 0 &&
          fl.light.position.distanceTo(this.playerPos) < 12
        ) {
          this.audio.playSpatialCue('fluorescent_buzz', fl.light.position, 0.36);
          fl.buzzCooldown = 2.2;
        }
      } else if (fl.steady && !fl.unstableFlicker) {
        mult = 1.0;
      } else if (mode === 'incandescent') {
        const sag = Math.sin(this.elapsed * fl.speed * 1.5 + fl.phase) * 0.08;
        const dip = Math.sin(this.elapsed * 7.8 + fl.phase * 1.9) > 0.94 ? 0.72 : 1.0;
        mult = THREE.MathUtils.clamp((0.92 + sag) * dip, 0.55, 1.04);
      } else {
        const health = fl.ballastHealth ?? 0.72;
        const hum =
          Math.sin(this.elapsed * fl.speed * 2.1 + fl.phase) * (0.06 * (1.3 - health)) +
          Math.sin(this.elapsed * 29.5 + fl.phase * 2.3) * (0.035 * (1.4 - health));
        const quickDip = Math.sin(this.elapsed * 13.7 + fl.phase * 3.1) > 0.965 - (1 - health) * 0.06 ? 0.52 : 1.0;
        mult = THREE.MathUtils.clamp((0.96 + hum) * quickDip, 0.32, 1.06);
      }

      fl.light.intensity = fl.baseIntensity * mult;
      if (fl.bulbMat && mode !== 'strobe' && !fl.strobePulse) {
        _litBulbColor.setHex(fl.litColorHex ?? 0xf6ebd2).multiplyScalar(0.84);
        const dimBlend = THREE.MathUtils.clamp(1.0 - mult * 0.94, 0, 0.96);
        _finalBulbColor.copy(_litBulbColor).lerp(_offBulbColor, dimBlend);
        fl.bulbMat.color.copy(_finalBulbColor);
      }
      if (fl.floorPoolMesh && fl.floorPoolMat) {
        const poolOpacity = (fl.floorPoolBaseOpacity ?? 0.16) * THREE.MathUtils.clamp(mult, 0, 1.15);
        fl.floorPoolMat.opacity = poolOpacity;
        fl.floorPoolMesh.visible = poolOpacity > 0.005;
      }

      if (fl.light.intensity > 2.2 && fl.light.position.distanceTo(this.playerPos) < 11.5) {
        nearbyLit = true;
      }
    }

    const targetAmb = raw ? 0.38 : !this.isPlaying ? 0.018 : nearbyLit ? 0.014 : 0.002;
    const targetEnv = raw ? 0.45 : !this.isPlaying ? 0.01 : nearbyLit ? 0.016 : 0.002;
    this.ambientLight.intensity = THREE.MathUtils.damp(this.ambientLight.intensity, targetAmb, 6, dt);
    this.scene.environmentIntensity = THREE.MathUtils.damp(
      this.scene.environmentIntensity,
      targetEnv,
      6,
      dt
    );

    if (this.isPlaying && !this.isPaused && !this.prologueActive) {
      this.hauntCueTimer -= dt;
      if (this.hauntCueTimer <= 0) {
        this.hauntCueTimer = 14 + Math.random() * 14;
        const cues: Array<'drip' | 'pipe_creak' | 'floorboard_creak' | 'metal_scrape'> = [
          'drip',
          'pipe_creak',
          'floorboard_creak',
          'metal_scrape',
        ];
        const cue = cues[Math.floor(Math.random() * cues.length)];
        const ang = Math.random() * Math.PI * 2;
        const dist = 5.5 + Math.random() * 5.5;
        this.audio.playSpatialCue(
          cue,
          {
            x: this.playerPos.x + Math.cos(ang) * dist,
            y: 1.4,
            z: this.playerPos.z + Math.sin(ang) * dist,
          },
          0.48
        );
      }
    }

    if (zone.particles) {
      const posAttr = zone.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const drift = (zone.particleDriftY ?? -0.014) * dt;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += drift;
        if (arr[i] < 0.25) arr[i] = 3.4;
      }
      posAttr.needsUpdate = true;
    }
  }

  private updateInteractionRaycast(): void {
    const zone = this.currentZone;
    if (!zone || this.prologueActive) {
      this.hoveredInteractable = null;
      return;
    }

    this.raycaster.setFromCamera(_rayCenter, this.camera);
    this.raycaster.layers.set(1);
    const hits = this.raycaster.intersectObjects(zone.root.children, true);
    let found: WorldInteractable | null = null;
    let targetDist = Infinity;
    for (const hit of hits) {
      const obj = hit.object.userData.interactable as WorldInteractable | undefined;
      if (obj && !obj.collected) {
        found = obj;
        targetDist = hit.distance;
        break;
      }
    }

    if (found) {
      let secondaryPivot: THREE.Object3D | undefined;
      if (found.kind === 'swing_door') {
        const door = zone.swingingDoors.find((d) => d.interactable === found);
        secondaryPivot = door?.secondPivot;
      }

      const isSelfOrChild = (obj: THREE.Object3D): boolean => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (cur === found!.mesh || (secondaryPivot && cur === secondaryPivot)) {
            return true;
          }
          cur = cur.parent;
        }
        return false;
      };

      try {
        this.raycaster.layers.set(0);
        const occHits = this.raycaster.intersectObjects(zone.root.children, true);
        for (const occHit of occHits) {
          if (occHit.distance >= targetDist - 0.06) break;
          const obj = occHit.object;
          if (obj instanceof THREE.Points) continue;
          if (obj.userData.interactable) continue;
          if (!obj.visible) continue;
          if (isSelfOrChild(obj)) continue;
          found = null;
          break;
        }
      } finally {
        this.raycaster.layers.set(1);
      }
    }

    if (found !== this.hoveredInteractable) {
      this.hoveredInteractable = found;
      this.emitHud();
    }
  }

  private updateAudioBeds(): void {
    this.camera.getWorldDirection(_forwardVec);
    _rightVec.crossVectors(_forwardVec, _upVec).normalize();
    this.audio.updateListener(this.playerPos, _forwardVec, _upVec);
    this.audio.updateAtmosphere(this.zoneId, 0.08, this.nightVisionOn);
  }

  private updateEnvironmentalHorror(dt: number): void {
    const zone = this.currentZone;
    if (!zone) return;

    if (this.crucifixRaisedTimer > 0) {
      this.crucifixRaisedTimer = Math.max(0, this.crucifixRaisedTimer - dt);
    }

    // Subtle floating shadow reflections of an infant inside glass windows
    for (let i = 0; i < zone.babyReflectionMeshes.length; i += 1) {
      const m = zone.babyReflectionMeshes[i];
      const mat = m.material as THREE.MeshBasicMaterial;
      const pulse = 0.1 + 0.18 * Math.abs(Math.sin(this.elapsed * 1.25 + i * 1.7));
      mat.opacity = this.nightVisionOn ? Math.min(0.45, pulse * 1.45) : pulse;
    }

    // Periodic faint newborn cries in maternity / Room 204 / psych wing (1976-Delta)
    if (this.zoneId === 'ward_02' || this.zoneId === 'second_floor' || this.zoneId === 'mental_ward') {
      this.newbornCryTimer -= dt;
      if (this.newbornCryTimer <= 0) {
        this.newbornCryTimer = 18 + Math.random() * 10;
        const cryPos =
          this.zoneId === 'ward_02'
            ? { x: 8.5, y: 1.4, z: 3.5 }
            : this.zoneId === 'second_floor'
              ? { x: 11.4, y: 1.4, z: -4.2 }
              : { x: -4.5, y: 1.4, z: -9.5 };
        this.audio.playSpatialCue('newborn_cry', cryPos, 0.56);
      }
    }

    // Basement Boiler Climax: if wall inspected earlier and Marbas not yet exorcised, trigger when approaching boiler wall
    if (
      this.zoneId === 'basement' &&
      this.solvedPuzzles.has('elizabeth_wall_inspected') &&
      !this.solvedPuzzles.has('marbas_exorcised')
    ) {
      if (!this.marbasClimaxActive && this.playerPos.x < -6.5) {
        this.marbasClimaxActive = true;
        if (zone.marbasAnchors.marbas_boiler_climax) {
          zone.marbasAnchors.marbas_boiler_climax.visible = true;
        }
        this.audio.playSpatialCue('marbas_snarl', { x: -8.1, y: 1.2, z: 0.15 }, 0.9);
      }
      if (this.marbasClimaxActive && zone.marbasAnchors.marbas_boiler_climax) {
        const climax = zone.marbasAnchors.marbas_boiler_climax;
        climax.visible = true;
        climax.rotation.y = Math.atan2(
          this.playerPos.x - climax.position.x,
          this.playerPos.z - climax.position.z
        );
        climax.position.y = Math.sin(this.elapsed * 3.1) * 0.04;
        this.marbasClimaxCueTimer -= dt;
        if (this.marbasClimaxCueTimer <= 0) {
          this.marbasClimaxCueTimer = 7.5 + Math.random() * 4;
          this.audio.playSpatialCue(
            Math.random() < 0.55 ? 'marbas_child_voice' : 'marbas_snarl',
            climax.position,
            0.8
          );
        }
      }
    }

    // Scripted once-per-save Marbas illusion sightings
    if (this.activeMarbasSightingId) {
      const anchor = zone.marbasAnchors[this.activeMarbasSightingId];
      if (!anchor) {
        this.activeMarbasSightingId = null;
        this.marbasSightingTimer = 0;
      } else {
        this.marbasSightingTimer -= dt;
        anchor.rotation.y = Math.atan2(
          this.playerPos.x - anchor.position.x,
          this.playerPos.z - anchor.position.z
        );
        const dist = Math.hypot(
          this.playerPos.x - anchor.position.x,
          this.playerPos.z - anchor.position.z
        );
        if (this.marbasSightingTimer <= 0 || dist < 3.2) {
          anchor.visible = false;
          this.solvedPuzzles.add(`saw_${this.activeMarbasSightingId}`);
          if (dist < 3.2) {
            this.audio.playSpatialCue('marbas_snarl', anchor.position, 0.72);
            this.manualCutTear = Math.max(this.manualCutTear, 0.16);
          }
          this.activeMarbasSightingId = null;
          this.marbasSightingTimer = 0;
        }
      }
    } else {
      const sightingSpecs: Array<{
        zone: ZoneId;
        id: string;
        cond: () => boolean;
        cue: 'marbas_child_voice' | 'quiet_smile_laugh';
        whisper: string;
      }> = [
        {
          zone: 'first_floor',
          id: 'marbas_reception',
          cond: () =>
            this.playerPos.z < 12.6 &&
            this.playerPos.z > 2.2 &&
            Math.abs(this.playerPos.x) < 5.5 &&
            Math.hypot(this.playerPos.x - 1.2, this.playerPos.z - 7.1) >= 3.3 &&
            this.inventoryItems.has('item_opd_key'),
          cue: 'marbas_child_voice',
          whisper: 'A small child silhouette flickers behind the Triage & Admissions glass — "Blake... why did you leave me?"',
        },
        {
          zone: 'ward_02',
          id: 'marbas_ward2',
          cond: () => this.playerPos.x > 2.0,
          cue: 'marbas_child_voice',
          whisper: 'Something wearing Elizabeth’s hospital gown peers past Bay 7.',
        },
        {
          zone: 'autopsy',
          id: 'marbas_autopsy',
          cond: () => this.playerPos.x > -7.0 && this.playerPos.x < 3.5,
          cue: 'marbas_child_voice',
          whisper: 'Across the surgical table, Marbas mimics Elizabeth’s opened scalp and bleeding eyes.',
        },
        {
          zone: 'second_floor',
          id: 'marbas_2f_eeg',
          cond: () => this.playerPos.x > 22.5 && this.playerPos.z > -1.5,
          cue: 'quiet_smile_laugh',
          whisper: 'Behind the EEG observation glass, an apparition stands motionless over the restraint bay.',
        },
        {
          zone: 'mental_ward',
          id: 'marbas_mental_ward',
          cond: () => this.playerPos.x > 2.5 && this.playerPos.z < -8.0,
          cue: 'marbas_child_voice',
          whisper: 'Down Seclusion Row 2B, a tiny shadow beckons from the smeared corridor.',
        },
      ];

      for (const spec of sightingSpecs) {
        if (
          this.zoneId === spec.zone &&
          !this.solvedPuzzles.has(`saw_${spec.id}`) &&
          zone.marbasAnchors[spec.id] &&
          spec.cond()
        ) {
          const anchor = zone.marbasAnchors[spec.id];
          anchor.visible = true;
          this.activeMarbasSightingId = spec.id;
          this.marbasSightingTimer = 3.8;
          this.audio.playSpatialCue(spec.cue, anchor.position, 0.85);
          this.manualCutTear = Math.max(this.manualCutTear, 0.14);
          this.showWhisper(spec.whisper, 4.8);
          break;
        }
      }
    }
  }

  private getObjectiveWhisper(): string {
    if (!this.inventoryItems.has('item_crucifix') && !this.directorsPass) {
      return 'Collect the Brass Crucifix inside the 1F Staff Lockers (East Lobby Alcove) and search Reception for the OPD Key.';
    }
    if (this.zoneId === 'basement') {
      if (this.marbasClimaxActive && !this.solvedPuzzles.has('marbas_exorcised')) {
        return 'Confront Marbas at the Bricked-Up Boiler Wall — press [C] with the Brass Crucifix & Alvaro’s 2 Latin Notes!';
      }
      if (!this.solvedPuzzles.has('basement_fuse_box') && this.inventoryItems.has('item_boiler_fuse')) {
        return 'Install the 20A Boiler Circuit Fuse in the Pipe Spine Fuse Box to light the Boiler Plant & Dr. Thorne’s Lab.';
      }
      if (!this.solvedPuzzles.has('elizabeth_wall_inspected')) {
        return 'Inspect the Bricked-Up Boiler Wall (West) and search Dr. Thorne’s Hidden Lab (North-East) for his 1976-Delta Diary & Ledger.';
      }
      if (!this.collectedNotes.has('note_thorne_diary') || !this.collectedNotes.has('note_thorne_ledger')) {
        return 'Search Dr. Thorne’s Hidden Basement Lab (North-East) for his Diary & 1976-Delta Surgical Ledger.';
      }
    }
    if (this.zoneId === 'basement_service') {
      if (!this.collectedNotes.has('note_b1e_manifest') || !this.collectedNotes.has('note_b1e_bulkhead')) {
        return 'Explore the isolated B1-East Supply & Records Vault (north-west) and inspect the 1974 sealed bulkhead, or ride the Freight Lift back to the Forensic Airlock.';
      }
      return 'Sub-Level B1-East records collected — ride the Staff Freight Elevator back to the Forensic Airlock.';
    }
    if (this.zoneId === 'inpatient_wing') {
      if (!this.inventoryItems.has('item_prison_key')) {
        return 'Search Patient Room 7 (Rooms 1–12 Hall) for the Detention Block Key, and inspect Isolation Suite ISO-12 beyond the Private Suites.';
      }
      if (!this.collectedNotes.has('note_inpatient_isolation')) {
        return 'Inspect Isolation Suite ISO-12 (north of Private Suites), Physical Therapy, and the Family Lounge, or return south to Floor 1F.';
      }
    }
    if (this.zoneId === 'second_floor') {
      if (!this.collectedNotes.has('note_204_visitation') || !this.collectedNotes.has('note_alvaro_exorcism_2')) {
        return 'Search Room 204 (Dr. Thorne’s Private Ward) for the Visitation Log & Alvaro’s Exorcism Note II.';
      }
      if (!this.inventoryItems.has('item_2f_director_key')) {
        return 'Explore Psychiatry East, enter the Mental Ward Airlock West, and find the Supt. Suite Key in Dr. Mercer’s Office.';
      }
      if (!this.unlockedDoors.has('swing_2f_director_door')) {
        return 'Return to Central Admin and unlock Supt. Dr. Aris Thorne’s Executive Suite.';
      }
      return 'Explore the West Mental Ward (Seclusion 2B) or ride the elevator down to Floor 1F.';
    }
    if (this.zoneId === 'mental_ward') {
      return 'Investigate the Mental & Maternity Psych Wing (newborn cries & bloody padded walls in Seclusion 2B), or exit west to 2F.';
    }
    if (!this.inventoryItems.has('item_opd_key')) {
      return 'Enter the walled Triage & Admissions Room (north of the Lobby) through its north staff door for the OPD Room Key.';
    }
    if (!this.inventoryItems.has('item_ward1_key')) {
      return 'Unlock the OPD Exam Suite (West Outpatient Concourse) and collect the Ward 01 Key.';
    }
    if (!this.inventoryItems.has('item_nurses_card')) {
      return 'Unlock Ward 01 Male (South-West Wing) to collect the Nurses’ Station Keycard.';
    }
    if (!this.inventoryItems.has('item_ward2_key') || !this.inventoryItems.has('item_restricted_key')) {
      return 'Unlock Nurses’ Station Records (East Outpatient Wing) for Ward 02 & Restricted Wing Keys.';
    }
    if (!this.inventoryItems.has('item_med_card')) {
      return 'Unlock Ward 02 Female (South-East Wing) for the Medicine Storage Keycard & Bay 7 logs.';
    }
    if (!this.inventoryItems.has('item_relay_fuse') || !this.inventoryItems.has('item_autopsy_key') || !this.inventoryItems.has('item_boiler_fuse')) {
      return 'Unlock Medicine Storage Room 01 (North-West Cross-Corridor) for the 30A Relay Fuse, 20A Boiler Fuse & Autopsy Passkey.';
    }
    if (!this.solvedPuzzles.has('service_breaker')) {
      return 'Walk behind Doctor Consultation Rooms to the Rear Foyer Breaker Cabinet, install the 30A Fuse (I UP · II DN · III UP), and pair with the Restricted Wing Key.';
    }
    if (!this.inventoryItems.has('item_prison_key')) {
      return 'Search Patient Room 7 in the NW Inpatient Wing for the Detention Block Key (beyond the NW Access Corridor).';
    }
    if (!this.solvedPuzzles.has('keypad_autopsy')) {
      return 'Check Doctor Room 3 (Neurology) for code 4812, pass through the Restricted Forensic Door, and enter it at the Private OR / Autopsy Keypad.';
    }
    if (!this.inventoryItems.has('item_surgical_records') || !this.inventoryItems.has('item_mortuary_key') || !this.collectedNotes.has('note_alvaro_exorcism_1')) {
      return 'Search Private OR & Room Z for Elizabeth’s Surgical Records, Alvaro’s Exorcism Note I & the Mortuary Key.';
    }
    if (!this.inventoryItems.has('item_cold_key') || !this.solvedPuzzles.has('ash_pit_inspected')) {
      return 'Enter Mortuary 01 (NE): inspect the Sealed Incinerator Ash Pit (1976-Delta) & take the Cold Storage Key.';
    }
    if (!this.inventoryItems.has('item_exit_key')) {
      return 'Enter Cold Storage at the eastern terminus to retrieve the Main Entrance Exit Key.';
    }
    if (!this.isElizabethTruthSolved()) {
      return 'Descend via the East Utility Plant stairwell to the Basement Boiler Wall, confront Marbas [C] with both Latin Notes, and banish him.';
    }
    if (!this.isElenaTruthSolved()) {
      return 'Uncover Elena V. (1976-Delta): Room 204 Visitation Log (2F), Dr. Thorne’s Basement Lab Diary & Ledger, and Mortuary Ash Pit.';
    }
    return 'Both truths exposed! Return to the South Entrance Exit Doors with Elizabeth’s Surgical Records to escape.';
  }

  private getOnboardingTip(): OnboardingTipData | null {
    if (this.onboardingStep === 0) {
      return {
        stepLabel: 'GUIDE 1/3',
        title: 'Blake’s Betamovie Optics',
        detail: 'Walk with WASD, look with Mouse/Touch, toggle Lamp [F], IR Gain [N], 6x Zoom [Z], and Crucifix [C].',
      };
    }
    if (this.onboardingStep === 1) {
      return {
        stepLabel: 'GUIDE 2/3',
        title: 'Father Alvaro’s Diary',
        detail: 'Press [J] anytime to read Alvaro’s opening Diary entries & view the Floor Blueprint.',
      };
    }
    if (this.onboardingStep === 2) {
      return {
        stepLabel: 'GUIDE 3/3',
        title: 'Two Cover-Ups (1976 & 1978)',
        detail: 'Grab the Brass Crucifix in 1F Staff Lockers, uncover Elizabeth Franklin (1978) & Patient 1976-Delta (Elena V.), and escape.',
      };
    }
    return null;
  }

  private emitHud(): void {
    const meta = ZONE_METADATA[this.zoneId];
    const hasOpdKey = this.inventoryItems.has('item_opd_key') || this.directorsPass;
    const hasWard1Key = this.inventoryItems.has('item_ward1_key') || this.directorsPass;
    const hasNursesCard = this.inventoryItems.has('item_nurses_card') || this.directorsPass;
    const hasWard2Key = this.inventoryItems.has('item_ward2_key') || this.directorsPass;
    const hasRestrictedKey = this.inventoryItems.has('item_restricted_key') || this.directorsPass;
    const hasPrisonKey = this.inventoryItems.has('item_prison_key') || this.directorsPass;
    const hasMedCard = this.inventoryItems.has('item_med_card') || this.directorsPass;
    const hasRelayFuse = this.inventoryItems.has('item_relay_fuse') || this.directorsPass;
    const hasBoilerFuse = this.inventoryItems.has('item_boiler_fuse') || this.directorsPass;
    const hasHeavyTorch = this.inventoryItems.has('item_heavy_torch') || this.directorsPass;
    const hasCrucifix = this.inventoryItems.has('item_crucifix') || this.directorsPass;
    const hasSurgicalRecords = this.inventoryItems.has('item_surgical_records') || this.directorsPass;
    const hasAutopsyKey = this.inventoryItems.has('item_autopsy_key') || this.directorsPass;
    const hasMortuaryKey = this.inventoryItems.has('item_mortuary_key') || this.directorsPass;
    const hasColdKey = this.inventoryItems.has('item_cold_key') || this.directorsPass;
    const hasExitKey = this.inventoryItems.has('item_exit_key') || this.directorsPass;
    const servicePowerOn = this.solvedPuzzles.has('service_breaker') || this.directorsPass;
    const boilerPowerOn = this.solvedPuzzles.has('basement_fuse_box') || this.directorsPass;
    const generatorOn = this.generatorOn || this.directorsPass;
    const autopsyUnlocked =
      (servicePowerOn && this.solvedPuzzles.has('keypad_autopsy') && hasAutopsyKey) || this.directorsPass;
    const exorcismNotesCount = EXORCISM_NOTE_IDS.filter((id) => this.collectedNotes.has(id)).length;
    const elizabethWallInspected = this.solvedPuzzles.has('elizabeth_wall_inspected') || this.directorsPass;
    const marbasExorcised = this.solvedPuzzles.has('marbas_exorcised') || this.directorsPass;
    const room204Investigated = this.collectedNotes.has('note_204_visitation') || this.directorsPass;
    const thorneLabInspected =
      (this.collectedNotes.has('note_thorne_diary') && this.collectedNotes.has('note_thorne_ledger')) ||
      this.directorsPass;
    const ashPitInspected = this.solvedPuzzles.has('ash_pit_inspected') || this.directorsPass;
    const elizabethTruthSolved = this.isElizabethTruthSolved();
    const elenaTruthSolved = this.isElenaTruthSolved();

    this.callbacks.onHudUpdate({
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      pointerLocked: this.pointerLocked,
      zone: this.zoneId,
      zoneTitle: meta.title,
      areaLabel: this.resolveAreaLabel(this.playerPos.x, this.playerPos.z),
      battery: Math.round(this.battery),
      spareCells: this.spareCells,
      flashlightOn: this.flashlightOn,
      hasHeavyTorch,
      heavyTorchOn: this.heavyTorchOn,
      nightVisionOn: this.nightVisionOn,
      lowLightWarning: !this.isPlayerInLitRoom() && !this.flashlightOn && !this.heavyTorchOn,
      directorsPass: this.directorsPass,
      rawVisuals: this.settings.rawVisuals,
      zoomLevel: this.zoomLevel,
      stamina: Math.round(this.stamina),
      elapsedTapeSeconds: Math.floor(this.elapsedTapeSeconds),
      targetPrompt: this.hoveredInteractable ? this.hoveredInteractable.label : null,
      targetSubPrompt: this.hoveredInteractable?.subLabel ?? null,
      objectiveWhisper: this.getObjectiveWhisper(),
      whisperText: this.activeWhisper,
      collectedNotesCount: this.collectedNotes.size,
      cutBanner: this.cutBanner,
      prologueActive: this.prologueActive,
      prologueCaption: this.prologueCaption,
      chapterCard: this.chapterCard,
      onboardingTip: this.getOnboardingTip(),
      isReloadingBattery: this.batteryReloading,
      batteryReloadProgress: this.batteryReloading
        ? THREE.MathUtils.clamp(this.batteryReloadTimer / this.batteryReloadDuration, 0, 1)
        : 0,
      difficulty: this.settings.difficulty,
      generatorOn,
      hasOpdKey,
      hasWard1Key,
      hasNursesCard,
      hasWard2Key,
      hasRestrictedKey,
      hasPrisonKey,
      hasMedCard,
      hasRelayFuse,
      hasBoilerFuse,
      hasAutopsyKey,
      hasMortuaryKey,
      hasColdKey,
      hasExitKey,
      hasCrucifix,
      crucifixRaised: this.crucifixRaisedTimer > 0,
      hasSurgicalRecords,
      exorcismNotesCount,
      boilerPowerOn,
      elizabethWallInspected,
      marbasClimaxActive: this.marbasClimaxActive,
      marbasExorcised,
      room204Investigated,
      thorneLabInspected,
      ashPitInspected,
      elizabethTruthSolved,
      elenaTruthSolved,
      servicePowerOn,
      autopsyUnlocked,
    });
  }

  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      this.elapsed += dt;

      if (!this.isPlaying) {
        // Title Screen architectural preview inside Entrance looking toward Reception
        const previewAngle = Math.sin(this.elapsed * 0.16) * 0.32;
        this.camera.position.set(1.8 + Math.sin(this.elapsed * 0.12) * 1.2, 1.85, 10.6);
        this.camera.rotation.set(-0.04, previewAngle, 0);
        this.camcorderSpot.position.copy(this.camera.position);
        this.camcorderSpillSpot.position.copy(this.camera.position);
        this.camera.getWorldDirection(_forwardVec);
        this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 6.0);
        this.camcorderSpot.intensity = 6.5;
        this.camcorderSpillSpot.intensity = 2.0;
        this.camcorderFillLight.position.copy(this.camera.position);
        this.camcorderFillLight.intensity = 1.0;
        this.updateWorldAnimations(dt);
      } else if (!this.isPaused) {
        if (this.prologueActive) {
          this.prologueTimer += dt;
          const p = THREE.MathUtils.clamp(this.prologueTimer / 3.2, 0, 1);
          this.camera.position.set(2.8, 1.65, 10.8);
          this.camera.rotation.set(THREE.MathUtils.lerp(-0.18, 0, p), 0, 0);
          this.camcorderSpot.position.copy(this.camera.position);
          this.camcorderSpillSpot.position.copy(this.camera.position);
          this.camera.getWorldDirection(_forwardVec);
          this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 6);
          this.camcorderFillLight.position.copy(this.camera.position).addScaledVector(_forwardVec, 0.4);
          this.camcorderSpot.intensity = 7.8;
          this.camcorderSpillSpot.intensity = 2.4;
          this.camcorderFillLight.intensity = 1.05;
          this.heavyTorchSpot.intensity = 0;
          this.heavyTorchSpill.intensity = 0;
          if (this.prologueTimer >= 3.2) {
            this.skipPrologue(false);
          }
        } else {
          this.elapsedTapeSeconds += dt;
          if (this.elevatorRide) {
            const ride = this.elevatorRide;
            ride.timer += dt;
            if (!ride.humPlayed && ride.timer >= 0.25) {
              ride.humPlayed = true;
              this.audio.playUiSound('elevator_hum');
            }
            if (!this.isRawVisualsActive() && ride.timer >= 0.22 && ride.timer < 1.78) {
              const env = Math.sin(
                THREE.MathUtils.clamp((ride.timer - 0.22) / 1.56, 0, 1) * Math.PI
              );
              ride.shakeY = Math.sin(ride.timer * 32) * 0.015 * env;
              ride.shakeRoll = Math.cos(ride.timer * 21) * 0.005 * env;
            } else {
              ride.shakeY = 0;
              ride.shakeRoll = 0;
            }
            if (!ride.switched && ride.timer >= 1.35) {
              ride.switched = true;
              this.loadZone(ride.targetZone, false);
              this.playerPos.set(ride.destPos[0], ride.destPos[1], ride.destPos[2]);
              this.yaw = ride.destYaw;
              this.pitch = 0;
              this.camera.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
              this.camera.rotation.set(this.pitch, this.yaw, this.rollBank);
              this.manualCutTear = 0.26;
              this.audio.playUiSound('elevator_chime');
              const destDoor = this.currentZone?.slidingDoors.find((d) => d.id === ride.destDoorId);
              if (destDoor) {
                destDoor.isOpen = false;
                destDoor.currentSlide = 0;
                destDoor.targetSlide = 0;
                destDoor.collider.active = true;
              }
              if (ride.triggerChapter) {
                this.triggerChapterCard(ride.targetZone);
              }
              this.cutBanner = ride.bannerText;
              this.cutBannerTimer = 2.0;
              this.saveCheckpoint();
              this.emitHud();
            }
            if (ride.switched && !ride.doorOpened && ride.timer >= 1.62) {
              ride.doorOpened = true;
              const destDoor = this.currentZone?.slidingDoors.find((d) => d.id === ride.destDoorId);
              if (destDoor) {
                destDoor.isOpen = true;
                destDoor.targetSlide = destDoor.slideDist;
                destDoor.collider.active = false;
                destDoor.interactable.subLabel =
                  ride.destDoorId.includes('service_elevator')
                    ? 'Close Freight Gates'
                    : 'Close Elevator Doors';
              }
              this.audio.playUiSound('elevator_gate');
            }
            if (ride.timer >= ride.duration) {
              const whisper = ride.arrivalWhisper;
              this.elevatorRide = null;
              this.showWhisper(whisper);
            }
            this.updateBatteryAndOptics(dt);
            this.updateWorldAnimations(dt);
            this.updateAudioBeds();
          } else if (this.zoneTransition) {
            const tr = this.zoneTransition;
            tr.timer += dt;
            if (tr.phase === 'out' && tr.timer >= tr.durationOut) {
              this.loadZone(tr.targetZone, !tr.targetPos);
              if (tr.targetPos) {
                this.playerPos.copy(tr.targetPos);
                this.yaw = tr.targetYaw ?? 0;
                this.pitch = 0;
              }
              this.camera.position.copy(this.playerPos);
              this.camera.rotation.set(this.pitch, this.yaw, this.rollBank);
              if (tr.cutBannerText) {
                this.cutBanner = tr.cutBannerText;
                this.cutBannerTimer = 2.0;
              }
              if (tr.triggerChapter) {
                this.triggerChapterCard(tr.targetZone);
              }
              if (tr.whisperText) {
                this.showWhisper(tr.whisperText);
              }
              this.manualCutTear = 0.2;
              this.saveCheckpoint();
              this.emitHud();
              tr.phase = 'in';
              tr.timer = 0;
            } else if (tr.phase === 'in' && tr.timer >= tr.durationIn) {
              this.zoneTransition = null;
              this.emitHud();
            }
            this.updateBatteryAndOptics(dt);
            this.updateWorldAnimations(dt);
            this.updateAudioBeds();
          } else {
            this.updatePlayer(dt);
            this.updateBatteryAndOptics(dt);
            this.updateWorldAnimations(dt);
            this.updateEnvironmentalHorror(dt);
            this.updateAudioBeds();

            this.raycastAccum += dt;
            if (this.raycastAccum >= 0.06) {
              this.raycastAccum = 0;
              this.updateInteractionRaycast();
            }
          }

          if (this.activeWhisperTimer > 0) {
            this.activeWhisperTimer -= dt;
            if (this.activeWhisperTimer <= 0) {
              this.activeWhisper = null;
              this.emitHud();
            }
          }
          if (this.cutBannerTimer > 0) {
            this.cutBannerTimer -= dt;
            if (this.cutBannerTimer <= 0) {
              this.cutBanner = null;
              this.emitHud();
            }
          }
          if (this.chapterCardTimer > 0) {
            this.chapterCardTimer -= dt;
            if (this.chapterCardTimer <= 0) {
              this.chapterCard = null;
              this.emitHud();
            }
          }
          if (this.onboardingStep >= 0) {
            this.onboardingStepTimer -= dt;
            if (this.onboardingStepTimer <= 0) {
              this.nextOnboardingTip();
            }
          }

          this.autosaveAccum += dt;
          if (this.autosaveAccum >= 8.0) {
            this.autosaveAccum = 0;
            this.saveCheckpoint();
          }
        }
      }

      // Sony Betamovie Analog Shader Uniforms
      this.manualCutTear = Math.max(0, this.manualCutTear - dt * 0.45);
      const raw = this.isRawVisualsActive();
      let blackout = 0;
      if (this.zoneTransition) {
        const maxBlackout = raw ? 0.25 : this.settings.reducedFlash ? 0.55 : 1.0;
        if (this.zoneTransition.phase === 'out') {
          blackout =
            THREE.MathUtils.clamp(this.zoneTransition.timer / this.zoneTransition.durationOut, 0, 1) *
            maxBlackout;
        } else {
          blackout =
            (1 -
              THREE.MathUtils.clamp(
                this.zoneTransition.timer / this.zoneTransition.durationIn,
                0,
                1
              )) *
            maxBlackout;
        }
      }
      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uNightVision.value = this.nightVisionOn ? 1 : 0;
      this.vhsPipeline.uniforms.uZoom.value = this.zoomLevel;
      this.vhsPipeline.uniforms.uTrackingTear.value = raw ? 0 : 0.025 + this.manualCutTear;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = blackout;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;

      if (raw) {
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, this.camera);
      } else {
        this.vhsPipeline.render(this.renderer, this.scene, this.camera);
      }

      this.hudEmitAccum += dt;
      if (this.isPlaying && this.hudEmitAccum >= 0.16) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.exitPointerLock();
    if (this.currentZone) {
      this.currentZone.dispose();
    }
    if (this.envMapTex) {
      this.envMapTex.dispose();
    }
    this.textures.dispose();
    this.vhsPipeline.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
