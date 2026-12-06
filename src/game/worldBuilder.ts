import * as THREE from 'three';
import {
  createAgedElevatorCapacityPlaqueTexture,
  createAnatomicalChartTexture,
  createBloodHandSmudgeTexture,
  createBloodStainTexture,
  createBrickedWallTexture,
  createChalkboardTexture,
  createCorkboardTexture,
  createCrtMonitorTexture,
  createDiagnosticChartTexture,
  createDoctorDiplomaTexture,
  createEcgMonitorTexture,
  createEegTraceTexture,
  createFloor2DirectoryTexture,
  createHospitalDirectoryTexture,
  createNoticeFlyerTexture,
  createRoomPlaqueTexture,
  createRorschachChartTexture,
  createSignPlateTexture,
  createSnellenChartTexture,
  createSwitchgearPanelTexture,
  createVintageElevatorDialTexture,
  createVintagePosterTexture,
  createWarningSignTexture,
  createWovenRugTexture,
  createXrayLightboxTexture,
  loadCustomPaintingTexture,
  ProceduralTextureSet,
} from './textures';
import { FloorSurface, InteractableKind, ZoneId } from './types';

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
  active: boolean;
  isWall?: boolean;
  isDoor?: boolean;
}

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  subLabel?: string;
  targetId?: string;
  mesh: THREE.Object3D;
  hitBox: THREE.Mesh;
  collected?: boolean;
}

export interface SwingingDoor {
  id: string;
  pivot: THREE.Group;
  baseRotY: number;
  secondPivot?: THREE.Group;
  secondBaseRotY?: number;
  swingDir?: 1 | -1;
  leafWidth: number;
  leafHalfThickness: number;
  baseY: number;
  height: number;
  isDouble?: boolean;
  axis?: 'x' | 'z';
  currentAngle: number;
  targetAngle: number;
  isOpen: boolean;
  locked: boolean;
  requiredItem?: string;
  collider: AabbCollider;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface RoomLightBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FlickerLight {
  light: THREE.SpotLight | THREE.PointLight;
  bulbMesh?: THREE.Mesh;
  bulbMat?: THREE.MeshBasicMaterial;
  floorPoolMesh?: THREE.Mesh;
  floorPoolMat?: THREE.MeshBasicMaterial;
  floorPoolBaseOpacity?: number;
  baseIntensity: number;
  emergencyIntensity?: number;
  speed: number;
  phase: number;
  active: boolean;
  circuitId?: string;
  steady?: boolean;
  permanentlyDead?: boolean;
  unstableFlicker?: boolean;
  strobePulse?: boolean;
  flickerMode?: 'fluorescent' | 'incandescent' | 'strobe' | 'steady';
  ballastHealth?: number;
  sputterTimer?: number;
  nextSputterCooldown?: number;
  restrikeTimer?: number;
  cutoutTimer?: number;
  nextCutoutCooldown?: number;
  buzzCooldown?: number;
  requiresGenerator?: boolean;
  litColorHex?: number;
  roomBounds?: RoomLightBounds[];
  isExterior?: boolean;
}

export interface LightSwitch {
  id: string;
  circuitId: string;
  leverPivot: THREE.Group;
  indicatorMat: THREE.MeshBasicMaterial;
  isOn: boolean;
  requiresBreakerId?: string;
  requiresGenerator?: boolean;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface SlidingDoor {
  id: string;
  axis: 'x' | 'z';
  leftLeaf: THREE.Object3D;
  rightLeaf?: THREE.Object3D;
  leftClosedCoord: number;
  rightClosedCoord?: number;
  slideDist: number;
  currentSlide: number;
  targetSlide: number;
  isOpen: boolean;
  collider: AabbCollider;
  interactable: WorldInteractable;
}

export interface BuiltZone {
  zoneId: ZoneId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  defaultSurface: FloorSurface;
  surfaceZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; surface: FloorSurface }>;
  colliders: AabbCollider[];
  interactables: WorldInteractable[];
  swingingDoors: SwingingDoor[];
  slidingDoors: SlidingDoor[];
  flickerLights: FlickerLight[];
  lightSwitches: LightSwitch[];
  displaceableProps: THREE.Object3D[];
  marbasAnchors: Record<string, THREE.Object3D>;
  tableauAnchors: Record<string, THREE.Object3D>;
  babyReflectionMeshes: THREE.Mesh[];
  particles?: THREE.Points;
  particleDriftY?: number;
  fogDensity: number;
  ambientIntensity: number;
  dispose: () => void;
}

export interface ZoneRuntimeState {
  collectedNotes: Set<string>;
  inventoryItems: Set<string>;
  unlockedDoors: Set<string>;
  solvedPuzzles: Set<string>;
  activeLightSwitches?: Set<string>;
  generatorOn?: boolean;
  directorsPass?: boolean;
}

export function buildZoneWorld(
  zoneId: ZoneId,
  textures: ProceduralTextureSet,
  state: ZoneRuntimeState,
  isSoftwareGl: boolean
): BuiltZone {
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const interactables: WorldInteractable[] = [];
  const swingingDoors: SwingingDoor[] = [];
  const slidingDoors: SlidingDoor[] = [];
  const flickerLights: FlickerLight[] = [];
  const lightSwitches: LightSwitch[] = [];
  const displaceableProps: THREE.Object3D[] = [];
  const marbasAnchors: Record<string, THREE.Object3D> = {};
  const tableauAnchors: Record<string, THREE.Object3D> = {};
  const babyReflectionMeshes: THREE.Mesh[] = [];
  const surfaceZones: BuiltZone['surfaceZones'] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  let zoneDisposed = false;
  const isTopFloor = zoneId === 'second_floor' || zoneId === 'mental_ward';

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared 1950s–1984 Wretchwood State Hospital PBR materials
  const matPlaster = track(
    new THREE.MeshStandardMaterial({ map: textures.plasterWall, roughness: 0.88, metalness: 0.02 })
  );
  const matSageWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.sageWainscotWall,
      bumpMap: textures.sageWallBump,
      bumpScale: 0.016,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const matInpatientWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.inpatientIvoryWall,
      bumpMap: textures.inpatientIvoryBump,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  const matForensicTileWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.forensicLabTile,
      bumpMap: textures.forensicLabTileBump,
      bumpScale: 0.024,
      roughnessMap: textures.forensicLabTileRoughness,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const matTealPeelWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.tealPeelWall,
      bumpMap: textures.sageWallBump,
      bumpScale: 0.022,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const matPaddedWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.paddedCellWall,
      roughness: 0.9,
      metalness: 0.01,
    })
  );
  const matTileWall = track(
    new THREE.MeshStandardMaterial({ map: textures.hydroTile, roughness: 0.62, metalness: 0.02 })
  );
  const matTileFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.hydroTile,
      roughnessMap: textures.tileRoughness,
      bumpMap: textures.concreteBump,
      bumpScale: 0.008,
      roughness: 0.56,
      metalness: 0.04,
    })
  );
  const matLinoleum = track(
    new THREE.MeshStandardMaterial({
      map: textures.linoleumFloor,
      roughnessMap: textures.linoleumRoughness,
      roughness: 0.62,
      metalness: 0.03,
    })
  );
  const matFloor2Linoleum = track(
    new THREE.MeshStandardMaterial({
      map: textures.linoleumFloor,
      roughnessMap: textures.linoleumRoughness,
      color: 0xd2dcd5,
      roughness: 0.64,
      metalness: 0.03,
    })
  );
  const matTerrazzo = track(
    new THREE.MeshStandardMaterial({
      map: textures.terrazzoFloor,
      roughness: 0.58,
      roughnessMap: textures.terrazzoRoughness,
      bumpMap: textures.terrazzoBump,
      bumpScale: 0.012,
      metalness: 0.04,
    })
  );
  const matFloor2Terrazzo = track(
    new THREE.MeshStandardMaterial({
      map: textures.terrazzoFloor,
      color: 0xc8d2cb,
      roughness: 0.6,
      roughnessMap: textures.terrazzoRoughness,
      bumpMap: textures.terrazzoBump,
      bumpScale: 0.014,
      metalness: 0.04,
    })
  );
  const matConcrete = track(
    new THREE.MeshStandardMaterial({
      map: textures.concreteFloor,
      roughnessMap: textures.concreteRoughness,
      bumpMap: textures.concreteBump,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.03,
    })
  );
  const matPrisonWall = track(
    new THREE.MeshStandardMaterial({
      map: textures.prisonCinderblockWall,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const matPrisonFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.prisonJointedConcreteFloor,
      roughnessMap: textures.concreteRoughness,
      bumpMap: textures.concreteBump,
      bumpScale: 0.014,
      roughness: 0.76,
      metalness: 0.03,
    })
  );
  const matExteriorStone = track(
    new THREE.MeshStandardMaterial({
      map: textures.ashlarStone,
      bumpMap: textures.stoneMasonryBump,
      bumpScale: 0.032,
      roughness: 0.9,
      metalness: 0.03,
    })
  );
  const matExteriorBrick = track(
    new THREE.MeshStandardMaterial({
      map: textures.agedBrick,
      bumpMap: textures.brickMasonryBump,
      bumpScale: 0.024,
      roughness: 0.92,
      metalness: 0.03,
    })
  );
  const matRoofSlate = track(
    new THREE.MeshStandardMaterial({ map: textures.slateRoof, roughness: 0.86, metalness: 0.05 })
  );
  const matGravel = track(
    new THREE.MeshStandardMaterial({ map: textures.gravelGround, roughness: 0.96, metalness: 0.01 })
  );
  const matBark = track(
    new THREE.MeshStandardMaterial({ map: textures.treeBark, roughness: 0.92, metalness: 0.02 })
  );
  const matPineBough = track(
    new THREE.MeshStandardMaterial({
      map: textures.pineNeedles,
      color: 0x9aa89b,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.01,
    })
  );
  const matFireRed = track(
    new THREE.MeshStandardMaterial({ color: 0x8b1e1e, roughness: 0.38, metalness: 0.34 })
  );
  const matHazardYellow = track(
    new THREE.MeshStandardMaterial({ color: 0xb9831c, roughness: 0.62, metalness: 0.14 })
  );
  const matPipeRed = track(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.52, metalness: 0.32 })
  );
  const matPipeBlue = track(
    new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.52, metalness: 0.32 })
  );
  const matPipeCopper = track(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.44, metalness: 0.54 })
  );
  const matBrickFurnace = track(
    new THREE.MeshStandardMaterial({ color: 0x4b241d, roughness: 0.9, metalness: 0.04 })
  );
  const matMetal = track(
    new THREE.MeshStandardMaterial({ map: textures.rustedMetal, roughness: 0.48, metalness: 0.42 })
  );
  const matStainless = track(
    new THREE.MeshStandardMaterial({ color: 0xbcc4ca, roughness: 0.28, metalness: 0.82 })
  );
  const matDarkMetal = track(
    new THREE.MeshStandardMaterial({ color: 0x2c3338, roughness: 0.54, metalness: 0.38 })
  );
  const matTorchAlloy = track(
    new THREE.MeshStandardMaterial({ color: 0x6f7982, roughness: 0.34, metalness: 0.78 })
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({ color: 0xb98d44, roughness: 0.38, metalness: 0.68 })
  );
  const matVintageBronze = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4429, roughness: 0.42, metalness: 0.56 })
  );
  const matWood = track(
    new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.76, metalness: 0.04 })
  );
  const matMahogany = track(
    new THREE.MeshStandardMaterial({ map: textures.mahoganyWood, roughness: 0.36, metalness: 0.08 })
  );
  const matCreamPanel = track(
    new THREE.MeshStandardMaterial({ color: 0xdcd4bf, roughness: 0.72, metalness: 0.03 })
  );
  const matAgedLiftLaminate = track(
    new THREE.MeshStandardMaterial({ map: textures.agedLiftLaminate, roughness: 0.78, metalness: 0.04 })
  );
  const matRibbedLiftFloor = track(
    new THREE.MeshStandardMaterial({ map: textures.ribbedLiftFloor, roughness: 0.88, metalness: 0.02 })
  );
  const matLiftPaintedSteel = track(
    new THREE.MeshStandardMaterial({
      map: textures.rustedMetal,
      color: 0x626b64,
      roughness: 0.68,
      metalness: 0.34,
    })
  );
  const matLiftRubberBumper = track(
    new THREE.MeshStandardMaterial({ color: 0x1a1b1b, roughness: 0.92, metalness: 0.04 })
  );
  const matYellowedDiffuser = track(
    new THREE.MeshStandardMaterial({ color: 0x9b8f6d, roughness: 0.76, metalness: 0.02 })
  );
  const matTarnishedSteelPlate = track(
    new THREE.MeshStandardMaterial({ color: 0x5c605c, roughness: 0.56, metalness: 0.52 })
  );
  const matCurtain = track(
    new THREE.MeshStandardMaterial({
      map: textures.curtainFabric,
      roughness: 0.9,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })
  );
  const matDoorSage = track(
    new THREE.MeshStandardMaterial({ color: 0x5c635b, roughness: 0.78, metalness: 0.03 })
  );
  const matCeilingAcoustic = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingAcousticTile,
      color: 0xbab4a4,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const matCeilingConcrete = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingConcreteSlab,
      roughness: 0.95,
      metalness: 0.03,
    })
  );
  const matCeilingLobby = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingLobbyCoffered,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const matCeilingIvory = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingIvoryPlaster,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const matCeilingSanitary = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingSanitaryTile,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  const matCeilingForensic = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingForensicSteel,
      roughness: 0.56,
      metalness: 0.28,
    })
  );
  const matCeilingTeal = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingTealPlaster,
      roughness: 0.93,
      metalness: 0.02,
    })
  );
  const matCeilingWard = track(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingWardPlaster,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const matDoorGlass = track(
    new THREE.MeshStandardMaterial({
      color: 0x101c22,
      roughness: 0.18,
      metalness: 0.38,
      transparent: true,
      opacity: 0.62,
    })
  );
  const matServiceGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x90b6c2,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  const matNightBackdrop = track(
    new THREE.MeshStandardMaterial({
      color: 0x04070a,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const matFrostedWindow = track(
    new THREE.MeshStandardMaterial({
      color: 0x262d30,
      roughness: 0.65,
      metalness: 0.08,
    })
  );
  const matPaper = track(
    new THREE.MeshStandardMaterial({ map: textures.paperSheet, roughness: 0.88, metalness: 0.0 })
  );
  const matTapeLabel = track(
    new THREE.MeshStandardMaterial({ color: 0xcac3b2, roughness: 0.74, metalness: 0.04 })
  );
  const matTrim = track(
    new THREE.MeshStandardMaterial({ color: 0x453e34, roughness: 0.74, metalness: 0.06 })
  );
  const matAmber = track(
    new THREE.MeshStandardMaterial({ color: 0x7d5a26, roughness: 0.58, metalness: 0.12 })
  );
  const matTeal = track(
    new THREE.MeshStandardMaterial({ color: 0x244947, roughness: 0.72, metalness: 0.08 })
  );
  const matCobalt = track(
    new THREE.MeshStandardMaterial({ color: 0x243b55, roughness: 0.72, metalness: 0.08 })
  );
  const matFrostSteel = track(
    new THREE.MeshStandardMaterial({ color: 0x8097a5, roughness: 0.34, metalness: 0.72 })
  );
  const matBloodStainTex = track(createBloodStainTexture('blood'));
  const matRustStainTex = track(createBloodStainTexture('rust'));
  const matBloodDecal = track(
    new THREE.MeshStandardMaterial({
      map: matBloodStainTex,
      transparent: true,
      opacity: 0.88,
      roughness: 0.68,
      metalness: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const matRustDecal = track(
    new THREE.MeshStandardMaterial({
      map: matRustStainTex,
      transparent: true,
      opacity: 0.78,
      roughness: 0.82,
      metalness: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  // World-metric UV tile span (in meters per repeat)
  const worldUvScale = new Map<THREE.Material, [number, number]>([
    [matPlaster, [3.4, 3.6]],
    [matSageWall, [3.6, 3.6]],
    [matInpatientWall, [3.6, 3.6]],
    [matForensicTileWall, [3.6, 3.6]],
    [matTealPeelWall, [3.6, 3.6]],
    [matPaddedWall, [2.4, 2.4]],
    [matTileWall, [2.2, 2.2]],
    [matTileFloor, [2.2, 2.2]],
    [matLinoleum, [2.4, 2.4]],
    [matFloor2Linoleum, [2.4, 2.4]],
    [matTerrazzo, [2.6, 2.6]],
    [matFloor2Terrazzo, [2.6, 2.6]],
    [matConcrete, [2.8, 2.8]],
    [matPrisonWall, [2.6, 2.6]],
    [matPrisonFloor, [2.8, 2.8]],
    [matWood, [2.2, 2.2]],
    [matMahogany, [2.0, 2.0]],
    [matMetal, [2.2, 2.2]],
    [matCeilingAcoustic, [2.4, 2.4]],
    [matCeilingConcrete, [2.8, 2.8]],
    [matCeilingLobby, [3.2, 3.2]],
    [matCeilingIvory, [3.0, 3.0]],
    [matCeilingSanitary, [2.0, 2.0]],
    [matCeilingForensic, [2.4, 2.4]],
    [matCeilingTeal, [2.8, 2.8]],
    [matCeilingWard, [2.8, 2.8]],
    [matExteriorStone, [3.6, 3.6]],
    [matExteriorBrick, [2.8, 2.8]],
    [matRoofSlate, [4.0, 4.0]],
    [matGravel, [4.5, 4.5]],
  ]);

  const getTexRepeat = (mat: THREE.Material): [number, number] => {
    const std = mat as THREE.MeshStandardMaterial;
    const map = std.map;
    return [map?.repeat?.x || 1, map?.repeat?.y || 1];
  };

  const applyPlaneWorldUvs = (
    geo: THREE.PlaneGeometry,
    w: number,
    h: number,
    mat: THREE.Material
  ) => {
    const span = worldUvScale.get(mat);
    if (!span) return;
    const [rx, ry] = getTexRepeat(mat);
    const sx = w / (span[0] * rx);
    const sy = h / (span[1] * ry);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
    }
    uv.needsUpdate = true;
  };

  const applyBoxWorldUvs = (
    geo: THREE.BoxGeometry,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    baseY = 0
  ) => {
    const span = worldUvScale.get(mat);
    if (!span) return;
    const [rx, ry] = getTexRepeat(mat);
    const vBase = baseY / (span[1] * ry);
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      let faceW = w;
      let faceH = h;
      if (nx > 0.5) {
        faceW = d;
        faceH = h;
      } else if (ny > 0.5) {
        faceW = w;
        faceH = d;
      }
      const vCoord =
        ny > 0.5 ? uv.getY(i) * (faceH / (span[1] * ry)) : vBase + uv.getY(i) * (faceH / (span[1] * ry));
      uv.setXY(i, uv.getX(i) * (faceW / (span[0] * rx)), vCoord);
    }
    uv.needsUpdate = true;
  };

  const registerInteractable = (
    id: string,
    kind: InteractableKind,
    label: string,
    mesh: THREE.Object3D,
    hitPos: THREE.Vector3,
    hitSize: [number, number, number],
    subLabel?: string,
    targetId?: string
  ): WorldInteractable => {
    const hitGeo = track(new THREE.BoxGeometry(...hitSize));
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.copy(hitPos);
    hitBox.layers.enable(1);
    root.add(hitBox);

    const item: WorldInteractable = {
      id,
      kind,
      label,
      subLabel,
      targetId,
      mesh,
      hitBox,
      collected: false,
    };
    hitBox.userData.interactable = item;
    interactables.push(item);
    return item;
  };

  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = 3.6,
    mat: THREE.Material = matSageWall,
    addCollider = true,
    colliderId?: string,
    baseY = 0
  ): THREE.Mesh => {
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const isEW = dx >= dz;
    const meshW = Math.max(isEW ? 0.18 : 0.176, dx);
    const meshD = Math.max(isEW ? 0.184 : 0.18, dz);
    const meshH = isEW ? height + 0.002 : height - 0.002;
    const colW = Math.max(0.18, dx);
    const colD = Math.max(0.18, dz);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const geo = track(new THREE.BoxGeometry(meshW, meshH, meshD));
    applyBoxWorldUvs(geo, meshW, meshH, meshD, mat, baseY);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, baseY + meshH / 2, cz);
    mesh.receiveShadow = !isSoftwareGl;
    mesh.castShadow = !isSoftwareGl;
    root.add(mesh);
    if (addCollider) {
      colliders.push({
        minX: cx - colW / 2,
        maxX: cx + colW / 2,
        minZ: cz - colD / 2,
        maxZ: cz + colD / 2,
        id: colliderId,
        active: true,
        isWall: height >= 2.2,
      });
    }
    return mesh;
  };

  const addDoorLintel = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    doorTop = 2.62,
    ceilY = 3.6,
    mat: THREE.Material = matSageWall
  ) => {
    const h = Math.max(0.2, ceilY - doorTop - 0.004);
    const w = Math.max(0.18, Math.abs(x2 - x1));
    const d = Math.max(0.18, Math.abs(z2 - z1));
    const geo = track(new THREE.BoxGeometry(w, h, d));
    applyBoxWorldUvs(geo, w, h, d, mat, doorTop);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x1 + x2) / 2, doorTop + h / 2, (z1 + z2) / 2);
    root.add(mesh);
  };

  const addOpenDoorway = (
    axis: 'x' | 'z',
    cx: number,
    cz: number,
    width: number,
    mat: THREE.Material = matSageWall
  ) => {
    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, 2.62, 3.6, mat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, 2.62, 3.6, mat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }
  };

  const addFloorCeiling = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    floorMat: THREE.Material,
    hasCeiling = true,
    ceilingY = 3.6,
    floorY = 0,
    ceilingMatOverride?: THREE.Material
  ) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    const floorGeo = track(new THREE.PlaneGeometry(w, d));
    applyPlaneWorldUvs(floorGeo, w, d, floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, floorY, cz);
    floor.receiveShadow = !isSoftwareGl;
    root.add(floor);

    if (hasCeiling) {
      const cMat = ceilingMatOverride ?? matCeilingAcoustic;
      const ceilGeo = track(new THREE.PlaneGeometry(w, d));
      applyPlaneWorldUvs(ceilGeo, w, d, cMat);
      const ceil = new THREE.Mesh(ceilGeo, cMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set(cx, ceilingY, cz);
      root.add(ceil);
    }
  };

  const createClippedFloorPoolMesh = (
    cx: number,
    cz: number,
    idealHalfX: number,
    idealHalfZ: number,
    rotY: number,
    mapTex: THREE.Texture,
    litColorHex: number,
    initOpacity: number,
    roomBounds?: RoomLightBounds[],
    anchorX = cx,
    anchorZ = cz
  ): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } | undefined => {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const absCos = Math.abs(cosR);
    const absSin = Math.abs(sinR);
    const aabbHalfX = idealHalfX * absCos + idealHalfZ * absSin;
    const aabbHalfZ = idealHalfX * absSin + idealHalfZ * absCos;

    let clipMinX = cx - aabbHalfX;
    let clipMaxX = cx + aabbHalfX;
    let clipMinZ = cz - aabbHalfZ;
    let clipMaxZ = cz + aabbHalfZ;

    if (roomBounds && roomBounds.length > 0) {
      const rb =
        roomBounds.find(
          (b) => anchorX >= b.minX && anchorX <= b.maxX && anchorZ >= b.minZ && anchorZ <= b.maxZ
        ) ??
        roomBounds.find(
          (b) => cx >= b.minX && cx <= b.maxX && cz >= b.minZ && cz <= b.maxZ
        ) ??
        roomBounds[0];
      const pad = 0.095;
      const rMinX = rb.minX + pad;
      const rMaxX = rb.maxX - pad;
      const rMinZ = rb.minZ + pad;
      const rMaxZ = rb.maxZ - pad;
      if (rMaxX > rMinX && rMaxZ > rMinZ) {
        clipMinX = Math.max(clipMinX, rMinX);
        clipMaxX = Math.min(clipMaxX, rMaxX);
        clipMinZ = Math.max(clipMinZ, rMinZ);
        clipMaxZ = Math.min(clipMaxZ, rMaxZ);
      }
    }

    const clipW = clipMaxX - clipMinX;
    const clipD = clipMaxZ - clipMinZ;
    if (clipW <= 0.12 || clipD <= 0.12) return undefined;

    const clipCx = (clipMinX + clipMaxX) / 2;
    const clipCz = (clipMinZ + clipMaxZ) / 2;
    const geo = track(new THREE.PlaneGeometry(clipW, clipD));
    const posAttr = geo.attributes.position;
    const uvAttr = geo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      const wx = clipCx + posAttr.getX(i);
      const wz = clipCz - posAttr.getY(i);
      const dx = wx - cx;
      const dz = wz - cz;
      const localX = dx * cosR - dz * sinR;
      const localZ = dx * sinR + dz * cosR;
      uvAttr.setXY(i, 0.5 + localX / (2 * idealHalfX), 0.5 - localZ / (2 * idealHalfZ));
    }
    uvAttr.needsUpdate = true;

    const mat = track(
      new THREE.MeshBasicMaterial({
        map: mapTex,
        color: litColorHex,
        transparent: true,
        opacity: initOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(clipCx, 0.008, clipCz);
    mesh.visible = initOpacity > 0.004;
    root.add(mesh);
    return { mesh, mat };
  };

  const placedCeilingFixtures: Array<{
    x: number;
    z: number;
    halfX: number;
    halfZ: number;
    roomBounds?: RoomLightBounds[];
  }> = [];
  const placedCeilingVents: Array<{ group: THREE.Group; halfSize: number }> = [];

  const addFlickerLight = (
    x: number,
    y: number,
    z: number,
    intensity: number,
    distance: number,
    speed = 1.6,
    withFixture = true,
    options?: {
      circuitId?: string;
      initialOn?: boolean;
      color?: number;
      steady?: boolean;
      decay?: number;
      roomBounds?: RoomLightBounds[];
      hangingCordLen?: number;
      circularSurgicalHood?: boolean;
      schoolhouseGlobe?: boolean;
      permanentlyDead?: boolean;
      unstableFlicker?: boolean;
      strobePulse?: boolean;
      requiresGenerator?: boolean;
      emergencyIntensity?: number;
      noEmergency?: boolean;
      unclampedBase?: boolean;
      forceSpot?: boolean;
      angle?: number;
      penumbra?: number;
      noFloorPool?: boolean;
      fixtureRotY?: number;
      isExterior?: boolean;
      flickerMode?: 'fluorescent' | 'incandescent' | 'strobe' | 'steady';
      customBulbMat?: THREE.MeshBasicMaterial;
      customBulbMesh?: THREE.Mesh;
    }
  ) => {
    const permanentlyDead = Boolean(options?.permanentlyDead);
    const requiresGenerator = options?.requiresGenerator ?? true;
    const genPowered = !requiresGenerator || Boolean(state.generatorOn);
    const initialOn = !permanentlyDead && genPowered && Boolean(options?.initialOn);
    const useSpot = withFixture || Boolean(options?.forceSpot);
    const fixtureRotY = options?.fixtureRotY ?? 0;
    const flickerMode =
      options?.flickerMode ??
      (options?.strobePulse
        ? 'strobe'
        : options?.steady
          ? 'steady'
          : options?.schoolhouseGlobe
            ? 'incandescent'
            : 'fluorescent');

    const scaledBase = useSpot
      ? options?.unclampedBase
        ? intensity
        : options?.strobePulse
          ? Math.min(9.8, Math.max(5.8, intensity * 3.8))
          : intensity <= 1.25
            ? Math.max(2.6, intensity * 2.4)
            : isTopFloor
              ? Math.min(17.5, Math.max(9.6, intensity * 5.2))
              : Math.min(12.8, Math.max(6.2, intensity * 4.3))
      : intensity;

    const rawEmergency =
      permanentlyDead || options?.noEmergency || (!withFixture && !options?.forceSpot)
        ? 0
        : (options?.emergencyIntensity ?? 0);
    const emergencyIntensity = rawEmergency > 0 ? (useSpot ? rawEmergency * 2.0 : rawEmergency) : 0;

    const litColorHex = options?.color ?? 0xf6ebd2;
    const initIntensity = initialOn ? scaledBase : emergencyIntensity;
    const lightY = withFixture && y >= 3.25 && y <= 3.55 ? y - 0.16 : y;

    let light: THREE.SpotLight | THREE.PointLight;
    let spotAngle = isTopFloor ? Math.PI * 0.46 : Math.PI * 0.35;
    if (useSpot) {
      spotAngle =
        options?.angle ??
        (isTopFloor
          ? options?.circularSurgicalHood
            ? Math.PI * 0.39
            : options?.schoolhouseGlobe
              ? Math.PI * 0.47
              : Math.PI * 0.46
          : options?.circularSurgicalHood
            ? Math.PI * 0.29
            : options?.schoolhouseGlobe
              ? Math.PI * 0.39
              : Math.PI * 0.35);
      const penumbra =
        options?.penumbra ??
        (isTopFloor
          ? options?.circularSurgicalHood
            ? 0.38
            : 0.4
          : options?.circularSurgicalHood
            ? 0.64
            : 0.74);
      const spotDist = options?.unclampedBase
        ? distance
        : isTopFloor
          ? Math.min(distance * 1.85, 21.0)
          : Math.min(distance * 1.15, 11.8);
      const spotDecay = isTopFloor
        ? options?.decay
          ? Math.min(options.decay, 1.18)
          : 1.12
        : options?.decay
          ? Math.min(options.decay, 1.84)
          : 1.76;
      const spot = new THREE.SpotLight(
        litColorHex,
        initIntensity,
        spotDist,
        spotAngle,
        penumbra,
        spotDecay
      );
      spot.castShadow = false;
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0012;
      spot.shadow.normalBias = 0.03;
      spot.shadow.camera.near = 0.35;
      spot.shadow.camera.far = Math.max(8, spotDist);
      spot.position.set(x, lightY, z);
      spot.target.position.set(x, lightY - 4.0, z);
      root.add(spot, spot.target);
      light = spot;
    } else {
      const pt = new THREE.PointLight(
        litColorHex,
        initIntensity,
        options?.unclampedBase ? distance : Math.min(distance, 11.4),
        options?.decay ?? 1.92
      );
      pt.position.set(x, lightY, z);
      root.add(pt);
      light = pt;
    }

    let bulbMesh: THREE.Mesh | undefined = options?.customBulbMesh;
    let bulbMat: THREE.MeshBasicMaterial | undefined = options?.customBulbMat;
    if (withFixture) {
      const fixture = new THREE.Group();
      fixture.position.set(x, y + 0.14, z);
      fixture.rotation.y = fixtureRotY;
      const initBulbCol = initialOn
        ? new THREE.Color(litColorHex).multiplyScalar(0.82)
        : emergencyIntensity > 0
          ? new THREE.Color(litColorHex).multiplyScalar(0.32)
          : new THREE.Color(0x0b0d0e);
      bulbMat = track(new THREE.MeshBasicMaterial({ color: initBulbCol }));
      if (options?.schoolhouseGlobe) {
        const stemLen = 0.56;
        const canopy = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 14)),
          matBrass
        );
        canopy.position.y = stemLen;
        const stem = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.018, 0.018, stemLen, 8)),
          matBrass
        );
        stem.position.y = stemLen / 2;
        const fitter = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.08, 0.12, 0.08, 12)),
          matBrass
        );
        fitter.position.y = 0.04;
        bulbMesh = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.24, 16, 12)),
          bulbMat
        );
        bulbMesh.scale.set(1.18, 0.78, 1.18);
        bulbMesh.position.y = -0.14;
        fixture.position.set(x, 3.02, z);
        if (permanentlyDead) {
          fixture.rotation.z = 0.11;
        }
        fixture.add(canopy, stem, fitter, bulbMesh);
      } else if (options?.circularSurgicalHood) {
        const cordLen = options.hangingCordLen ?? 1.4;
        const rod = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.032, 0.032, cordLen, 8)),
          matStainless
        );
        rod.position.y = cordLen / 2;
        const dish = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.46, 0.56, 0.14, 18)),
          matStainless
        );
        dish.position.y = 0.04;
        bulbMesh = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 18)),
          bulbMat
        );
        bulbMesh.position.y = -0.04;
        const centerHandle = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8)),
          matDarkMetal
        );
        centerHandle.position.y = -0.13;
        if (permanentlyDead) {
          fixture.rotation.z = -0.18;
        }
        fixture.add(rod, dish, bulbMesh, centerHandle);
      } else {
        const housing = new THREE.Mesh(track(new THREE.BoxGeometry(1.04, 0.055, 0.3)), matDarkMetal);
        const reflector = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 0.02, 0.24)), matCreamPanel);
        reflector.position.y = -0.028;
        bulbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.036, 0.14)), bulbMat);
        bulbMesh.position.y = -0.048;
        if (permanentlyDead) {
          fixture.rotation.z = 0.14;
          fixture.rotation.x = 0.08;
        }
        fixture.add(housing, reflector, bulbMesh);
      }
      root.add(fixture);
      if (y >= 2.2) {
        const halfX = options?.schoolhouseGlobe
          ? 0.3
          : options?.circularSurgicalHood
            ? 0.58
            : Math.abs(Math.cos(fixtureRotY)) * 0.52 + Math.abs(Math.sin(fixtureRotY)) * 0.15;
        const halfZ = options?.schoolhouseGlobe
          ? 0.3
          : options?.circularSurgicalHood
            ? 0.58
            : Math.abs(Math.sin(fixtureRotY)) * 0.52 + Math.abs(Math.cos(fixtureRotY)) * 0.15;
        placedCeilingFixtures.push({ x, z, halfX, halfZ, roomBounds: options?.roomBounds });
      }
    }

    let floorPoolMesh: THREE.Mesh | undefined;
    let floorPoolMat: THREE.MeshBasicMaterial | undefined;
    let floorPoolBaseOpacity = 0;
    if (useSpot && !permanentlyDead && !options?.noFloorPool && lightY >= 2.0 && lightY <= 3.8) {
      const rawRadius = Math.min(4.4, Math.max(1.55, Math.tan(spotAngle) * lightY * 0.72));
      const isLinearFluorescent =
        withFixture && !options?.schoolhouseGlobe && !options?.circularSurgicalHood && !options?.strobePulse;
      const idealHalfX = isLinearFluorescent ? rawRadius * 1.16 : rawRadius;
      const idealHalfZ = isLinearFluorescent ? rawRadius * 0.86 : rawRadius;
      const poolTex = isLinearFluorescent ? textures.floorLightPoolLinear : textures.floorLightPool;
      floorPoolBaseOpacity = options?.strobePulse
        ? 0.18
        : options?.circularSurgicalHood
          ? 0.2
          : isLinearFluorescent
            ? 0.15
            : 0.14;
      const initOpacity = initialOn
        ? floorPoolBaseOpacity
        : emergencyIntensity > 0
          ? floorPoolBaseOpacity * 0.35
          : 0;
      const builtPool = createClippedFloorPoolMesh(
        x,
        z,
        idealHalfX,
        idealHalfZ,
        isLinearFluorescent ? fixtureRotY : 0,
        poolTex,
        litColorHex,
        initOpacity,
        options?.roomBounds,
        x,
        z
      );
      if (builtPool) {
        floorPoolMesh = builtPool.mesh;
        floorPoolMat = builtPool.mat;
      }
    }

    flickerLights.push({
      light,
      bulbMesh,
      bulbMat,
      floorPoolMesh,
      floorPoolMat,
      floorPoolBaseOpacity,
      baseIntensity: scaledBase,
      emergencyIntensity,
      speed,
      phase: Math.random() * Math.PI * 2,
      active: initialOn,
      circuitId: options?.circuitId,
      steady: options?.steady ?? false,
      permanentlyDead,
      unstableFlicker: options?.unstableFlicker ?? !permanentlyDead,
      strobePulse: Boolean(options?.strobePulse),
      flickerMode,
      ballastHealth: permanentlyDead ? 0 : options?.strobePulse || options?.steady ? 1 : 0.45 + Math.random() * 0.52,
      sputterTimer: 0,
      nextSputterCooldown: 3 + Math.random() * 11,
      restrikeTimer: 0,
      cutoutTimer: 0,
      nextCutoutCooldown: 7 + Math.random() * 19,
      buzzCooldown: Math.random() * 1.2,
      requiresGenerator,
      litColorHex,
      roomBounds: options?.roomBounds,
      isExterior: options?.isExterior,
    });
  };

  const addAtmosphericParticles = (
    count: number,
    spanX: number,
    spanZ: number,
    minY: number,
    maxY: number,
    size = 0.032,
    opacity = 0.22,
    colorHex = 0xcac4b5,
    centerX = 0,
    centerZ = 0
  ): THREE.Points => {
    const actualCount = isSoftwareGl ? Math.min(count, 45) : count;
    const positions = new Float32Array(actualCount * 3);
    for (let i = 0; i < actualCount; i += 1) {
      positions[i * 3] = centerX + (Math.random() - 0.5) * spanX;
      positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      positions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * spanZ;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = track(
      new THREE.PointsMaterial({
        color: colorHex,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    const pts = new THREE.Points(geo, mat);
    root.add(pts);
    return pts;
  };

  const addWallLightSwitch = (
    id: string,
    circuitId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    requiresBreakerId?: string,
    defaultOnIfUnset = false,
    requiresGenerator = true
  ): boolean => {
    const genReady = !requiresGenerator || Boolean(state.generatorOn);
    const breakerReady = !requiresBreakerId || state.solvedPuzzles.has(requiresBreakerId);
    const hasExplicit = state.activeLightSwitches?.has(circuitId);
    const isOn = genReady && breakerReady && (hasExplicit || defaultOnIfUnset);

    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const conduit = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.05, 0.03)), matDarkMetal);
    conduit.position.set(0, 1.12, -0.01);
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.3, 0.06)), matDarkMetal);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.22, 0.02)), matMetal);
    trim.position.z = 0.042;

    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0, 0.05);
    leverPivot.rotation.x = isOn ? 0.55 : -0.55;
    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.085, 0.06)), matTapeLabel);
    lever.position.z = 0.028;
    leverPivot.add(lever);

    const indicatorMat = track(
      new THREE.MeshBasicMaterial({ color: isOn ? 0xf5ecd5 : !genReady ? 0x181a1b : 0x3b2220 })
    );
    const indicator = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.024, 0.02)), indicatorMat);
    indicator.position.set(0, 0.085, 0.048);

    g.add(conduit, plate, trim, leverPivot, indicator);
    root.add(g);

    const subLabel = !genReady
      ? 'Power Out — Start Backup Generator (East Alcove)'
      : !breakerReady
        ? 'Requires Service Spine Breaker Power'
        : isOn
          ? 'Turn Lights OFF'
          : 'Turn Lights ON';

    const interactable = registerInteractable(
      id,
      'light_switch',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.62, 0.78, 0.62],
      subLabel,
      circuitId
    );

    lightSwitches.push({
      id,
      circuitId,
      leverPivot,
      indicatorMat,
      isOn,
      requiresBreakerId,
      requiresGenerator,
      interactable,
      worldPos: new THREE.Vector3(x, y, z),
    });

    return isOn;
  };

  const buildDoorLeaf = (
    leafW: number,
    mat: THREE.Material,
    options?: {
      hasViewport?: boolean;
      hollowViewport?: boolean;
      astragal?: boolean;
      isDouble?: boolean;
      kickplateBrass?: boolean;
      frostedGlass?: boolean;
    }
  ): THREE.Group => {
    const leaf = new THREE.Group();
    const isDouble = Boolean(options?.isDouble);
    const startX = 0.03;
    const endX = leafW - (isDouble ? 0.008 : 0.03);
    const actualW = Math.max(0.45, endX - startX);
    const midX = (startX + endX) / 2;

    const addPart = (
      pw: number,
      ph: number,
      pd: number,
      px: number,
      py: number,
      pz: number,
      pMat: THREE.Material
    ) => {
      const geo = track(new THREE.BoxGeometry(pw, ph, pd));
      applyBoxWorldUvs(geo, pw, ph, pd, pMat);
      const m = new THREE.Mesh(geo, pMat);
      m.position.set(px, py, pz);
      leaf.add(m);
    };

    if (options?.hollowViewport && !options?.frostedGlass) {
      const vw = Math.min(0.48, Math.max(0.26, actualW * 0.44));
      const vh = 0.62;
      const vMinY = 1.44;
      const vMaxY = vMinY + vh;
      const vMidY = (vMinY + vMaxY) / 2;

      // Bottom & top steel slab sections around open cutout
      addPart(actualW - 0.04, vMinY - 0.03, 0.068, midX, (0.03 + vMinY) / 2, 0, mat);
      addPart(actualW - 0.04, 2.55 - vMaxY, 0.068, midX, (vMaxY + 2.55) / 2, 0, mat);

      // Left & right steel cheek panels flanking open viewport
      const leftBound = startX + 0.02;
      const rightBound = endX - 0.02;
      const holeLeft = midX - vw / 2;
      const holeRight = midX + vw / 2;
      const lw = Math.max(0.06, holeLeft - leftBound);
      const rw = Math.max(0.06, rightBound - holeRight);
      addPart(lw, vh, 0.068, (leftBound + holeLeft) / 2, vMidY, 0, mat);
      addPart(rw, vh, 0.068, (holeRight + rightBound) / 2, vMidY, 0, mat);

      // Steel window bezel & vertical security mullions + deadbolt bar
      addPart(vw + 0.06, 0.036, 0.086, midX, vMinY - 0.014, 0, matDarkMetal);
      addPart(vw + 0.06, 0.036, 0.086, midX, vMaxY + 0.014, 0, matDarkMetal);
      addPart(0.034, vh + 0.02, 0.086, holeLeft - 0.015, vMidY, 0, matDarkMetal);
      addPart(0.034, vh + 0.02, 0.086, holeRight + 0.015, vMidY, 0, matDarkMetal);
      addPart(0.018, vh, 0.034, midX - vw * 0.18, vMidY, 0, matDarkMetal);
      addPart(0.018, vh, 0.034, midX + vw * 0.18, vMidY, 0, matDarkMetal);

      // Clear see-through glass pane
      const glassGeo = track(new THREE.BoxGeometry(vw, vh, 0.016));
      const glassMesh = new THREE.Mesh(glassGeo, matServiceGlass);
      glassMesh.position.set(midX, vMidY, 0);
      leaf.add(glassMesh);

      if (!isDouble) {
        addPart(0.18, 0.055, 0.09, endX - 0.15, 1.24, 0, matDarkMetal);
      }
    } else {
      addPart(actualW - 0.04, 2.52, 0.068, midX, 1.29, 0, mat);
      if (options?.hasViewport) {
        const glassMat = options.frostedGlass ? matFrostedWindow : matDoorGlass;
        const vw = options.frostedGlass ? Math.max(0.44, actualW * 0.62) : Math.min(0.32, actualW * 0.4);
        const vh = options.frostedGlass ? 0.96 : 0.42;
        const vy = options.frostedGlass ? 1.72 : 1.78;
        addPart(vw, vh, 0.084, midX, vy, 0, glassMat);
      }
    }

    addPart(0.08, 2.58, 0.08, startX + 0.04, 1.29, 0, matTrim);
    addPart(0.08, 2.58, 0.08, endX - 0.04, 1.29, 0, matTrim);
    addPart(actualW, 0.14, 0.08, midX, 0.09, 0, matTrim);
    addPart(actualW, 0.12, 0.08, midX, 2.53, 0, matTrim);

    if (options?.kickplateBrass) {
      addPart(actualW - 0.14, 0.38, 0.078, midX, 0.28, 0, matBrass);
    }

    if (options?.astragal) {
      addPart(0.04, 2.56, 0.095, endX, 1.29, 0, matDarkMetal);
    }

    const handleX = endX - 0.11;
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.22, 0.092)), matBrass);
    plate.position.set(handleX, 1.05, 0);
    const knob = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.04, 0.16)), matBrass);
    knob.position.set(handleX, 1.05, 0);
    leaf.add(plate, knob);
    return leaf;
  };

  const addSwingingDoor = (
    id: string,
    axis: 'x' | 'z',
    cx: number,
    cz: number,
    width: number,
    mat: THREE.Material,
    label: string,
    options?: {
      startOpen?: boolean;
      locked?: boolean;
      requiredItem?: string;
      doubleLeaf?: boolean;
      hasViewport?: boolean;
      hollowViewport?: boolean;
      swingDir?: 1 | -1;
      ceilY?: number;
      baseY?: number;
      lintelMat?: THREE.Material;
    }
  ) => {
    const baseY = options?.baseY ?? 0;
    const ceilY = options?.ceilY ?? baseY + 3.6;
    const lintelMat = options?.lintelMat ?? matSageWall;
    const locked = Boolean(options?.locked && !state.unlockedDoors.has(id) && !state.directorsPass);
    const startOpen = Boolean(options?.startOpen && !locked);
    const doubleLeaf = Boolean(options?.doubleLeaf || width >= 1.95);
    const swingDir: 1 | -1 = options?.swingDir ?? 1;
    const baseRotY = axis === 'x' ? 0 : -Math.PI / 2;
    const secondBaseRotY = baseRotY + Math.PI;

    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, baseY + 2.62, ceilY, lintelMat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), baseY + 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, baseY + 2.62, ceilY, lintelMat);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, baseY + 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }

    const pivot = new THREE.Group();
    if (axis === 'x') {
      pivot.position.set(cx - width / 2, baseY, cz);
    } else {
      pivot.position.set(cx, baseY, cz - width / 2);
    }
    const initAngle = startOpen ? 1.54 * swingDir : 0;
    pivot.rotation.y = baseRotY + initAngle;

    let secondPivot: THREE.Group | undefined;
    if (doubleLeaf) {
      const leafW = width / 2;
      pivot.add(
        buildDoorLeaf(leafW, mat, {
          hasViewport: options?.hasViewport,
          hollowViewport: options?.hollowViewport,
          astragal: true,
          isDouble: true,
        })
      );
      secondPivot = new THREE.Group();
      if (axis === 'x') {
        secondPivot.position.set(cx + width / 2, baseY, cz);
      } else {
        secondPivot.position.set(cx, baseY, cz + width / 2);
      }
      secondPivot.rotation.y = secondBaseRotY - initAngle;
      secondPivot.add(
        buildDoorLeaf(leafW, mat, {
          hasViewport: options?.hasViewport,
          hollowViewport: options?.hollowViewport,
          astragal: false,
          isDouble: true,
        })
      );
      root.add(secondPivot);
    } else {
      pivot.add(
        buildDoorLeaf(width, mat, {
          hasViewport: options?.hasViewport,
          hollowViewport: options?.hollowViewport,
          astragal: false,
          isDouble: false,
        })
      );
    }
    root.add(pivot);

    // Dynamic per-leaf oriented collision in GameEngine replaces static doorway AABB
    const collider: AabbCollider =
      axis === 'x'
        ? {
            minX: cx - width / 2,
            maxX: cx + width / 2,
            minZ: cz - 0.14,
            maxZ: cz + 0.14,
            id,
            active: false,
            isDoor: true,
          }
        : {
            minX: cx - 0.14,
            maxX: cx + 0.14,
            minZ: cz - width / 2,
            maxZ: cz + width / 2,
            id,
            active: false,
            isDoor: true,
          };
    colliders.push(collider);

    const keyHintMap: Record<string, [string, string]> = {
      item_opd_key: ['Unlock with OPD Room Key', 'Locked — Key at Triage & Admissions Desk'],
      item_ward1_key: ['Unlock with Ward 01 Key', 'Locked — Key in OPD Suite'],
      item_nurses_card: ['Unlock with Nurses’ Station Keycard', 'Locked — Keycard in Ward 01 Male'],
      item_ward2_key: ['Unlock with Ward 02 Key', 'Locked — Key in Nurses’ Station Records'],
      item_restricted_key: ['Unlock with Restricted Wing Key', 'Locked — Key in Nurses’ Station Records'],
      item_prison_key: ['Unlock with Prisoner Block Key', 'Locked — Key in Patient Wing Room 7'],
      item_med_card: ['Unlock with Medicine Storage Keycard', 'Locked — Keycard in Ward 02 Female'],
      item_autopsy_key: ['Unlock with Autopsy Wing Passkey', 'Locked — Passkey in Medicine Storage Room 01'],
      item_mortuary_key: ['Unlock with Mortuary 01 Key', 'Locked — Key in Room Z (Autopsy Wing)'],
      item_cold_key: ['Unlock with Cold Storage Key', 'Locked — Key in Mortuary 01'],
      item_2f_director_key: ['Unlock with Director’s Suite Brass Key', 'Locked — Key in Dr. Mercer’s Office (2F East)'],
    };

    const req = options?.requiredItem;
    let sub = startOpen ? 'Close Door' : 'Open Door';
    if (locked && req && keyHintMap[req]) {
      sub = state.inventoryItems.has(req) ? keyHintMap[req][0] : keyHintMap[req][1];
    } else if (locked) {
      sub = 'Locked';
    }

    const leafWidth = doubleLeaf ? width / 2 : width;
    const hitBoxSize: [number, number, number] = doubleLeaf
      ? axis === 'x'
        ? [width * 0.94, 2.4, 0.78]
        : [0.78, 2.4, width * 0.94]
      : [leafWidth * 0.94, 2.4, 0.36];

    const initRotY = baseRotY + initAngle;
    const initHitPos = doubleLeaf
      ? new THREE.Vector3(cx, baseY + 1.3, cz)
      : new THREE.Vector3(
          pivot.position.x + Math.cos(initRotY) * (leafWidth * 0.5),
          baseY + 1.3,
          pivot.position.z - Math.sin(initRotY) * (leafWidth * 0.5)
        );

    const interactable = registerInteractable(
      id,
      'swing_door',
      locked ? `${label} [Locked]` : label,
      pivot,
      initHitPos,
      hitBoxSize,
      sub,
      id
    );
    if (!doubleLeaf) {
      interactable.hitBox.rotation.y = initRotY;
    }

    swingingDoors.push({
      id,
      pivot,
      baseRotY,
      secondPivot,
      secondBaseRotY: doubleLeaf ? secondBaseRotY : undefined,
      swingDir,
      leafWidth,
      leafHalfThickness: 0.042,
      baseY,
      height: 2.6,
      isDouble: doubleLeaf,
      axis,
      currentAngle: initAngle,
      targetAngle: initAngle,
      isOpen: startOpen,
      locked,
      requiredItem: req,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, baseY + 1.3, cz),
    });
  };

  const addToiletStallDoor = (
    id: string,
    cx: number,
    cz: number,
    width: number,
    label: string,
    options?: { brokenLatch?: boolean; startAjar?: number }
  ) => {
    const baseRotY = 0;
    const ajarAngle = options?.startAjar ?? 0;
    const pivot = new THREE.Group();
    pivot.position.set(cx - width / 2, 0, cz);
    pivot.rotation.y = baseRotY + ajarAngle;

    const panelW = Math.max(0.5, width - 0.06);
    const panel = new THREE.Mesh(track(new THREE.BoxGeometry(panelW, 1.68, 0.042)), matCreamPanel);
    panel.position.set(width / 2, 1.11, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(panelW + 0.02, 0.035, 0.05)), matStainless);
    topCap.position.set(width / 2, 1.96, 0);
    const botCap = new THREE.Mesh(track(new THREE.BoxGeometry(panelW + 0.02, 0.035, 0.05)), matStainless);
    botCap.position.set(width / 2, 0.26, 0);
    const hingeStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 1.72, 0.05)), matStainless);
    hingeStile.position.set(0.03, 1.11, 0);
    const latchStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 1.72, 0.05)), matStainless);
    latchStile.position.set(width - 0.03, 1.11, 0);
    pivot.add(panel, topCap, botCap, hingeStile, latchStile);

    if (options?.brokenLatch) {
      // Sheared brass housing plate hanging crookedly with missing slide-bolt
      const shearedPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.046, 0.12, 0.055)), matVintageBronze);
      shearedPlate.position.set(width - 0.11, 1.03, 0);
      shearedPlate.rotation.z = 0.42;
      pivot.add(shearedPlate);
    } else {
      const latchBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.14, 0.072)), matBrass);
      latchBody.position.set(width - 0.11, 1.05, 0);
      const pullKnob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8)), matBrass);
      pullKnob.rotation.x = Math.PI / 2;
      pullKnob.position.set(width - 0.11, 1.05, 0);
      pivot.add(latchBody, pullKnob);
    }
    root.add(pivot);

    const isInitiallyOpen = ajarAngle > 0.45;
    const collider: AabbCollider = {
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - 0.08,
      maxZ: cz + 0.08,
      id,
      active: false,
      isDoor: true,
    };
    colliders.push(collider);

    const initRotY = baseRotY + ajarAngle;
    const interactable = registerInteractable(
      id,
      'swing_door',
      options?.brokenLatch ? `${label} (Broken Latch)` : label,
      pivot,
      new THREE.Vector3(
        pivot.position.x + Math.cos(initRotY) * (width * 0.5),
        1.12,
        pivot.position.z - Math.sin(initRotY) * (width * 0.5)
      ),
      [width * 0.94, 1.88, 0.3],
      isInitiallyOpen ? 'Close Door' : 'Open Door',
      id
    );
    interactable.hitBox.rotation.y = initRotY;

    swingingDoors.push({
      id,
      pivot,
      baseRotY,
      leafWidth: width,
      leafHalfThickness: 0.032,
      baseY: 0,
      height: 2.0,
      isDouble: false,
      axis: 'x',
      currentAngle: ajarAngle,
      targetAngle: ajarAngle,
      isOpen: isInitiallyOpen,
      locked: false,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, 1.12, cz),
    });
  };

  // Helper: Compact Room Doorway Plaque (MeshStandardMaterial so plaques stay dark when lights are off)
  const addRoomPlaque = (x: number, y: number, z: number, rotY: number, title: string, code?: string) => {
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(x, y, z);
    plaqueGroup.rotation.y = rotY;
    const backing = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.27, 0.028)), matDarkMetal);
    const faceMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createRoomPlaqueTexture(title, code)),
        roughness: 0.68,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const face = new THREE.Mesh(track(new THREE.PlaneGeometry(0.88, 0.22)), faceMat);
    face.position.z = 0.02;
    plaqueGroup.add(backing, face);
    root.add(plaqueGroup);
  };

  // Helper: Multi-pane Architectural Exterior Window (proud hollow casing, zero wall Z-fighting)
  const addExteriorWindow = (wx: number, wy: number, wz: number, rotY: number, w = 2.1, h = 1.55) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const barT = 0.09;
    const frameD = 0.06;
    const frameZ = 0.086;

    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
    topBar.position.set(0, h / 2 - barT / 2, frameZ);
    const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
    botBar.position.set(0, -h / 2 + barT / 2, frameZ);
    const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
    leftBar.position.set(-w / 2 + barT / 2, 0, frameZ);
    const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
    rightBar.position.set(w / 2 - barT / 2, 0, frameZ);

    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.07, 0.12)), matTrim);
    sill.position.set(0, -h / 2 - 0.025, 0.11);

    const backdrop = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - barT * 1.9, h - barT * 1.9)),
      matNightBackdrop
    );
    backdrop.position.z = 0.068;

    const glass = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - barT * 1.9, h - barT * 1.9)),
      matDoorGlass
    );
    glass.position.z = 0.088;

    const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.042, 0.036)), matDarkMetal);
    mullionH.position.z = 0.104;
    const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, h - barT * 1.8, 0.036)), matDarkMetal);
    mullionV.position.z = 0.104;

    wg.add(topBar, botBar, leftBar, rightBar, sill, backdrop, glass, mullionH, mullionV);
    root.add(wg);
  };

  const addCeilingConduit = (x1: number, z1: number, x2: number, z2: number, y = 3.45) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, len, 7)), matDarkMetal);
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = -Math.atan2(dx, dz);
    root.add(pipe);
  };

  const addDesk = (x: number, z: number, rotY = 0, addCol = true, baseY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.08, 0.86)), matWood);
    top.position.y = 0.78;
    const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legL.position.set(-0.62, 0.37, 0);
    const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legR.position.set(0.62, 0.37, 0);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 10)), matBrass);
    lampBase.position.set(-0.55, 0.84, -0.18);
    const lampNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6)), matBrass);
    lampNeck.position.set(-0.55, 1.0, -0.18);
    const lampShade = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.12, 10)), matTeal);
    lampShade.position.set(-0.55, 1.15, -0.18);
    g.add(top, legL, legR, lampBase, lampNeck, lampShade);
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.45;
      const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.45;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  const addChair = (x: number, z: number, rotY = 0, baseY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.06, 0.46)), matWood);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.05)), matWood);
    back.position.set(0, 0.72, -0.2);
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6)), matDarkMetal);
        leg.position.set(sx, 0.225, sz);
        g.add(leg);
      }
    }
    g.add(seat, back);
    root.add(g);
    return g;
  };

  const addWaitingBench = (x: number, z: number, rotY = 0, len = 2.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seatCount = Math.max(2, Math.round(len / 0.54));
    const seatW = (len - 0.14) / seatCount - 0.04;
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(len - 0.06, 0.05, 0.1)), matStainless);
    beam.position.set(0, 0.4, 0);
    g.add(beam);

    for (let i = 0; i < seatCount; i++) {
      const sx = -len / 2 + 0.09 + (i + 0.5) * ((len - 0.18) / seatCount);
      const seat = new THREE.Mesh(track(new THREE.BoxGeometry(seatW, 0.055, 0.46)), matMahogany);
      seat.position.set(sx, 0.45, 0.03);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(seatW, 0.42, 0.045)), matMahogany);
      back.position.set(sx, 0.72, -0.2);
      back.rotation.x = -0.08;
      g.add(seat, back);
    }
    for (const sx of [-len / 2 + 0.16, len / 2 - 0.16]) {
      const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.42, 0.44)), matStainless);
      legL.position.set(sx, 0.21, 0);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.4)), matStainless);
      arm.position.set(sx, 0.62, 0);
      g.add(legL, arm);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (len / 2) + Math.abs(Math.sin(rotY)) * 0.28;
    const halfD = Math.abs(Math.sin(rotY)) * (len / 2) + Math.abs(Math.cos(rotY)) * 0.28;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addRotaryPhone = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.09, 0.2)), matDarkMetal);
    base.position.y = 0.045;
    const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 12)), matStainless);
    dial.position.set(0, 0.092, 0.045);
    dial.rotation.x = 0.45;
    const handset = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.04, 0.05)), matDarkMetal);
    handset.position.set(0, 0.125, -0.045);
    g.add(base, dial, handset);
    root.add(g);
  };

  const addServiceBell = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.02, 14)), matDarkMetal);
    base.position.y = 0.01;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), matBrass);
    dome.position.y = 0.02;
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    knob.position.y = 0.08;
    g.add(base, dome, knob);
    root.add(g);
  };

  const addFramedPoster = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    variant: 0 | 1 | 2,
    catalogNum?: number
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.02, 0.03)), matWood);
    const fallbackTex = track(createVintagePosterTexture(variant, catalogNum));
    const artMat = track(
      new THREE.MeshStandardMaterial({
        map: fallbackTex,
        roughness: 0.78,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const art = new THREE.Mesh(track(new THREE.PlaneGeometry(0.66, 0.9)), artMat);
    art.position.z = 0.018;
    g.add(frame, art);
    root.add(g);

    if (catalogNum !== undefined) {
      void loadCustomPaintingTexture(catalogNum).then((customTex) => {
        if (!customTex) return;
        if (zoneDisposed) {
          customTex.dispose();
          return;
        }
        artMat.map = track(customTex);
        artMat.needsUpdate = true;
        fallbackTex.dispose();
      });
    }
  };

  const mirrorDirectionalSignText = (text: string): string => {
    const flipToken = (part: string): string => {
      const trimmed = part.trim();
      if (trimmed.startsWith('<- ')) return `${trimmed.slice(3)} ->`;
      if (trimmed.startsWith('← ')) return `${trimmed.slice(2)} →`;
      if (trimmed.endsWith(' ->')) return `<- ${trimmed.slice(0, -3)}`;
      if (trimmed.endsWith(' →')) return `← ${trimmed.slice(0, -2)}`;
      return trimmed;
    };
    if (text.includes(' | ')) {
      return text.split(' | ').reverse().map(flipToken).join(' | ');
    }
    return flipToken(text);
  };

  const addHangingSign = (x: number, y: number, z: number, rotY: number, text: string, backText?: string) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.29, 0.056)), matMahogany);
    const frontTex = track(
      createSignPlateTexture(text, { bg: '#3e291b', fg: '#e5dfd2', border: '#a89066', fontPx: 42 })
    );
    const frontMat = track(
      new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.72,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const resolvedBack = backText ?? mirrorDirectionalSignText(text);
    const backMat =
      resolvedBack === text
        ? frontMat
        : track(
            new THREE.MeshStandardMaterial({
              map: track(
                createSignPlateTexture(resolvedBack, {
                  bg: '#3e291b',
                  fg: '#e5dfd2',
                  border: '#a89066',
                  fontPx: 42,
                })
              ),
              roughness: 0.72,
              metalness: 0.05,
              polygonOffset: true,
              polygonOffsetFactor: -1,
            })
          );
    const faceF = new THREE.Mesh(track(new THREE.PlaneGeometry(1.42, 0.23)), frontMat);
    faceF.position.z = 0.032;
    const faceB = new THREE.Mesh(track(new THREE.PlaneGeometry(1.42, 0.23)), backMat);
    faceB.rotation.y = Math.PI;
    faceB.position.z = -0.032;
    const rodLen = Math.max(0.26, 3.6 - (y + 0.145));
    for (const sx of [-0.56, 0.56]) {
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, rodLen, 6)), matBrass);
      rod.position.set(sx, 0.145 + rodLen / 2, 0);
      g.add(rod);
    }
    g.add(board, faceF, faceB);
    root.add(g);
  };

  // Abandoned & Haunted Storytelling Props
  const addStainDecal = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rotY = 0,
    variant: 'blood' | 'rust' = 'rust'
  ) => {
    const plane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, d)),
      variant === 'blood' ? matBloodDecal : matRustDecal
    );
    plane.rotation.x = -Math.PI / 2;
    plane.rotation.z = rotY;
    plane.position.set(x, y, z);
    root.add(plane);
  };

  const addDebrisScatter = (cx: number, cz: number, spread = 2.0, count = 6) => {
    for (let i = 0; i < count; i++) {
      const rx = cx + (Math.sin(i * 17.3 + cx) * 0.5) * spread;
      const rz = cz + (Math.cos(i * 11.7 + cz) * 0.5) * spread;
      const ry = ((i * 1.9) % (Math.PI * 2));
      if (i % 3 === 0) {
        // Fallen acoustic ceiling tile
        const tile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.025, 0.58)), matCeilingAcoustic);
        tile.position.set(rx, 0.016, rz);
        tile.rotation.y = ry;
        root.add(tile);
      } else {
        // Crumpled / scattered hospital intake paper
        const sheet = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.31)), matPaper);
        sheet.rotation.x = -Math.PI / 2;
        sheet.rotation.z = ry;
        sheet.position.set(rx, 0.011 + (i % 3) * 0.002, rz);
        root.add(sheet);
      }
    }
  };

  const addOverturnedChair = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.24, z);
    g.rotation.set(Math.PI / 2 - 0.14, rotY, 0.18);
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.06, 0.46)), matWood);
    seat.position.y = 0.22;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.46, 0.05)), matWood);
    back.position.set(0, 0.48, -0.2);
    for (const sx of [-0.19, 0.19]) {
      for (const sz of [-0.19, 0.19]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6)), matDarkMetal);
        leg.position.set(sx, 0, sz);
        g.add(leg);
      }
    }
    g.add(seat, back);
    root.add(g);
  };

  const addTippedGurney = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.82, z);
    g.rotation.set(0.24, rotY, 0.08);
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.08, 1.98)), matStainless);
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.09, 1.88)), matDarkMetal);
    pad.position.y = 0.08;
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 6)), matStainless);
        leg.position.set(sx, -0.34, sz);
        g.add(leg);
      }
    }
    g.add(deck, pad);
    root.add(g);
    colliders.push({ minX: x - 0.72, maxX: x + 0.72, minZ: z - 0.72, maxZ: z + 0.72, active: true });
  };

  const addWallCorkboard = (x: number, y: number, z: number, rotY: number, w = 1.35, h = 0.85) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.rotation.z = -0.04;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.04)), matWood);
    const cork = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - 0.1, h - 0.1)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createCorkboardTexture()),
          roughness: 0.88,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    cork.position.z = 0.023;
    g.add(frame, cork);
    root.add(g);
  };

  const addTypewriter = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.12, 0.32)), matDarkMetal);
    chassis.position.y = 0.06;
    const carriage = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10)), matDarkMetal);
    carriage.rotation.z = Math.PI / 2;
    carriage.position.set(0, 0.15, -0.08);
    const sheet = new THREE.Mesh(track(new THREE.BoxGeometry(0.21, 0.2, 0.008)), matPaper);
    sheet.position.set(0, 0.24, -0.08);
    sheet.rotation.x = -0.25;
    g.add(chassis, carriage, sheet);
    root.add(g);
  };

  const addPigeonholeRack = (x: number, z: number, rotY = 0, width = 2.6, height = 2.2) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(width, height, 0.05)), matWood);
    back.position.y = height / 2 + 0.1;
    g.add(back);
    for (let r = 0; r <= 5; r++) {
      const sy = 0.2 + r * ((height - 0.2) / 5);
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.035, 0.34)), matMahogany);
      shelf.position.set(0, sy, 0.16);
      g.add(shelf);
    }
    const cols = 6;
    for (let c = 0; c <= cols; c++) {
      const sx = -width / 2 + (c / cols) * width;
      const div = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, height - 0.18, 0.34)), matMahogany);
      div.position.set(sx, height / 2 + 0.1, 0.16);
      g.add(div);
    }
    for (let s = 0; s < 14; s++) {
      const cx = -width / 2 + 0.22 + ((s * 0.41) % (width - 0.44));
      const cy = 0.36 + (s % 4) * 0.4;
      const folder = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.26, 0.06)), s % 2 === 0 ? matPaper : matAmber);
      folder.position.set(cx, cy, 0.18);
      folder.rotation.z = (s % 3 - 1) * 0.09;
      g.add(folder);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (width / 2) + Math.abs(Math.sin(rotY)) * 0.22;
    const halfD = Math.abs(Math.sin(rotY)) * (width / 2) + Math.abs(Math.cos(rotY)) * 0.22;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addSpecimenShelf = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 2.2, 0.44)), matStainless);
    frame.position.y = 1.1;
    const backing = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 2.1, 0.38)), matDarkMetal);
    backing.position.y = 1.1;
    g.add(frame, backing);
    for (let row = 0; row < 4; row++) {
      const sy = 0.4 + row * 0.48;
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.54, 0.03, 0.48)), matStainless);
      shelf.position.set(0, sy, 0.04);
      g.add(shelf);
      for (let j = 0; j < 4; j++) {
        const jx = -0.52 + j * 0.34;
        const jar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10)),
          j % 2 === 0 ? matAmber : matServiceGlass
        );
        jar.position.set(jx, sy + 0.145, 0.14);
        const lid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.084, 0.084, 0.03, 10)), matDarkMetal);
        lid.position.set(jx, sy + 0.28, 0.14);
        g.add(jar, lid);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.8 + Math.abs(Math.sin(rotY)) * 0.26;
    const halfD = Math.abs(Math.sin(rotY)) * 0.8 + Math.abs(Math.cos(rotY)) * 0.26;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addMayoInstrumentTray = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.04, 0.46)), matStainless);
    base.position.y = 0.04;
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 8)), matStainless);
    stem.position.y = 0.48;
    const tray = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.035, 0.38)), matStainless);
    tray.position.y = 0.92;
    const cloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.012, 0.31)), matTeal);
    cloth.position.y = 0.942;
    const saw = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.018, 0.06)), matFrostSteel);
    saw.position.set(-0.08, 0.955, 0.04);
    saw.rotation.y = 0.3;
    const dish = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.06, 0.03, 10)), matStainless);
    dish.position.set(0.14, 0.96, -0.04);
    g.add(base, stem, tray, cloth, saw, dish);
    root.add(g);
  };

  const addBackupGenerator = (
    id: string,
    x: number,
    z: number,
    rotY = 0
  ) => {
    const isRunning = Boolean(state.generatorOn) || Boolean(state.directorsPass);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const skid = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.12, 1.02)), matDarkMetal);
    skid.position.y = 0.06;
    const engineBlock = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.92, 0.78)), matMetal);
    engineBlock.position.y = 0.58;
    const radiator = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.76, 0.68)), matDarkMetal);
    radiator.position.set(-0.74, 0.58, 0);
    const muffler = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 10)), matDarkMetal);
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(0.1, 1.18, -0.15);
    const exhaustPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 2.35, 8)), matDarkMetal);
    exhaustPipe.position.set(0.45, 2.35, -0.15);

    const ctrlBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.52, 0.18)), matDarkMetal);
    ctrlBox.position.set(0, 0.88, 0.44);
    const signPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.52, 0.26)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createWarningSignTexture('DIESEL GEN 480V', 'EMERGENCY BUS')),
          roughness: 0.65,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    signPlane.position.set(0, 0.62, 0.42);

    const pilotMat = track(
      new THREE.MeshBasicMaterial({ color: isRunning ? 0x34d399 : 0x7f1d1d })
    );
    const pilot = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 10)), pilotMat);
    pilot.position.set(-0.16, 1.02, 0.54);

    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.24, 0.05)), matBrass);
    lever.position.set(0.16, 0.92, 0.56);
    lever.rotation.x = isRunning ? -0.45 : 0.45;

    g.userData.pilotMat = pilotMat;
    g.userData.leverMesh = lever;
    g.add(skid, engineBlock, radiator, muffler, exhaustPipe, ctrlBox, signPlane, pilot, lever);
    root.add(g);

    const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.54;
    const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.54;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });

    registerInteractable(
      id,
      'generator',
      isRunning ? 'Auxiliary Diesel Generator [RUNNING]' : 'Auxiliary Diesel Generator [OFFLINE]',
      g,
      new THREE.Vector3(x, 0.95, z),
      [1.85, 1.6, 1.35],
      isRunning
        ? 'Unstable Backup Power Active — Wall Switches Enabled'
        : 'Pull Crank Lever to Restore Emergency Building Power',
      id
    );
  };

  const addNightstand = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.72, 0.44)), matCreamPanel);
    body.position.y = 0.36;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.04, 0.48)), matMahogany);
    top.position.y = 0.74;
    const pitcher = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.068, 0.18, 10)), matStainless);
    pitcher.position.set(-0.09, 0.85, 0);
    const chart = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.015, 0.24)), matPaper);
    chart.position.set(0.1, 0.77, 0.03);
    g.add(body, top, pitcher, chart);
    root.add(g);
    colliders.push({ minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28, active: true });
  };

  const addPrivacyCurtainDivider = (x: number, z: number, length = 2.6, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, length, 8)), matStainless);
    rail.rotation.z = Math.PI / 2;
    rail.position.y = 2.52;
    for (const sx of [-length / 2 + 0.1, length / 2 - 0.1]) {
      const hanger = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 1.08, 6)), matStainless);
      hanger.position.set(sx, 3.06, 0);
      g.add(hanger);
    }
    const drape = new THREE.Mesh(track(new THREE.PlaneGeometry(length - 0.15, 2.02)), matCurtain);
    drape.position.set(0, 1.48, 0);
    g.add(rail, drape);
    root.add(g);
  };

  const addSinkWithMirror = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const basin = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.18, 0.46)), matTapeLabel);
    basin.position.set(0, 0.84, 0.22);
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.76, 10)), matTapeLabel);
    ped.position.set(0, 0.38, 0.2);
    const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8)), matStainless);
    faucet.position.set(0, 0.98, 0.06);
    const mirrorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.88, 0.04)), matStainless);
    mirrorFrame.position.set(0, 1.56, 0.02);
    const mirrorGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.58, 0.8)), matFrostSteel);
    mirrorGlass.position.set(0, 1.56, 0.045);
    g.add(basin, ped, faucet, mirrorFrame, mirrorGlass);
    root.add(g);
    colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, active: true });
  };

  const addMedicalCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 1.86, 0.46)), matStainless);
    body.position.y = 0.93;
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.86, 0.04)), matDoorGlass);
    glass.position.set(0, 1.32, 0.22);
    const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.56, 0.04)), matDarkMetal);
    drawer.position.set(0, 0.42, 0.22);
    g.add(body, glass, drawer);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.56 + Math.abs(Math.sin(rotY)) * 0.25;
    const halfD = Math.abs(Math.sin(rotY)) * 0.56 + Math.abs(Math.cos(rotY)) * 0.25;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addFilingCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 1.48, 0.62)), matMetal);
    body.position.y = 0.74;
    g.add(body);
    for (let d = 0; d < 4; d++) {
      const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.03)), matDarkMetal);
      drawer.position.set(0, 0.25 + d * 0.33, 0.315);
      const pull = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.03, 0.03)), matBrass);
      pull.position.set(0, 0.25 + d * 0.33, 0.335);
      g.add(drawer, pull);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.3 + Math.abs(Math.sin(rotY)) * 0.33;
    const halfD = Math.abs(Math.sin(rotY)) * 0.3 + Math.abs(Math.cos(rotY)) * 0.33;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addFloorToCeilingShelves = (
    x: number,
    z: number,
    length: number,
    rotY = 0,
    height = 3.15
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const depth = 0.56;
    const shelfLevels = 6;

    const bayCount = Math.max(1, Math.round(length / 1.2));
    for (let i = 0; i <= bayCount; i++) {
      const px = -length / 2 + (i / bayCount) * length;
      for (const sz of [-depth / 2 + 0.03, depth / 2 - 0.03]) {
        const post = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.05, height, 0.05)),
          matDarkMetal
        );
        post.position.set(px, height / 2, sz);
        g.add(post);
      }
    }

    const boxColors = [matPaper, matTapeLabel, matAmber, matTeal, matCobalt];
    for (let s = 0; s < shelfLevels; s++) {
      const sy = 0.24 + s * ((height - 0.55) / (shelfLevels - 1));
      const plank = new THREE.Mesh(
        track(new THREE.BoxGeometry(length, 0.04, depth)),
        matMetal
      );
      plank.position.set(0, sy, 0);
      g.add(plank);

      const itemsOnRow = Math.max(3, Math.floor(length / 0.42));
      for (let b = 0; b < itemsOnRow; b++) {
        if ((s * 7 + b * 3) % 5 === 0) continue;
        const bx = -length / 2 + 0.25 + (b / itemsOnRow) * (length - 0.42);
        const boxH = 0.24 + ((b + s) % 3) * 0.05;
        const boxW = 0.28;
        const boxMat = boxColors[(b + s) % boxColors.length];
        const box = new THREE.Mesh(
          track(new THREE.BoxGeometry(boxW, boxH, depth * 0.72)),
          boxMat
        );
        box.position.set(bx, sy + boxH / 2 + 0.02, 0);
        g.add(box);
      }
    }

    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * (length / 2) + Math.abs(Math.sin(rotY)) * (depth / 2);
    const halfD = Math.abs(Math.sin(rotY)) * (length / 2) + Math.abs(Math.cos(rotY)) * (depth / 2);
    colliders.push({
      minX: x - halfW,
      maxX: x + halfW,
      minZ: z - halfD,
      maxZ: z + halfD,
      active: true,
    });
  };

  const addHospitalBed = (x: number, z: number, rotY = 0, addCol = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 2.02)), matStainless);
    frame.position.y = 0.62;
    const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.14, 1.92)), matTapeLabel);
    mattress.position.y = 0.72;
    const blanket = new THREE.Mesh(track(new THREE.BoxGeometry(0.87, 0.08, 1.18)), matTeal);
    blanket.position.set(0, 0.76, 0.34);
    const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.09, 0.34)), matPaper);
    pillow.position.set(0, 0.83, -0.68);
    const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.68, 0.05)), matStainless);
    headboard.position.set(0, 0.74, -1.0);
    g.add(frame, mattress, blanket, pillow, headboard);
    for (const sx of [-0.4, 0.4]) {
      for (const sz of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8)), matDarkMetal);
        leg.position.set(sx, 0.3, sz);
        g.add(leg);
      }
    }
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.02;
      const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.02;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  // Clinical Examination Couch for Doctor Consultation Rooms (vinyl cushion, inclined headrest & paper roll)
  const addExamCouch = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const baseCabinet = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.44, 1.46)), matCreamPanel);
    baseCabinet.position.set(0, 0.34, 0.06);
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.06, 1.88)), matStainless);
    frame.position.y = 0.6;
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.11, 1.32)), matTeal);
    pad.position.set(0, 0.68, 0.24);
    const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.1, 0.54)), matTeal);
    headrest.position.set(0, 0.78, -0.66);
    headrest.rotation.x = 0.28;
    const paperRoll = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 10)), matPaper);
    paperRoll.rotation.z = Math.PI / 2;
    paperRoll.position.set(0, 0.72, -0.94);
    const paperRunner = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.008, 1.24)), matPaper);
    paperRunner.position.set(0, 0.738, 0.24);
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 8)), matStainless);
        leg.position.set(sx, 0.29, sz);
        g.add(leg);
      }
    }
    const stool = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.18, 0.28)), matStainless);
    stool.position.set(-0.56, 0.09, 0.18);
    g.add(baseCabinet, frame, pad, headrest, paperRoll, paperRunner, stool);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.44 + Math.abs(Math.sin(rotY)) * 0.96;
    const halfD = Math.abs(Math.sin(rotY)) * 0.44 + Math.abs(Math.cos(rotY)) * 0.96;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    return g;
  };

  // Rolling 2-Tier Stainless Diagnostic Instrument Trolley
  const addDiagnosticTrolley = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    for (const sx of [-0.24, 0.24]) {
      for (const sz of [-0.18, 0.18]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.84, 6)), matStainless);
        post.position.set(sx, 0.44, sz);
        g.add(post);
      }
    }
    for (const sy of [0.28, 0.82]) {
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.03, 0.4)), matStainless);
      shelf.position.y = sy;
      g.add(shelf);
    }
    const tray = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.022, 0.2)), matFrostSteel);
    tray.position.set(-0.08, 0.848, 0.02);
    const bottleA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8)), matAmber);
    bottleA.position.set(0.14, 0.895, -0.08);
    const bottleB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 8)), matCobalt);
    bottleB.position.set(0.16, 0.885, 0.06);
    g.add(tray, bottleA, bottleB);
    root.add(g);
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.25, maxZ: z + 0.25, active: true });
    return g;
  };

  // Wheeled Cardiology ECG Monitor Cart (Doctor Room 4)
  const addEcgCart = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.72, 0.46)), matCreamPanel);
    base.position.y = 0.42;
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.06, 0.5)), matDarkMetal);
    plinth.position.y = 0.06;
    const monitorBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.38, 0.38)), matDarkMetal);
    monitorBox.position.set(0, 0.98, 0);
    const ecgFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.38, 0.28)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createEcgMonitorTexture()),
          emissive: 0x0b2a19,
          emissiveIntensity: 0.42,
          roughness: 0.34,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    ecgFace.position.set(0, 0.99, 0.194);
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.012, 0.16)), matPaper);
    strip.position.set(-0.14, 0.79, 0.22);
    g.add(base, plinth, monitorBox, ecgFace, strip);
    root.add(g);
    colliders.push({ minX: x - 0.32, maxX: x + 0.32, minZ: z - 0.3, maxZ: z + 0.3, active: true });
    return g;
  };

  // Corridor Wall Handrail / Bumper Rail
  const addCorridorHandrail = (x1: number, z1: number, x2: number, z2: number, y = 0.96) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.08, len)), matWood);
    rail.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    rail.rotation.y = Math.atan2(dx, dz);
    root.add(rail);
  };

  const addIvStand = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6)), matDarkMetal);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.95, 6)), matStainless);
    pole.position.y = 1.0;
    const bag = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.22, 0.06)), matPaper);
    bag.position.set(0.12, 1.72, 0);
    g.add(base, pole, bag);
    root.add(g);
  };

  const addWheelchair = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.06, 0.52)), matDarkMetal);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 0.05)), matDarkMetal);
    back.position.set(0, 0.78, -0.24);
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.03, 8, 16)), matStainless);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(side * 0.32, 0.34, -0.04);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.48)), matStainless);
      arm.position.set(side * 0.28, 0.68, 0);
      g.add(wheel, arm);
    }
    g.add(seat, back);
    root.add(g);
    displaceableProps.push(g);
    return g;
  };

  const addBathTubAndSinks = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const tubOuter = new THREE.Mesh(track(new THREE.BoxGeometry(1.72, 0.62, 0.86)), matTapeLabel);
    tubOuter.position.y = 0.31;
    const tubInner = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.14, 0.66)), matCobalt);
    tubInner.position.y = 0.58;
    const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8)), matStainless);
    faucet.position.set(-0.75, 0.72, 0);
    g.add(tubOuter, tubInner, faucet);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.88 + Math.abs(Math.sin(rotY)) * 0.45;
    const halfD = Math.abs(Math.sin(rotY)) * 0.88 + Math.abs(Math.cos(rotY)) * 0.45;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addBathroomFixture = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.15, 0.44, 12)), matTapeLabel);
    bowl.position.set(0, 0.22, 0.12);
    const tank = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.48, 0.2)), matTapeLabel);
    tank.position.set(0, 0.62, -0.14);
    g.add(bowl, tank);
    root.add(g);
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, active: true });
  };

  // Wall-Mounted Stainless Male Urinal with Chrome Flush Valve
  const addMaleUrinal = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const backPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.86, 0.06)), matStainless);
    backPlate.position.set(0, 0.98, 0.03);
    const sideWingL = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.72, 0.26)), matStainless);
    sideWingL.position.set(-0.2, 0.96, 0.15);
    const sideWingR = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.72, 0.26)), matStainless);
    sideWingR.position.set(0.2, 0.96, 0.15);
    const basin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 12)), matTapeLabel);
    basin.position.set(0, 0.64, 0.2);
    const drainPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8)), matStainless);
    drainPipe.position.set(0, 0.28, 0.14);
    const flushPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8)), matStainless);
    flushPipe.position.set(0, 1.55, 0.08);
    const flushValve = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.08, 0.09)), matBrass);
    flushValve.position.set(0, 1.62, 0.1);
    g.add(backPlate, sideWingL, sideWingR, basin, drainPipe, flushPipe, flushValve);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.26 + Math.abs(Math.sin(rotY)) * 0.22;
    const halfD = Math.abs(Math.sin(rotY)) * 0.26 + Math.abs(Math.cos(rotY)) * 0.22;
    const cx = x + Math.sin(rotY) * 0.18;
    const cz = z + Math.cos(rotY) * 0.18;
    colliders.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD, active: true });
  };

  const addStainlessTable = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const baseFoot = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.08, 1.1)), matDarkMetal);
    baseFoot.position.y = 0.04;
    const pedCol = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.2, 0.74, 12)), matStainless);
    pedCol.position.y = 0.44;
    const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 2.08)), matStainless);
    tableTop.position.y = 0.84;
    g.add(baseFoot, pedCol, tableTop);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.46 + Math.abs(Math.sin(rotY)) * 1.06;
    const halfD = Math.abs(Math.sin(rotY)) * 0.46 + Math.abs(Math.cos(rotY)) * 1.06;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addMortuaryFreezerBank = (x: number, z: number, bays = 3) => {
    const width = bays * 1.15;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(width, 2.35, 1.05)), matStainless);
    housing.position.y = 1.175;
    g.add(housing);
    for (let b = 0; b < bays; b++) {
      const bx = -width / 2 + 0.575 + b * 1.15;
      for (const dy of [0.58, 1.32, 2.0]) {
        const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.56, 0.05)), matFrostSteel);
        door.position.set(bx, dy, 0.53);
        const latch = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.05, 0.04)), matDarkMetal);
        latch.position.set(bx + 0.3, dy, 0.56);
        g.add(door, latch);
      }
    }
    root.add(g);
    colliders.push({
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - 0.54,
      maxZ: z + 0.54,
      active: true,
    });
  };

  // Collectibles: Notes, Batteries, Keys, Keycards, Fuse, Heavy Torch
  const addNoteProp = (noteId: string, label: string, x: number, y: number, z: number, rotY = 0) => {
    if (state.collectedNotes.has(noteId)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const page1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.008, 0.31)), matPaper);
    page1.position.y = 0.004;
    const page2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.008, 0.29)), matTapeLabel);
    page2.position.set(0.02, 0.013, -0.01);
    page2.rotation.y = 0.18;
    g.add(page1, page2);
    root.add(g);

    registerInteractable(
      noteId,
      'note',
      `Read ${label}`,
      g,
      new THREE.Vector3(x, y + 0.06, z),
      [0.52, 0.42, 0.52],
      'Facility Record',
      noteId
    );
  };

  const addBatteryProp = (id: string, x: number, y: number, z: number) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.09, 0.08)), matDarkMetal);
    pack.position.y = 0.045;
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.02, 0.06)), matTapeLabel);
    cap.position.y = 0.095;
    const termA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    termA.position.set(-0.03, 0.11, 0);
    const termB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matBrass);
    termB.position.set(0.03, 0.11, 0);
    g.add(pack, cap, termA, termB);
    root.add(g);

    registerInteractable(
      id,
      'battery',
      'Collect NiCd Battery Cell',
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.44, 0.44, 0.44],
      'Betamovie Power +1 Cell',
      id
    );
  };

  const addKeyItemProp = (
    id: string,
    label: string,
    subLabel: string,
    x: number,
    y: number,
    z: number,
    variant: 'brass_key' | 'keycard' | 'fuse' | 'torch' | 'crucifix' | 'records'
  ) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);

    if (variant === 'brass_key') {
      const tag = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.012, 0.07)), matTapeLabel);
      tag.position.set(-0.05, 0.012, 0);
      const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.034, 0.008, 6, 12)), matBrass);
      bow.rotation.x = Math.PI / 2;
      bow.position.set(0.05, 0.014, 0);
      const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6)), matBrass);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.12, 0.014, 0);
      g.add(tag, bow, shaft);
    } else if (variant === 'keycard') {
      const card = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.01, 0.11)), matTapeLabel);
      card.position.y = 0.008;
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.162, 0.012, 0.025)), matCobalt);
      stripe.position.set(0, 0.009, -0.028);
      g.add(card, stripe);
    } else if (variant === 'fuse') {
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10)), matTapeLabel);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.034;
      for (const sx of [-0.08, 0.08]) {
        const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.034, 0.035, 10)), matBrass);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(sx, 0.034, 0);
        g.add(cap);
      }
      g.add(body);
    } else if (variant === 'crucifix') {
      const cloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.008, 0.16)), matFireRed);
      cloth.position.y = 0.004;
      const vBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.034, 0.022, 0.24)), matBrass);
      vBeam.position.y = 0.02;
      const hBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.022, 0.034)), matBrass);
      hBeam.position.set(0, 0.022, -0.045);
      const loop = new THREE.Mesh(track(new THREE.TorusGeometry(0.018, 0.005, 6, 10)), matBrass);
      loop.rotation.x = Math.PI / 2;
      loop.position.set(0, 0.02, -0.13);
      g.add(cloth, vBeam, hBeam, loop);
    } else if (variant === 'records') {
      const dossier = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.044, 0.34)), matTapeLabel);
      dossier.position.y = 0.022;
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(0.284, 0.014, 0.06)), matFireRed);
      band.position.set(0, 0.042, 0.02);
      const sheet = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.012, 0.3)), matPaper);
      sheet.position.set(0.01, 0.046, -0.01);
      sheet.rotation.y = 0.08;
      g.add(dossier, band, sheet);
    } else {
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.046, 0.28, 12)), matTorchAlloy);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.048;
      const head = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.046, 0.1, 14)), matDarkMetal);
      head.rotation.z = Math.PI / 2;
      head.position.set(0.17, 0.048, 0);
      g.add(body, head);
    }

    root.add(g);
    registerInteractable(
      id,
      'item',
      `Collect ${label}`,
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.48, 0.44, 0.48],
      subLabel,
      id
    );
  };

  // Mutilated child silhouette used by the deceiver Marbas (split brow + bleeding eye sockets)
  const addMarbasAnchor = (id: string, x: number, z: number, rotY = 0, initialVisible = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.visible = initialVisible;

    const gownMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2226,
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    const fleshMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b3332,
        roughness: 0.85,
      })
    );
    const bloodCutMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x7f1111,
      })
    );
    const eyeGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xb91c1c,
      })
    );

    const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.24, 0.88, 10)), gownMat);
    skirt.position.y = 0.56;
    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.36, 0.16)), gownMat);
    torso.position.y = 1.06;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.125, 10, 10)), fleshMat);
    head.position.set(0, 1.34, 0.02);
    head.rotation.z = 0.22;

    // Opened cranial incision across forehead & dark bleeding eye streaks
    const scalpSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.022, 0.19)), bloodCutMat);
    scalpSeam.position.set(0, 1.4, 0.04);
    for (const ex of [-0.042, 0.042]) {
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.015, 6, 6)), eyeGlowMat);
      eye.position.set(ex, 1.33, 0.13);
      const tear = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.055, 0.01)), bloodCutMat);
      tear.position.set(ex, 1.29, 0.132);
      g.add(eye, tear);
    }
    for (const ax of [-0.18, 0.18]) {
      const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.026, 0.48, 8)), fleshMat);
      arm.position.set(ax, 0.92, 0.04);
      arm.rotation.z = ax < 0 ? 0.14 : -0.14;
      g.add(arm);
    }

    g.add(skirt, torso, head, scalpSeam);
    root.add(g);
    marbasAnchors[id] = g;
    return g;
  };

  // Faint floating infant shadow silhouette visible on observation glass & mirrors (1976-Delta cue)
  const addBabyReflectionShadow = (x: number, y: number, z: number, rotY = 0) => {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: 0x050709,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 10, 10)), mat);
    body.scale.set(0.75, 1.25, 0.15);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 10)), mat);
    head.scale.set(0.9, 0.95, 0.15);
    head.position.set(0.03, 0.16, 0);
    g.add(body, head);
    root.add(g);
    babyReflectionMeshes.push(body, head);
  };

  // Dried crimson hand-smudge decal on padded seclusion walls
  const matHandSmudge = track(
    new THREE.MeshStandardMaterial({
      map: track(createBloodHandSmudgeTexture()),
      transparent: true,
      opacity: 0.9,
      roughness: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const addHandSmudgeDecal = (x: number, y: number, z: number, rotY: number) => {
    const smudge = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.62)), matHandSmudge);
    smudge.position.set(x, y, z);
    smudge.rotation.y = rotY;
    root.add(smudge);
  };

  // Subtle translucent ghostly tableau silhouette shown after uncovering Elizabeth / Elena's final site
  const addGhostTableau = (id: string, x: number, y: number, z: number, rotY: number, isChild: boolean, visible: boolean) => {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: isChild ? 0xb4c7d9 : 0xcbd5e1,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.visible = visible;
    const h = isChild ? 0.92 : 1.32;
    const gown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.24, h, 10)), mat);
    gown.position.y = h * 0.5;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(isChild ? 0.11 : 0.125, 10, 10)), mat);
    head.position.y = h + 0.14;
    g.add(gown, head);
    if (!isChild) {
      // Faint cradled bundle for Elena V. & her child
      const bundle = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 8, 8)), mat);
      bundle.scale.set(1.2, 0.85, 0.85);
      bundle.position.set(0.06, h * 0.76, 0.14);
      g.add(bundle);
    }
    root.add(g);
    tableauAnchors[id] = g;
    return g;
  };

  const addFuseBox = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetId: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.54, 0.12)), matDarkMetal);
    const cover = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.46, 0.03)), matMetal);
    cover.position.z = 0.065;
    const ledMat = track(
      new THREE.MeshBasicMaterial({
        color: state.solvedPuzzles.has(targetId) || state.directorsPass ? 0x62e894 : 0xe06d44,
      })
    );
    const led = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.032, 0.02)), ledMat);
    led.position.set(0, 0.16, 0.082);
    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.14, 0.05)), matBrass);
    lever.position.set(0.12, -0.02, 0.09);
    g.userData.ledMat = ledMat;
    g.add(box, cover, led, lever);
    root.add(g);
    registerInteractable(
      id,
      'fuse_box',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.72, 0.9, 0.65],
      subLabel,
      targetId
    );
  };

  const addKeypadPanel = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetId: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.34, 0.06)), matDarkMetal);
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.26, 0.02)), matStainless);
    plate.position.z = 0.036;
    const ledMat = track(
      new THREE.MeshBasicMaterial({
        color: state.solvedPuzzles.has(targetId) || state.directorsPass ? 0x5ee090 : 0xd98e3b,
      })
    );
    const led = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.03, 0.015)), ledMat);
    led.position.set(0, 0.09, 0.048);
    g.userData.ledMat = ledMat;
    g.add(box, plate, led);
    root.add(g);

    registerInteractable(
      id,
      'keypad',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.64, 0.72, 0.64],
      subLabel,
      targetId
    );
  };

  const addBreakerCabinet = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetId: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const cabinet = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.04, 0.14)), matDarkMetal);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.94, 0.04)), matMetal);
    door.position.z = 0.075;
    const pilotMat = track(
      new THREE.MeshBasicMaterial({
        color: state.solvedPuzzles.has(targetId) || state.directorsPass ? 0x62e894 : 0xe06d44,
      })
    );
    const pilot = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 8, 8)), pilotMat);
    pilot.position.set(0.2, 0.34, 0.1);
    const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.05)), matBrass);
    handle.position.set(0.24, 0, 0.11);
    g.userData.pilotMat = pilotMat;
    g.add(cabinet, door, pilot, handle);
    root.add(g);

    registerInteractable(
      id,
      'breaker',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.95, 1.2, 0.75],
      subLabel,
      targetId
    );
  };

  const addDoorPortal = (
    id: string,
    x: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetZone: ZoneId,
    mat: THREE.Material = matMetal,
    locked = false,
    baseY = 0,
    options?: {
      singleWidth?: number;
      kickplateBrass?: boolean;
      frostedGlass?: boolean;
      hollowViewport?: boolean;
      doorLabel?: string;
    }
  ) => {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const singleW = options?.singleWidth;
    if (singleW) {
      const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.72, 0.24)), matTrim);
      frameL.position.set(-singleW / 2 - 0.05, 1.36, 0);
      const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.72, 0.24)), matTrim);
      frameR.position.set(singleW / 2 + 0.05, 1.36, 0);
      const header = new THREE.Mesh(track(new THREE.BoxGeometry(singleW + 0.22, 0.16, 0.24)), matTrim);
      header.position.set(0, 2.68, 0);
      const leaf = buildDoorLeaf(singleW, mat, {
        hasViewport: true,
        hollowViewport: options?.hollowViewport,
        astragal: false,
        isDouble: false,
        kickplateBrass: options?.kickplateBrass ?? true,
        frostedGlass: options?.frostedGlass,
      });
      leaf.position.set(-singleW / 2, 0, 0);
      g.add(frameL, frameR, header, leaf);

      if (options?.doorLabel) {
        const lblTex = track(
          createSignPlateTexture(options.doorLabel, {
            bg: '#404540',
            fg: '#e5e2d9',
            border: '#757a72',
            fontPx: 38,
          })
        );
        const lblMat = track(
          new THREE.MeshStandardMaterial({
            map: lblTex,
            roughness: 0.7,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.15)), lblMat);
        plaque.position.set(0, options?.hollowViewport ? 2.3 : 2.16, 0.044);
        g.add(plaque);
      }

      root.add(g);
      registerInteractable(
        id,
        'door',
        locked ? `${label} [Locked]` : label,
        g,
        new THREE.Vector3(x, baseY + 1.3, z),
        [1.8, 2.7, 1.8],
        subLabel,
        targetZone
      );
      return;
    }

    const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matTrim);
    frameL.position.set(-0.94, 1.36, 0);
    const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matTrim);
    frameR.position.set(0.94, 1.36, 0);
    const header = new THREE.Mesh(track(new THREE.BoxGeometry(2.02, 0.16, 0.24)), matTrim);
    header.position.set(0, 2.68, 0);

    const leftLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      hollowViewport: options?.hollowViewport,
      astragal: true,
      isDouble: true,
      kickplateBrass: options?.kickplateBrass,
      frostedGlass: options?.frostedGlass,
    });
    leftLeaf.position.set(-0.87, 0, 0);
    const rightLeaf = buildDoorLeaf(0.87, mat, {
      hasViewport: true,
      hollowViewport: options?.hollowViewport,
      astragal: false,
      isDouble: true,
      kickplateBrass: options?.kickplateBrass,
      frostedGlass: options?.frostedGlass,
    });
    rightLeaf.position.set(0.87, 0, 0);
    rightLeaf.rotation.y = Math.PI;
    g.add(frameL, frameR, header, leftLeaf, rightLeaf);

    if (options?.doorLabel) {
      const lblTex = track(
        createSignPlateTexture(options.doorLabel, {
          bg: '#404540',
          fg: '#e5e2d9',
          border: '#757a72',
          fontPx: 38,
        })
      );
      const lblMat = track(
        new THREE.MeshStandardMaterial({
          map: lblTex,
          roughness: 0.7,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.15)), lblMat);
      plaque.position.set(-0.44, options?.hollowViewport ? 2.3 : 2.16, 0.044);
      g.add(plaque);
    }

    root.add(g);

    registerInteractable(
      id,
      'door',
      locked ? `${label} [Locked]` : label,
      g,
      new THREE.Vector3(x, baseY + 1.3, z),
      [2.1, 2.7, 1.9],
      subLabel,
      targetZone
    );
  };

  // Shared Floor 2X / Mental Ward architectural helpers
  const addFloor2Threshold = (axis: 'x' | 'z', cx: number, cz: number, length: number, mat: THREE.Material = matBrass) => {
    const geo = track(
      axis === 'x' ? new THREE.BoxGeometry(length, 0.016, 0.18) : new THREE.BoxGeometry(0.18, 0.016, length)
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0.008, cz);
    root.add(mesh);
  };

  const addAmberBulkhead = (
    x: number,
    y: number,
    z: number,
    rotY = 0,
    intensity = 0.68,
    distance = 7.2,
    options?: { emergency?: boolean; circuitId?: string; roomBounds?: RoomLightBounds[] }
  ) => {
    const emergency = Boolean(options?.emergency);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const cage = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.14, 0.09)), matDarkMetal);
    const lensMat = track(new THREE.MeshBasicMaterial({ color: emergency ? 0xd9822b : 0x0b0d0e }));
    const lens = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.08, 0.04)), lensMat);
    lens.position.z = 0.042;
    g.add(cage, lens);
    root.add(g);

    const scaledIntensity = isTopFloor
      ? Math.min(8.5, Math.max(4.5, intensity * 6.0))
      : Math.min(6.2, Math.max(2.8, intensity * 4.4));
    const emergIntensity = emergency ? Math.min(1.6, intensity * 1.45) : 0;
    const initIntensity = state.generatorOn ? scaledIntensity : emergIntensity;
    const light = new THREE.SpotLight(
      0xf39c38,
      initIntensity,
      isTopFloor ? Math.min(distance * 1.85, 15.5) : Math.min(distance * 1.25, 9.6),
      isTopFloor ? Math.PI * 0.46 : Math.PI * 0.39,
      isTopFloor ? 0.45 : 0.76,
      isTopFloor ? 1.18 : 1.8
    );
    light.castShadow = false;
    light.shadow.mapSize.set(512, 512);
    light.shadow.bias = -0.0012;
    light.shadow.normalBias = 0.03;
    light.shadow.camera.near = 0.35;
    light.shadow.camera.far = Math.max(8, isTopFloor ? Math.min(distance * 1.85, 15.5) : Math.min(distance * 1.25, 9.6));
    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    light.position.set(x + sinR * 0.22, y - 0.1, z + cosR * 0.22);
    light.target.position.set(x + sinR * 1.35, 0, z + cosR * 1.35);
    root.add(light, light.target);

    const poolX = x + sinR * 1.25;
    const poolZ = z + cosR * 1.25;
    const floorPoolBaseOpacity = 0.14;
    const builtPool = createClippedFloorPoolMesh(
      poolX,
      poolZ,
      1.65,
      1.75,
      rotY,
      textures.floorLightPoolBulkhead,
      0xf39c38,
      state.generatorOn ? floorPoolBaseOpacity : emergIntensity > 0 ? floorPoolBaseOpacity * 0.35 : 0,
      options?.roomBounds,
      poolX,
      poolZ
    );
    const floorPoolMesh = builtPool?.mesh;
    const floorPoolMat = builtPool?.mat;

    flickerLights.push({
      light,
      bulbMesh: lens,
      bulbMat: lensMat,
      floorPoolMesh,
      floorPoolMat,
      floorPoolBaseOpacity,
      baseIntensity: scaledIntensity,
      emergencyIntensity: emergIntensity,
      speed: 1.9,
      phase: Math.random() * Math.PI * 2,
      active: true,
      circuitId: options?.circuitId,
      requiresGenerator: !emergency,
      unstableFlicker: true,
      flickerMode: 'incandescent',
      ballastHealth: 0.72,
      sputterTimer: 0,
      nextSputterCooldown: 6 + Math.random() * 14,
      restrikeTimer: 0,
      cutoutTimer: 0,
      nextCutoutCooldown: 14 + Math.random() * 16,
      buzzCooldown: 0,
      litColorHex: 0xf39c38,
      roomBounds: options?.roomBounds,
    });
  };

  const addBoardedWindow = (wx: number, wy: number, wz: number, rotY: number, w = 2.0, h = 1.55, barred = false) => {
    addExteriorWindow(wx, wy, wz, rotY, w, h);
    const bg = new THREE.Group();
    bg.position.set(wx, wy, wz);
    bg.rotation.y = rotY;
    if (barred) {
      const barCount = Math.max(3, Math.round(w / 0.34));
      for (let i = 0; i < barCount; i++) {
        const bx = -w / 2 + 0.18 + (i / Math.max(1, barCount - 1)) * (w - 0.36);
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, h - 0.12, 6)), matDarkMetal);
        bar.position.set(bx, 0, 0.115);
        bg.add(bar);
      }
    }
    const plankOffsets = [
      { y: 0.42, rz: 0.06 },
      { y: 0.02, rz: -0.05 },
      { y: -0.4, rz: 0.07 },
    ];
    for (const p of plankOffsets) {
      const plank = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.22, 0.18, 0.045)), matWood);
      plank.position.set(0, p.y, 0.145);
      plank.rotation.z = p.rz;
      bg.add(plank);
    }
    root.add(bg);
  };

  const addPaddedCellLiner = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    doorWall: 'north' | 'south',
    doorCx: number,
    doorW = 1.3
  ) => {
    const padH = 2.75;
    const inset = 0.11;
    const xL = minX + inset;
    const xR = maxX - inset;
    const zN = minZ + inset;
    const zS = maxZ - inset;
    addWall(xL, zN, xL, zS, padH, matPaddedWall, false);
    addWall(xR, zN, xR, zS, padH, matPaddedWall, false);
    if (doorWall === 'south') {
      addWall(xL, zN, xR, zN, padH, matPaddedWall, false);
      addWall(xL, zS, doorCx - doorW / 2, zS, padH, matPaddedWall, false);
      addWall(doorCx + doorW / 2, zS, xR, zS, padH, matPaddedWall, false);
    } else {
      addWall(xL, zS, xR, zS, padH, matPaddedWall, false);
      addWall(xL, zN, doorCx - doorW / 2, zN, padH, matPaddedWall, false);
      addWall(doorCx + doorW / 2, zN, xR, zN, padH, matPaddedWall, false);
    }
  };

  // Shared Ward 2B Seclusion Cell Geometries & Composite Furniture Builders
  const sharedCellBedPlinthGeo = track(new THREE.BoxGeometry(0.84, 0.28, 1.88));
  const sharedCellBedSkirtGeo = track(new THREE.BoxGeometry(0.96, 0.035, 2.0));
  const sharedCellBedBoltGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6));
  const sharedCellBedDeckGeo = track(new THREE.BoxGeometry(0.96, 0.08, 2.04));
  const sharedCellBedHeadGeo = track(new THREE.BoxGeometry(0.98, 0.56, 0.07));
  const sharedCellBedCapGeo = track(new THREE.BoxGeometry(0.98, 0.04, 0.08));
  const sharedCellMattressGeo = track(new THREE.BoxGeometry(0.9, 0.17, 1.92));
  const sharedCellBlanketGeo = track(new THREE.BoxGeometry(0.91, 0.07, 1.24));
  const sharedCellBlanketCuffGeo = track(new THREE.BoxGeometry(0.92, 0.035, 0.22));
  const sharedCellPillowGeo = track(new THREE.BoxGeometry(0.58, 0.11, 0.36));
  const sharedCellLoopGeo = track(new THREE.TorusGeometry(0.035, 0.01, 6, 12));
  const sharedCellStrapGeo = track(new THREE.BoxGeometry(0.05, 0.16, 0.025));

  const addPsychiatricBed = (
    x: number,
    z: number,
    rotY = 0,
    opts?: { messy?: boolean; flippedPillow?: boolean; blanketColor?: 'teal' | 'cobalt' }
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(sharedCellBedPlinthGeo, matDarkMetal);
    plinth.position.y = 0.14;
    const skirt = new THREE.Mesh(sharedCellBedSkirtGeo, matMetal);
    skirt.position.y = 0.0175;
    g.add(plinth, skirt);

    for (const bx of [-0.41, 0.41]) {
      for (const bz of [-0.91, 0.91]) {
        const bolt = new THREE.Mesh(sharedCellBedBoltGeo, matStainless);
        bolt.position.set(bx, 0.032, bz);
        g.add(bolt);
      }
    }

    const deck = new THREE.Mesh(sharedCellBedDeckGeo, matMetal);
    deck.position.y = 0.31;
    const headboard = new THREE.Mesh(sharedCellBedHeadGeo, matDarkMetal);
    headboard.position.set(0, 0.59, -0.98);
    const headCap = new THREE.Mesh(sharedCellBedCapGeo, matStainless);
    headCap.position.set(0, 0.88, -0.98);
    const mattress = new THREE.Mesh(sharedCellMattressGeo, matTapeLabel);
    mattress.position.set(0, 0.435, 0.02);

    const blanketMat = opts?.blanketColor === 'cobalt' ? matCobalt : matTeal;
    const blanket = new THREE.Mesh(sharedCellBlanketGeo, blanketMat);
    blanket.position.set(opts?.messy ? 0.03 : 0, 0.54, 0.34);
    if (opts?.messy) blanket.rotation.y = 0.08;
    const blanketCuff = new THREE.Mesh(sharedCellBlanketCuffGeo, matPaper);
    blanketCuff.position.set(opts?.messy ? 0.02 : 0, 0.558, -0.2);
    if (opts?.messy) blanketCuff.rotation.y = 0.08;

    const pillow = new THREE.Mesh(sharedCellPillowGeo, matPaper);
    pillow.position.set(opts?.flippedPillow ? 0.08 : 0, 0.56, opts?.flippedPillow ? -0.62 : -0.66);
    if (opts?.flippedPillow) pillow.rotation.y = -0.24;

    g.add(deck, headboard, headCap, mattress, blanket, blanketCuff, pillow);

    // Side anti-ligature restraint anchor loops & leather cuff straps
    for (const sx of [-0.48, 0.48]) {
      for (const sz of [-0.42, 0.06, 0.54]) {
        const loop = new THREE.Mesh(sharedCellLoopGeo, matStainless);
        loop.rotation.y = Math.PI / 2;
        loop.position.set(sx, 0.31, sz);
        g.add(loop);
      }
      const strap = new THREE.Mesh(sharedCellStrapGeo, matVintageBronze);
      strap.position.set(sx < 0 ? sx - 0.015 : sx + 0.015, 0.27, 0.06);
      strap.rotation.z = sx < 0 ? 0.25 : -0.25;
      g.add(strap);
    }

    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.52 + Math.abs(Math.sin(rotY)) * 1.05;
    const halfD = Math.abs(Math.sin(rotY)) * 0.52 + Math.abs(Math.cos(rotY)) * 1.05;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const sharedSanitaryBodyGeo = track(new THREE.BoxGeometry(0.62, 0.78, 0.54));
  const sharedSanitaryBasinGeo = track(new THREE.BoxGeometry(0.42, 0.04, 0.3));
  const sharedSanitarySpoutGeo = track(new THREE.CylinderGeometry(0.018, 0.022, 0.09, 8));
  const sharedSanitaryValveGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 8));
  const sharedSanitaryBowlGeo = track(new THREE.CylinderGeometry(0.18, 0.15, 0.38, 12));
  const sharedSanitaryRimGeo = track(new THREE.CylinderGeometry(0.14, 0.11, 0.04, 12));
  const sharedMirrorFrameGeo = track(new THREE.BoxGeometry(0.5, 0.64, 0.024));
  const sharedMirrorPlateGeo = track(new THREE.BoxGeometry(0.42, 0.56, 0.016));

  const addSeclusionSanitaryUnit = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(sharedSanitaryBodyGeo, matStainless);
    body.position.y = 0.39;
    const basin = new THREE.Mesh(sharedSanitaryBasinGeo, matDarkMetal);
    basin.position.set(0, 0.775, 0.04);
    const spout = new THREE.Mesh(sharedSanitarySpoutGeo, matStainless);
    spout.position.set(0, 0.825, -0.14);
    const valveL = new THREE.Mesh(sharedSanitaryValveGeo, matTorchAlloy);
    valveL.position.set(-0.08, 0.792, -0.15);
    const valveR = new THREE.Mesh(sharedSanitaryValveGeo, matTorchAlloy);
    valveR.position.set(0.08, 0.792, -0.15);
    const bowl = new THREE.Mesh(sharedSanitaryBowlGeo, matStainless);
    bowl.position.set(0, 0.21, 0.38);
    const rim = new THREE.Mesh(sharedSanitaryRimGeo, matDarkMetal);
    rim.position.set(0, 0.39, 0.38);

    const mirrorFrame = new THREE.Mesh(sharedMirrorFrameGeo, matDarkMetal);
    mirrorFrame.position.set(0, 1.44, -0.25);
    const mirrorPlate = new THREE.Mesh(sharedMirrorPlateGeo, matStainless);
    mirrorPlate.position.set(0, 1.44, -0.238);

    g.add(body, basin, spout, valveL, valveR, bowl, rim, mirrorFrame, mirrorPlate);
    root.add(g);

    const cx = x + Math.sin(rotY) * 0.14;
    const cz = z + Math.cos(rotY) * 0.14;
    const halfW = Math.abs(Math.cos(rotY)) * 0.34 + Math.abs(Math.sin(rotY)) * 0.44;
    const halfD = Math.abs(Math.sin(rotY)) * 0.34 + Math.abs(Math.cos(rotY)) * 0.44;
    colliders.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD, active: true });
  };

  const sharedCellDeskTopGeo = track(new THREE.BoxGeometry(1.04, 0.045, 0.54));
  const sharedCellDeskLegGeo = track(new THREE.BoxGeometry(0.07, 0.72, 0.48));
  const sharedCellDeskFlangeGeo = track(new THREE.BoxGeometry(0.16, 0.025, 0.54));
  const sharedCellDeskShelfGeo = track(new THREE.BoxGeometry(0.86, 0.03, 0.42));
  const sharedCellStoolBaseGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 10));
  const sharedCellStoolPostGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 10));
  const sharedCellStoolSeatGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 14));
  const sharedCellTrayGeo = track(new THREE.BoxGeometry(0.38, 0.022, 0.26));
  const sharedCellTrayWellGeo = track(new THREE.BoxGeometry(0.15, 0.012, 0.19));
  const sharedCellCupGeo = track(new THREE.CylinderGeometry(0.038, 0.03, 0.1, 10));
  const sharedCellLinenGeo = track(new THREE.BoxGeometry(0.24, 0.07, 0.2));
  const sharedCellSheetGeo = track(new THREE.BoxGeometry(0.2, 0.008, 0.26));

  const addBoltedCellDesk = (
    x: number,
    z: number,
    rotY = 0,
    opts?: { hasTray?: boolean; hasCup?: boolean; hasLinen?: boolean; hasSheet?: boolean; messyTray?: boolean }
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const deskTop = new THREE.Mesh(sharedCellDeskTopGeo, matMetal);
    deskTop.position.y = 0.74;
    const legL = new THREE.Mesh(sharedCellDeskLegGeo, matDarkMetal);
    legL.position.set(-0.46, 0.36, 0);
    const legR = new THREE.Mesh(sharedCellDeskLegGeo, matDarkMetal);
    legR.position.set(0.46, 0.36, 0);
    const flangeL = new THREE.Mesh(sharedCellDeskFlangeGeo, matDarkMetal);
    flangeL.position.set(-0.46, 0.0125, 0);
    const flangeR = new THREE.Mesh(sharedCellDeskFlangeGeo, matDarkMetal);
    flangeR.position.set(0.46, 0.0125, 0);
    const cubby = new THREE.Mesh(sharedCellDeskShelfGeo, matDarkMetal);
    cubby.position.set(0, 0.46, -0.02);

    const stoolBase = new THREE.Mesh(sharedCellStoolBaseGeo, matDarkMetal);
    stoolBase.position.set(-0.08, 0.015, 0.44);
    const stoolPost = new THREE.Mesh(sharedCellStoolPostGeo, matDarkMetal);
    stoolPost.position.set(-0.08, 0.22, 0.44);
    const stoolSeat = new THREE.Mesh(sharedCellStoolSeatGeo, matStainless);
    stoolSeat.position.set(-0.08, 0.45, 0.44);

    g.add(deskTop, legL, legR, flangeL, flangeR, cubby, stoolBase, stoolPost, stoolSeat);

    if (opts?.hasTray !== false) {
      const tray = new THREE.Mesh(sharedCellTrayGeo, matCreamPanel);
      tray.position.set(-0.18, 0.774, opts?.messyTray ? 0.06 : 0.02);
      if (opts?.messyTray) tray.rotation.y = 0.28;
      const well = new THREE.Mesh(sharedCellTrayWellGeo, matFrostSteel);
      well.position.set(-0.24, 0.785, opts?.messyTray ? 0.06 : 0.02);
      if (opts?.messyTray) well.rotation.y = 0.28;
      g.add(tray, well);
    }
    if (opts?.hasCup !== false) {
      const cup = new THREE.Mesh(sharedCellCupGeo, matTeal);
      cup.position.set(0.12, 0.812, -0.06);
      g.add(cup);
    }
    if (opts?.hasLinen) {
      const linen = new THREE.Mesh(sharedCellLinenGeo, matTapeLabel);
      linen.position.set(0.28, 0.51, -0.02);
      g.add(linen);
    }
    if (opts?.hasSheet) {
      const sheet = new THREE.Mesh(sharedCellSheetGeo, matPaper);
      sheet.position.set(0.26, 0.766, 0.04);
      sheet.rotation.y = -0.18;
      g.add(sheet);
    }

    root.add(g);
    const cx = x + Math.sin(rotY) * 0.16;
    const cz = z + Math.cos(rotY) * 0.16;
    const halfW = Math.abs(Math.cos(rotY)) * 0.54 + Math.abs(Math.sin(rotY)) * 0.46;
    const halfD = Math.abs(Math.sin(rotY)) * 0.54 + Math.abs(Math.cos(rotY)) * 0.46;
    colliders.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD, active: true });
  };

  const sharedSecVentFrameGeo = track(new THREE.BoxGeometry(0.56, 0.024, 0.56));
  const sharedSecVentLouverGeo = track(new THREE.BoxGeometry(0.44, 0.028, 0.038));

  const addCellCeilingVent = (cx: number, cz: number, rotY = 0) => {
    const vg = new THREE.Group();
    vg.position.set(cx, 3.588, cz);
    vg.rotation.y = rotY;
    const frame = new THREE.Mesh(sharedSecVentFrameGeo, matDarkMetal);
    vg.add(frame);
    for (const lz of [-0.15, -0.05, 0.05, 0.15]) {
      const louver = new THREE.Mesh(sharedSecVentLouverGeo, matStainless);
      louver.position.set(0, -0.004, lz);
      vg.add(louver);
    }
    root.add(vg);
    placedCeilingVents.push({ group: vg, halfSize: 0.28 });
  };

  // ============================================================================
  // ZONE ROUTING: FLOOR PLAN 1X | FLOOR 2X | MENTAL WARD | WINGS
  // ============================================================================
  let spawnPos = new THREE.Vector3(2.4, 1.65, 16.2);
  let spawnYaw = 0;
  const defaultSurface: FloorSurface = 'tile';
  const fogDensity =
    zoneId === 'mortuary'
      ? 0.026
      : zoneId === 'second_floor' || zoneId === 'mental_ward'
        ? 0.023
        : 0.024;
  const ambientIntensity =
    zoneId === 'second_floor' || zoneId === 'mental_ward' ? 0.011 : 0.009;

  const isSetActive = (cid: string) =>
    Boolean((state.generatorOn || state.directorsPass) && state.activeLightSwitches?.has(cid));

  if (zoneId === 'first_floor' || zoneId === 'inpatient_wing') {
    // Shared First-Floor Realism Geometries & Helpers (reused across standalone 1F zones)
    const sharedThresholdGeoX = track(new THREE.BoxGeometry(1, 0.008, 0.22));
    const sharedVentBezelGeo = track(new THREE.BoxGeometry(0.54, 0.022, 0.54));
    const sharedVentLouverGeo = track(new THREE.BoxGeometry(0.42, 0.026, 0.04));
    const sharedRadFinGeo = track(new THREE.BoxGeometry(0.06, 0.56, 0.14));
    const sharedRadPipeGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.84, 8));
    const sharedFireBoxGeo = track(new THREE.BoxGeometry(0.28, 0.66, 0.14));
    const sharedFireGlassGeo = track(new THREE.BoxGeometry(0.2, 0.46, 0.02));
    const sharedFireTankGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 10));
    const exitSignTex = track(
      createSignPlateTexture('EXIT', { bg: '#2b0909', fg: '#f08078', border: '#6c726b', fontPx: 54 })
    );
    const exitSignMat = track(
      new THREE.MeshStandardMaterial({
        map: exitSignTex,
        emissive: 0x3b0909,
        emissiveIntensity: 0.45,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const sharedExitBoxGeo = track(new THREE.BoxGeometry(0.44, 0.2, 0.08));
    const sharedExitFaceGeo = track(new THREE.PlaneGeometry(0.38, 0.14));
    const sharedPlanterSoilMat = track(
      new THREE.MeshStandardMaterial({ color: 0x26211b, roughness: 0.96, metalness: 0.0 })
    );

    const addFloorThreshold = (
      axis: 'x' | 'z',
      cx: number,
      cz: number,
      width: number,
      mat: THREE.Material = matBrass
    ) => {
      const strip = new THREE.Mesh(sharedThresholdGeoX, mat);
      strip.scale.set(width, 1, 1);
      strip.position.set(cx, 0.004, cz);
      if (axis === 'z') strip.rotation.y = Math.PI / 2;
      root.add(strip);
    };

    const addCeilingVent = (cx: number, cz: number, rotY = 0) => {
      const vg = new THREE.Group();
      vg.position.set(cx, 3.589, cz);
      vg.rotation.y = rotY;
      const bezel = new THREE.Mesh(sharedVentBezelGeo, matCreamPanel);
      vg.add(bezel);
      for (const lz of [-0.14, 0, 0.14]) {
        const louver = new THREE.Mesh(sharedVentLouverGeo, matDarkMetal);
        louver.position.set(0, -0.002, lz);
        vg.add(louver);
      }
      root.add(vg);
      placedCeilingVents.push({ group: vg, halfSize: 0.27 });
    };

    const addWallRadiator = (cx: number, cz: number, rotY = 0) => {
      const rg = new THREE.Group();
      rg.position.set(cx, 0, cz);
      rg.rotation.y = rotY;
      const topPipe = new THREE.Mesh(sharedRadPipeGeo, matCreamPanel);
      topPipe.rotation.z = Math.PI / 2;
      topPipe.position.y = 0.62;
      const botPipe = new THREE.Mesh(sharedRadPipeGeo, matCreamPanel);
      botPipe.rotation.z = Math.PI / 2;
      botPipe.position.y = 0.14;
      rg.add(topPipe, botPipe);
      for (let i = 0; i < 7; i++) {
        const fin = new THREE.Mesh(sharedRadFinGeo, matCreamPanel);
        fin.position.set(-0.36 + i * 0.12, 0.38, 0);
        rg.add(fin);
      }
      const valve = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 8)), matBrass);
      valve.position.set(0.44, 0.14, 0);
      rg.add(valve);
      root.add(rg);
    };

    const addFireCabinet = (cx: number, y: number, cz: number, rotY = 0) => {
      const fg = new THREE.Group();
      fg.position.set(cx, y, cz);
      fg.rotation.y = rotY;
      const box = new THREE.Mesh(sharedFireBoxGeo, matFireRed);
      const tank = new THREE.Mesh(sharedFireTankGeo, matFireRed);
      tank.position.set(0, -0.04, 0.02);
      const glass = new THREE.Mesh(sharedFireGlassGeo, matServiceGlass);
      glass.position.set(0, 0.02, 0.072);
      const latch = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.09, 0.03)), matStainless);
      latch.position.set(0.11, 0, 0.075);
      fg.add(box, tank, glass, latch);
      root.add(fg);
    };

    const addExitSign = (cx: number, y: number, cz: number, rotY = 0) => {
      const eg = new THREE.Group();
      eg.position.set(cx, y, cz);
      eg.rotation.y = rotY;
      const box = new THREE.Mesh(sharedExitBoxGeo, matStainless);
      const face = new THREE.Mesh(sharedExitFaceGeo, exitSignMat);
      face.position.z = 0.043;
      eg.add(box, face);
      root.add(eg);
    };

    const addPlanterBox = (cx: number, cz: number) => {
      const pg = new THREE.Group();
      pg.position.set(cx, 0, cz);
      const pot = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.44, 0.56)), matExteriorStone);
      pot.position.y = 0.22;
      const rim = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.05, 0.62)), matTrim);
      rim.position.y = 0.44;
      const soil = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.024, 0.48)), sharedPlanterSoilMat);
      soil.position.y = 0.462;
      pg.add(pot, rim, soil);
      for (const [sx, sz, tiltX, tiltZ] of [
        [0, 0, 0.06, -0.05],
        [-0.08, 0.06, -0.18, 0.16],
        [0.08, -0.05, 0.15, -0.18],
      ]) {
        const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.022, 0.68, 6)), matBark);
        stem.position.set(sx, 0.74, sz);
        stem.rotation.set(tiltX, 0, tiltZ);
        const foliage = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.48)), matPineBough);
        foliage.position.set(sx, 0.92, sz);
        foliage.rotation.y = sx * 4 + sz * 3;
        pg.add(stem, foliage);
      }
      root.add(pg);
      colliders.push({ minX: cx - 0.31, maxX: cx + 0.31, minZ: cz - 0.31, maxZ: cz + 0.31, active: true });
    };

    const addTrashBin = (cx: number, cz: number) => {
      const tg = new THREE.Group();
      tg.position.set(cx, 0, cz);
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.15, 0.58, 12)), matStainless);
      body.position.y = 0.29;
      const rim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12)), matDarkMetal);
      rim.position.y = 0.59;
      const sand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12)), matPaper);
      sand.position.y = 0.61;
      tg.add(body, rim, sand);
      root.add(tg);
      colliders.push({ minX: cx - 0.18, maxX: cx + 0.18, minZ: cz - 0.18, maxZ: cz + 0.18, active: true });
    };

    const addPipeRiser = (cx: number, cz: number, withValve = true) => {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.042, 3.56, 8)), matPipeCopper);
      pipe.position.set(cx, 1.78, cz);
      const pipe2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 3.56, 8)), matDarkMetal);
      pipe2.position.set(cx + 0.09, 1.78, cz);
      root.add(pipe, pipe2);
      if (withValve) {
        const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.09, 0.018, 6, 12)), matPipeRed);
        wheel.position.set(cx, 1.38, cz + 0.07);
        root.add(wheel);
      }
    };

    const addCarvedSightlineWindow = (
      axis: 'x' | 'z',
      fixedCoord: number,
      centerAlong: number,
      spanStart: number,
      spanEnd: number,
      w = 2.2,
      h = 1.45,
      cy = 1.82,
      wallMat: THREE.Material = matSageWall
    ) => {
      const wg = new THREE.Group();
      const barT = 0.085;
      const frameD = 0.2;
      const wHalf = w / 2;

      if (axis === 'z') {
        addWall(fixedCoord, spanStart, fixedCoord, centerAlong - wHalf, 3.6, wallMat);
        addWall(fixedCoord, centerAlong + wHalf, fixedCoord, spanEnd, 3.6, wallMat);
        addWall(fixedCoord, centerAlong - wHalf, fixedCoord, centerAlong + wHalf, cy - h / 2, wallMat, true);
        addDoorLintel(fixedCoord, centerAlong - wHalf, fixedCoord, centerAlong + wHalf, cy + h / 2, 3.6, wallMat);
        wg.position.set(fixedCoord, cy, centerAlong);
        wg.rotation.y = Math.PI / 2;
      } else {
        addWall(spanStart, fixedCoord, centerAlong - wHalf, fixedCoord, 3.6, wallMat);
        addWall(centerAlong + wHalf, fixedCoord, spanEnd, fixedCoord, 3.6, wallMat);
        addWall(centerAlong - wHalf, fixedCoord, centerAlong + wHalf, fixedCoord, cy - h / 2, wallMat, true);
        addDoorLintel(centerAlong - wHalf, fixedCoord, centerAlong + wHalf, fixedCoord, cy + h / 2, 3.6, wallMat);
        wg.position.set(centerAlong, cy, fixedCoord);
      }

      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      topBar.position.y = h / 2 - barT / 2;
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      botBar.position.y = -h / 2 + barT / 2;
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      leftBar.position.x = -w / 2 + barT / 2;
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      rightBar.position.x = w / 2 - barT / 2;
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.065, 0.26)), matTrim);
      sill.position.set(0, -h / 2 - 0.015, 0);
      const glass = new THREE.Mesh(
        track(new THREE.BoxGeometry(w - barT * 1.8, h - barT * 1.8, 0.024)),
        matServiceGlass
      );
      const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.042, 0.05)), matDarkMetal);
      const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, h - barT * 1.8, 0.05)), matDarkMetal);
      wg.add(topBar, botBar, leftBar, rightBar, sill, glass, mullionH, mullionV);
      root.add(wg);
    };

    const addTriageTellerWindow = (cx: number, w: number, shattered = false, backingZ?: number) => {
      const x1 = cx - w / 2;
      const x2 = cx + w / 2;
      addWall(x1, 9.6, x2, 9.6, 1.02, matSageWall, true);
      addDoorLintel(x1, 9.6, x2, 9.6, 2.22, 3.6);

      const ledge = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.16, 0.06, 0.36)), matMahogany);
      ledge.position.set(cx, 1.02, 9.6);
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.07, 0.2)), matDarkMetal);
      topBar.position.set(cx, 2.185, 9.6);
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 1.14, 0.2)), matDarkMetal);
      leftBar.position.set(x1 + 0.035, 1.62, 9.6);
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 1.14, 0.2)), matDarkMetal);
      rightBar.position.set(x2 - 0.035, 1.62, 9.6);
      const passTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.022, 0.34)), matStainless);
      passTray.position.set(cx, 1.055, 9.62);
      root.add(ledge, topBar, leftBar, rightBar, passTray);

      if (backingZ !== undefined) {
        const backPane = new THREE.Mesh(
          track(new THREE.BoxGeometry(w - 0.08, 1.16, 0.024)),
          matFrostedWindow
        );
        backPane.position.set(cx, 1.62, backingZ);
        root.add(backPane);
      }

      if (!shattered) {
        const pane = new THREE.Mesh(track(new THREE.BoxGeometry(w - 0.14, 1.12, 0.028)), matServiceGlass);
        pane.position.set(cx, 1.62, 9.6);
        const ringF = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.016, 8, 16)), matBrass);
        ringF.position.set(cx, 1.56, 9.625);
        const ringB = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.016, 8, 16)), matBrass);
        ringB.position.set(cx, 1.56, 9.575);
        root.add(pane, ringF, ringB);
      } else {
        const shardL = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 1.06, 0.028)), matServiceGlass);
        shardL.position.set(cx - w * 0.34, 1.62, 9.6);
        shardL.rotation.z = 0.09;
        const shardR = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 1.04, 0.028)), matServiceGlass);
        shardR.position.set(cx + w * 0.34, 1.63, 9.6);
        shardR.rotation.z = -0.1;
        const shardT = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.54, 0.26, 0.028)), matServiceGlass);
        shardT.position.set(cx, 2.02, 9.6);
        root.add(shardL, shardR, shardT);
      }
    };

    const [gravelRx, gravelRy] = getTexRepeat(matGravel);
    const addCourtyardGroundStrip = (minX: number, maxX: number, minZ: number, maxZ: number) => {
      const w = maxX - minX;
      const d = maxZ - minZ;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const geo = track(new THREE.PlaneGeometry(w, d));
      const posAttr = geo.attributes.position;
      const uvAttr = geo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const wx = cx + posAttr.getX(i);
        const wz = cz - posAttr.getY(i);
        uvAttr.setXY(i, wx / (4.5 * gravelRx), wz / (4.5 * gravelRy));
      }
      uvAttr.needsUpdate = true;
      const mesh = new THREE.Mesh(geo, matGravel);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(cx, -0.04, cz);
      mesh.receiveShadow = !isSoftwareGl;
      root.add(mesh);
    };

    if (zoneId === 'first_floor') {
    // --------------------------------------------------------------------------
    // STANDALONE ZONE: FIRST FLOOR CORE — GRAND LOBBY & MAIN CLINICAL HUB (z: -17.5..+18.4)
    // Open-plan transition at z = +9.6 (no separating doors). Coffered cream plaster
    // ceilings over Lobby halls, sanitary tile in restrooms, weathered acoustic tiles
    // over Clinical Hub & Doctor Suites, and raw concrete inside Power & Utility Plant.
    // --------------------------------------------------------------------------
    addFloorCeiling(-11.0, 11.0, 9.6, 18.4, matTerrazzo, true, 3.6, 0, matCeilingLobby); // Main Waiting Hall
    addFloorCeiling(-17.4, -11.0, 9.6, 13.0, matTerrazzo, true, 3.6, 0, matCeilingLobby); // West Lobby & Restroom Alcove
    addFloorCeiling(-17.4, -11.0, 13.0, 16.8, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Public Restrooms
    surfaceZones.push({ minX: -17.4, maxX: -11.0, minZ: 13.0, maxZ: 16.8, surface: 'tile' });
    addFloorCeiling(11.0, 16.8, 9.6, 13.6, matTerrazzo, true, 3.6, 0, matCeilingLobby); // East Stretcher Elevator Vestibule
    addFloorCeiling(11.0, 16.8, 13.6, 17.4, matTerrazzo, true, 3.6, 0, matCeilingLobby); // Security & Staff Lockers (B-12)

    // --------------------------------------------------------------------------
    // B. GRAND EXPANDED HOSPITAL LOBBY, PUBLIC RESTROOMS, SECURITY,
    //    STAFF LOCKERS ROOM & PATIENT ELEVATOR (z: +9.6..+18.4)
    // --------------------------------------------------------------------------
    // Main South Lobby Wall (z = +18.4) with 4 Large Carved Windows & Double Exit Doors
    addWall(-11.0, 18.4, -8.6, 18.4);
    addWall(-6.4, 18.4, -4.9, 18.4);
    addWall(-2.7, 18.4, -1.05, 18.4);
    addWall(1.05, 18.4, 2.7, 18.4);
    addWall(4.9, 18.4, 6.4, 18.4);
    addWall(8.6, 18.4, 11.0, 18.4);

    for (const wx of [-7.5, -3.8, 3.8, 7.5]) {
      addWall(wx - 1.1, 18.4, wx + 1.1, 18.4, 1.0, matSageWall, true);
      addDoorLintel(wx - 1.1, 18.4, wx + 1.1, 18.4, 2.5, 3.6);
    }

    const addCarvedEntranceWindow = (cx: number, w = 2.2, h = 1.5, cy = 1.75, zPos = 18.4) => {
      const wg = new THREE.Group();
      wg.position.set(cx, cy, zPos);
      const barT = 0.085;
      const frameD = 0.2;
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      topBar.position.y = h / 2 - barT / 2;
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, barT, frameD)), matTrim);
      botBar.position.y = -h / 2 + barT / 2;
      const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      leftBar.position.x = -w / 2 + barT / 2;
      const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(barT, h - barT * 2, frameD)), matTrim);
      rightBar.position.x = w / 2 - barT / 2;
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.18, 0.065, 0.28)), matTrim);
      sill.position.set(0, -h / 2 - 0.015, -0.04);
      const glass = new THREE.Mesh(
        track(new THREE.BoxGeometry(w - barT * 1.8, h - barT * 1.8, 0.025)),
        matServiceGlass
      );
      const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(w - barT * 1.8, 0.045, 0.05)), matDarkMetal);
      const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, h - barT * 1.8, 0.05)), matDarkMetal);
      wg.add(topBar, botBar, leftBar, rightBar, sill, glass, mullionH, mullionV);
      root.add(wg);
    };
    addCarvedEntranceWindow(-7.5);
    addCarvedEntranceWindow(-3.8);
    addCarvedEntranceWindow(3.8);
    addCarvedEntranceWindow(7.5);

    // Door transom opening cleanly carved above Entrance Exit Doors (y: 2.74..3.30 at z = 18.4)
    addDoorLintel(-1.05, 18.4, 1.05, 18.4, 3.3, 3.6);
    const transomTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.2)), matCreamPanel);
    transomTop.position.set(0, 3.27, 18.4);
    const transomBot = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.2)), matCreamPanel);
    transomBot.position.set(0, 2.77, 18.4);
    const transomL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.44, 0.2)), matCreamPanel);
    transomL.position.set(-1.02, 3.02, 18.4);
    const transomR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.44, 0.2)), matCreamPanel);
    transomR.position.set(1.02, 3.02, 18.4);
    const transomMid = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.44, 0.08)), matCreamPanel);
    transomMid.position.set(0, 3.02, 18.39);
    const transomGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.98, 0.44, 0.025)), matServiceGlass);
    transomGlass.position.set(0, 3.02, 18.4);
    root.add(transomTop, transomBot, transomL, transomR, transomMid, transomGlass);

    const hasExitKey = state.inventoryItems.has('item_exit_key') || Boolean(state.directorsPass);
    addDoorPortal(
      'door_entrance_exit',
      0,
      18.4,
      Math.PI,
      'Main Entrance Exit Doors',
      hasExitKey ? 'Exit & Complete Floor 1X Survey' : 'Locked — Main Entrance Exit Key in Cold Storage',
      'first_floor',
      matDoorSage,
      !hasExitKey,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -1.08, maxX: 1.08, minZ: 18.26, maxZ: 18.54, active: true });
    addFloorThreshold('x', 0, 18.36, 2.02, matBrass);
    addExitSign(0, 3.44, 18.28, Math.PI);
    addWallRadiator(-7.5, 18.22, 0);
    addWallRadiator(-3.8, 18.22, 0);
    addWallRadiator(3.8, 18.22, 0);
    addWallRadiator(7.5, 18.22, 0);
    addHangingSign(0, 3.08, 15.6, 0, 'MAIN LOBBY');

    // Architectural Portico Framing Helpers for West Restroom Alcove & East Stretcher Lift Vestibule
    const addPorticoColumn = (px: number, pz: number, size = 0.36, withCollider = true) => {
      const col = new THREE.Group();
      col.position.set(px, 0, pz);
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(size, 3.6, size)), matCreamPanel);
      shaft.position.y = 1.8;
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(size + 0.08, 0.22, size + 0.08)), matTrim);
      plinth.position.y = 0.11;
      const dadoBand = new THREE.Mesh(track(new THREE.BoxGeometry(size + 0.04, 0.06, size + 0.04)), matTrim);
      dadoBand.position.y = 1.04;
      const neckBand = new THREE.Mesh(track(new THREE.BoxGeometry(size + 0.05, 0.06, size + 0.05)), matTrim);
      neckBand.position.y = 2.75;
      const capital = new THREE.Mesh(track(new THREE.BoxGeometry(size + 0.1, 0.14, size + 0.1)), matTrim);
      capital.position.y = 3.53;
      col.add(shaft, plinth, dadoBand, neckBand, capital);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const guard = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 1.38, 0.024)), matDarkMetal);
          guard.position.set(sx * (size / 2 + 0.004), 0.72, sz * (size / 2 + 0.004));
          col.add(guard);
        }
      }
      root.add(col);
      if (withCollider) {
        const half = size / 2 + 0.02;
        colliders.push({
          minX: px - half,
          maxX: px + half,
          minZ: pz - half,
          maxZ: pz + half,
          active: true,
          isWall: true,
        });
      }
    };

    const addPorticoArchTrimZ = (wallX: number, zStart: number, zEnd: number, clearH = 2.75) => {
      const span = zEnd - zStart;
      const midZ = (zStart + zEnd) / 2;
      // Overhead soffit panel & recessed inner casing
      const soffit = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.07, span)), matCreamPanel);
      soffit.position.set(wallX, clearH + 0.015, midZ);
      root.add(soffit);
      // Molded architrave fascia on both Lobby & Alcove faces
      for (const side of [-1, 1]) {
        const headTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.11, span + 0.18)), matTrim);
        headTrim.position.set(wallX + side * 0.125, clearH + 0.06, midZ);
        const frieze = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.045, span + 0.22)), matTrim);
        frieze.position.set(wallX + side * 0.125, 3.54, midZ);
        root.add(headTrim, frieze);
      }
      // Vertical cased jamb liners at south & north ends of the archway
      for (const jz of [zStart + 0.04, zEnd - 0.04]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.27, clearH, 0.08)), matTrim);
        jamb.position.set(wallX, clearH / 2, jz);
        const baseBlock = new THREE.Mesh(track(new THREE.BoxGeometry(0.31, 0.22, 0.12)), matTrim);
        baseBlock.position.set(wallX, 0.11, jz);
        root.add(jamb, baseBlock);
      }
    };

    const addPorticoNorthBeamX = (xStart: number, xEnd: number, zPos: number, clearH = 2.95) => {
      const span = xEnd - xStart;
      const midX = (xStart + xEnd) / 2;
      const beamH = 3.6 - clearH;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(span, beamH, 0.24)), matSageWall);
      body.position.set(midX, clearH + beamH / 2, zPos);
      const soffit = new THREE.Mesh(track(new THREE.BoxGeometry(span, 0.065, 0.28)), matCreamPanel);
      soffit.position.set(midX, clearH + 0.015, zPos);
      root.add(body, soffit);
      for (const side of [-1, 1]) {
        const molding = new THREE.Mesh(track(new THREE.BoxGeometry(span, 0.085, 0.032)), matTrim);
        molding.position.set(midX, clearH + 0.055, zPos + side * 0.135);
        const crown = new THREE.Mesh(track(new THREE.BoxGeometry(span, 0.05, 0.028)), matTrim);
        crown.position.set(midX, 3.55, zPos + side * 0.13);
        root.add(molding, crown);
      }
    };

    // Main Lobby West Wall (x = -11.0, z: 9.6..18.4) with cased portico archway into West Restroom Alcove
    addPorticoColumn(-11.0, 9.6, 0.38, true);
    addPorticoColumn(-17.34, 9.6, 0.24, false); // Engaged west exterior pilaster
    addDoorLintel(-11.0, 9.78, -11.0, 12.8, 2.75, 3.6);
    addPorticoArchTrimZ(-11.0, 9.78, 12.8, 2.75);
    addWall(-11.0, 12.8, -11.0, 18.4);
    addFloorThreshold('z', -11.0, 11.29, 2.86, matBrass);
    addRoomPlaque(-10.85, 3.12, 11.29, Math.PI / 2, 'RESTROOMS');

    // West Lobby Alcove (z: 9.6..13.0) & Men's / Women's Public Restrooms (x: -17.4..-11.0, z: 13.0..16.8)
    addWall(-17.4, 9.6, -17.4, 16.8);
    addWall(-17.4, 16.8, -11.0, 16.8);
    addWall(-14.2, 13.0, -14.2, 16.8); // Divider between Men's & Women's Restrooms
    // Cased overhead north portico beam & brass threshold into West Outpatient Corridor (z = +9.6)
    addPorticoNorthBeamX(-17.28, -11.18, 9.6, 2.95);
    addFloorThreshold('x', -14.2, 9.6, 6.0, matBrass);

    // Men's Restroom (x: -17.4..-14.2, z: 13.0..16.8)
    addWall(-17.4, 13.0, -16.4, 13.0);
    addWall(-15.2, 13.0, -14.2, 13.0);
    addSwingingDoor('swing_mens_restroom', 'x', -15.8, 13.0, 1.2, matWood, 'Men’s Public Restroom', {
      swingDir: -1,
    });
    addFloorThreshold('x', -15.8, 13.0, 1.14, matBrass);
    addRoomPlaque(-15.8, 2.78, 12.88, 0, 'MEN');
    addWall(-16.1, 15.2, -16.1, 16.8, 1.98, matCreamPanel);
    addWall(-14.9, 15.2, -14.9, 16.8, 1.98, matCreamPanel);
    addToiletStallDoor('stall_lobby_m1', -16.72, 15.2, 1.16, 'Men’s Stall 1');
    addToiletStallDoor('stall_lobby_m2', -15.5, 15.2, 1.16, 'Men’s Stall 2', { startAjar: 0.65 });
    addBathroomFixture(-16.72, 16.3, 0);
    addBathroomFixture(-15.5, 16.3, 0);
    addMaleUrinal(-14.32, 15.5, -Math.PI / 2);
    addSinkWithMirror(-14.32, 14.0, -Math.PI / 2);

    // Women's Restroom (x: -14.2..-11.0, z: 13.0..16.8)
    addWall(-14.2, 13.0, -13.2, 13.0);
    addWall(-12.0, 13.0, -11.0, 13.0);
    addSwingingDoor('swing_womens_restroom', 'x', -12.6, 13.0, 1.2, matWood, 'Women’s Public Restroom', {
      swingDir: -1,
    });
    addFloorThreshold('x', -12.6, 13.0, 1.14, matBrass);
    addRoomPlaque(-12.6, 2.78, 12.88, 0, 'WOMEN');
    addWall(-12.9, 15.2, -12.9, 16.8, 1.98, matCreamPanel);
    addWall(-11.7, 15.2, -11.7, 16.8, 1.98, matCreamPanel);
    addToiletStallDoor('stall_lobby_w1', -13.52, 15.2, 1.16, 'Women’s Stall 1');
    addToiletStallDoor('stall_lobby_w2', -12.3, 15.2, 1.16, 'Women’s Stall 2');
    addBathroomFixture(-13.52, 16.3, 0);
    addBathroomFixture(-12.3, 16.3, 0);
    addSinkWithMirror(-11.12, 14.0, -Math.PI / 2);
    addSinkWithMirror(-11.12, 15.0, -Math.PI / 2);
    addTrashBin(-11.45, 13.45);

    // Main Lobby East Wall (x = +11.0, z: 9.6..18.4) with cased Stretcher Lift Portico & Security Window
    addPorticoColumn(11.0, 9.6, 0.38, true);
    addPorticoColumn(14.34, 9.6, 0.26, false); // Engaged elevator-shaft corner pilaster
    addDoorLintel(11.0, 9.78, 11.0, 13.4, 2.75, 3.6);
    addPorticoArchTrimZ(11.0, 9.78, 13.4, 2.75);
    addWall(11.0, 13.4, 11.0, 14.0);
    addWall(11.0, 14.0, 11.0, 15.6, 1.0, matSageWall, true);
    addDoorLintel(11.0, 14.0, 11.0, 15.6, 2.2, 3.6);
    addWall(11.0, 15.6, 11.0, 18.4);
    addFloorThreshold('z', 11.0, 11.59, 3.46, matBrass);
    addRoomPlaque(10.85, 3.12, 11.59, -Math.PI / 2, 'ELEVATOR', 'SECURITY');

    // Security Observation Glass Pane looking into Main Waiting Hall (x = 11.0, z = 14.8)
    const secWinFrame = new THREE.Group();
    secWinFrame.position.set(11.0, 1.6, 14.8);
    secWinFrame.rotation.y = Math.PI / 2;
    const secGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 1.12, 0.028)), matServiceGlass);
    const secSill = new THREE.Mesh(track(new THREE.BoxGeometry(1.68, 0.06, 0.28)), matMahogany);
    secSill.position.set(0, -0.59, 0);
    const secTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.07, 0.2)), matDarkMetal);
    secTop.position.set(0, 0.58, 0);
    const secMul = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.12, 0.06)), matDarkMetal);
    secWinFrame.add(secGlass, secSill, secTop, secMul);
    root.add(secWinFrame);

    // East Stretcher Elevator Vestibule North Boundary (z = +9.6): cased overhead beam (11.0..14.4) + elevator shaft north wall (14.4..16.8)
    addPorticoNorthBeamX(11.18, 14.28, 9.6, 2.95);
    addFloorThreshold('x', 12.7, 9.6, 3.0, matBrass);
    addWall(14.4, 9.6, 16.8, 9.6);

    // Security & Information Office (x: +11.0..+14.0, z: +13.6..+17.4)
    addWall(11.0, 17.4, 16.8, 17.4);
    addWall(14.0, 13.6, 14.0, 17.4);
    addWall(16.8, 9.6, 16.8, 17.4);
    addWall(11.0, 13.6, 11.9, 13.6);
    addWall(13.1, 13.6, 14.0, 13.6);
    addSwingingDoor('swing_security_door', 'x', 12.5, 13.6, 1.2, matWood, 'Security & Information Office', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', 12.5, 13.6, 1.14, matBrass);
    addRoomPlaque(12.5, 2.78, 13.48, 0, 'SECURITY');
    addDesk(12.3, 15.6, -Math.PI / 2, true);
    addChair(12.95, 15.6, -Math.PI / 2);
    addRotaryPhone(12.2, 0.83, 15.3, 0.25);
    addFilingCabinet(13.55, 16.85, Math.PI);
    addWallCorkboard(13.88, 1.85, 15.2, -Math.PI / 2, 1.1, 0.78);
    addCeilingVent(12.5, 14.3);
    addDebrisScatter(12.5, 15.3, 1.0, 3);

    // Staff Lockers Room (x: +14.0..+16.8, z: +13.6..+17.4) — houses Brass Crucifix in Locker B-12
    addWall(14.0, 13.6, 14.8, 13.6);
    addWall(16.0, 13.6, 16.8, 13.6);
    addSwingingDoor('swing_staff_lockers_door', 'x', 15.4, 13.6, 1.2, matWood, 'Staff Lockers Room (B-12)', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', 15.4, 13.6, 1.14, matBrass);
    addRoomPlaque(15.4, 2.78, 13.48, 0, 'STAFF LOCKERS', 'B-12');

    const staffLockerGroup = new THREE.Group();
    const lockerCabinet = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 2.04, 1.38)), matDarkMetal);
    lockerCabinet.position.set(16.48, 1.02, 15.6);
    const lockerClosedDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.94, 0.62)), matMetal);
    lockerClosedDoor.position.set(16.19, 1.02, 15.27);
    const lockerOpenDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.94, 0.62)), matMetal);
    lockerOpenDoor.position.set(15.94, 1.02, 16.21);
    lockerOpenDoor.rotation.y = 0.85;
    const lockerShelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.04, 0.64)), matStainless);
    lockerShelf.position.set(16.42, 0.94, 15.91);
    staffLockerGroup.add(lockerCabinet, lockerClosedDoor, lockerOpenDoor, lockerShelf);
    root.add(staffLockerGroup);
    colliders.push({ minX: 16.12, maxX: 16.8, minZ: 14.87, maxZ: 16.33, active: true });
    addWaitingBench(14.55, 15.6, Math.PI / 2, 1.6);
    addCeilingVent(15.4, 14.3);
    addKeyItemProp(
      'item_crucifix',
      'Brass Crucifix',
      'Staff Locker B-12 · Holds Marbas at bay [C]',
      16.34,
      0.97,
      15.91,
      'crucifix'
    );

    // 1960s–70s Patient Service Elevator Shaft (x: +14.4..+16.8, z: +9.6..+12.2, opening West at x = +14.4, z = +10.9)
    addWall(14.4, 9.6, 14.4, 10.2);
    addDoorLintel(14.4, 10.2, 14.4, 11.6, 2.45, 3.6);
    addWall(14.4, 11.6, 14.4, 12.2);
    addWall(14.4, 12.2, 16.8, 12.2);

    for (const jz of [10.18, 11.62]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.46, 0.085)), matLiftPaintedSteel);
      jamb.position.set(14.4, 1.23, jz);
      root.add(jamb);
    }
    const elevHeader = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.14, 1.54)), matLiftPaintedSteel);
    elevHeader.position.set(14.4, 2.5, 10.9);
    const elevThreshold = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.022, 1.44)), matDarkMetal);
    elevThreshold.position.set(14.4, 0.011, 10.9);
    root.add(elevHeader, elevThreshold);

    const dialHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 0.72)), matDarkMetal);
    dialHousing.position.set(14.28, 2.78, 10.9);
    const dialMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createVintageElevatorDialTexture('1')),
        roughness: 0.62,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const dialFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.66, 0.37)), dialMat);
    dialFace.rotation.y = -Math.PI / 2;
    dialFace.position.set(14.246, 2.78, 10.9);
    root.add(dialHousing, dialFace);

    const callBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.3, 0.16)), matTarnishedSteelPlate);
    callBox.position.set(14.285, 1.24, 9.98);
    const callBtnUp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 10)), matAmber);
    callBtnUp.rotation.z = Math.PI / 2;
    callBtnUp.position.set(14.255, 1.29, 9.98);
    const callBtnDn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 10)), matDarkMetal);
    callBtnDn.rotation.z = Math.PI / 2;
    callBtnDn.position.set(14.255, 1.19, 9.98);
    root.add(callBox, callBtnUp, callBtnDn);

    const buildElevatorLeaf = (): THREE.Group => {
      const leaf = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 2.42, 0.05)), matLiftPaintedSteel);
      const lamInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 1.72, 0.054)), matAgedLiftLaminate);
      lamInset.position.set(-0.04, 0.2, 0);
      const kickPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.42, 0.056)), matDarkMetal);
      kickPlate.position.set(-0.02, -0.98, 0);
      const rubberAstragal = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 2.42, 0.064)), matLiftRubberBumper);
      rubberAstragal.position.x = 0.315;
      const visionFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.54, 0.06)), matDarkMetal);
      visionFrame.position.set(0.04, 0.46, 0);
      const visionGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.46, 0.064)), matServiceGlass);
      visionGlass.position.set(0.04, 0.46, 0);
      const wireBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.46, 0.066)), matDarkMetal);
      wireBar.position.set(0.04, 0.46, 0);
      leaf.add(body, lamInset, kickPlate, rubberAstragal, visionFrame, visionGlass, wireBar);
      return leaf;
    };

    const elevDoorGroup = new THREE.Group();
    const elevLeftLeaf = buildElevatorLeaf();
    elevLeftLeaf.rotation.y = -Math.PI / 2;
    elevLeftLeaf.position.set(14.4, 1.21, 10.56);
    const elevRightLeaf = buildElevatorLeaf();
    elevRightLeaf.rotation.y = Math.PI / 2;
    elevRightLeaf.position.set(14.4, 1.21, 11.24);
    elevDoorGroup.add(elevLeftLeaf, elevRightLeaf);
    root.add(elevDoorGroup);

    const elevCollider: AabbCollider = {
      minX: 14.26,
      maxX: 14.54,
      minZ: 10.2,
      maxZ: 11.6,
      id: 'sliding_elevator_door',
      active: true,
    };
    colliders.push(elevCollider);

    const elevInteractable = registerInteractable(
      'sliding_elevator_door',
      'elevator_door',
      '1960s Patient Service Elevator',
      elevDoorGroup,
      new THREE.Vector3(14.4, 1.26, 10.9),
      [0.85, 2.4, 1.5],
      'Open Elevator Doors',
      'sliding_elevator_door'
    );
    registerInteractable(
      'elevator_call_button',
      'elevator_door',
      'Steel Elevator Call Plate',
      callBox,
      new THREE.Vector3(14.25, 1.24, 9.98),
      [0.44, 0.56, 0.44],
      'Open / Close Elevator Doors',
      'sliding_elevator_door'
    );

    slidingDoors.push({
      id: 'sliding_elevator_door',
      axis: 'z',
      leftLeaf: elevLeftLeaf,
      rightLeaf: elevRightLeaf,
      leftClosedCoord: 10.56,
      rightClosedCoord: 11.24,
      slideDist: 0.45,
      currentSlide: 0,
      targetSlide: 0,
      isOpen: false,
      collider: elevCollider,
      interactable: elevInteractable,
    });

    // Elevator Cab Interior (x: 14.52..16.68, z: 9.72..12.08)
    const cabFloor = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.03, 2.34)), matRibbedLiftFloor);
    cabFloor.position.set(15.6, 0.015, 10.9);
    const cabCeilCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.06, 2.34)), matLiftPaintedSteel);
    cabCeilCanopy.position.set(15.6, 2.74, 10.9);
    const cabDiffuserFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.04, 1.36)), matDarkMetal);
    cabDiffuserFrame.position.set(15.6, 2.705, 10.9);
    const cabDiffuserMat1F = track(new THREE.MeshBasicMaterial({ color: 0xb89656 }));
    const cabDiffuser = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.024, 1.26)), cabDiffuserMat1F);
    cabDiffuser.position.set(15.6, 2.685, 10.9);
    const cabDiffGridX = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.012, 0.028)), matDarkMetal);
    cabDiffGridX.position.set(15.6, 2.671, 10.9);
    const cabDiffGridZ = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.012, 1.28)), matDarkMetal);
    cabDiffGridZ.position.set(15.6, 2.671, 10.9);
    root.add(cabDiffuserFrame, cabDiffGridX, cabDiffGridZ);
    const cabEscapeTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.022, 0.52)), matDarkMetal);
    cabEscapeTrim.position.set(16.05, 2.708, 10.9);
    const cabBaseTrimE = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.22, 2.32)), matDarkMetal);
    cabBaseTrimE.position.set(16.66, 0.11, 10.9);
    const cabPanelEast = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.68, 2.32)), matAgedLiftLaminate);
    cabPanelEast.position.set(16.675, 1.37, 10.9);
    const cabPanelN = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matAgedLiftLaminate);
    cabPanelN.position.set(15.6, 1.37, 9.725);
    const cabPanelS = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matAgedLiftLaminate);
    cabPanelS.position.set(15.6, 1.37, 12.075);
    root.add(cabFloor, cabCeilCanopy, cabDiffuser, cabEscapeTrim, cabBaseTrimE, cabPanelEast, cabPanelN, cabPanelS);

    for (const rz of [10.22, 10.9, 11.58]) {
      const steelReveal = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 2.62, 0.04)), matDarkMetal);
      steelReveal.position.set(16.655, 1.37, rz);
      root.add(steelReveal);
    }
    for (const ry of [0.38, 0.92]) {
      const bumperE = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.09, 2.18)), matLiftRubberBumper);
      bumperE.position.set(16.63, ry, 10.9);
      const bumperS = new THREE.Mesh(track(new THREE.BoxGeometry(1.94, 0.09, 0.045)), matLiftRubberBumper);
      bumperS.position.set(15.64, ry, 12.03);
      const bumperN = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.09, 0.045)), matLiftRubberBumper);
      bumperN.position.set(15.88, ry, 9.77);
      root.add(bumperE, bumperS, bumperN);
    }

    const capPlaqueMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createAgedElevatorCapacityPlaqueTexture()),
        roughness: 0.65,
        metalness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const capPlaque = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.26)), capPlaqueMat);
    capPlaque.rotation.y = -Math.PI / 2;
    capPlaque.position.set(16.652, 1.72, 10.9);
    root.add(capPlaque);

    const cabPanelCtrl = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.56, 0.045)), matTarnishedSteelPlate);
    cabPanelCtrl.position.set(14.78, 1.26, 9.765);
    for (const [by, colMat] of [
      [1.4, matTapeLabel],
      [1.31, matAmber],
      [1.22, matTapeLabel],
      [1.11, matFireRed],
    ] as const) {
      const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10)), colMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(14.78, by, 9.792);
      root.add(btn);
    }
    root.add(cabPanelCtrl);

    const elevPanelSub = state.directorsPass || (state.generatorOn && state.inventoryItems.has('item_elevator_key'))
      ? 'Engage Lift to Floor 2X (Mental Wards & Admin)'
      : !state.generatorOn
        ? 'Requires Backup Generator Power (East Utility Plant)'
        : 'Requires 2F Elevator Override Key (Utility Plant Bench)';
    registerInteractable(
      'elevator_floor_panel',
      'elevator_panel',
      'Weathered Steel Car Panel (B · 1 · 2)',
      cabPanelCtrl,
      new THREE.Vector3(14.78, 1.26, 9.79),
      [0.44, 0.68, 0.4],
      elevPanelSub,
      'elevator_floor_panel'
    );
    addStainDecal(15.65, 0.033, 10.95, 1.15, 0.95, 0.28, 'rust');

    // Open Concourse Passages flanking Triage & Admissions at z = +9.6 (no dividing doors)
    addFloorThreshold('x', -7.8, 9.6, 6.0, matBrass);
    addHangingSign(-7.8, 3.02, 9.6, 0, '<- OPD · WARD 01');
    addFloorThreshold('x', 7.8, 9.6, 6.0, matBrass);
    addHangingSign(7.8, 3.02, 9.6, 0, 'NURSES · WARD 02 ->');
    addHangingSign(0, 3.02, 9.75, 0, 'TRIAGE');
    addServiceBell(-2.6, 1.06, 9.72);

    // Grand Waiting Hall Seating Clusters, Planters, Directory Kiosk, Wheelchair, Water Cooler & Props
    const rugMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createWovenRugTexture()),
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 2.0)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.012, 16.6);
    root.add(rug);

    // Symmetrical hospital waiting rows (3 rows West, 3 rows East) facing NORTH toward Triage & Admissions glass windows
    addWaitingBench(-4.5, 11.9, Math.PI, 2.8);
    addWaitingBench(-4.5, 13.75, Math.PI, 2.8);
    addWaitingBench(-4.5, 15.6, Math.PI, 2.8);
    addWaitingBench(4.5, 11.9, Math.PI, 2.8);
    addWaitingBench(4.5, 13.75, Math.PI, 2.8);
    addWaitingBench(4.5, 15.6, Math.PI, 2.8);
    addWaitingBench(-10.4, 15.6, Math.PI / 2, 2.6);
    addWaitingBench(10.4, 16.6, -Math.PI / 2, 2.2);

    addPlanterBox(-9.8, 17.6);
    addPlanterBox(9.8, 17.6);
    addPlanterBox(-5.6, 10.4);
    addPlanterBox(5.6, 10.4);
    addTrashBin(-2.45, 17.9);
    addTrashBin(2.45, 17.9);
    addTrashBin(-10.45, 13.38);
    addWheelchair(-8.4, 15.2, 0.45);
    addOverturnedChair(-14.2, 10.9, 0.52);
    addDebrisScatter(1.6, 14.2, 2.6, 7);
    addDebrisScatter(-7.2, 11.4, 2.0, 5);
    addStainDecal(-3.4, 0.012, 14.6, 1.5, 1.1, 0.4, 'rust');
    addBatteryProp('bat_entrance', -5.1, 0.48, 11.9);

    // Clinic Drinking Water Cooler mounted against solid plumbing pier between Men's & Women's Restrooms
    const coolerGroup = new THREE.Group();
    coolerGroup.position.set(-14.2, 0, 12.66);
    coolerGroup.rotation.y = -Math.PI / 2; // Tap faces north (-Z) into the open Restroom Alcove
    const coolerBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.94, 0.42)), matCreamPanel);
    coolerBase.position.y = 0.47;
    const coolerJug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.15, 0.44, 12)), matServiceGlass);
    coolerJug.position.y = 1.16;
    const coolerTap = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, 0.08)), matStainless);
    coolerTap.position.set(-0.22, 0.8, 0);
    coolerGroup.add(coolerBase, coolerJug, coolerTap);
    root.add(coolerGroup);
    colliders.push({ minX: -14.45, maxX: -13.95, minZ: 12.38, maxZ: 12.9, active: true });

    // Framed Hospital Floor 1F Directory Board & Fire Cabinets
    const dirFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.06, 0.04)), matWood);
    dirFrame.rotation.y = -Math.PI / 2;
    dirFrame.position.set(10.88, 1.82, 16.3);
    const dirFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.74, 0.94)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createHospitalDirectoryTexture()),
          roughness: 0.68,
          metalness: 0.04,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    dirFace.rotation.y = -Math.PI / 2;
    dirFace.position.set(10.855, 1.82, 16.3);
    root.add(dirFrame, dirFace);
    addFramedPoster(-5.65, 1.85, 18.28, Math.PI, 0, 1);
    addFramedPoster(-10.88, 1.85, 15.6, Math.PI / 2, 1, 2);
    addFramedPoster(-10.88, 1.85, 17.5, Math.PI / 2, 2, 3);
    addFramedPoster(10.88, 1.85, 17.5, -Math.PI / 2, 0, 4);
    addFramedPoster(5.65, 1.85, 18.28, Math.PI, 1, 5);
    addFramedPoster(-17.28, 1.85, 11.3, Math.PI / 2, 2, 6);
    addFramedPoster(16.68, 1.85, 12.9, -Math.PI / 2, 0, 7);
    addFireCabinet(11.5, 1.35, 13.48, Math.PI);
    addFireCabinet(-10.88, 1.35, 13.68, Math.PI / 2);
    addCeilingVent(-7.8, 12.2);
    addCeilingVent(7.8, 12.2);
    addCeilingVent(0, 14.0);
    addCeilingVent(-12.4, 11.3);
    addCeilingVent(12.7, 12.8);

    addMarbasAnchor('marbas_lobby', 0, 13.8, 0, false);

    // Mounted on bare south entrance pier immediately west of Main Exit Doors (clear of posters & bins)
    const swLobbyOn = addWallLightSwitch(
      'sw_lobby_lights',
      'circuit_lobby',
      -1.58,
      1.35,
      18.28,
      Math.PI,
      'Lobby & Outpatient Concourse Lighting',
      undefined,
      isSetActive('circuit_lobby'),
      true
    );
    const lobbyHallBounds = [{ minX: -11.0, maxX: 11.0, minZ: 9.6, maxZ: 18.4 }];
    for (const [lx, lz] of [
      [-5.2, 14.0],
      [5.2, 14.0],
      [0, 11.6],
      [0, 16.2],
    ] as const) {
      addFlickerLight(lx, 3.05, lz, 2.7, 15, 1.45, true, {
        circuitId: 'circuit_lobby',
        initialOn: swLobbyOn,
        unstableFlicker: true,
        schoolhouseGlobe: true,
        roomBounds: lobbyHallBounds,
      });
    }
    addFlickerLight(-14.2, 3.0, 11.3, 2.2, 11, 1.6, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
      roomBounds: [{ minX: -17.4, maxX: -11.0, minZ: 9.6, maxZ: 13.0 }],
    });
    addFlickerLight(-15.8, 3.25, 14.9, 2.0, 9.5, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -17.4, maxX: -14.2, minZ: 13.0, maxZ: 16.8 }],
    });
    addFlickerLight(-12.6, 3.25, 14.9, 2.0, 9.5, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -14.2, maxX: -11.0, minZ: 13.0, maxZ: 16.8 }],
    });
    addFlickerLight(12.7, 3.0, 11.6, 2.3, 11.5, 1.6, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      schoolhouseGlobe: true,
      roomBounds: [{ minX: 11.0, maxX: 14.4, minZ: 9.6, maxZ: 13.6 }],
    });
    addFlickerLight(12.5, 3.25, 15.5, 2.1, 9.5, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 11.0, maxX: 14.0, minZ: 13.6, maxZ: 17.4 }],
    });
    addFlickerLight(15.4, 3.25, 15.5, 2.2, 9.5, 1.7, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 14.0, maxX: 16.8, minZ: 13.6, maxZ: 17.4 }],
    });
    // 1F Patient Elevator Cab: dim, slightly flickering warm acrylic ceiling diffuser + soft interior bounce
    addFlickerLight(15.6, 2.58, 10.9, 1.55, 5.2, 2.1, false, {
      color: 0xe6be72,
      decay: 1.85,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      forceSpot: true,
      angle: Math.PI * 0.44,
      penumbra: 0.78,
      flickerMode: 'incandescent',
      customBulbMat: cabDiffuserMat1F,
      customBulbMesh: cabDiffuser,
      roomBounds: [{ minX: 14.4, maxX: 16.8, minZ: 9.6, maxZ: 12.2 }],
    });
    addFlickerLight(15.55, 2.18, 10.9, 0.44, 3.6, 2.1, false, {
      color: 0xdcb46c,
      decay: 2.0,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      noFloorPool: true,
      flickerMode: 'incandescent',
      roomBounds: [{ minX: 14.4, maxX: 16.8, minZ: 9.6, maxZ: 12.2 }],
    });

    // Lightweight South Entrance Grounds & Porch Backdrop (visible through the 4 south lobby windows)
    addCourtyardGroundStrip(-38, 38, 18.2, 54);
    addWall(-38, 52, 38, 52, 2.5, matExteriorStone, false);
    const entryApronGeo = track(new THREE.PlaneGeometry(12.4, 16.0));
    applyPlaneWorldUvs(entryApronGeo, 12.4, 16.0, matConcrete);
    const entryApron = new THREE.Mesh(entryApronGeo, matConcrete);
    entryApron.rotation.x = -Math.PI / 2;
    entryApron.position.set(0, -0.025, 26.4);
    root.add(entryApron);
    const entryCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.22, 2.0)), matExteriorStone);
    entryCanopy.position.set(0, 3.45, 19.4);
    root.add(entryCanopy);
    for (const px of [-2.05, 2.05]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.4, 0.24)), matExteriorStone);
      col.position.set(px, 1.7, 20.22);
      root.add(col);
    }
    for (const sx of [-1.45, 1.45]) {
      const bracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.22, 0.18)), matDarkMetal);
      bracket.position.set(sx, 2.38, 18.62);
      const lantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.065, 0.24, 6)), matAmber);
      lantern.position.set(sx, 2.26, 18.68);
      root.add(bracket, lantern);
    }
    addFlickerLight(0, 4.1, 22.0, 1.5, 28, 1.0, false, {
      color: 0x4b637c,
      steady: true,
      requiresGenerator: false,
      initialOn: true,
      isExterior: true,
      roomBounds: [],
    });

    // --------------------------------------------------------------------------
    // MAIN CLINICAL & OUTPATIENT CORE (z: -17.5..+9.6, open to Grand Lobby)
    // Triage & Admissions interior, Outpatient Concourse, Clinics, Doctors 1–4,
    // Doctors' Lounge, Utility Plant, & portals to Ward 01, Ward 02, Basement,
    // Forensic Wing, and Inpatient Care Wing.
    // --------------------------------------------------------------------------
    addFloorCeiling(-17.4, 16.8, -1.8, 9.6, matTerrazzo, true, 3.6, 0, matCeilingAcoustic);
    addFloorCeiling(-18.2, -17.4, -1.8, 0.4, matTerrazzo, true, 3.6, 0, matCeilingAcoustic);
    addFloorCeiling(16.8, 20.0, -1.8, 0.4, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // East Service Corridor
    addFloorCeiling(20.0, 31.0, -10.1, 0.4, matConcrete, true, 3.6, 0, matCeilingConcrete); // Power & Utility Plant
    surfaceZones.push({ minX: 20.0, maxX: 31.0, minZ: -10.1, maxZ: 0.4, surface: 'concrete' });
    addFloorCeiling(-14.8, -8.2, -7.5, -1.8, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // Medicine Storage & Blood Lab
    addFloorCeiling(-8.2, 7.0, -7.5, -1.8, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // Doctor Rooms 1–4
    addFloorCeiling(10.4, 15.6, -7.5, -1.8, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // Cast & Vitals Clinic
    addFloorCeiling(-8.2, 10.4, -10.5, -7.5, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // Rear Doctor Foyer
    addFloorCeiling(7.0, 10.4, -7.5, -1.8, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // East Clinical Passage
    addFloorCeiling(-4.2, 5.8, -17.5, -10.5, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // Doctors' Lounge
    addFloorCeiling(-18.2, -14.8, -7.5, -1.8, matTerrazzo, true, 3.6, 0, matCeilingAcoustic); // NW Sage Entrance Vestibule

    addMarbasAnchor('marbas_reception', 1.2, 7.1, 0, false);

    // --------------------------------------------------------------------------
    // C. WALLED TRIAGE NURSE & ADMISSIONS ROOM WITH GLASS TELLER PANES
    //    (x: -4.6..+4.6, z: +4.6..+9.6 — Triage Nurse W, Admissions Counter E)
    // --------------------------------------------------------------------------
    // Side & North Enclosing Perimeter Walls
    addWall(-4.6, 4.6, -4.6, 9.6);
    addWall(4.6, 4.6, 4.6, 9.6);
    // North Wall (z = +4.6) with Staff Swinging Door at x = -2.6 and Interior Observation Window at x = +2.0
    addWall(-4.6, 4.6, -3.35, 4.6);
    addSwingingDoor('swing_triage_door', 'x', -2.6, 4.6, 1.5, matWood, 'Triage & Admissions Staff Door', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', -2.6, 4.6, 1.44, matBrass);
    addRoomPlaque(-2.6, 2.75, 4.48, Math.PI, 'TRIAGE', 'STAFF');
    addWall(-1.85, 4.6, 4.6, 4.6);

    // Internal Partition Dividing Triage Nurse Intake (x: -4.6..-0.6) & Admissions Counter (x: -0.6..+4.6)
    addWall(-0.6, 4.6, -0.6, 6.3);
    addDoorLintel(-0.6, 6.3, -0.6, 7.7, 2.45, 3.6);
    addWall(-0.6, 7.7, -0.6, 9.6);
    addFloorThreshold('z', -0.6, 7.0, 1.34, matBrass);

    // South Wall facing Main Waiting Hall (z = +9.6) with 3 Framed Patient-Interaction Glass Teller Panes!
    // Bay 1 (Triage Nurse Window): x = -2.6 (span -3.6..-1.6)
    // Bay 2 (Admissions Window 1): x = +0.6 (span -0.2..+1.4)
    // Bay 3 (Admissions Window 2 - Fractured): x = +3.0 (span +2.2..+3.8)
    addWall(-4.6, 9.6, -3.6, 9.6);
    addWall(-1.6, 9.6, -0.2, 9.6);
    addWall(1.4, 9.6, 2.2, 9.6);
    addWall(3.8, 9.6, 4.6, 9.6);

    addTriageTellerWindow(-2.6, 2.0, false);
    addTriageTellerWindow(0.6, 1.6, false);
    addTriageTellerWindow(3.0, 1.6, true);

    // Interior Furnishings — Triage Nurse Room (x: -4.6..-0.6, z: 4.6..9.6)
    addDesk(-2.6, 8.75, Math.PI, true);
    addChair(-2.6, 7.95, 0);
    addRotaryPhone(-2.05, 0.83, 8.75, 0.22);
    addMedicalCabinet(-4.2, 7.0, Math.PI / 2);
    addFilingCabinet(-1.1, 5.2, 0);
    addNoteProp('note_reception', 'Admissions & Triage Log (LOG-01)', -2.75, 0.83, 8.72, 0.16);
    addFramedPoster(-4.48, 1.85, 8.4, Math.PI / 2, 1, 8);
    addCeilingVent(-2.6, 5.75);

    // Interior Furnishings — Admissions Counter Room (x: -0.6..+4.6, z: 4.6..9.6)
    addDesk(1.75, 8.75, Math.PI, true);
    addChair(1.75, 7.95, 0);
    addDesk(3.35, 5.4, 0, true);
    addChair(3.35, 6.1, Math.PI);
    addTypewriter(1.35, 0.83, 8.75, 0.14);
    addRotaryPhone(2.2, 0.83, 8.75, -0.18);
    addFilingCabinet(4.15, 7.4, -Math.PI / 2);
    addWallCorkboard(4.48, 1.85, 6.6, -Math.PI / 2, 1.25, 0.82);
    addFramedPoster(1.4, 1.85, 4.72, 0, 2, 9);
    addOverturnedChair(0.65, 6.65, 0.62);
    addDebrisScatter(1.8, 7.0, 1.6, 5);
    addStainDecal(2.4, 0.012, 6.8, 1.4, 1.1, 0.3, 'rust');
    addCeilingVent(2.0, 5.75);

    addKeyItemProp(
      'item_opd_key',
      'OPD Room Key',
      'Unlocks OPD Exam Suite (West Outpatient Wing)',
      1.85,
      0.83,
      8.68,
      'brass_key'
    );
    addBatteryProp('bat_reception', 3.45, 0.83, 5.45);

    addFlickerLight(-2.6, 3.35, 7.1, 2.3, 10.5, 1.65, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -4.6, maxX: -0.6, minZ: 4.6, maxZ: 9.6 }],
    });
    addFlickerLight(2.0, 3.35, 7.1, 2.5, 11.5, 1.65, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -0.6, maxX: 4.6, minZ: 4.6, maxZ: 9.6 }],
    });

    // --------------------------------------------------------------------------
    // D. OPEN-FLOW OPD EXAM SUITE & CURTAINED BAYS (x: -14.8..-6.2, z: +0.4..+5.4)
    // --------------------------------------------------------------------------
    addWall(-14.8, 0.4, -6.2, 0.4);
    addWall(-14.8, 0.4, -14.8, 5.4);
    addWall(-6.2, 0.4, -6.2, 5.4);
    addWall(-14.8, 5.4, -8.8, 5.4);
    addWall(-7.2, 5.4, -6.2, 5.4);
    addSwingingDoor('swing_opd_door', 'x', -8.0, 5.4, 1.6, matWood, 'OPD Exam Suite', {
      locked: true,
      requiredItem: 'item_opd_key',
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', -8.0, 5.4, 1.54, matBrass);
    addRoomPlaque(-8.0, 2.75, 5.52, 0, 'OPD CLINIC');

    addDesk(-7.7, 3.35, 0, true);
    addOverturnedChair(-7.65, 4.1, 0.32);
    addWaitingBench(-6.6, 1.75, -Math.PI / 2, 1.7);
    addMedicalCabinet(-14.25, 2.3, Math.PI / 2);

    addHospitalBed(-13.4, 1.25, Math.PI / 2, true);
    addIvStand(-12.2, 0.95);
    addHospitalBed(-13.4, 4.35, Math.PI / 2, true);
    addDiagnosticTrolley(-12.0, 4.85, 0);
    addPrivacyCurtainDivider(-11.4, 1.45, 2.0, 0);
    addPrivacyCurtainDivider(-11.4, 4.15, 2.0, 0);
    addPrivacyCurtainDivider(-13.1, 2.85, 2.3, Math.PI / 2);
    addDebrisScatter(-9.6, 2.2, 1.8, 5);
    addStainDecal(-9.2, 0.012, 1.9, 1.2, 0.9, 0.5, 'rust');

    const opdChartFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.98, 0.032)), matWood);
    opdChartFrame.position.set(-10.2, 1.85, 0.505);
    const opdChart = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.4, 0.9)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createAnatomicalChartTexture()),
          roughness: 0.78,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    opdChart.position.set(-10.2, 1.85, 0.525);
    const snellenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.92, 0.032)), matWood);
    snellenFrame.rotation.y = Math.PI / 2;
    snellenFrame.position.set(-14.68, 1.85, 1.5);
    const snellenFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.6, 0.82)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createSnellenChartTexture()),
          roughness: 0.8,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    snellenFace.rotation.y = Math.PI / 2;
    snellenFace.position.set(-14.66, 1.85, 1.5);
    root.add(opdChartFrame, opdChart, snellenFrame, snellenFace);
    addCeilingVent(-10.5, 1.55);

    addNoteProp('note_opd', 'OPD Intake Log (LOG-02)', -7.95, 0.83, 3.3, 0.2);
    addKeyItemProp(
      'item_ward1_key',
      'Ward 01 Key',
      'Unlocks Ward 01 Male (South-West Wing)',
      -7.35,
      0.83,
      3.36,
      'brass_key'
    );
    const swOpdOn = addWallLightSwitch(
      'sw_opd_lights',
      'circuit_opd',
      -6.32,
      1.35,
      4.45,
      -Math.PI / 2,
      'OPD Suite Lighting',
      undefined,
      isSetActive('circuit_opd'),
      true
    );
    addFlickerLight(-10.5, 3.35, 2.9, 3.1, 12.5, 1.8, true, {
      circuitId: 'circuit_opd',
      initialOn: swOpdOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -14.8, maxX: -6.2, minZ: 0.4, maxZ: 5.4 }],
    });

    // --------------------------------------------------------------------------
    // E. NURSES' STATION RECORDS (x: +6.2..+11.4, z: +0.4..+4.8) &
    //    OUTPATIENT PHARMACY & DISPENSARY (x: +11.4..+14.6, z: +0.4..+4.8)
    // --------------------------------------------------------------------------
    addWall(6.2, 0.4, 14.6, 0.4);
    addWall(6.2, 4.8, 12.1, 4.8);
    addWall(13.9, 4.8, 14.6, 4.8);
    addWall(11.4, 0.4, 11.4, 4.8);
    addWall(14.6, 0.4, 14.6, 1.9);
    addWall(14.6, 3.3, 14.6, 4.8);
    addWall(6.2, 0.4, 6.2, 0.55);
    addWall(6.2, 2.25, 6.2, 4.8);
    addSwingingDoor('swing_nurses_door', 'z', 6.2, 1.4, 1.7, matWood, 'Nurses’ Station Records', {
      locked: true,
      requiredItem: 'item_nurses_card',
      hasViewport: true,
    });
    addFloorThreshold('z', 6.2, 1.4, 1.64, matBrass);
    addRoomPlaque(6.08, 2.75, 1.4, -Math.PI / 2, 'NURSES’ STATION', 'RECORDS');

    addDesk(9.6, 3.6, -0.15, true);
    addChair(9.6, 4.25, Math.PI);
    addTypewriter(9.05, 0.83, 3.62, 0.15);
    addFloorToCeilingShelves(9.5, 1.15, 2.8, 0, 2.8);
    addFilingCabinet(10.8, 2.4, -Math.PI / 2);
    addWallCorkboard(11.28, 1.85, 3.8, -Math.PI / 2, 1.1, 0.78);
    addTrashBin(10.85, 4.2);
    addCeilingVent(8.8, 1.4);
    addDebrisScatter(8.4, 2.8, 1.8, 6);
    addStainDecal(8.5, 0.012, 2.9, 1.3, 1.0, -0.4, 'rust');

    addNoteProp('note_nurses', 'Records Binder (LOG-04)', 9.35, 0.83, 3.55, -0.15);
    addKeyItemProp(
      'item_ward2_key',
      'Ward 02 Key',
      'Unlocks Ward 02 Female (South-East Wing)',
      9.85,
      0.83,
      3.48,
      'brass_key'
    );
    addKeyItemProp(
      'item_restricted_key',
      'Restricted Wing Key',
      'Unlocks Restricted Forensic Corridor Double Door behind Doctor Rooms',
      10.15,
      0.83,
      3.68,
      'brass_key'
    );
    addBatteryProp('bat_nurses', 10.8, 1.49, 2.4);

    const swNursesOn = addWallLightSwitch(
      'sw_nurses_lights',
      'circuit_nurses',
      6.32,
      1.35,
      2.95,
      Math.PI / 2,
      'Nurses’ Station Lighting',
      undefined,
      isSetActive('circuit_nurses'),
      true
    );
    addFlickerLight(8.8, 3.35, 2.6, 3.0, 11.5, 1.7, true, {
      circuitId: 'circuit_nurses',
      initialOn: swNursesOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 6.2, maxX: 11.4, minZ: 0.4, maxZ: 4.8 }],
    });

    // Outpatient Pharmacy & Dispensary (x: +11.4..+14.6, z: +0.4..+4.8) — Glass Pickup Window South + Staff Door East
    // Outpatient Pharmacy glass pickup window on z = 4.8 facing the East Waiting Hall
    addWall(12.1, 4.8, 13.9, 4.8, 1.02, matSageWall, true);
    addDoorLintel(12.1, 4.8, 13.9, 4.8, 2.22, 3.6);
    const pharmWinGroup = new THREE.Group();
    pharmWinGroup.position.set(13.0, 1.62, 4.8);
    const pharmLedge = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.06, 0.36)), matMahogany);
    pharmLedge.position.set(0, -0.6, 0);
    const pharmTopBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.07, 0.2)), matDarkMetal);
    pharmTopBar.position.set(0, 0.565, 0);
    const pharmPane = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 1.12, 0.028)), matServiceGlass);
    const pharmTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.022, 0.34)), matStainless);
    pharmTray.position.set(0, -0.565, 0.02);
    pharmWinGroup.add(pharmLedge, pharmTopBar, pharmPane, pharmTray);
    root.add(pharmWinGroup);
    addRoomPlaque(13.0, 2.75, 4.92, 0, 'PHARMACY');
    addServiceBell(13.0, 1.06, 4.9);

    addSwingingDoor('swing_pharmacy_door', 'z', 14.6, 2.6, 1.4, matWood, 'Outpatient Pharmacy & Dispensary', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('z', 14.6, 2.6, 1.34, matBrass);
    addRoomPlaque(14.72, 2.75, 2.6, Math.PI / 2, 'DISPENSARY', 'STAFF');
    addFloorToCeilingShelves(13.0, 0.9, 2.6, 0, 2.8);
    addDesk(13.0, 3.9, Math.PI, true);
    addChair(13.0, 3.15, 0);
    for (const px of [12.5, 12.66, 12.82, 13.4]) {
      const bottle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 8)), matAmber);
      bottle.position.set(px, 0.89, 3.9);
      root.add(bottle);
    }
    addMedicalCabinet(11.78, 2.65, Math.PI / 2);
    addTrashBin(14.1, 4.2);
    addCeilingVent(13.0, 1.4);
    addDebrisScatter(13.0, 2.5, 1.1, 4);
    addStainDecal(12.9, 0.012, 2.8, 1.0, 0.85, 0.25, 'rust');
    addFlickerLight(13.0, 3.35, 2.6, 2.5, 10.5, 1.75, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 11.4, maxX: 14.6, minZ: 0.4, maxZ: 4.8 }],
    });

    // --------------------------------------------------------------------------
    // F. OUTPATIENT CONCOURSE & CORRIDOR LIGHTING, TRIM & CLUTTER
    // --------------------------------------------------------------------------
    // Close West end cleanly (widened NW stub to x = -18.2); East end opens via Staff-Only Heavy Metal Door into East Service Corridor
    addWall(-18.2, -1.8, -18.2, 0.4);
    addWall(-18.2, 0.4, -17.4, 0.4);
    addWall(16.8, -1.8, 16.8, -1.42, 3.6, matSageWall);
    addWall(16.8, 0.02, 16.8, 0.4, 3.6, matSageWall);
    addSwingingDoor(
      'swing_east_service_door',
      'z',
      16.8,
      -0.7,
      1.44,
      matMetal,
      'Staff Utility & Service Corridor',
      {
        hasViewport: true,
        swingDir: 1,
        lintelMat: matMetal,
      }
    );
    addFloorThreshold('z', 16.8, -0.7, 1.44, matStainless);
    const staffDoorStripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.12, 0.012, 1.44)),
      matHazardYellow
    );
    staffDoorStripe.position.set(16.66, 0.008, -0.7);
    root.add(staffDoorStripe);
    addRoomPlaque(16.68, 2.86, -0.7, -Math.PI / 2, 'UTILITY PLANT');
    addRoomPlaque(16.92, 2.86, -0.7, Math.PI / 2, 'CORRIDOR 1F');

    for (const [cx, cz, bx1, bx2, bz1, bz2] of [
      [-5.4, 2.5, -6.2, 6.2, 0.4, 4.6],
      [5.4, 2.5, -6.2, 6.2, 0.4, 4.6],
      [0.0, 2.5, -6.2, 6.2, 0.4, 4.6],
      [-7.8, 7.5, -11.0, -4.6, 5.4, 9.6],
      [8.2, 7.2, 4.6, 14.4, 4.8, 9.6],
      [-16.1, 4.8, -17.4, -14.8, 0.4, 9.6],
      [15.7, 4.8, 14.6, 16.8, 0.4, 9.6],
    ] as const) {
      addFlickerLight(cx, 3.05, cz, 2.3, 12, 1.75, true, {
        circuitId: 'circuit_lobby',
        initialOn: swLobbyOn,
        unstableFlicker: true,
        schoolhouseGlobe: true,
        fixtureRotY: Math.PI / 2,
        roomBounds: [{ minX: bx1, maxX: bx2, minZ: bz1, maxZ: bz2 }],
      });
    }
    for (let i = 0; i < 4; i++) {
      const cx = [-13.5, -5.0, 3.5, 12.5][i];
      const dead = i === 3;
      addFlickerLight(cx, 3.35, -0.7, 2.3, 12, 1.9, true, {
        circuitId: 'circuit_lobby',
        initialOn: dead ? false : swLobbyOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        roomBounds: [{ minX: -17.4, maxX: 16.8, minZ: -1.8, maxZ: 0.4 }],
      });
    }
    addCeilingConduit(-17.0, -0.7, 19.8, -0.7, 3.45);
    addCeilingVent(2.7, 2.5);
    addCeilingVent(-6.2, 7.5);
    addCeilingVent(10.6, 7.2);
    addCeilingVent(-16.1, 2.4);
    addCeilingVent(15.7, 2.4);
    addCeilingVent(19.25, -0.08);
    addFireCabinet(-17.28, 1.35, 2.2, Math.PI / 2);
    addFireCabinet(16.68, 1.35, 1.3, -Math.PI / 2);
    addFireCabinet(-14.2, 1.35, -1.68, 0);
    addDebrisScatter(-5.2, 2.2, 1.0, 4);
    addDebrisScatter(8.4, 6.2, 1.0, 4);
    addDebrisScatter(-3.5, -0.7, 2.4, 6);
    addStainDecal(2.2, 0.012, -0.7, 1.8, 0.9, 0.15, 'rust');
    addTippedGurney(-9.5, -0.75, 0.24);

    // --------------------------------------------------------------------------
    // G. WARD 01 MALE DOUBLE PORTAL (West Corridor Wall x = -17.4, z = +5.2)
    // --------------------------------------------------------------------------
    addWall(-17.4, 0.4, -17.4, 4.22);
    addWall(-17.4, 6.18, -17.4, 9.6);
    addDoorLintel(-17.4, 4.22, -17.4, 6.18, 2.68, 3.6);
    const hasWard1Access =
      state.inventoryItems.has('item_ward1_key') ||
      state.unlockedDoors.has('door_ward1_enter') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_ward1_enter',
      -17.4,
      5.2,
      Math.PI / 2,
      'Ward 01 Male',
      hasWard1Access ? 'Enter Ward 01 Male' : 'Locked — Ward 01 Key in OPD Room',
      'ward_01',
      matDoorSage,
      !hasWard1Access,
      0,
      { kickplateBrass: true, frostedGlass: false }
    );
    colliders.push({ minX: -17.54, maxX: -17.26, minZ: 4.2, maxZ: 6.2, active: true });
    addFloorThreshold('z', -17.4, 5.2, 1.92, matBrass);
    addRoomPlaque(-17.28, 2.94, 5.2, Math.PI / 2, 'WARD 01', 'MALE');
    addFramedPoster(-17.28, 1.85, 3.4, Math.PI / 2, 2, 10);

    // --------------------------------------------------------------------------
    // H. WARD 02 FEMALE PORTAL (x = +16.8) & POWER & UTILITY PLANT (x: +20.0..+31.0)
    // --------------------------------------------------------------------------
    // East Service Corridor South Wall (x: 16.8..20.0, z = +0.4)
    addWall(16.8, 0.4, 20.0, 0.4, 3.6, matConcrete);
    addFlickerLight(18.4, 3.35, -0.7, 1.9, 8.2, 1.65, true, {
      circuitId: 'circuit_generator',
      initialOn: isSetActive('circuit_generator'),
      emergencyIntensity: 0.55,
      unstableFlicker: false,
      flickerMode: 'fluorescent',
      roomBounds: [{ minX: 16.8, maxX: 20.0, minZ: -1.8, maxZ: 0.4 }],
    });

    // Sealed former Freight Elevator wall (relocated inside the standalone Forensic Wing Airlock)
    addWall(16.8, -1.8, 20.0, -1.8, 3.6, matConcrete);
    addRoomPlaque(18.4, 2.38, -1.68, 0, 'UTILITY ->');
    addPipeRiser(17.35, -1.62, true);
    addStainDecal(18.4, 0.012, -1.1, 1.1, 0.7, 0.2, 'rust');

    // Heavy Metal Door Entry at x = 20.0 into Power & Utility Plant (x: 20.0..31.0, z: -10.1..+0.4)
    addWall(20.0, -10.1, 20.0, -1.48, 3.6, matConcrete);
    addWall(20.0, 0.08, 20.0, 0.4, 3.6, matConcrete);
    addSwingingDoor(
      'swing_power_plant_door',
      'z',
      20.0,
      -0.7,
      1.56,
      matMetal,
      'Power & Utility Plant',
      {
        hasViewport: true,
        swingDir: 1,
        lintelMat: matConcrete,
      }
    );
    addFloorThreshold('z', 20.0, -0.7, 1.52, matStainless);
    addRoomPlaque(19.88, 2.86, -0.7, -Math.PI / 2, 'GENERATOR', 'STAIRS B1');

    // Power & Utility Plant Perimeter Walls (North stairwell archway at x: 24.4..26.6, z = -10.1)
    addWall(20.0, 0.4, 31.0, 0.4, 3.6, matConcrete);
    addWall(31.0, -10.1, 31.0, 0.4, 3.6, matConcrete);
    addWall(20.0, -10.1, 24.4, -10.1, 3.6, matConcrete);
    addWall(26.6, -10.1, 31.0, -10.1, 3.6, matConcrete);
    addDoorLintel(24.4, -10.1, 26.6, -10.1, 2.75, 3.6, matConcrete);
    for (const jx of [24.4, 26.6]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.75, 0.24)), matDarkMetal);
      jamb.position.set(jx, 1.375, -10.1);
      const pilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.86, 0.26)), matConcrete);
      pilaster.position.set(jx + (jx < 25.5 ? -0.06 : 0.06), 1.43, -10.02);
      root.add(jamb, pilaster);
    }
    const stairHeaderBeam = new THREE.Mesh(track(new THREE.BoxGeometry(2.52, 0.24, 0.3)), matConcrete);
    stairHeaderBeam.position.set(25.5, 2.84, -10.03);
    const stairTopCurb = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.036, 0.16)), matConcrete);
    stairTopCurb.position.set(25.5, 0.018, -10.06);
    const stairTopNosing = new THREE.Mesh(track(new THREE.BoxGeometry(2.18, 0.024, 0.05)), matHazardYellow);
    stairTopNosing.position.set(25.5, 0.038, -10.12);
    root.add(stairHeaderBeam, stairTopCurb, stairTopNosing);
    addFloorThreshold('x', 25.5, -10.1, 2.16, matStainless);
    addRoomPlaque(25.5, 3.14, -9.94, 0, 'BASEMENT', 'STAIRS B1');

    // Recessed North Basement Stairwell Alcove (x: 24.4..26.6, z: -10.1..-16.3, descending y: 0 -> -3.6)
    addWall(24.4, -16.3, 24.4, -10.1, 7.4, matPrisonWall, true, undefined, -3.8);
    addWall(26.6, -16.3, 26.6, -10.1, 7.4, matPrisonWall, true, undefined, -3.8);
    addFloorCeiling(24.4, 26.6, -16.3, -14.9, matPrisonFloor, true, 0.0, -3.6, matCeilingConcrete);

    const f1StairSteps = 16;
    const f1StairRun = 4.8;
    const f1TreadD = f1StairRun / f1StairSteps;
    const f1StepRise = 3.6 / f1StairSteps;
    for (let st = 0; st < f1StairSteps; st++) {
      const stepTopY = -(st + 1) * f1StepRise;
      const stepZ = -10.1 - (st + 0.5) * f1TreadD;
      const blockH = Math.max(0.18, stepTopY - -3.8);
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(2.16, blockH, f1TreadD + 0.02)), matPrisonFloor);
      step.position.set(25.5, -3.8 + blockH / 2, stepZ);
      const nosing = new THREE.Mesh(track(new THREE.BoxGeometry(2.16, 0.024, 0.05)), matHazardYellow);
      nosing.position.set(25.5, stepTopY + 0.008, stepZ + f1TreadD / 2 - 0.025);
      root.add(step, nosing);
    }

    const f1SlopeLen = Math.hypot(f1StairRun, 3.6);
    const f1SlopeAngle = Math.atan2(3.6, f1StairRun);
    const f1SlopeCeiling = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.38, 0.24, f1SlopeLen + 0.2)),
      matCeilingConcrete
    );
    f1SlopeCeiling.rotation.x = -f1SlopeAngle;
    f1SlopeCeiling.position.set(25.5, 1.92, -12.5);
    root.add(f1SlopeCeiling);

    for (const rx of [24.52, 26.48]) {
      const rail = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.024, 0.024, f1SlopeLen, 8)),
        matDarkMetal
      );
      rail.rotation.x = Math.PI / 2 - f1SlopeAngle;
      rail.position.set(rx, -0.85, -12.5);
      root.add(rail);
      for (let p = 0; p <= 4; p++) {
        const pz = -10.4 - p * 1.1;
        const py = ((-10.1 - pz) / f1StairRun) * -3.6;
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8)), matDarkMetal);
        post.position.set(rx, py + 0.47, pz);
        root.add(post);
      }
    }

    addWall(24.4, -16.3, 24.88, -16.3, 3.8, matPrisonWall, true, undefined, -3.8);
    addWall(26.12, -16.3, 26.6, -16.3, 3.8, matPrisonWall, true, undefined, -3.8);
    addDoorLintel(24.88, -16.3, 26.12, -16.3, -0.92, 0.0, matPrisonWall);
    addDoorPortal(
      'door_basement_enter',
      25.5,
      -16.3,
      0,
      'Hospital Basement',
      'Enter Sub-Level Boiler Plant, Tunnels, Laundry & Storage',
      'basement',
      matMetal,
      false,
      -3.6,
      { singleWidth: 1.24, kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 24.4, maxX: 26.6, minZ: -16.44, maxZ: -16.16, active: true });
    const botThresh = new THREE.Mesh(sharedThresholdGeoX, matStainless);
    botThresh.scale.set(1.24, 1, 1);
    botThresh.position.set(25.5, -3.596, -16.3);
    root.add(botThresh);
    addRoomPlaque(25.5, -0.66, -16.18, 0, 'BASEMENT B1');

    // Diesel Generator, Fuel Tanks, Switchgear, Step-Down Transformer, Inverter Rack & Workbench
    const genPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 1.4)), matDarkMetal);
    genPlinth.position.set(23.0, 0.03, -4.4);
    const oilPan = new THREE.Mesh(track(new THREE.BoxGeometry(1.86, 0.024, 1.14)), matStainless);
    oilPan.position.set(23.0, 0.064, -4.4);
    root.add(genPlinth, oilPan);
    for (const [bx, bz] of [
      [21.9, -5.15],
      [24.1, -5.15],
      [21.9, -3.65],
      [24.1, -3.65],
    ]) {
      const bollard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.075, 0.78, 10)), matHazardYellow);
      bollard.position.set(bx, 0.39, bz);
      root.add(bollard);
    }
    addBackupGenerator('gen_main', 23.0, -4.4, 0);

    for (const tz of [-8.5, -6.9]) {
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.54, 0.54, 2.35, 16)), matDarkMetal);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(21.95, 0.88, tz);
      const bandA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.555, 0.555, 0.08, 16)), matHazardYellow);
      bandA.rotation.z = Math.PI / 2;
      bandA.position.set(21.15, 0.88, tz);
      const bandB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.555, 0.555, 0.08, 16)), matHazardYellow);
      bandB.rotation.z = Math.PI / 2;
      bandB.position.set(22.75, 0.88, tz);
      root.add(tank, bandA, bandB);
      for (const cx of [21.15, 22.75]) {
        const cradle = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.55, 0.95)), matMetal);
        cradle.position.set(cx, 0.275, tz);
        root.add(cradle);
      }
      const valve = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.022, 6, 12)), matPipeRed);
      valve.position.set(23.25, 0.85, tz);
      valve.rotation.y = Math.PI / 2;
      root.add(valve);
    }
    const fuelHeader = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 3.9, 8)), matPipeRed);
    fuelHeader.rotation.x = Math.PI / 2;
    fuelHeader.position.set(23.15, 1.55, -6.6);
    root.add(fuelHeader);
    colliders.push({ minX: 20.6, maxX: 23.3, minZ: -9.15, maxZ: -6.25, active: true });

    const switchgearTex = track(createSwitchgearPanelTexture());
    const switchgearFaceMat = track(
      new THREE.MeshStandardMaterial({
        map: switchgearTex,
        roughness: 0.56,
        metalness: 0.25,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    for (let s = 0; s < 3; s++) {
      const sx = 27.65 + s * 1.25;
      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 2.28, 0.78)), matDarkMetal);
      cab.position.set(sx, 1.14, -9.48);
      const panelFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.96, 1.98)), switchgearFaceMat);
      panelFace.position.set(sx, 1.14, -9.082);
      const switchBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.08)), matHazardYellow);
      switchBar.position.set(sx + 0.34, 1.24, -9.03);
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 8)), matDarkMetal);
      riser.position.set(sx, 2.93, -9.48);
      root.add(cab, panelFace, switchBar, riser);
    }
    colliders.push({ minX: 27.0, maxX: 30.85, minZ: -9.95, maxZ: -8.95, active: true });

    const xfmrPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.08, 2.2)), matDarkMetal);
    xfmrPlinth.position.set(29.15, 0.04, -4.8);
    const xfmrCore = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 1.56, 1.58)), matMetal);
    xfmrCore.position.set(29.15, 0.86, -4.8);
    const xfmrSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.66, 0.32)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createWarningSignTexture('HIGH VOLTAGE', 'STEP-DOWN XFMR')),
          roughness: 0.65,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    xfmrSign.rotation.y = -Math.PI / 2;
    xfmrSign.position.set(28.48, 1.15, -4.8);
    root.add(xfmrPlinth, xfmrCore, xfmrSign);
    for (let f = -3; f <= 3; f++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 1.25, 0.04)), matDarkMetal);
      fin.position.set(29.15, 0.86, -4.8 + f * 0.22);
      root.add(fin);
    }
    for (const bz of [-5.25, -4.8, -4.35]) {
      const bushing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 10)), matCreamPanel);
      bushing.position.set(29.15, 1.85, bz);
      const busbar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.5, 8)), matPipeCopper);
      busbar.position.set(29.15, 2.75, bz);
      root.add(bushing, busbar);
    }
    colliders.push({ minX: 28.12, maxX: 30.2, minZ: -5.95, maxZ: -3.65, active: true });

    const invRack = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 1.95, 0.62)), matDarkMetal);
    invRack.position.set(27.7, 0.975, -0.1);
    root.add(invRack);
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 4; b++) {
        const cell = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.28, 0.46)), matMetal);
        cell.position.set(26.85 + b * 0.56, 0.38 + r * 0.54, -0.14);
        root.add(cell);
      }
    }
    colliders.push({ minX: 26.45, maxX: 28.95, minZ: -0.45, maxZ: 0.3, active: true });

    const utilBench = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.88, 0.72)), matWood);
    utilBench.position.set(22.9, 0.44, -0.08);
    const benchVise = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.18, 0.28)), matDarkMetal);
    benchVise.position.set(22.1, 0.97, -0.28);
    root.add(utilBench, benchVise);
    colliders.push({ minX: 21.82, maxX: 23.98, minZ: -0.48, maxZ: 0.35, active: true });
    addKeyItemProp(
      'item_elevator_key',
      '2F Elevator Override Key',
      'Unlocks Floor 2 on the Patient Elevator Panel',
      23.4,
      0.89,
      -0.1,
      'brass_key'
    );

    addCeilingConduit(20.2, -0.7, 29.1, -0.7, 3.4);
    addCeilingConduit(25.5, -9.8, 25.5, -0.2, 3.4);
    addCeilingConduit(22.0, -8.1, 29.1, -8.1, 3.35);
    addPipeRiser(20.18, -5.8, true);
    addPipeRiser(30.4, -0.35, true);
    addFireCabinet(20.16, 1.35, -2.95, Math.PI / 2);
    const hvNotice = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.36, 0.45)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createNoticeFlyerTexture(1)),
          roughness: 0.78,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    hvNotice.rotation.y = Math.PI / 2;
    hvNotice.position.set(20.11, 1.78, -3.85);
    root.add(hvNotice);

    addWheelchair(18.4, -0.7, -Math.PI / 2);
    addStainDecal(23.0, 0.012, -3.25, 2.2, 1.3, 0.2, 'rust');
    addStainDecal(28.7, 0.012, -4.8, 1.8, 1.4, -0.3, 'rust');
    addDebrisScatter(25.0, -6.1, 2.4, 6);

    addWallLightSwitch(
      'sw_utility_lights',
      'circuit_generator',
      20.14,
      1.35,
      -1.98,
      Math.PI / 2,
      'Power & Utility Plant Lighting',
      undefined,
      isSetActive('circuit_generator'),
      true
    );
    for (const [ux, uz] of [
      [22.7, -3.4],
      [22.7, -7.8],
      [28.1, -7.8],
      [28.1, -2.5],
    ] as const) {
      addFlickerLight(ux, 3.25, uz, 2.15, 11.2, 1.5, true, {
        circuitId: 'circuit_generator',
        initialOn: Boolean(state.generatorOn || state.directorsPass),
        color: 0xf6e2bc,
        decay: 1.88,
        emergencyIntensity: ux < 23.5 && uz > -5 ? 0.42 : 0,
        unstableFlicker: false,
        requiresGenerator: true,
        roomBounds: [{ minX: 20.0, maxX: 31.0, minZ: -10.1, maxZ: 0.4 }],
      });
    }
    for (const [sx, sy, sz] of [
      [25.5, 1.95, -12.3],
      [25.5, -0.35, -15.4],
    ] as const) {
      addFlickerLight(sx, sy, sz, 1.85, 9.8, 1.4, true, {
        circuitId: 'circuit_generator',
        initialOn: Boolean(state.generatorOn || state.directorsPass),
        color: 0xf2cfa0,
        decay: 1.9,
        emergencyIntensity: sz < -14 ? 0.42 : 0,
        unstableFlicker: false,
        requiresGenerator: true,
        noFloorPool: true,
        roomBounds: [{ minX: 24.3, maxX: 26.7, minZ: -16.4, maxZ: -10.1 }],
      });
    }

    // Sealed Ward 02 East Corridor Wall (x = +16.8, z: +0.4..+9.6) — Double Doors at z = +3.2
    addWall(16.8, 0.4, 16.8, 2.22);
    addWall(16.8, 4.18, 16.8, 9.6);
    addDoorLintel(16.8, 2.22, 16.8, 4.18, 2.68, 3.6);
    const hasWard2Access =
      state.inventoryItems.has('item_ward2_key') ||
      state.unlockedDoors.has('door_ward2_enter') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_ward2_enter',
      16.8,
      3.2,
      -Math.PI / 2,
      'Ward 02 Female',
      hasWard2Access ? 'Enter Ward 02 Female' : 'Locked — Ward 02 Key in Nurses’ Station Records',
      'ward_02',
      matDoorSage,
      !hasWard2Access,
      0,
      { kickplateBrass: true, frostedGlass: false }
    );
    colliders.push({ minX: 16.66, maxX: 16.94, minZ: 2.2, maxZ: 4.2, active: true });
    addFloorThreshold('z', 16.8, 3.2, 1.92, matBrass);
    addRoomPlaque(16.68, 2.94, 3.2, -Math.PI / 2, 'WARD 02', 'FEMALE');
    addFramedPoster(16.68, 1.85, 5.4, -Math.PI / 2, 1, 11);

    // (addCarvedSightlineWindow hoisted above shared first-floor zone branches)

    // --------------------------------------------------------------------------
    // I. MEDICINE STORAGE 01, BLOOD & X-RAY LAB, DOCTOR ROOMS 1–4,
    //    REAR DOCTOR FOYER & EAST CLINICAL ACCESS (z: -10.5..-1.8)
    // --------------------------------------------------------------------------
    // Medicine Storage Room 01 (x: -14.8..-10.8, z: -7.5..-1.8)
    addWall(-14.8, -7.5, -8.2, -7.5);
    addWall(-14.8, -7.5, -14.8, -1.8);
    addWall(-10.8, -7.5, -10.8, -1.8);
    addWall(-14.8, -1.8, -13.55, -1.8);
    addWall(-12.05, -1.8, -10.8, -1.8);
    addSwingingDoor('swing_med_door', 'x', -12.8, -1.8, 1.5, matWood, 'Medicine Storage Room 01', {
      locked: true,
      requiredItem: 'item_med_card',
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', -12.8, -1.8, 1.44, matBrass);
    addRoomPlaque(-12.8, 2.75, -1.68, 0, 'MED STORAGE', 'RM 01');

    addFloorToCeilingShelves(-13.2, -6.95, 2.5, 0, 3.0);
    addFloorToCeilingShelves(-13.2, -4.6, 2.2, 0, 3.0);
    addDesk(-11.75, -3.9, 0, true);
    addChair(-11.75, -3.25, Math.PI);
    addDebrisScatter(-12.9, -3.1, 1.4, 5);
    addStainDecal(-12.2, 0.012, -5.8, 1.1, 0.9, 0.2, 'rust');

    const safeBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.04, 0.66)), matDarkMetal);
    safeBody.position.set(-11.35, 0.52, -7.02);
    const safeDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.9, 0.05)), matMetal);
    safeDoor.position.set(-11.35, 0.52, -6.68);
    const safeDial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12)), matBrass);
    safeDial.rotation.x = Math.PI / 2;
    safeDial.position.set(-11.35, 0.62, -6.64);
    root.add(safeBody, safeDoor, safeDial);
    colliders.push({ minX: -11.78, maxX: -10.92, minZ: -7.4, maxZ: -6.62, active: true });

    const truckFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 1.18, 0.06)), matFireRed);
    truckFrame.position.set(-14.25, 0.6, -7.0);
    truckFrame.rotation.x = 0.22;
    const truckPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.04, 0.3)), matDarkMetal);
    truckPlate.position.set(-14.25, 0.04, -6.73);
    root.add(truckFrame, truckPlate);
    for (const bx of [-11.6, -11.45, -11.32]) {
      const bottle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 8)), matAmber);
      bottle.position.set(bx, 0.89, -4.12);
      root.add(bottle);
    }
    addCeilingVent(-12.8, -6.0);
    addNoteProp('note_medicine', 'Medicine Storage Slip (LOG-07)', -12.1, 0.83, -3.9, 0.15);
    addKeyItemProp(
      'item_autopsy_key',
      'Autopsy Wing Passkey',
      'Unlocks Autopsy & Prepare Room (with Keypad 4812 & Breaker Power)',
      -11.55,
      0.83,
      -3.9,
      'brass_key'
    );
    addKeyItemProp(
      'item_boiler_fuse',
      '20A Boiler Circuit Fuse',
      'Restores partial power in Basement Boiler Plant & Thorne’s Lab',
      -11.82,
      0.83,
      -3.65,
      'fuse'
    );
    addKeyItemProp(
      'item_relay_fuse',
      '30A Main Relay Fuse',
      'Installs in Rear Doctor Foyer Breaker Cabinet to unlock Restricted Forensic Spine',
      -11.32,
      0.83,
      -3.75,
      'fuse'
    );
    addBatteryProp('bat_med', -12.22, 0.83, -3.72);
    addFlickerLight(-12.8, 3.35, -4.65, 2.5, 11.5, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -14.8, maxX: -10.8, minZ: -7.5, maxZ: -1.8 }],
    });

    // Outpatient Blood & X-Ray Lab (x: -10.8..-8.2, z: -7.5..-1.8)
    addWall(-8.2, -7.5, -8.2, -1.8);
    addWall(-10.8, -1.8, -10.2, -1.8);
    addWall(-8.8, -1.8, -8.2, -1.8);
    addSwingingDoor('swing_blood_lab', 'x', -9.5, -1.8, 1.4, matWood, 'Blood & X-Ray Lab', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', -9.5, -1.8, 1.34, matBrass);
    addRoomPlaque(-9.5, 2.75, -1.68, 0, 'BLOOD & X-RAY');
    addChair(-9.6, -5.6, 0);
    addDiagnosticTrolley(-8.75, -5.4, -Math.PI / 2);
    addMedicalCabinet(-10.45, -6.2, Math.PI / 2);
    addStainlessTable(-9.5, -6.85, 0);
    const labXrayBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.82, 0.08)), matStainless);
    labXrayBox.position.set(-9.5, 1.86, -7.38);
    const labXrayFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.12, 0.7)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createXrayLightboxTexture()),
          emissive: 0x0c1a24,
          emissiveIntensity: 0.24,
          roughness: 0.45,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    labXrayFace.position.set(-9.5, 1.86, -7.335);
    root.add(labXrayBox, labXrayFace);
    addCeilingVent(-9.5, -6.05);
    addDebrisScatter(-9.5, -3.5, 0.9, 3);
    addFlickerLight(-9.5, 3.35, -4.65, 2.3, 10, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -10.8, maxX: -8.2, minZ: -7.5, maxZ: -1.8 }],
    });

    // Doctor Consultation Rooms 1–4 (x: -8.2..+7.0, z: -7.5..-1.8)
    addWall(-8.2, -7.5, 7.0, -7.5);
    const doctorRooms = [
      { id: 'dr1', label: 'DOCTOR ROOM 1', specialty: 'DIAGNOSTICS', doctor: 'DR. H. VANCE, M.D.', x1: -8.2, x2: -4.4 },
      { id: 'dr2', label: 'DOCTOR ROOM 2', specialty: 'RADIOLOGY', doctor: 'DR. E. MARLOWE, M.D.', x1: -4.4, x2: -0.6 },
      { id: 'dr3', label: 'DOCTOR ROOM 3', specialty: 'NEUROLOGY', doctor: 'DR. S. KRESS, M.D.', x1: -0.6, x2: 3.2 },
      { id: 'dr4', label: 'DOCTOR ROOM 4', specialty: 'CARDIOLOGY', doctor: 'DR. A. MERCER, M.D.', x1: 3.2, x2: 7.0 },
    ];
    for (let idx = 0; idx < doctorRooms.length; idx++) {
      const dr = doctorRooms[idx];
      const cx = (dr.x1 + dr.x2) / 2;
      if (idx > 0) addWall(dr.x1, -7.5, dr.x1, -1.8);
      addWall(dr.x1, -1.8, cx - 0.72, -1.8);
      addWall(cx + 0.72, -1.8, dr.x2, -1.8);
      addSwingingDoor(`swing_${dr.id}`, 'x', cx, -1.8, 1.44, matWood, `${dr.label} (${dr.specialty})`, {
        hasViewport: true,
      });
      addFloorThreshold('x', cx, -1.8, 1.38, matBrass);
      addRoomPlaque(cx, 2.75, -1.68, 0, dr.label, dr.specialty);

      const deskX = dr.x1 + 1.1;
      addDesk(deskX, -4.75, 0, true);
      addChair(deskX, -5.45, 0);
      addChair(deskX - 0.2, -3.85, Math.PI);
      addRotaryPhone(deskX + 0.5, 0.83, -4.72, 0.25);
      const deskFolder = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.014, 0.32)), matWood);
      deskFolder.position.set(deskX - 0.1, 0.83, -4.7);
      const deskSheet = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.01, 0.27)), matPaper);
      deskSheet.position.set(deskX - 0.1, 0.838, -4.69);
      root.add(deskFolder, deskSheet);
      addExamCouch(dr.x2 - 0.56, -5.65, 0);
      addWallRadiator(dr.x2 - 0.75, -7.32, 0);

      const dipFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.44, 0.028)), matWood);
      dipFrame.rotation.y = Math.PI / 2;
      dipFrame.position.set(dr.x1 + 0.08, 1.85, -4.2);
      const dipFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.5, 0.36)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createDoctorDiplomaTexture(dr.doctor, dr.specialty)),
            roughness: 0.74,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      dipFace.rotation.y = Math.PI / 2;
      dipFace.position.set(dr.x1 + 0.1, 1.85, -4.2);
      root.add(dipFrame, dipFace);

      if (idx === 0) {
        addMedicalCabinet(dr.x1 + 0.3, -6.6, Math.PI / 2);
        addDiagnosticTrolley(dr.x2 - 1.25, -6.95, 0);
        const snellenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.92, 0.032)), matWood);
        snellenFrame.position.set(cx - 0.2, 1.85, -7.38);
        const snellenFace = new THREE.Mesh(
          track(new THREE.PlaneGeometry(0.6, 0.82)),
          track(new THREE.MeshStandardMaterial({ map: track(createSnellenChartTexture()), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }))
        );
        snellenFace.position.set(cx - 0.2, 1.85, -7.36);
        root.add(snellenFrame, snellenFace);
      } else if (idx === 1) {
        addFilingCabinet(dr.x1 + 0.35, -6.6, Math.PI / 2);
        addDiagnosticTrolley(dr.x2 - 1.25, -6.95, 0);
        const xrayBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.86, 0.08)), matStainless);
        xrayBox.position.set(cx - 0.2, 1.85, -7.38);
        const xrayFace = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.3, 0.74)),
          track(new THREE.MeshStandardMaterial({ map: track(createXrayLightboxTexture()), emissive: 0x0c1a24, emissiveIntensity: 0.24, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 }))
        );
        xrayFace.position.set(cx - 0.2, 1.85, -7.335);
        root.add(xrayBox, xrayFace);
      } else if (idx === 2) {
        addMedicalCabinet(dr.x1 + 0.3, -6.6, Math.PI / 2);
        addDiagnosticTrolley(dr.x2 - 1.25, -6.95, 0);
        addTypewriter(deskX - 0.2, 0.83, -4.75, 0.1);
        const dr3BoardFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.74, 1.08, 0.036)), matWood);
        dr3BoardFrame.position.set(cx, 1.85, -7.39);
        const dr3ChalkTray = new THREE.Mesh(track(new THREE.BoxGeometry(1.74, 0.04, 0.09)), matWood);
        dr3ChalkTray.position.set(cx, 1.31, -7.35);
        const dr3Board = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.65, 1.0)),
          track(new THREE.MeshStandardMaterial({ map: track(createChalkboardTexture()), roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1 }))
        );
        dr3Board.position.set(cx, 1.85, -7.368);
        root.add(dr3BoardFrame, dr3ChalkTray, dr3Board);
      } else {
        addMedicalCabinet(dr.x1 + 0.3, -6.6, Math.PI / 2);
        addEcgCart(dr.x2 - 1.35, -6.9, 0.2);
        const cardFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.24, 0.86, 0.032)), matWood);
        cardFrame.position.set(cx - 0.15, 1.85, -7.38);
        const cardFace = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.16, 0.78)),
          track(new THREE.MeshStandardMaterial({ map: track(createDiagnosticChartTexture()), roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 }))
        );
        cardFace.position.set(cx - 0.15, 1.85, -7.36);
        root.add(cardFrame, cardFace);
      }

      addCeilingVent(cx, -6.0);
      addDebrisScatter(cx, -3.4, 1.1, 3);
      addFlickerLight(cx, 3.35, -4.6, 2.35, 9.5, 1.8, true, {
        circuitId: 'circuit_lobby',
        initialOn: swLobbyOn,
        unstableFlicker: true,
        roomBounds: [{ minX: dr.x1, maxX: dr.x2, minZ: -7.5, maxZ: -1.8 }],
      });
    }
    addStainDecal(-2.4, 0.012, -3.9, 1.1, 0.9, 0.35, 'rust');

    // Widened East Clinical Access Passage (x: +7.0..+10.4, 3.4m wide, z: -10.5..-1.8),
    // Relocated Cast & Vitals (x: +10.4..+15.6, z: -7.5..-1.8),
    // Rear Doctor Foyer (x: -8.2..+10.4, z: -10.5..-7.5) & Extra-Large Doctors' Lounge (x: -4.2..+5.8, z: -17.5..-10.5)
    addWall(7.0, -7.5, 7.0, -1.8);
    addWall(7.0, -1.8, 7.7, -1.8);
    addOpenDoorway('x', 8.7, -1.8, 2.0);
    addWall(9.7, -1.8, 10.4, -1.8);
    addFloorThreshold('x', 8.7, -1.8, 1.94, matBrass);
    addRoomPlaque(8.7, 2.86, -1.68, 0, 'FORENSIC WING ->');
    addWall(10.4, -7.5, 10.4, -1.8);
    addCarvedSightlineWindow('z', 10.4, -9.0, -10.5, -7.5, 1.8, 1.45, 1.82, matSageWall);

    // Relocated Outpatient Cast & Vitals Clinic (x: +10.4..+15.6, z: -7.5..-1.8)
    addWall(10.4, -7.5, 15.6, -7.5);
    addCarvedSightlineWindow('z', 15.6, -4.65, -7.5, -1.8, 1.9, 1.45, 1.82, matSageWall);
    addWall(10.4, -1.8, 12.3, -1.8);
    addWall(13.7, -1.8, 16.8, -1.8);
    addSwingingDoor('swing_vitals_door', 'x', 13.0, -1.8, 1.4, matWood, 'Outpatient Cast & Vitals Clinic', {
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', 13.0, -1.8, 1.34, matBrass);
    addRoomPlaque(13.0, 2.75, -1.68, 0, 'CAST & VITALS');
    addExamCouch(11.35, -6.1, 0);
    addEcgCart(14.55, -3.2, -0.35);
    addDiagnosticTrolley(14.55, -6.2, 0);
    addMedicalCabinet(10.78, -4.6, Math.PI / 2);
    addChair(11.55, -3.1, Math.PI);
    addTrashBin(15.05, -2.35);
    addCeilingVent(13.0, -6.05);
    addDebrisScatter(13.0, -4.65, 1.1, 4);
    addStainDecal(12.9, 0.012, -4.5, 1.0, 0.85, 0.25, 'rust');
    addFlickerLight(13.0, 3.35, -4.65, 2.5, 10.5, 1.75, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 10.4, maxX: 15.6, minZ: -7.5, maxZ: -1.8 }],
    });

    addCorridorHandrail(10.28, -10.3, 10.28, -2.0);
    addCeilingConduit(8.7, -9.8, 8.7, -2.0, 3.45);
    addCeilingVent(7.8, -3.5);
    addDebrisScatter(8.7, -5.2, 1.1, 4);
    addFlickerLight(8.7, 3.35, -5.2, 2.25, 11.5, 1.85, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 7.0, maxX: 10.4, minZ: -10.5, maxZ: -1.8 }],
    });

    // Rear Doctor Foyer North Wall (z = -10.5) with centered Doctors' Lounge double door & centered Forensic Portal (0.7m side piers)
    addWall(-8.2, -10.5, -8.2, -7.5);
    addWall(-8.2, -10.5, -0.1, -10.5);
    addSwingingDoor('swing_doctors_lounge', 'x', 0.8, -10.5, 1.8, matWood, 'Doctors’ Lounge & Staff Suite', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
    });
    addFloorThreshold('x', 0.8, -10.5, 1.74, matBrass);
    addRoomPlaque(0.8, 2.86, -10.38, 0, 'DOCTORS LOUNGE');
    addWall(1.7, -10.5, 7.7, -10.5);
    addWall(9.7, -10.5, 10.4, -10.5);

    // Extra-Large Doctors' Lounge & Staff Suite (10.0m x 7.0m: x: -4.2..+5.8, z: -17.5..-10.5)
    addWall(-4.2, -17.5, -4.2, -10.5);
    addWall(5.8, -17.5, 5.8, -10.5);
    addCarvedSightlineWindow('x', -17.5, -1.5, -4.2, 0.8, 1.9, 1.45, 1.82, matSageWall);
    addCarvedSightlineWindow('x', -17.5, 3.1, 0.8, 5.8, 1.9, 1.45, 1.82, matSageWall);
    addWallRadiator(-1.5, -17.32, 0);
    addWallRadiator(3.1, -17.32, 0);

    // Procedural L-Shaped Tufted Vinyl Sofa Lounge (NW Corner) + Area Rug + Coffee Table + Floor Lamp
    const matLoungeLeather = track(
      new THREE.MeshStandardMaterial({ color: 0x4b2924, roughness: 0.52, metalness: 0.06 })
    );
    const matLoungePillow = track(
      new THREE.MeshStandardMaterial({ color: 0x7e6d57, roughness: 0.88, metalness: 0.02 })
    );
    const matLockerSteel = track(
      new THREE.MeshStandardMaterial({ color: 0x4b5653, roughness: 0.56, metalness: 0.42 })
    );
    const addLoungeSofa = (sx: number, sz: number, rotY: number, length = 2.4) => {
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);
      sg.rotation.y = rotY;
      // 4 tapered dark wood legs
      for (const lx of [-length / 2 + 0.14, length / 2 - 0.14]) {
        for (const lz of [-0.32, 0.32]) {
          const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.14, 0.06)), matMahogany);
          leg.position.set(lx, 0.07, lz);
          sg.add(leg);
        }
      }
      // Wooden base plinth
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(length, 0.16, 0.84)), matMahogany);
      plinth.position.set(0, 0.22, 0);
      sg.add(plinth);
      // 3 distinct seat cushions + 3 angled backrest cushions
      const innerLen = length - 0.28;
      const cCount = 3;
      const cW = innerLen / cCount - 0.03;
      for (let i = 0; i < cCount; i++) {
        const cx = -innerLen / 2 + (i + 0.5) * (innerLen / cCount);
        const seat = new THREE.Mesh(track(new THREE.BoxGeometry(cW, 0.16, 0.68)), matLoungeLeather);
        seat.position.set(cx, 0.38, 0.05);
        const back = new THREE.Mesh(track(new THREE.BoxGeometry(cW, 0.44, 0.18)), matLoungeLeather);
        back.position.set(cx, 0.66, -0.28);
        back.rotation.x = -0.14;
        sg.add(seat, back);
      }
      // Solid frame back + rounded padded armrests
      const backFrame = new THREE.Mesh(track(new THREE.BoxGeometry(length, 0.52, 0.08)), matMahogany);
      backFrame.position.set(0, 0.56, -0.39);
      sg.add(backFrame);
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.34, 0.84)), matLoungeLeather);
        arm.position.set(side * (length / 2 - 0.07), 0.47, 0);
        const armCap = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.07, 0.07, 0.84, 8)),
          matLoungeLeather
        );
        armCap.rotation.x = Math.PI / 2;
        armCap.position.set(side * (length / 2 - 0.07), 0.64, 0);
        sg.add(arm, armCap);
      }
      // Throw pillow tucked into one corner
      const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.28, 0.1)), matLoungePillow);
      pillow.position.set(-innerLen / 2 + 0.24, 0.58, -0.12);
      pillow.rotation.set(-0.22, 0.38, 0.12);
      sg.add(pillow);
      root.add(sg);
      const isRotated = Math.abs(Math.sin(rotY)) > 0.5;
      const hx = isRotated ? 0.44 : length / 2;
      const hz = isRotated ? length / 2 : 0.44;
      colliders.push({ minX: sx - hx, maxX: sx + hx, minZ: sz - hz, maxZ: sz + hz, active: true });
    };

    const loungeRug = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 3.1)), rugMat);
    loungeRug.rotation.x = -Math.PI / 2;
    loungeRug.position.set(-2.05, 0.012, -14.75);
    root.add(loungeRug);
    addLoungeSofa(-3.55, -14.85, Math.PI / 2, 2.5); // West sofa facing east
    addLoungeSofa(-1.85, -13.15, Math.PI, 2.1); // South sofa facing north

    // Walnut Coffee Table with Medical Journals & Mug
    const ctGroup = new THREE.Group();
    ctGroup.position.set(-1.95, 0, -14.95);
    const ctTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 0.055, 0.72)), matMahogany);
    ctTop.position.y = 0.44;
    const ctShelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.03, 0.54)), matWood);
    ctShelf.position.y = 0.18;
    ctGroup.add(ctTop, ctShelf);
    for (const lx of [-0.54, 0.54]) {
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.018, 0.43, 6)), matBrass);
        leg.position.set(lx, 0.215, lz);
        ctGroup.add(leg);
      }
    }
    const journal1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.02, 0.21)), matCreamPanel);
    journal1.position.set(-0.22, 0.478, 0.06);
    journal1.rotation.y = 0.22;
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 8)), matCreamPanel);
    mug.position.set(0.32, 0.515, -0.08);
    ctGroup.add(journal1, mug);
    root.add(ctGroup);
    colliders.push({ minX: -2.58, maxX: -1.32, minZ: -15.32, maxZ: -14.58, active: true });

    // Standing Brass Reading Lamp in NW Corner
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-3.65, 0, -16.65);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 12)), matBrass);
    lampBase.position.y = 0.025;
    const lampPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.56, 8)), matBrass);
    lampPole.position.y = 0.8;
    const lampShade = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.24, 0.28, 12)),
      matCreamPanel
    );
    lampShade.position.y = 1.62;
    lampGroup.add(lampBase, lampPole, lampShade);
    root.add(lampGroup);

    // 6-Unit Louvered Steel Physician Lockers along East Wall (x = 5.44, z: -15.5..-12.0) + Changing Bench
    const lockerBank = new THREE.Group();
    lockerBank.position.set(5.44, 0, -13.75);
    const lockerW = 0.56;
    const lockerCount = 6;
    const totalLockerLen = lockerW * lockerCount;
    const bankBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.54, 1.96, totalLockerLen + 0.04)),
      matLockerSteel
    );
    bankBody.position.y = 0.98;
    lockerBank.add(bankBody);
    const bankTopTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.06, totalLockerLen + 0.08)),
      matDarkMetal
    );
    bankTopTrim.position.y = 1.98;
    lockerBank.add(bankTopTrim);
    for (let li = 0; li < lockerCount; li++) {
      const lz = -totalLockerLen / 2 + (li + 0.5) * lockerW;
      const doorPanel = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.03, 1.84, lockerW - 0.04)),
        matLockerSteel
      );
      doorPanel.position.set(-0.275, 0.98, lz);
      lockerBank.add(doorPanel);
      for (const vy of [1.62, 1.68, 1.74, 0.26, 0.32]) {
        const louver = new THREE.Mesh(track(new THREE.BoxGeometry(0.015, 0.02, 0.34)), matDarkMetal);
        louver.position.set(-0.295, vy, lz);
        lockerBank.add(louver);
      }
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.14, 0.03)), matStainless);
      handle.position.set(-0.305, 1.06, lz + 0.18);
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.045, 0.11)), matBrass);
      plate.position.set(-0.295, 1.48, lz);
      lockerBank.add(handle, plate);
    }
    root.add(lockerBank);
    colliders.push({
      minX: 5.12,
      maxX: 5.76,
      minZ: -13.75 - totalLockerLen / 2,
      maxZ: -13.75 + totalLockerLen / 2,
      active: true,
    });
    // Oak Changing Bench opposite Locker Bank
    const cBench = new THREE.Group();
    cBench.position.set(4.15, 0, -13.75);
    const cTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.055, 2.2)), matWood);
    cTop.position.y = 0.44;
    cBench.add(cTop);
    for (const bz of [-0.88, 0, 0.88]) {
      const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.42, 0.08)), matDarkMetal);
      ped.position.set(0, 0.21, bz);
      cBench.add(ped);
    }
    root.add(cBench);
    colliders.push({ minX: 3.92, maxX: 4.38, minZ: -14.88, maxZ: -12.62, active: true });

    // Dual Clinical Charting Desks near North Courtyard Windows
    addDesk(0.35, -15.95, 0, true);
    addChair(0.35, -15.15, Math.PI);
    addTypewriter(-0.1, 0.83, -16.0, 0.1);
    addRotaryPhone(0.8, 0.83, -15.95, -0.2);

    addDesk(2.65, -15.95, 0, true);
    addChair(2.65, -15.15, Math.PI);
    addRotaryPhone(2.2, 0.83, -15.95, 0.22);

    addFilingCabinet(4.45, -16.95, 0);
    addFilingCabinet(5.25, -16.95, 0);
    addFloorToCeilingShelves(-3.72, -11.55, 1.9, Math.PI / 2, 2.8);
    addWallCorkboard(5.68, 1.85, -16.25, -Math.PI / 2, 1.25, 0.82);

    // Wall-Mounted X-Ray Viewing Lightbox on South-West Wall (z = -10.62)
    const lbGroup = new THREE.Group();
    lbGroup.position.set(-2.05, 1.82, -10.64);
    const lbFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.62, 0.09)), matStainless);
    const lbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdbe6e8,
        emissive: 0x7da4ad,
        emissiveIntensity: swLobbyOn ? 0.42 : 0.06,
        roughness: 0.35,
      })
    );
    const lbScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.5)), lbMat);
    lbScreen.position.z = -0.048;
    lbScreen.rotation.y = Math.PI;
    lbGroup.add(lbFrame, lbScreen);
    for (const fx of [-0.34, 0.34]) {
      const film = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.46, 0.4)),
        track(new THREE.MeshStandardMaterial({ color: 0x1c252b, roughness: 0.45 }))
      );
      film.position.set(fx, 0, -0.052);
      film.rotation.y = Math.PI;
      lbGroup.add(film);
    }
    root.add(lbGroup);

    // South-East Pantry Sink Counter, Coffee Urn & Upper Cabinets (x: 2.8..5.5, z = -10.92)
    const pantryGroup = new THREE.Group();
    pantryGroup.position.set(4.15, 0, -10.92);
    const pBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.86, 0.64)), matCreamPanel);
    pBase.position.y = 0.43;
    const pCounter = new THREE.Mesh(track(new THREE.BoxGeometry(2.66, 0.06, 0.68)), matStainless);
    pCounter.position.y = 0.89;
    const pBasin = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 0.42)), matDarkMetal);
    pBasin.position.set(-0.62, 0.925, 0);
    const pFaucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8)), matStainless);
    pFaucet.position.set(-0.62, 1.04, 0.22);
    const pUrn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.14, 0.44, 10)), matStainless);
    pUrn.position.set(0.68, 1.14, 0.04);
    const pUrnLid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10)), matDarkMetal);
    pUrnLid.position.set(0.68, 1.38, 0.04);
    const pUpper = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.68, 0.36)), matCreamPanel);
    pUpper.position.set(0, 1.98, 0.14);
    pantryGroup.add(pBase, pCounter, pBasin, pFaucet, pUrn, pUrnLid, pUpper);
    root.add(pantryGroup);
    colliders.push({ minX: 2.82, maxX: 5.48, minZ: -11.28, maxZ: -10.56, active: true });

    addTrashBin(2.35, -11.0);
    addCeilingVent(-1.6, -15.6);
    addCeilingVent(3.2, -15.6);
    addDebrisScatter(0.9, -13.6, 1.4, 5);
    for (const lx of [-1.6, 3.2]) {
      addFlickerLight(lx, 3.35, -14.0, 2.55, 12.5, 1.75, true, {
        circuitId: 'circuit_lobby',
        initialOn: swLobbyOn,
        unstableFlicker: true,
        roomBounds: [{ minX: -4.2, maxX: 5.8, minZ: -17.5, maxZ: -10.5 }],
      });
    }

    // Standalone Forensic Wing Portal Double Door (Centered at x = 8.7, z = -10.5 with 0.7m solid flanking piers 7.0..7.7 & 9.7..10.4)
    const serviceBreakerSolved = state.solvedPuzzles.has('service_breaker') || Boolean(state.directorsPass);
    const hasRestrictedKey = state.inventoryItems.has('item_restricted_key') || Boolean(state.directorsPass);
    const restrictedWingUnlocked =
      state.unlockedDoors.has('door_forensic_enter') ||
      state.unlockedDoors.has('swing_restricted_wing_door') ||
      (serviceBreakerSolved && hasRestrictedKey) ||
      Boolean(state.directorsPass);

    addDoorLintel(7.7, -10.5, 9.7, -10.5, 2.68, 3.6);
    addDoorPortal(
      'door_forensic_enter',
      8.7,
      -10.5,
      0,
      'Restricted Forensic Wing',
      restrictedWingUnlocked
        ? 'Enter Standalone Forensic & Detention Wing'
        : !serviceBreakerSolved && !hasRestrictedKey
          ? 'Locked — Energize Service Breaker (I UP · II DN · III UP) & Use Restricted Wing Key'
          : !serviceBreakerSolved
            ? 'Locked — Energize Service Spine Breaker Cabinet First'
            : 'Locked — Requires Restricted Wing Key (Nurses’ Station Records)',
      'forensic_wing',
      matMetal,
      !restrictedWingUnlocked,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 7.72, maxX: 9.68, minZ: -10.66, maxZ: -10.34, active: true });
    addFloorThreshold('x', 8.7, -10.5, 1.94, matStainless);
    addRoomPlaque(8.7, 2.94, -10.38, 0, 'FORENSIC WING');

    addBreakerCabinet(
      'breaker_service_cabinet',
      6.4,
      1.48,
      -10.38,
      0,
      'Service Spine Breaker Cabinet',
      serviceBreakerSolved
        ? 'Main Relay: ENERGIZED'
        : state.inventoryItems.has('item_relay_fuse')
          ? 'Install 30A Fuse & Set Main Relay (I UP · II DN · III UP)'
          : 'Requires 30A Main Relay Fuse (Medicine Storage Room 01)',
      'service_breaker'
    );
    addWaitingBench(-3.5, -7.95, 0, 2.0);
    addCorridorHandrail(-8.08, -10.3, -8.08, -7.7);
    addCorridorHandrail(-7.9, -7.62, 6.8, -7.62);
    addFireCabinet(-8.08, 1.35, -9.2, Math.PI / 2);
    addCeilingConduit(-7.8, -9.0, 8.7, -9.0, 3.45);
    addCeilingVent(-5.8, -9.85);
    addCeilingVent(0.2, -9.85);
    addDebrisScatter(-1.5, -9.0, 1.3, 4);
    for (const fx of [-3.5, 3.8]) {
      addFlickerLight(fx, 3.35, -9.0, 2.3, 11.5, 1.8, true, {
        circuitId: 'circuit_lobby',
        initialOn: swLobbyOn,
        unstableFlicker: true,
        roomBounds: [{ minX: -8.2, maxX: 10.4, minZ: -10.5, maxZ: -7.5 }],
      });
    }

    // --------------------------------------------------------------------------
    // NW SAGE ENTRANCE VESTIBULE (x: -18.2..-14.8, z: -7.5..-1.8) -> STANDALONE INPATIENT WING
    // --------------------------------------------------------------------------
    addWall(-18.2, -1.8, -17.5, -1.8, 3.6, matSageWall);
    addOpenDoorway('x', -16.5, -1.8, 2.0, matSageWall);
    addWall(-15.5, -1.8, -14.8, -1.8, 3.6, matSageWall);
    addFloorThreshold('x', -16.5, -1.8, 1.94, matBrass);
    addRoomPlaque(-16.5, 2.86, -1.68, 0, 'INPATIENT ->');
    addCarvedSightlineWindow('z', -18.2, -4.6, -7.5, -1.8, 1.9, 1.45, 1.82, matSageWall);
    addFramedPoster(-14.92, 1.85, -4.6, -Math.PI / 2, 2, 12);
    addWall(-18.2, -7.5, -17.5, -7.5, 3.6, matSageWall);
    addDoorLintel(-17.5, -7.5, -15.5, -7.5, 2.68, 3.6, matSageWall);
    addWall(-15.5, -7.5, -14.8, -7.5, 3.6, matSageWall);
    addDoorPortal(
      'door_inpatient_enter',
      -16.5,
      -7.5,
      0,
      'Inpatient & Private Nursing Wing',
      'Enter Standalone Inpatient Wing (Rooms 1–12, Suites, Therapy & Isolation)',
      'inpatient_wing',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -17.48, maxX: -15.52, minZ: -7.64, maxZ: -7.36, active: true });
    addFloorThreshold('x', -16.5, -7.5, 1.94, matBrass);
    addRoomPlaque(-16.5, 2.94, -7.38, 0, 'INPATIENT WING');
    addCorridorHandrail(-18.08, -7.3, -18.08, -2.0);
    addCeilingConduit(-16.5, -7.3, -16.5, -2.0, 3.45);
    addCeilingVent(-15.65, -3.1);
    addFlickerLight(-16.5, 3.35, -4.6, 2.35, 12.0, 1.8, true, {
      circuitId: 'circuit_lobby',
      initialOn: swLobbyOn,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: -18.2, maxX: -14.8, minZ: -7.5, maxZ: -1.8 }],
    });

    // Lightweight Night Courtyard Ground for Clinical Hub sightline windows (cut cleanly around Basement Stairwell)
    addCourtyardGroundStrip(-45, 24.3, -42, 12);
    addCourtyardGroundStrip(26.7, 48, -42, 12);
    addCourtyardGroundStrip(24.3, 26.7, -10.1, 12);
    addCourtyardGroundStrip(24.3, 26.7, -42, -16.4);
    addFloorCeiling(24.3, 26.7, -11.6, -10.1, matExteriorStone, false, 3.74, 3.74);
    addFlickerLight(0.5, 4.3, -24.0, 1.25, 32, 1.0, false, {
      color: 0x45607c,
      steady: true,
      requiresGenerator: false,
      initialOn: true,
      isExterior: true,
      roomBounds: [],
    });

    } else if (zoneId === 'inpatient_wing') {
    // --------------------------------------------------------------------------
    // J. STANDALONE EXPANDED INPATIENT & PRIVATE NURSING CARE WING
    //    Warm Ivory Plaster + Cream Wainscoting, Painted Ivory Plaster ceilings,
    //    Glazed Sanitary Tile in Baths/Anteroom, Brushed Steel in Isolation ISO-12.
    //    Rooms 1–12, Private Suites 1–4, Physical Therapy, Family Lounge & Isolation.
    // --------------------------------------------------------------------------
    spawnPos = new THREE.Vector3(-16.5, 1.65, -8.9);
    spawnYaw = 0;

    // Disjoint Floor & Ceiling Slabs
    addFloorCeiling(-18.2, -14.8, -12.0, -7.5, matTerrazzo, true, 3.6, 0, matCeilingIvory); // NW Access Hall
    addFloorCeiling(-14.8, -9.0, -12.0, -8.2, matTerrazzo, true, 3.6, 0, matCeilingIvory); // Linen & Utility
    addFloorCeiling(-31.6, -9.0, -15.5, -12.0, matTerrazzo, true, 3.6, 0, matCeilingIvory); // Inpatient Concourse
    addFloorCeiling(-22.4, -18.4, -18.0, -15.5, matTerrazzo, true, 3.6, 0, matCeilingIvory); // Central Nursing Station
    addFloorCeiling(-9.0, -6.0, -15.5, -12.0, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Shared Bath
    surfaceZones.push({ minX: -9.0, maxX: -6.0, minZ: -15.5, maxZ: -12.0, surface: 'tile' });
    addFloorCeiling(-18.4, -6.0, -42.5, -15.5, matTerrazzo, true, 3.6, 0, matCeilingIvory); // General Patient Wing (Rooms 1–12)
    addFloorCeiling(-31.6, -28.2, -34.5, -15.5, matTerrazzo, true, 3.6, 0, matCeilingIvory); // Private Suites Corridor
    // Disjoint Private Suite bedrooms (ivory ceiling) & en-suite baths (sanitary ceiling)
    addFloorCeiling(-37.4, -31.6, -22.3, -15.5, matTerrazzo, true, 3.6, 0, matCeilingIvory);
    addFloorCeiling(-37.4, -31.6, -25.0, -22.3, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    addFloorCeiling(-37.4, -31.6, -31.8, -25.0, matTerrazzo, true, 3.6, 0, matCeilingIvory);
    addFloorCeiling(-37.4, -31.6, -34.5, -31.8, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    addFloorCeiling(-28.2, -22.4, -22.3, -15.5, matTerrazzo, true, 3.6, 0, matCeilingIvory);
    addFloorCeiling(-28.2, -22.4, -25.0, -22.3, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    addFloorCeiling(-28.2, -22.4, -31.8, -25.0, matTerrazzo, true, 3.6, 0, matCeilingIvory);
    addFloorCeiling(-28.2, -22.4, -34.5, -31.8, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    // New Expansion Rooms: Family Visiting Lounge, Physical Therapy & Rehab, Respiratory Isolation Suite
    addFloorCeiling(-31.6, -23.6, -12.0, -5.8, matWood, true, 3.6, 0, matCeilingIvory);
    surfaceZones.push({ minX: -31.6, maxX: -23.6, minZ: -12.0, maxZ: -5.8, surface: 'wood' });
    addFloorCeiling(-39.6, -31.6, -15.5, -8.5, matLinoleum, true, 3.6, 0, matCeilingIvory);
    surfaceZones.push({ minX: -39.6, maxX: -31.6, minZ: -15.5, maxZ: -8.5, surface: 'tile' });
    addFloorCeiling(-33.0, -26.8, -37.5, -34.5, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    surfaceZones.push({ minX: -33.0, maxX: -26.8, minZ: -37.5, maxZ: -34.5, surface: 'tile' });
    addFloorCeiling(-35.0, -24.8, -41.5, -37.5, matTileFloor, true, 3.6, 0, matCeilingForensic);
    surfaceZones.push({ minX: -35.0, maxX: -24.8, minZ: -41.5, maxZ: -37.5, surface: 'tile' });

    const swPatientWingOn = addWallLightSwitch(
      'sw_patient_wing_lights',
      'circuit_patient_wing',
      -14.92,
      1.35,
      -10.5,
      -Math.PI / 2,
      'Inpatient & Private Nursing Lighting',
      undefined,
      isSetActive('circuit_patient_wing'),
      true
    );

    // NW Inpatient Access Hall (x: -18.2..-14.8, z: -12.0..-7.5) + Return Portal to Main Clinical Hub
    addWall(-18.2, -12.0, -18.2, -7.5, 3.6, matInpatientWall);
    addWall(-14.8, -12.0, -14.8, -7.5, 3.6, matInpatientWall);
    addWall(-18.2, -7.5, -17.5, -7.5, 3.6, matInpatientWall);
    addDoorLintel(-17.5, -7.5, -15.5, -7.5, 2.68, 3.6, matInpatientWall);
    addWall(-15.5, -7.5, -14.8, -7.5, 3.6, matInpatientWall);
    addDoorPortal(
      'door_inpatient_exit',
      -16.5,
      -7.5,
      Math.PI,
      'Return to First Floor (1F)',
      'Step back into Floor 1F Outpatient Corridor',
      'first_floor',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -17.48, maxX: -15.52, minZ: -7.64, maxZ: -7.36, active: true });
    addFloorThreshold('x', -16.5, -7.5, 1.94, matBrass);
    addRoomPlaque(-16.5, 2.94, -7.62, Math.PI, 'FLOOR 1F');
    // Centered 2.0m north archway flanked by 0.7m solid ivory wall piers
    addWall(-18.2, -12.0, -17.5, -12.0, 3.6, matInpatientWall);
    addOpenDoorway('x', -16.5, -12.0, 2.0, matInpatientWall);
    addWall(-15.5, -12.0, -14.8, -12.0, 3.6, matInpatientWall);
    addFloorThreshold('x', -16.5, -12.0, 1.94, matBrass);
    addCorridorHandrail(-18.08, -11.8, -18.08, -7.7);
    addCorridorHandrail(-14.92, -11.8, -14.92, -7.7);
    addCeilingConduit(-16.5, -11.8, -16.5, -7.7, 3.45);
    addCeilingVent(-15.65, -8.5);
    addFlickerLight(-16.5, 3.35, -9.8, 2.35, 12.0, 1.8, true, {
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: -18.2, maxX: -14.8, minZ: -12.0, maxZ: -7.5 }],
    });

    // Clean Linen & Sterile Supply (x: -14.8..-11.9, z: -12.0..-8.2)
    // Soiled Utility & Med Prep (x: -11.9..-9.0, z: -12.0..-8.2)
    addWall(-14.8, -8.2, -9.0, -8.2, 3.6, matInpatientWall);
    addWall(-11.9, -12.0, -11.9, -8.2, 3.6, matInpatientWall);
    addWall(-9.0, -12.0, -9.0, -8.2, 3.6, matInpatientWall);
    addWall(-14.8, -12.0, -14.0, -12.0, 3.6, matInpatientWall);
    addWall(-12.7, -12.0, -11.1, -12.0, 3.6, matInpatientWall);
    addWall(-9.8, -12.0, -9.0, -12.0, 3.6, matInpatientWall);

    addSwingingDoor('swing_linen_room', 'x', -13.35, -12.0, 1.3, matWood, 'Clean Linen & Sterile Supply', {
      hasViewport: true,
      swingDir: 1,
      lintelMat: matInpatientWall,
    });
    addFloorThreshold('x', -13.35, -12.0, 1.24, matBrass);
    addRoomPlaque(-13.35, 2.75, -12.12, Math.PI, 'CLEAN LINEN');
    addFloorToCeilingShelves(-13.35, -8.7, 2.1, 0, 2.8);
    addDiagnosticTrolley(-12.6, -10.3, -Math.PI / 2);
    addCeilingVent(-13.35, -11.2);
    addFlickerLight(-13.35, 3.35, -10.1, 2.2, 9.5, 1.8, true, {
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -14.8, maxX: -11.9, minZ: -12.0, maxZ: -8.2 }],
    });

    addSwingingDoor('swing_soiled_utility', 'x', -10.45, -12.0, 1.3, matWood, 'Soiled Utility & Med Prep', {
      hasViewport: true,
      swingDir: 1,
      lintelMat: matInpatientWall,
    });
    addFloorThreshold('x', -10.45, -12.0, 1.24, matBrass);
    addRoomPlaque(-10.45, 2.75, -12.12, Math.PI, 'UTILITY');
    addSinkWithMirror(-10.45, -8.42, 0);
    addMedicalCabinet(-9.38, -10.1, -Math.PI / 2);
    addTrashBin(-11.35, -8.9);
    addCeilingVent(-10.45, -11.2);
    addFlickerLight(-10.45, 3.35, -10.1, 2.2, 9.5, 1.8, true, {
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -11.9, maxX: -9.0, minZ: -12.0, maxZ: -8.2 }],
    });

    // Inpatient Nursing Concourse (x: -31.6..-9.0, z: -15.5..-12.0)
    // South wall opens into Family Visiting Lounge (-31.6..-23.6) + Courtyard Window (-23.6..-18.2)
    addWall(-31.6, -12.0, -28.6, -12.0, 3.6, matInpatientWall);
    addSwingingDoor('swing_family_lounge', 'x', -27.6, -12.0, 2.0, matDoorSage, 'Family Visiting Lounge', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: 1,
      lintelMat: matInpatientWall,
    });
    addWall(-26.6, -12.0, -23.6, -12.0, 3.6, matInpatientWall);
    addFloorThreshold('x', -27.6, -12.0, 1.94, matBrass);
    addRoomPlaque(-27.6, 2.86, -12.12, Math.PI, 'FAMILY LOUNGE');
    addCarvedSightlineWindow('x', -12.0, -20.9, -23.6, -18.2, 2.1, 1.45, 1.82, matInpatientWall);
    // West wall opens into Physical Therapy & Rehabilitation Room (-39.6..-31.6, -15.5..-8.5)
    addWall(-31.6, -15.5, -31.6, -14.75, 3.6, matInpatientWall);
    addSwingingDoor('swing_therapy_room', 'z', -31.6, -13.75, 2.0, matDoorSage, 'Physical Therapy & Rehab', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matInpatientWall,
    });
    addWall(-31.6, -12.75, -31.6, -12.0, 3.6, matInpatientWall);
    addFloorThreshold('z', -31.6, -13.75, 1.94, matBrass);
    addRoomPlaque(-31.48, 2.86, -13.75, Math.PI / 2, 'THERAPY');

    // Centralized Glass-Walled Inpatient Nursing Care Station (x: -22.4..-18.4, z: -18.0..-14.0)
    addWall(-22.4, -18.0, -18.4, -18.0, 3.6, matInpatientWall);
    addWall(-22.4, -18.0, -22.4, -15.5, 3.6, matInpatientWall);
    addWall(-18.4, -18.0, -18.4, -15.5, 3.6, matInpatientWall);
    addCarvedSightlineWindow('z', -22.4, -14.75, -15.5, -14.0, 1.1, 1.45, 1.82, matInpatientWall);
    addCarvedSightlineWindow('z', -18.4, -14.75, -15.5, -14.0, 1.1, 1.45, 1.82, matInpatientWall);
    addCarvedSightlineWindow('x', -14.0, -21.3, -22.4, -20.25, 1.45, 1.45, 1.82, matInpatientWall);
    addSwingingDoor('swing_inpatient_nurse_door', 'x', -19.6, -14.0, 1.3, matWood, 'Central Inpatient Nursing Station', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matInpatientWall,
    });
    addWall(-18.95, -14.0, -18.4, -14.0, 3.6, matInpatientWall);
    addFloorThreshold('x', -19.6, -14.0, 1.24, matBrass);
    addRoomPlaque(-19.6, 2.75, -13.88, 0, 'NURSING HUB');

    addDesk(-20.6, -15.9, 0, true);
    addChair(-20.6, -16.65, 0);
    addRotaryPhone(-20.1, 0.83, -15.85, 0.25);
    addFilingCabinet(-18.9, -17.45, 0);
    addMedicalCabinet(-21.9, -17.45, 0);
    addWallCorkboard(-20.4, 1.85, -17.88, 0, 1.2, 0.8);
    addCeilingVent(-20.4, -17.15);
    addFlickerLight(-20.4, 3.35, -16.0, 2.4, 10.5, 1.8, true, {
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -22.4, maxX: -18.4, minZ: -18.0, maxZ: -14.0 }],
    });

    // Patient Wing 1–8 Shared Bath & Assisted Shower Suite (x: -9.0..-6.0, z: -15.5..-12.0)
    // Flush with Room 5 east facade at x = -6.0 (1.8m open courtyard gap before Doctors' Lounge at x = -4.2)
    addWall(-9.0, -15.5, -6.0, -15.5, 3.6, matInpatientWall);
    addWall(-6.0, -15.5, -6.0, -12.0, 3.6, matInpatientWall);
    addCarvedSightlineWindow('x', -12.0, -7.5, -9.0, -6.0, 1.4, 1.45, 1.82, matInpatientWall);
    addWall(-9.0, -15.5, -9.0, -14.4, 3.6, matInpatientWall);
    addWall(-9.0, -13.1, -9.0, -12.0, 3.6, matInpatientWall);
    addSwingingDoor('swing_patient_wing_bath', 'z', -9.0, -13.75, 1.3, matWood, 'Patient Wing Shared Bath & Shower', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matInpatientWall,
    });
    addFloorThreshold('z', -9.0, -13.75, 1.24, matBrass);
    addRoomPlaque(-9.12, 2.75, -13.75, -Math.PI / 2, 'SHARED BATH');

    addWall(-7.65, -15.5, -7.65, -14.15, 1.98, matCreamPanel);
    addWall(-6.48, -15.5, -6.48, -14.15, 1.98, matCreamPanel);
    addToiletStallDoor('stall_pw_1', -8.25, -14.15, 1.02, 'Patient Wing Stall 1');
    addToiletStallDoor('stall_pw_2', -7.06, -14.15, 1.02, 'Patient Wing Stall 2');
    addBathroomFixture(-8.25, -15.05, Math.PI);
    addBathroomFixture(-7.06, -15.05, Math.PI);
    addSinkWithMirror(-8.0, -12.22, Math.PI);
    addPrivacyCurtainDivider(-6.75, -12.75, 1.4, Math.PI / 2);
    addStainDecal(-6.35, 0.012, -12.75, 0.72, 0.72, 0, 'rust');
    addTrashBin(-8.62, -12.5);
    addCeilingVent(-7.5, -14.75);
    addFlickerLight(-7.5, 3.35, -13.75, 2.3, 10.0, 1.8, true, {
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -9.0, maxX: -6.0, minZ: -15.5, maxZ: -12.0 }],
    });

    // North Wall of Concourse (z = -15.5): centered Private Nursing double door (0.7m piers), Painting #13, centered Patient Wing arch (0.6m piers)
    addWall(-31.6, -15.5, -30.9, -15.5, 3.6, matInpatientWall);
    addSwingingDoor(
      'swing_private_nursing_door',
      'x',
      -29.9,
      -15.5,
      2.0,
      matDoorSage,
      'Private Nursing Suites 1–4',
      { doubleLeaf: true, hasViewport: true, swingDir: -1, lintelMat: matInpatientWall }
    );
    addWall(-28.9, -15.5, -28.2, -15.5, 3.6, matInpatientWall);
    addFloorThreshold('x', -29.9, -15.5, 1.94, matBrass);
    addRoomPlaque(-29.9, 2.86, -15.38, 0, 'SUITES 1–4');
    addWall(-28.2, -15.5, -22.4, -15.5, 3.6, matInpatientWall);
    addFramedPoster(-25.3, 1.85, -15.38, 0, 1, 13);
    addWall(-18.4, -15.5, -13.2, -15.5, 3.6, matInpatientWall);
    addOpenDoorway('x', -12.2, -15.5, 2.0, matInpatientWall);
    addWall(-11.2, -15.5, -9.0, -15.5, 3.6, matInpatientWall);
    addFloorThreshold('x', -12.2, -15.5, 1.94, matBrass);
    addRoomPlaque(-12.2, 2.86, -15.38, 0, 'ROOMS 1–12');

    addWaitingBench(-25.3, -14.9, 0, 1.9);
    addWaitingBench(-15.8, -14.9, 0, 1.9);
    addHangingSign(-24.2, 3.06, -13.1, Math.PI / 2, '<- THERAPY · SUITES | ROOMS 1–12 ->');
    addCeilingConduit(-30.8, -13.1, -9.4, -13.1, 3.45);
    addCeilingVent(-24.2, -14.15);
    addCeilingVent(-16.6, -14.15);
    addDebrisScatter(-20.4, -13.1, 1.1, 4);
    for (const cx of [-27.8, -20.4, -13.0]) {
      addFlickerLight(cx, 3.35, -13.1, 2.35, 12.0, 1.85, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: swPatientWingOn,
        unstableFlicker: true,
        roomBounds: [{ minX: -31.6, maxX: -9.0, minZ: -15.5, maxZ: -12.0 }],
      });
    }

    // General Patient Wing: Widened Corridor (3.2m: x: -13.8..-10.6, z: -42.5..-15.5) & Rooms 1–12 (x: -18.4..-6.0)
    addWall(-18.4, -42.5, -13.8, -42.5, 3.6, matInpatientWall);
    addCarvedSightlineWindow('x', -42.5, -12.2, -13.8, -10.6, 1.9, 1.45, 1.82, matInpatientWall);
    addWall(-10.6, -42.5, -6.0, -42.5, 3.6, matInpatientWall);
    addWallRadiator(-12.2, -42.32, 0);

    for (const zDiv of [-20.0, -24.5, -29.0, -33.5, -38.0]) {
      addWall(-18.4, zDiv, -13.8, zDiv, 3.6, matInpatientWall);
      addWall(-10.6, zDiv, -6.0, zDiv, 3.6, matInpatientWall);
    }

    const patientWingBays = [
      { z1: -20.0, z2: -15.5, westNum: 1, eastNum: 5, westDead: false, eastDead: false },
      { z1: -24.5, z2: -20.0, westNum: 2, eastNum: 6, westDead: false, eastDead: false },
      { z1: -29.0, z2: -24.5, westNum: 3, eastNum: 7, westDead: false, eastDead: false },
      { z1: -33.5, z2: -29.0, westNum: 4, eastNum: 8, westDead: true, eastDead: false },
      { z1: -38.0, z2: -33.5, westNum: 9, eastNum: 10, westDead: false, eastDead: false },
      { z1: -42.5, z2: -38.0, westNum: 11, eastNum: 12, westDead: false, eastDead: true },
    ];

    for (let b = 0; b < patientWingBays.length; b++) {
      const bay = patientWingBays[b];
      const cz = (bay.z1 + bay.z2) / 2;

      if (bay.westNum === 1) {
        // Shared span z: -18.0..-15.5 is already closed by Central Nursing Station's east ivory wall
        addCarvedSightlineWindow('z', -18.4, -19.0, bay.z1, -18.0, 1.3, 1.45, 1.82, matInpatientWall);
        addWallRadiator(-18.22, -19.0, Math.PI / 2);
      } else {
        addCarvedSightlineWindow('z', -18.4, cz, bay.z1, bay.z2, 1.9, 1.45, 1.82, matInpatientWall);
        addWallRadiator(-18.22, cz, Math.PI / 2);
      }
      addCarvedSightlineWindow('z', -6.0, cz, bay.z1, bay.z2, 1.9, 1.45, 1.82, matInpatientWall);
      addWallRadiator(-6.18, cz, -Math.PI / 2);

      addCorridorHandrail(-13.72, bay.z1 + 0.14, -13.72, cz - 0.84);
      addCorridorHandrail(-13.72, cz + 0.84, -13.72, bay.z2 - 0.14);
      addCorridorHandrail(-10.68, bay.z1 + 0.14, -10.68, cz - 0.84);
      addCorridorHandrail(-10.68, cz + 0.84, -10.68, bay.z2 - 0.14);

      // West Room (Rooms 1–4, x: -18.4..-13.8)
      addWall(-13.8, bay.z1, -13.8, cz - 0.72, 3.6, matInpatientWall);
      addWall(-13.8, cz + 0.72, -13.8, bay.z2, 3.6, matInpatientWall);
      addSwingingDoor(`swing_pr${bay.westNum}`, 'z', -13.8, cz, 1.44, matWood, `Patient Room ${bay.westNum}`, {
        hasViewport: true,
        swingDir: -1,
        lintelMat: matInpatientWall,
      });
      addFloorThreshold('z', -13.8, cz, 1.38, matBrass);
      addRoomPlaque(-13.68, 2.75, cz, Math.PI / 2, `ROOM ${bay.westNum}`);

      const wBedOnSouth = b % 2 === 1;
      const wBedZ = wBedOnSouth ? bay.z2 - 1.08 : bay.z1 + 1.08;
      const wNsZ = wBedOnSouth ? bay.z2 - 0.48 : bay.z1 + 0.48;
      const wBedRot = wBedOnSouth ? Math.PI : 0;
      const wOppZ = wBedOnSouth ? bay.z1 + 0.75 : bay.z2 - 0.75;

      addHospitalBed(-16.65, wBedZ, wBedRot, true);
      addNightstand(-15.65, wNsZ, wBedRot);
      addPrivacyCurtainDivider(-16.02, wBedOnSouth ? bay.z2 - 1.32 : bay.z1 + 1.32, 2.25, Math.PI / 2);
      if (b % 2 === 0) {
        addChair(-17.25, wOppZ, 0.5);
        addIvStand(-17.5, wBedOnSouth ? bay.z2 - 1.4 : bay.z1 + 1.4);
      } else {
        addOverturnedChair(-17.15, wOppZ, -0.45);
      }
      addCeilingVent(-16.1, cz - 1.25);
      addDebrisScatter(-15.6, cz, 1.1, 4);
      addFlickerLight(-16.1, 3.35, cz, 2.3, 9.5, 1.85, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: bay.westDead ? false : swPatientWingOn,
        permanentlyDead: bay.westDead,
        unstableFlicker: !bay.westDead,
        roomBounds: [{ minX: -18.4, maxX: -13.8, minZ: bay.z1, maxZ: bay.z2 }],
      });

      // East Room (Rooms 5–8, x: -10.6..-6.0)
      addWall(-10.6, bay.z1, -10.6, cz - 0.72, 3.6, matInpatientWall);
      addWall(-10.6, cz + 0.72, -10.6, bay.z2, 3.6, matInpatientWall);
      addSwingingDoor(`swing_pr${bay.eastNum}`, 'z', -10.6, cz, 1.44, matWood, `Patient Room ${bay.eastNum}`, {
        hasViewport: true,
        swingDir: 1,
        lintelMat: matInpatientWall,
      });
      addFloorThreshold('z', -10.6, cz, 1.38, matBrass);
      addRoomPlaque(-10.72, 2.75, cz, -Math.PI / 2, `ROOM ${bay.eastNum}`);

      const eBedOnSouth = b % 2 === 0;
      const eBedZ = eBedOnSouth ? bay.z2 - 1.08 : bay.z1 + 1.08;
      const eNsZ = eBedOnSouth ? bay.z2 - 0.48 : bay.z1 + 0.48;
      const eBedRot = eBedOnSouth ? Math.PI : 0;
      const eOppZ = eBedOnSouth ? bay.z1 + 0.75 : bay.z2 - 0.75;

      addHospitalBed(-7.75, eBedZ, eBedRot, true);
      addNightstand(-8.75, eNsZ, eBedRot);
      addPrivacyCurtainDivider(-8.38, eBedOnSouth ? bay.z2 - 1.32 : bay.z1 + 1.32, 2.25, Math.PI / 2);
      if (b % 2 === 1) {
        addChair(-7.15, eOppZ, -0.5);
      } else {
        addOverturnedChair(-7.25, eOppZ, 0.6);
        addIvStand(-6.9, eBedOnSouth ? bay.z2 - 1.4 : bay.z1 + 1.4);
      }
      if (bay.eastNum === 7) {
        addBatteryProp('bat_patient_wing', -8.88, 0.76, eNsZ - 0.14);
        addKeyItemProp(
          'item_prison_key',
          'Prisoner Block Gate Key',
          'Unlocks Detention Block (Standalone Forensic Wing)',
          -8.62,
          0.76,
          eNsZ + 0.14,
          'brass_key'
        );
      }
      addCeilingVent(-8.3, cz - 1.25);
      addDebrisScatter(-8.8, cz, 1.1, 4);
      addFlickerLight(-8.3, 3.35, cz, 2.3, 9.5, 1.85, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: bay.eastDead ? false : swPatientWingOn,
        permanentlyDead: bay.eastDead,
        unstableFlicker: !bay.eastDead,
        roomBounds: [{ minX: -10.6, maxX: -6.0, minZ: bay.z1, maxZ: bay.z2 }],
      });
    }

    addFramedPoster(-13.68, 1.85, -20.0, Math.PI / 2, 2, 14);
    addFramedPoster(-10.72, 1.85, -20.0, -Math.PI / 2, 0, 15);
    addWheelchair(-12.9, -23.4, 0.35);
    addFireCabinet(-10.72, 1.35, -18.5, -Math.PI / 2);
    addCeilingConduit(-12.2, -42.0, -12.2, -15.6, 3.45);
    addCeilingVent(-11.4, -20.75);
    addCeilingVent(-11.4, -26.75);
    addCeilingVent(-11.4, -32.9);
    addCeilingVent(-11.4, -38.1);
    addDebrisScatter(-12.2, -25.0, 1.2, 6);
    addDebrisScatter(-12.2, -36.5, 1.1, 4);

    for (const [cz, dead] of [
      [-17.75, false],
      [-23.75, true],
      [-29.75, false],
      [-35.75, false],
      [-40.25, false],
    ] as const) {
      addFlickerLight(-12.2, 3.35, cz, 2.35, 12.5, 1.85, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: dead ? false : swPatientWingOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        fixtureRotY: Math.PI / 2,
        roomBounds: [{ minX: -13.8, maxX: -10.6, minZ: -42.5, maxZ: -15.5 }],
      });
    }

    // --------------------------------------------------------------------------
    // K. SEPARATE PRIVATE NURSING AREA (x: -37.4..-22.4, z: -34.5..-15.5)
    //    Warm Ivory Plaster + Cream Wood Wainscoting, 3.4m Corridor (-31.6..-28.2),
    //    Private Nursing Suites 1–4 + 4 En-Suite Bathrooms -> North to Isolation Suite
    // --------------------------------------------------------------------------
    addWall(-37.4, -15.5, -31.6, -15.5, 3.6, matInpatientWall);
    addWall(-37.4, -34.5, -31.6, -34.5, 3.6, matInpatientWall);
    addWall(-31.6, -34.5, -30.9, -34.5, 3.6, matInpatientWall);
    addSwingingDoor('swing_isolation_ante', 'x', -29.9, -34.5, 2.0, matStainless, 'Isolation Scrub Anteroom', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matInpatientWall,
    });
    addWall(-28.9, -34.5, -28.2, -34.5, 3.6, matInpatientWall);
    addFloorThreshold('x', -29.9, -34.5, 1.94, matStainless);
    addRoomPlaque(-29.9, 2.86, -34.38, 0, 'ISOLATION', 'ANTEROOM');
    addWall(-28.2, -34.5, -22.4, -34.5, 3.6, matInpatientWall);
    addFramedPoster(-31.48, 1.85, -23.65, Math.PI / 2, 1, 16);
    addFramedPoster(-28.32, 1.85, -23.65, -Math.PI / 2, 2, 17);
    addCeilingConduit(-29.9, -34.0, -29.9, -15.8, 3.45);
    addCeilingVent(-29.05, -21.9);
    addCeilingVent(-29.05, -28.1);
    addWheelchair(-30.5, -24.8, 0.25);

    for (const [cz, dead] of [
      [-18.8, false],
      [-25.0, false],
      [-31.2, true],
    ] as const) {
      addFlickerLight(-29.9, 3.35, cz, 2.35, 12.0, 1.85, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: dead ? false : swPatientWingOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        fixtureRotY: Math.PI / 2,
        roomBounds: [{ minX: -31.6, maxX: -28.2, minZ: -34.5, maxZ: -15.5 }],
      });
    }

    const privateSuites = [
      { id: 'pns1', num: 1, side: 'W' as const, x1: -37.4, x2: -31.6, z1: -22.3, z2: -15.5, bathZ1: -25.0, bathZ2: -22.3 },
      { id: 'pns2', num: 2, side: 'W' as const, x1: -37.4, x2: -31.6, z1: -31.8, z2: -25.0, bathZ1: -34.5, bathZ2: -31.8 },
      { id: 'pns3', num: 3, side: 'E' as const, x1: -28.2, x2: -22.4, z1: -22.3, z2: -15.5, bathZ1: -25.0, bathZ2: -22.3 },
      { id: 'pns4', num: 4, side: 'E' as const, x1: -28.2, x2: -22.4, z1: -31.8, z2: -25.0, bathZ1: -34.5, bathZ2: -31.8 },
    ];

    for (const ps of privateSuites) {
      const isWest = ps.side === 'W';
      const corrWallX = isWest ? ps.x2 : ps.x1;
      const extWallX = isWest ? ps.x1 : ps.x2;
      const suiteCz = (ps.z1 + ps.z2) / 2;
      const suiteCx = (ps.x1 + ps.x2) / 2;
      const bathCx = suiteCx;
      const bathCz = (ps.bathZ1 + ps.bathZ2) / 2;

      // Exterior wall (windowed in bedroom, solid in en-suite bath) & suite divider
      // Suite 3 shares z: -18.0..-15.5 with Central Nursing Station's west ivory wall; shift window clear into north courtyard
      const suiteWinZ = ps.num === 3 ? -20.15 : suiteCz;
      const suiteSpanEnd = ps.num === 3 ? -18.0 : ps.z2;
      addCarvedSightlineWindow('z', extWallX, suiteWinZ, ps.z1, suiteSpanEnd, 2.0, 1.45, 1.82, matInpatientWall);
      addWall(extWallX, ps.bathZ1, extWallX, ps.bathZ2, 3.6, matInpatientWall);
      addWall(ps.x1, ps.bathZ1, ps.x2, ps.bathZ1, 3.6, matInpatientWall);

      // Corridor wall with centered Suite Door
      addWall(corrWallX, ps.bathZ1, corrWallX, ps.z1, 3.6, matInpatientWall);
      addWall(corrWallX, ps.z1, corrWallX, suiteCz - 0.72, 3.6, matInpatientWall);
      addWall(corrWallX, suiteCz + 0.72, corrWallX, ps.z2, 3.6, matInpatientWall);
      addSwingingDoor(`swing_${ps.id}`, 'z', corrWallX, suiteCz, 1.44, matWood, `Private Nursing Suite ${ps.num}`, {
        hasViewport: true,
        swingDir: isWest ? -1 : 1,
        lintelMat: matInpatientWall,
      });
      addFloorThreshold('z', corrWallX, suiteCz, 1.38, matBrass);
      addRoomPlaque(
        corrWallX + (isWest ? 0.12 : -0.12),
        2.75,
        suiteCz,
        isWest ? Math.PI / 2 : -Math.PI / 2,
        `SUITE ${ps.num}`,
        'EN-SUITE CARE'
      );

      // En-Suite Bath Door on z = ps.z1
      const bathDoorX = isWest ? ps.x2 - 1.3 : ps.x1 + 1.3;
      addWall(ps.x1, ps.z1, bathDoorX - 0.55, ps.z1, 3.6, matInpatientWall);
      addWall(bathDoorX + 0.55, ps.z1, ps.x2, ps.z1, 3.6, matInpatientWall);
      addSwingingDoor(`swing_${ps.id}_bath`, 'x', bathDoorX, ps.z1, 1.1, matWood, `Suite ${ps.num} En-Suite Bath`, {
        swingDir: -1,
        lintelMat: matInpatientWall,
      });
      addFloorThreshold('x', bathDoorX, ps.z1, 1.04, matBrass);
      addRoomPlaque(bathDoorX, 2.75, ps.z1 + 0.12, 0, 'BATH');
      surfaceZones.push({ minX: ps.x1, maxX: ps.x2, minZ: ps.bathZ1, maxZ: ps.bathZ2, surface: 'tile' });

      // Private Suite Furnishings (Paintings #23–#26 centered on en-suite divider wall facing the bed)
      const bedX = isWest ? ps.x1 + 1.65 : ps.x2 - 1.65;
      addHospitalBed(bedX, ps.z2 - 1.35, Math.PI, true);
      addNightstand(bedX + (isWest ? 1.0 : -1.0), ps.z2 - 0.55, Math.PI);
      addDesk(suiteCx + (isWest ? -1.1 : 1.1), ps.z1 + 1.15, 0, true);
      addChair(suiteCx + (isWest ? -1.1 : 1.1), ps.z1 + 1.9, Math.PI);
      addChair(isWest ? ps.x2 - 0.95 : ps.x1 + 0.95, ps.z2 - 1.3, isWest ? -Math.PI / 2 : Math.PI / 2);
      addIvStand(bedX + (isWest ? -0.95 : 0.95), ps.z2 - 1.7);
      addMedicalCabinet(isWest ? ps.x2 - 0.42 : ps.x1 + 0.42, ps.z1 + 1.1, isWest ? -Math.PI / 2 : Math.PI / 2);
      addWallRadiator(extWallX + (isWest ? 0.18 : -0.18), suiteWinZ, isWest ? Math.PI / 2 : -Math.PI / 2);
      addFramedPoster(suiteCx + (isWest ? -0.9 : 0.9), 1.85, ps.z1 + 0.12, 0, ((ps.num % 3) as 0 | 1 | 2), 22 + ps.num);
      addCeilingVent(suiteCx, suiteCz - 1.5);
      addDebrisScatter(suiteCx, suiteCz, 1.1, 3);
      addFlickerLight(suiteCx, 3.35, suiteCz, 2.5, 11.5, 1.8, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: swPatientWingOn,
        unstableFlicker: true,
        roomBounds: [{ minX: ps.x1, maxX: ps.x2, minZ: ps.z1, maxZ: ps.z2 }],
      });

      // En-Suite Bath Fixtures & Lighting
      addBathroomFixture(isWest ? ps.x1 + 0.95 : ps.x2 - 0.95, ps.bathZ1 + 0.65, 0);
      addSinkWithMirror(suiteCx + (isWest ? 0.85 : -0.85), ps.bathZ1 + 0.25, 0);
      addTrashBin(extWallX + (isWest ? 0.45 : -0.45), ps.bathZ2 - 0.55);
      addCeilingVent(bathCx + (isWest ? -1.45 : 1.45), bathCz);
      addFlickerLight(bathCx, 3.35, bathCz, 2.1, 9.0, 1.8, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: ps.num === 4 ? false : swPatientWingOn,
        permanentlyDead: ps.num === 4,
        unstableFlicker: ps.num !== 4,
        roomBounds: [{ minX: ps.x1, maxX: ps.x2, minZ: ps.bathZ1, maxZ: ps.bathZ2 }],
      });
    }

    // --------------------------------------------------------------------------
    // K2. NEW INPATIENT EXPANSION ROOMS:
    //     1) Family Visiting Lounge (-31.6..-23.6, -12.0..-5.8)
    //     2) Physical Therapy & Rehabilitation (-39.6..-31.6, -15.5..-8.5)
    //     3) Respiratory Isolation Suite ISO-12 & Scrub Anteroom (-35.0..-24.8, -41.5..-34.5)
    // --------------------------------------------------------------------------
    // 1. Family Visiting & Quiet Dayroom Lounge
    addCarvedSightlineWindow('x', -5.8, -27.6, -31.6, -23.6, 2.6, 1.45, 1.82, matInpatientWall);
    addCarvedSightlineWindow('z', -23.6, -8.9, -12.0, -5.8, 2.0, 1.45, 1.82, matInpatientWall);
    addWall(-31.6, -12.0, -31.6, -8.5, 3.6, matInpatientWall); // Shared divider with Physical Therapy
    addWall(-31.6, -8.5, -31.6, -5.8, 3.6, matInpatientWall);
    addWallRadiator(-27.6, -5.98, Math.PI);
    addWallRadiator(-23.78, -8.9, -Math.PI / 2);
    const loungeRugMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createWovenRugTexture()),
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const loungeRug = new THREE.Mesh(track(new THREE.PlaneGeometry(3.8, 2.6)), loungeRugMat);
    loungeRug.rotation.x = -Math.PI / 2;
    loungeRug.position.set(-27.6, 0.012, -8.8);
    root.add(loungeRug);
    addWaitingBench(-27.6, -7.0, Math.PI, 2.5);
    addWaitingBench(-30.6, -8.9, Math.PI / 2, 2.2);
    addWaitingBench(-24.8, -8.9, -Math.PI / 2, 2.0);
    const coffeeTbl = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.44, 0.78)), matMahogany);
    coffeeTbl.position.set(-27.6, 0.22, -8.8);
    root.add(coffeeTbl);
    colliders.push({ minX: -28.38, maxX: -26.82, minZ: -9.22, maxZ: -8.38, active: true });
    addDesk(-29.8, -6.5, Math.PI, true);
    addRotaryPhone(-29.55, 0.83, -6.48, 0.18);
    addPlanterBox(-30.9, -6.4);
    addPlanterBox(-24.3, -6.4);
    addPlanterBox(-24.3, -11.3);
    addTrashBin(-30.8, -11.2);
    addFramedPoster(-31.48, 1.85, -7.2, Math.PI / 2, 0, 27);
    addFramedPoster(-31.48, 1.85, -10.4, Math.PI / 2, 2, 28);
    addCeilingVent(-25.4, -7.2);
    addCeilingVent(-29.8, -10.4);
    addDebrisScatter(-27.6, -9.8, 1.5, 4);
    for (const [lx, lz] of [
      [-29.4, -7.8],
      [-25.8, -9.8],
    ] as const) {
      addFlickerLight(lx, 3.05, lz, 2.35, 11.5, 1.65, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: swPatientWingOn,
        unstableFlicker: true,
        schoolhouseGlobe: true,
        roomBounds: [{ minX: -31.6, maxX: -23.6, minZ: -12.0, maxZ: -5.8 }],
      });
    }

    // 2. Physical Therapy & Rehabilitation Room (x: -39.6..-31.6, z: -15.5..-8.5)
    addWall(-39.6, -15.5, -37.4, -15.5, 3.6, matInpatientWall); // Remaining north stub (-37.4..-31.6 built by Private Suites)
    addCarvedSightlineWindow('z', -39.6, -12.0, -15.5, -8.5, 2.4, 1.45, 1.82, matInpatientWall);
    addCarvedSightlineWindow('x', -8.5, -35.6, -39.6, -31.6, 2.4, 1.45, 1.82, matInpatientWall);
    addWallRadiator(-39.42, -12.0, Math.PI / 2);
    addWallRadiator(-35.6, -8.68, Math.PI);
    // Parallel Gait-Training Walking Bars
    const gaitDeck = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.04, 1.1)), matWood);
    gaitDeck.position.set(-35.6, 0.02, -13.6);
    root.add(gaitDeck);
    for (const bz of [-14.02, -13.18]) {
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 3.2, 8)), matStainless);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(-35.6, 0.92, bz);
      root.add(bar);
      for (const px of [-37.0, -35.6, -34.2]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.03, 0.9, 8)), matDarkMetal);
        post.position.set(px, 0.47, bz);
        root.add(post);
      }
    }
    colliders.push({ minX: -37.2, maxX: -34.0, minZ: -14.12, maxZ: -13.94, active: true });
    colliders.push({ minX: -37.2, maxX: -34.0, minZ: -13.26, maxZ: -13.08, active: true });
    // Therapy Floor Mats & Treatment Plinth
    for (const mx of [-37.4, -35.4]) {
      const matMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.06, 2.1)), matTeal);
      matMesh.position.set(mx, 0.03, -10.5);
      root.add(matMesh);
    }
    addHospitalBed(-33.1, -10.5, Math.PI, true);
    addMedicalCabinet(-38.9, -14.8, 0);
    addWheelchair(-33.0, -14.6, -0.55);
    addWheelchair(-37.8, -9.4, 0.9);
    // Posture Wall Mirror on North Wall
    const ptMirrorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.45, 0.05)), matTrim);
    ptMirrorFrame.position.set(-35.5, 1.45, -15.38);
    const ptMirrorPane = new THREE.Mesh(track(new THREE.PlaneGeometry(2.44, 1.3)), matFrostSteel);
    ptMirrorPane.position.set(-35.5, 1.45, -15.348);
    root.add(ptMirrorFrame, ptMirrorPane);
    addCeilingVent(-33.5, -10.2);
    addCeilingVent(-37.6, -13.8);
    addDebrisScatter(-35.4, -12.0, 1.4, 4);
    for (const [lx, lz] of [
      [-37.5, -11.4],
      [-33.6, -12.8],
    ] as const) {
      addFlickerLight(lx, 3.35, lz, 2.45, 12.0, 1.8, true, {
        circuitId: 'circuit_patient_wing',
        initialOn: swPatientWingOn,
        unstableFlicker: true,
        roomBounds: [{ minX: -39.6, maxX: -31.6, minZ: -15.5, maxZ: -8.5 }],
      });
    }

    // 3. Respiratory Isolation Suite (ISO-12) & Scrub Anteroom (z: -41.5..-34.5)
    // Anteroom (-33.0..-26.8, -37.5..-34.5) — south wall at z=-34.5 already built by Private Suites!
    addWall(-33.0, -37.5, -33.0, -34.5, 3.6, matForensicTileWall);
    addWall(-26.8, -37.5, -26.8, -34.5, 3.6, matForensicTileWall);
    addSinkWithMirror(-32.82, -36.0, Math.PI / 2);
    addMedicalCabinet(-27.22, -35.8, -Math.PI / 2);
    addTrashBin(-32.35, -35.0);
    addCeilingVent(-31.6, -36.0);
    addFlickerLight(-29.9, 3.35, -36.0, 2.1, 9.5, 1.8, true, {
      color: 0xd6e8f0,
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -33.0, maxX: -26.8, minZ: -37.5, maxZ: -34.5 }],
    });

    // Divider z = -37.5 with dual observation windows + stainless airlock door
    addWall(-35.0, -37.5, -33.0, -37.5, 3.6, matForensicTileWall);
    addWall(-26.8, -37.5, -24.8, -37.5, 3.6, matForensicTileWall);
    addCarvedSightlineWindow('x', -37.5, -31.9, -33.0, -30.8, 1.45, 1.25, 1.72, matForensicTileWall);
    addSwingingDoor('swing_isolation_room', 'x', -29.9, -37.5, 1.8, matStainless, 'Isolation Ward ISO-12', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matForensicTileWall,
    });
    addCarvedSightlineWindow('x', -37.5, -27.9, -29.0, -26.8, 1.45, 1.25, 1.72, matForensicTileWall);
    addFloorThreshold('x', -29.9, -37.5, 1.76, matStainless);
    const isoStripe = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, 0.01, 0.14)), matHazardYellow);
    isoStripe.position.set(-29.9, 0.006, -37.32);
    root.add(isoStripe);
    addRoomPlaque(-29.9, 2.86, -37.38, 0, 'ISOLATION', 'ISO-12');

    // Negative-Pressure Isolation Chamber (-35.0..-24.8, -41.5..-37.5)
    addWall(-35.0, -41.5, -35.0, -37.5, 3.6, matForensicTileWall);
    addWall(-24.8, -41.5, -24.8, -37.5, 3.6, matForensicTileWall);
    addCarvedSightlineWindow('x', -41.5, -29.9, -35.0, -24.8, 2.2, 1.35, 1.9, matForensicTileWall);
    addWallRadiator(-29.9, -41.32, 0);
    addHospitalBed(-32.2, -39.9, 0, true);
    addIvStand(-33.4, -40.2);
    addNightstand(-31.0, -40.8, 0);
    for (const [ox, oz] of [
      [-34.4, -40.9],
      [-34.05, -40.9],
    ] as const) {
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 1.28, 10)), matTeal);
      tank.position.set(ox, 0.64, oz);
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.06, 0.14, 8)), matBrass);
      cap.position.set(ox, 1.34, oz);
      root.add(tank, cap);
    }
    addDesk(-27.2, -39.9, 0, true);
    addChair(-27.2, -39.1, Math.PI);
    addMedicalCabinet(-25.25, -39.6, -Math.PI / 2);
    addDiagnosticTrolley(-28.6, -40.6, 0);
    addNoteProp('note_inpatient_isolation', 'Isolation Protocol (ISO-12)', -27.35, 0.83, -39.9, 0.14);
    addBatteryProp('bat_inpatient_iso', -26.82, 0.83, -39.85);
    addStainDecal(-31.9, 0.012, -38.7, 1.25, 0.9, 0.35, 'rust');
    addCeilingVent(-33.4, -38.6);
    addCeilingVent(-26.4, -38.6);
    addFlickerLight(-31.8, 3.35, -39.7, 2.25, 10.5, 1.85, true, {
      color: 0xcce4ee,
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -35.0, maxX: -24.8, minZ: -41.5, maxZ: -37.5 }],
    });
    addFlickerLight(-27.6, 3.35, -39.7, 2.25, 10.5, 1.85, true, {
      color: 0xcce4ee,
      circuitId: 'circuit_patient_wing',
      initialOn: swPatientWingOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -35.0, maxX: -24.8, minZ: -41.5, maxZ: -37.5 }],
    });

    // Lightweight Night Courtyard Ground & Silhouette Pines (conserves memory vs full exterior wing shells)
    addCourtyardGroundStrip(-56, 10, -58, 6);
    const isoTrunkGeo = track(new THREE.CylinderGeometry(0.14, 0.24, 4.8, 7));
    const isoBoughGeo = track(new THREE.PlaneGeometry(3.0, 2.4));
    for (const [tx, tz] of [
      [-45, -12],
      [-45, -28],
      [-43, -44],
      [-21, -48],
      [0, -24],
      [0, -38],
    ] as const) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const tr = new THREE.Mesh(isoTrunkGeo, matBark);
      tr.position.y = 2.4;
      tree.add(tr);
      for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const bg = new THREE.Mesh(isoBoughGeo, matPineBough);
        bg.position.y = 3.1;
        bg.rotation.y = ang;
        tree.add(bg);
      }
      root.add(tree);
    }
    addFlickerLight(-21.0, 4.3, -46.0, 1.25, 34, 1.0, false, {
      color: 0x45607c,
      steady: true,
      requiresGenerator: false,
      initialOn: true,
      isExterior: true,
      roomBounds: [],
    });
    }
  } else if (zoneId === 'forensic_wing') {
    // ==========================================================================
    // STANDALONE ZONE: RESTRICTED FORENSIC & DETENTION WING
    // Cold Steel-Gray Glazed Laboratory Subway Tile walls + centered doors with wide piers.
    // Includes Airlock Vestibule, 3.6m Forensic Spine, Coroner's Office, Evidence Vault,
    // Body Intake & Bio-Decontam Bay, Detention Vestibule, Keypad 4812 & Sub-Wing Portals.
    // ==========================================================================
    spawnPos = new THREE.Vector3(0, 1.65, -1.6);
    spawnYaw = 0;

    // Local compact trim helpers matching First Floor visual craft
    const fThreshGeo = track(new THREE.BoxGeometry(1, 0.008, 0.22));
    const addFThresh = (axis: 'x' | 'z', cx: number, cz: number, width: number, mat: THREE.Material = matStainless) => {
      const strip = new THREE.Mesh(fThreshGeo, mat);
      strip.scale.set(width, 1, 1);
      strip.position.set(cx, 0.004, cz);
      if (axis === 'z') strip.rotation.y = Math.PI / 2;
      root.add(strip);
    };
    const fVentBezelGeo = track(new THREE.BoxGeometry(0.54, 0.022, 0.54));
    const fVentLouverGeo = track(new THREE.BoxGeometry(0.42, 0.026, 0.04));
    const addFVent = (cx: number, cz: number) => {
      const vg = new THREE.Group();
      vg.position.set(cx, 3.589, cz);
      vg.add(new THREE.Mesh(fVentBezelGeo, matStainless));
      for (const lz of [-0.14, 0, 0.14]) {
        const louver = new THREE.Mesh(fVentLouverGeo, matDarkMetal);
        louver.position.set(0, -0.002, lz);
        vg.add(louver);
      }
      root.add(vg);
      placedCeilingVents.push({ group: vg, halfSize: 0.27 });
    };
    const addFRadiator = (cx: number, cz: number, rotY = 0) => {
      const rg = new THREE.Group();
      rg.position.set(cx, 0, cz);
      rg.rotation.y = rotY;
      for (let i = 0; i < 7; i++) {
        const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.56, 0.14)), matStainless);
        fin.position.set(-0.36 + i * 0.12, 0.38, 0);
        rg.add(fin);
      }
      root.add(rg);
    };
    const addFPipeRiser = (cx: number, cz: number) => {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 3.56, 8)), matStainless);
      pipe.position.set(cx, 1.78, cz);
      root.add(pipe);
      const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8)), matDarkMetal);
      collar.position.set(cx, 0.04, cz);
      root.add(collar);
    };
    const addFBin = (cx: number, cz: number) => {
      const bin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.15, 0.52, 10)), matStainless);
      bin.position.set(cx, 0.26, cz);
      const rim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10)), matDarkMetal);
      rim.position.set(cx, 0.52, cz);
      root.add(bin, rim);
    };

    // Floor & Ceiling Slabs (Brushed steel lab composite panels; glazed sanitary tile in decontam; concrete in relocated freight shaft)
    addFloorCeiling(-3.2, 3.2, -6.0, 0.0, matTerrazzo, true, 3.6, 0, matCeilingForensic); // Forensic Airlock & Security Vestibule
    addFloorCeiling(3.2, 7.0, -5.2, -2.0, matConcrete, true, 3.6, 0, matCeilingConcrete); // Relocated Large Freight Elevator Shaft
    surfaceZones.push({ minX: 3.2, maxX: 7.0, minZ: -5.2, maxZ: -2.0, surface: 'concrete' });
    addFloorCeiling(-1.8, 1.8, -50.0, -6.0, matTerrazzo, true, 3.6, 0, matCeilingForensic); // 3.6m Main Forensic Service Spine
    addFloorCeiling(1.8, 14.0, -18.0, -10.5, matTerrazzo, true, 3.6, 0, matCeilingForensic); // Coroner's Office & Evidence Vault
    addFloorCeiling(1.8, 9.8, -26.5, -20.5, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Body Intake & Bio-Decontam Bay
    surfaceZones.push({ minX: 1.8, maxX: 9.8, minZ: -26.5, maxZ: -20.5, surface: 'tile' });
    addFloorCeiling(-5.4, -1.8, -47.0, -39.5, matTerrazzo, true, 3.6, 0, matCeilingForensic); // Detention Security Vestibule

    const serviceBreakerSolved = state.solvedPuzzles.has('service_breaker') || Boolean(state.directorsPass);
    const swForensicOn = addWallLightSwitch(
      'sw_forensic_lights',
      'circuit_forensic',
      -1.68,
      1.35,
      -5.88,
      0,
      'Forensic Spine & Pathology Lighting',
      'service_breaker',
      isSetActive('circuit_forensic'),
      true
    );

    // 1. FORENSIC AIRLOCK & SECURITY VESTIBULE (6.4m x 6.0m: x: -3.2..+3.2, z: -6.0..0.0)
    addWall(-3.2, -6.0, -3.2, 0.0, 3.6, matForensicTileWall);
    // East Wall (x = +3.2) split around relocated 1.90m Freight Elevator Gate (z: -4.55..-2.65),
    // leaving a wide 2.65m south pier (-2.65..0.0) so "LOG EVERY BODY" stays prominently visible!
    addWall(3.2, -6.0, 3.2, -4.55, 3.6, matForensicTileWall);
    addDoorLintel(3.2, -4.55, 3.2, -2.65, 2.66, 3.6, matForensicTileWall);
    addWall(3.2, -2.65, 3.2, 0.0, 3.6, matForensicTileWall);

    // South wall (z = 0.0) with centered 2.0m exit portal returning to Main Clinical Hub
    addWall(-3.2, 0.0, -1.0, 0.0, 3.6, matForensicTileWall);
    addWall(1.0, 0.0, 3.2, 0.0, 3.6, matForensicTileWall);
    addDoorLintel(-1.0, 0.0, 1.0, 0.0, 2.68, 3.6, matForensicTileWall);
    addDoorPortal(
      'door_forensic_exit',
      0,
      0,
      Math.PI,
      'Return to First Floor (1F)',
      'Step back into Rear Doctor Foyer (Floor 1F)',
      'first_floor',
      matMetal,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -0.98, maxX: 0.98, minZ: -0.16, maxZ: 0.16, active: true });
    addFThresh('x', 0, 0, 1.94, matStainless);
    addRoomPlaque(0, 2.94, -0.12, Math.PI, 'FLOOR 1F');

    // North Airlock Partition (z = -6.0): centered 2.0m double door flanked by 2.2m piers
    addWall(-3.2, -6.0, -1.0, -6.0, 3.6, matForensicTileWall);
    addWall(1.0, -6.0, 3.2, -6.0, 3.6, matForensicTileWall);
    addSwingingDoor('swing_forensic_airlock', 'x', 0, -6.0, 2.0, matStainless, 'Forensic Airlock Double Door', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matForensicTileWall,
    });
    addFThresh('x', 0, -6.0, 1.94, matStainless);
    addRoomPlaque(0, 2.86, -5.88, 0, 'FORENSIC SPINE');

    // RELOCATED LARGE STAFF SERVICE / FREIGHT ELEVATOR (x: +3.2..+7.0, z: -5.2..-2.0, opening West -X at x = 3.2, z = -3.6)
    addWall(3.2, -5.2, 7.0, -5.2, 3.6, matConcrete);
    addWall(3.2, -2.0, 7.0, -2.0, 3.6, matConcrete);
    addWall(7.0, -5.2, 7.0, -2.0, 3.6, matConcrete);
    for (const jz of [-4.57, -2.63]) {
      const fJamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 2.66, 0.11)), matDarkMetal);
      fJamb.position.set(3.2, 1.33, jz);
      const bumpGuard = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.1, 0.08)), matHazardYellow);
      bumpGuard.position.set(3.06, 0.55, jz + (jz < -3.6 ? -0.05 : 0.05));
      root.add(fJamb, bumpGuard);
    }
    const fHeader = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.16, 2.06)), matDarkMetal);
    fHeader.position.set(3.2, 2.7, -3.6);
    const fSill = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.024, 2.02)), matDarkMetal);
    fSill.position.set(3.2, 0.012, -3.6);
    const fSillHazard = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.012, 1.96)), matHazardYellow);
    fSillHazard.position.set(2.98, 0.008, -3.6);
    root.add(fHeader, fSill, fSillHazard);

    const fDialHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.4, 0.76)), matDarkMetal);
    fDialHousing.position.set(3.08, 3.04, -3.6);
    const fDialMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createVintageElevatorDialTexture('1')),
        roughness: 0.58,
        metalness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const fDialFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.34)), fDialMat);
    fDialFace.rotation.y = -Math.PI / 2;
    fDialFace.position.set(3.046, 3.04, -3.6);
    root.add(fDialHousing, fDialFace);
    addRoomPlaque(3.08, 3.38, -3.6, -Math.PI / 2, 'FREIGHT LIFT', 'B1-EAST');

    const fCallBox1F = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.34, 0.18)), matTarnishedSteelPlate);
    fCallBox1F.position.set(3.08, 1.28, -2.32);
    const fCallBtn1F = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 10)), matAmber);
    fCallBtn1F.rotation.z = Math.PI / 2;
    fCallBtn1F.position.set(3.045, 1.28, -2.32);
    const fCallLed1F = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.018, 0.022, 0.06)),
      state.generatorOn || state.directorsPass ? matAmber : matFireRed
    );
    fCallLed1F.position.set(3.048, 1.38, -2.32);
    root.add(fCallBox1F, fCallBtn1F, fCallLed1F);

    const buildForensicFreightLeaf = (): THREE.Group => {
      const leaf = new THREE.Group();
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 2.6, 0.065)), matMetal);
      const upperInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.1, 0.072)), matLiftPaintedSteel);
      upperInset.position.set(0, 0.45, 0);
      const kick = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.56, 0.076)), matDarkMetal);
      kick.position.set(0, -0.98, 0);
      const hazBand = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.09, 0.078)), matHazardYellow);
      hazBand.position.set(0, -0.64, 0);
      const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.6, 0.08)), matLiftRubberBumper);
      rib.position.set(0.445, 0, 0);
      const vpFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.52, 0.082)), matDarkMetal);
      vpFrame.position.set(0.14, 0.52, 0);
      const vpGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.44, 0.086)), matServiceGlass);
      vpGlass.position.set(0.14, 0.52, 0);
      const vpBarH = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.014, 0.089)), matDarkMetal);
      vpBarH.position.set(0.14, 0.52, 0);
      const vpBarV = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.44, 0.089)), matDarkMetal);
      vpBarV.position.set(0.14, 0.52, 0);
      leaf.add(plate, upperInset, kick, hazBand, rib, vpFrame, vpGlass, vpBarH, vpBarV);
      return leaf;
    };

    const fDoorGroup1F = new THREE.Group();
    const fLeftLeaf1F = buildForensicFreightLeaf();
    fLeftLeaf1F.rotation.y = -Math.PI / 2; // Rubber rib meets center z = -3.6
    fLeftLeaf1F.position.set(3.2, 1.31, -4.075);
    const fRightLeaf1F = buildForensicFreightLeaf();
    fRightLeaf1F.rotation.y = Math.PI / 2; // Rubber rib meets center z = -3.6
    fRightLeaf1F.position.set(3.2, 1.31, -3.125);
    fDoorGroup1F.add(fLeftLeaf1F, fRightLeaf1F);
    root.add(fDoorGroup1F);

    const fCollider1F: AabbCollider = {
      minX: 3.06,
      maxX: 3.34,
      minZ: -4.58,
      maxZ: -2.62,
      id: 'sliding_service_elevator_1f',
      active: true,
    };
    colliders.push(fCollider1F);

    const fInteract1F = registerInteractable(
      'sliding_service_elevator_1f',
      'elevator_door',
      'Staff Service / Freight Elevator',
      fDoorGroup1F,
      new THREE.Vector3(3.2, 1.32, -3.6),
      [0.9, 2.55, 1.95],
      'Open Freight Elevator Gates',
      'sliding_service_elevator_1f'
    );
    registerInteractable(
      'service_elev_call_1f',
      'elevator_door',
      'Freight Elevator Call Plate',
      fCallBox1F,
      new THREE.Vector3(3.04, 1.28, -2.32),
      [0.48, 0.62, 0.48],
      'Open / Close Freight Elevator Gates',
      'sliding_service_elevator_1f'
    );
    slidingDoors.push({
      id: 'sliding_service_elevator_1f',
      axis: 'z',
      leftLeaf: fLeftLeaf1F,
      rightLeaf: fRightLeaf1F,
      leftClosedCoord: -4.075,
      rightClosedCoord: -3.125,
      slideDist: 0.61,
      currentSlide: 0,
      targetSlide: 0,
      isOpen: false,
      collider: fCollider1F,
      interactable: fInteract1F,
    });

    // Large Freight Elevator Cab Interior (x: 3.32..6.88, z: -5.08..-2.12, ceiling y = 3.02)
    const fDeck1F = new THREE.Mesh(track(new THREE.BoxGeometry(3.54, 0.036, 2.94)), matRibbedLiftFloor);
    fDeck1F.position.set(5.1, 0.018, -3.6);
    const fDeckStripe1F = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.008, 1.9)), matHazardYellow);
    fDeckStripe1F.position.set(3.42, 0.038, -3.6);
    const fCanopy1F = new THREE.Mesh(track(new THREE.BoxGeometry(3.56, 0.08, 2.96)), matDarkMetal);
    fCanopy1F.position.set(5.1, 3.04, -3.6);
    const fHatch1F = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.03, 0.84)), matMetal);
    fHatch1F.position.set(5.1, 2.99, -3.6);
    const fWallN1F = new THREE.Mesh(track(new THREE.BoxGeometry(3.54, 2.98, 0.04)), matMetal);
    fWallN1F.position.set(5.1, 1.51, -5.07);
    const fWallS1F = new THREE.Mesh(track(new THREE.BoxGeometry(3.54, 2.98, 0.04)), matMetal);
    fWallS1F.position.set(5.1, 1.51, -2.13);
    const fWallE1F = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 2.98, 2.94)), matMetal);
    fWallE1F.position.set(6.87, 1.51, -3.6);
    root.add(fDeck1F, fDeckStripe1F, fCanopy1F, fHatch1F, fWallN1F, fWallS1F, fWallE1F);

    for (const rcx of [4.2, 5.1, 6.0]) {
      const postN = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 2.96, 0.05)), matDarkMetal);
      postN.position.set(rcx, 1.51, -5.04);
      const postS = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 2.96, 0.05)), matDarkMetal);
      postS.position.set(rcx, 1.51, -2.16);
      root.add(postN, postS);
    }
    for (const ry of [0.34, 0.88, 1.38]) {
      const railMat = ry === 0.88 ? matWood : matLiftRubberBumper;
      const rN = new THREE.Mesh(track(new THREE.BoxGeometry(3.36, 0.11, 0.055)), railMat);
      rN.position.set(5.1, ry, -5.02);
      const rS = new THREE.Mesh(track(new THREE.BoxGeometry(2.68, 0.11, 0.055)), railMat);
      rS.position.set(5.42, ry, -2.18);
      const rE = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.11, 2.8)), railMat);
      rE.position.set(6.82, ry, -3.6);
      root.add(rN, rS, rE);
    }
    const fCapPlaque1F = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.54, 0.32)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createAgedElevatorCapacityPlaqueTexture()),
          roughness: 0.62,
          metalness: 0.25,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    fCapPlaque1F.rotation.y = -Math.PI / 2;
    fCapPlaque1F.position.set(6.84, 1.92, -3.6);
    root.add(fCapPlaque1F);
    addRoomPlaque(6.83, 2.34, -3.6, -Math.PI / 2, 'CAP. 4,000 LBS', 'FREIGHT');
    addStainDecal(5.35, 0.04, -3.75, 1.65, 1.35, 0.28, 'rust');

    // Interior Freight Car Control Panel (South cab wall near front gate)
    const fCtrl1F = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.64, 0.055)), matTarnishedSteelPlate);
    fCtrl1F.position.set(3.76, 1.28, -2.19);
    for (const [by, colMat] of [
      [1.46, matTapeLabel],
      [1.33, matAmber],
      [1.18, matFireRed],
    ] as const) {
      const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 10)), colMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(3.76, by, -2.225);
      root.add(btn);
    }
    root.add(fCtrl1F);

    const fPanelSub1F =
      state.directorsPass || state.generatorOn
        ? 'Descend to Sub-Level B1-East (Central Supply & Archives)'
        : 'Requires Backup Generator Power (East Utility Plant)';
    registerInteractable(
      'service_elev_panel_1f',
      'elevator_panel',
      'Freight Car Panel (1F · B1-E)',
      fCtrl1F,
      new THREE.Vector3(3.76, 1.28, -2.23),
      [0.48, 0.72, 0.48],
      fPanelSub1F,
      'service_elev_panel_1f'
    );

    // Dual dim, slightly flickering wire-caged industrial ceiling lights inside Forensic Freight Cab
    for (const [idx, lx] of ([4.22, 5.98] as const).entries()) {
      const cageHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.06, 1.16)), matDarkMetal);
      cageHousing.position.set(lx, 2.975, -3.6);
      const lensMat = track(new THREE.MeshBasicMaterial({ color: 0xaab484 }));
      const lensMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.028, 1.02)), lensMat);
      lensMesh.position.set(lx, 2.935, -3.6);
      root.add(cageHousing, lensMesh);
      for (const barZ of [-0.42, -0.14, 0.14, 0.42]) {
        const wire = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.042, 0.012)), matDarkMetal);
        wire.position.set(lx, 2.928, -3.6 + barZ);
        root.add(wire);
      }
      addFlickerLight(lx, 2.86, -3.6, 1.28, 5.8, idx === 0 ? 1.9 : 2.6, false, {
        color: 0xcad2a2,
        decay: 1.85,
        requiresGenerator: false,
        initialOn: true,
        unclampedBase: true,
        unstableFlicker: false,
        forceSpot: true,
        angle: Math.PI * 0.46,
        penumbra: 0.78,
        flickerMode: 'fluorescent',
        customBulbMat: lensMat,
        customBulbMesh: lensMesh,
        roomBounds: [{ minX: 3.2, maxX: 7.0, minZ: -5.2, maxZ: -2.0 }],
      });
    }
    addFlickerLight(5.1, 2.3, -3.6, 0.46, 4.4, 2.2, false, {
      color: 0xc2ca9c,
      decay: 2.0,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      noFloorPool: true,
      flickerMode: 'incandescent',
      roomBounds: [{ minX: 3.2, maxX: 7.0, minZ: -5.2, maxZ: -2.0 }],
    });

    // Vestibule Check-In Furnishings (repositioned clear of east freight elevator gates!)
    addDesk(-2.25, -3.1, Math.PI / 2, true);
    addChair(-2.72, -3.1, Math.PI / 2);
    addRotaryPhone(-2.2, 0.83, -2.65, 0.3);
    addWallCorkboard(-3.08, 1.85, -3.1, Math.PI / 2, 1.25, 0.82);
    addMedicalCabinet(2.1, -5.58, 0);
    addWaitingBench(-2.1, -0.58, Math.PI, 1.5);
    addFBin(2.75, -0.55);
    addFVent(0, -1.55);
    addDebrisScatter(0.6, -2.9, 1.0, 3);
    addFlickerLight(0, 3.35, -3.0, 2.5, 11.5, 1.75, true, {
      color: 0xd2e4ef,
      circuitId: 'circuit_forensic',
      initialOn: swForensicOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -3.2, maxX: 3.2, minZ: -6.0, maxZ: 0.0 }],
    });

    // 2. MAIN FORENSIC SERVICE SPINE (3.6m wide: x: -1.8..+1.8, z: -50.0..-6.0)
    addWall(-1.8, -50.0, 1.8, -50.0, 3.6, matForensicTileWall);
    addRoomPlaque(0, 2.45, -49.88, 0, 'NO EXIT');
    // West wall of Spine (x = -1.8) with Detention Vestibule open doorway centered at z = -43.25 (2.0m wide, 2.75m piers!)
    addWall(-1.8, -42.25, -1.8, -6.0, 3.6, matForensicTileWall);
    addOpenDoorway('z', -1.8, -43.25, 2.0, matForensicTileWall);
    addFThresh('z', -1.8, -43.25, 1.94, matStainless);
    addRoomPlaque(-1.68, 2.94, -43.25, Math.PI / 2, 'DETENTION ->');
    addWall(-1.8, -50.0, -1.8, -44.25, 3.6, matForensicTileWall);

    // Painting #18 preserved on west Forensic Spine wall clear of windows
    addFramedPoster(-1.68, 1.85, -12.0, Math.PI / 2, 0, 18);

    // Barred dark-glass night-courtyard windows on west tiled wall (with radiators beneath)
    for (const wz of [-18.0, -28.0, -35.5]) {
      addExteriorWindow(-1.72, 1.85, wz, Math.PI / 2, 2.1, 1.45);
      addFRadiator(-1.62, wz, Math.PI / 2);
    }
    addFPipeRiser(-1.64, -9.2);
    addFPipeRiser(-1.64, -23.0);
    addFPipeRiser(-1.64, -39.0);
    addCorridorHandrail(-1.68, -41.9, -1.68, -6.4);
    addCorridorHandrail(1.68, -13.3, 1.68, -6.4);
    addCorridorHandrail(1.68, -22.2, 1.68, -15.2);
    addCorridorHandrail(1.68, -33.3, 1.68, -24.8);
    addCorridorHandrail(1.68, -44.2, 1.68, -35.7);

    // East wall of Spine (x = +1.8) with generous solid piers between every doorway
    addWall(1.8, -13.55, 1.8, -6.0, 3.6, matForensicTileWall); // South of Coroner door (z = -14.25, w = 1.4)
    addWall(1.8, -22.5, 1.8, -14.95, 3.6, matForensicTileWall); // Between Coroner & Body Intake (z = -23.5, w = 2.0)
    addWall(1.8, -33.52, 1.8, -24.5, 3.6, matForensicTileWall); // Between Body Intake & Mortuary portal (z = -34.5)
    addDoorLintel(1.8, -35.48, 1.8, -33.52, 2.68, 3.6, matForensicTileWall);
    addWall(1.8, -45.52, 1.8, -35.48, 3.6, matForensicTileWall); // Between Mortuary & Autopsy portal (z = -46.5)
    addDoorLintel(1.8, -47.48, 1.8, -45.52, 2.68, 3.6, matForensicTileWall);
    addWall(1.8, -50.0, 1.8, -47.48, 3.6, matForensicTileWall); // North pier past Autopsy (2.52m solid!)

    // 3. CORONER'S OFFICE & RECORDS (x: +1.8..+8.0, z: -18.0..-10.5)
    // 4. EVIDENCE & SPECIMEN VAULT (x: +8.0..+14.0, z: -18.0..-10.5)
    addWall(1.8, -10.5, 14.0, -10.5, 3.6, matForensicTileWall);
    addWall(1.8, -18.0, 14.0, -18.0, 3.6, matForensicTileWall);
    addWall(14.0, -18.0, 14.0, -10.5, 3.6, matForensicTileWall);
    addWall(8.0, -18.0, 8.0, -14.95, 3.6, matForensicTileWall);
    addWall(8.0, -13.55, 8.0, -10.5, 3.6, matForensicTileWall);

    addSwingingDoor('swing_coroner_office', 'z', 1.8, -14.25, 1.4, matWood, 'Coroner’s Office & Records', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matForensicTileWall,
    });
    addFThresh('z', 1.8, -14.25, 1.34, matStainless);
    addRoomPlaque(1.68, 2.75, -14.25, -Math.PI / 2, 'CORONER');
    addDesk(4.8, -13.0, 0, true);
    addChair(4.8, -12.25, Math.PI);
    addChair(5.0, -13.8, 0);
    addRotaryPhone(5.35, 0.83, -13.0, 0.2);
    addTypewriter(4.35, 0.83, -13.0, -0.1);
    addFilingCabinet(2.7, -17.35, 0);
    addFilingCabinet(3.9, -17.35, 0);
    addSpecimenShelf(7.3, -12.4, -Math.PI / 2);
    addWallCorkboard(5.8, 1.85, -10.62, Math.PI, 1.3, 0.85);
    addExteriorWindow(4.9, 1.85, -10.58, Math.PI, 1.8, 1.35);
    addFVent(4.9, -12.4);
    addDebrisScatter(5.1, -14.9, 1.2, 4);
    addFlickerLight(4.9, 3.35, -14.25, 2.5, 11.5, 1.8, true, {
      color: 0xd2e4ef,
      circuitId: 'circuit_forensic',
      initialOn: swForensicOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 1.8, maxX: 8.0, minZ: -18.0, maxZ: -10.5 }],
    });

    addSwingingDoor('swing_evidence_vault', 'z', 8.0, -14.25, 1.4, matMetal, 'Evidence & Specimen Vault', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matForensicTileWall,
    });
    addFThresh('z', 8.0, -14.25, 1.34, matStainless);
    addRoomPlaque(7.88, 2.75, -14.25, -Math.PI / 2, 'EVIDENCE VAULT');
    addSpecimenShelf(11.0, -17.42, 0);
    addSpecimenShelf(11.0, -11.08, Math.PI);
    addFloorToCeilingShelves(13.48, -14.25, 2.6, -Math.PI / 2, 2.8);
    addStainlessTable(10.8, -14.25, 0);
    addMayoInstrumentTray(12.2, -15.45, 0.25);
    addFVent(11.0, -12.4);
    addStainDecal(10.5, 0.012, -14.6, 1.2, 1.0, 0.2, 'rust');
    addFlickerLight(11.0, 3.35, -14.25, 2.45, 11.5, 1.8, true, {
      color: 0xd2e4ef,
      circuitId: 'circuit_forensic',
      initialOn: swForensicOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 8.0, maxX: 14.0, minZ: -18.0, maxZ: -10.5 }],
    });

    // 5. BODY INTAKE & BIO-DECONTAMINATION BAY (x: +1.8..+9.8, z: -26.5..-20.5)
    addWall(1.8, -20.5, 9.8, -20.5, 3.6, matForensicTileWall);
    addWall(1.8, -26.5, 9.8, -26.5, 3.6, matForensicTileWall);
    addWall(9.8, -26.5, 9.8, -20.5, 3.6, matForensicTileWall);
    addSwingingDoor('swing_body_intake', 'z', 1.8, -23.5, 2.0, matStainless, 'Body Intake & Bio-Decontam Bay', {
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matForensicTileWall,
    });
    addFThresh('z', 1.8, -23.5, 1.94, matStainless);
    addRoomPlaque(1.68, 2.86, -23.5, -Math.PI / 2, 'BODY INTAKE');
    addStainlessTable(5.6, -23.5, Math.PI / 2);
    addSinkWithMirror(9.35, -22.2, -Math.PI / 2);
    addDiagnosticTrolley(8.0, -25.4, 0);
    addMayoInstrumentTray(4.6, -25.1, 0);
    addFBin(9.2, -25.7);
    addFVent(5.8, -21.9);
    addStainDecal(5.6, 0.012, -23.5, 1.6, 1.1, 0.15, 'rust');
    addFlickerLight(5.8, 3.35, -23.5, 2.65, 12.0, 1.8, true, {
      color: 0xd2e4ef,
      circuitId: 'circuit_forensic',
      initialOn: swForensicOn,
      unstableFlicker: true,
      roomBounds: [{ minX: 1.8, maxX: 9.8, minZ: -26.5, maxZ: -20.5 }],
    });

    // 6. MORTUARY 01 & COLD STORAGE PORTAL (x = +1.8, z = -34.5)
    const hasMortuaryAccess =
      state.unlockedDoors.has('door_mortuary_enter') ||
      state.inventoryItems.has('item_mortuary_key') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_mortuary_enter',
      1.8,
      -34.5,
      -Math.PI / 2,
      'Mortuary 01 & Cold Storage',
      hasMortuaryAccess
        ? 'Enter Mortuary 01'
        : 'Locked — Mortuary 01 Key in Room Z (Autopsy Wing)',
      'mortuary',
      matStainless,
      !hasMortuaryAccess,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 1.64, maxX: 1.96, minZ: -35.48, maxZ: -33.52, active: true });
    addFThresh('z', 1.8, -34.5, 1.88, matStainless);
    addRoomPlaque(1.68, 2.94, -34.5, -Math.PI / 2, 'MORTUARY 01');

    // 7. AUTOPSY WING & ROOM Z PORTAL (x = +1.8, z = -46.5) + KEYPAD 4812
    const autopsyCodeSolved = state.solvedPuzzles.has('keypad_autopsy') || Boolean(state.directorsPass);
    const hasAutopsyKey = state.inventoryItems.has('item_autopsy_key') || Boolean(state.directorsPass);
    const autopsyUnlocked =
      state.unlockedDoors.has('door_autopsy_enter') ||
      (serviceBreakerSolved && autopsyCodeSolved && hasAutopsyKey) ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_autopsy_enter',
      1.8,
      -46.5,
      -Math.PI / 2,
      'Autopsy & Prepare Room',
      autopsyUnlocked
        ? 'Enter Autopsy Wing & Room Z'
        : 'Locked — Requires Service Breaker, Keypad 4812 & Autopsy Passkey',
      'autopsy',
      matStainless,
      !autopsyUnlocked,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 1.64, maxX: 1.96, minZ: -47.48, maxZ: -45.52, active: true });
    addFThresh('z', 1.8, -46.5, 1.88, matStainless);
    addRoomPlaque(1.68, 2.94, -46.5, -Math.PI / 2, 'AUTOPSY', 'ROOM Z');

    addKeypadPanel(
      'keypad_autopsy',
      1.68,
      1.45,
      -45.0,
      -Math.PI / 2,
      'Autopsy Wing Security Keypad',
      !serviceBreakerSolved
        ? 'Offline — Energize Service Spine Breaker Cabinet First'
        : autopsyCodeSolved
          ? 'Code 4812 Verified'
          : 'Enter 4-Digit Code (Doctor Room 3 Board)',
      'keypad_autopsy'
    );

    // 8. DETENTION SECURITY VESTIBULE (x: -5.4..-1.8, z: -47.0..-39.5) & PRISON PORTAL (x = -5.4, z = -43.25)
    addWall(-5.4, -47.0, -1.8, -47.0, 3.6, matForensicTileWall);
    addWall(-5.4, -39.5, -1.8, -39.5, 3.6, matForensicTileWall);
    addWall(-5.4, -47.0, -5.4, -44.23, 3.6, matForensicTileWall);
    addWall(-5.4, -42.27, -5.4, -39.5, 3.6, matForensicTileWall);
    addDoorLintel(-5.4, -44.23, -5.4, -42.27, 2.68, 3.6, matForensicTileWall);
    const hasPrisonAccess =
      state.inventoryItems.has('item_prison_key') ||
      state.unlockedDoors.has('door_prison_enter') ||
      state.unlockedDoors.has('swing_prison_door') ||
      Boolean(state.directorsPass);
    addDoorPortal(
      'door_prison_enter',
      -5.4,
      -43.25,
      Math.PI / 2,
      'Prisoner Detention Block',
      hasPrisonAccess
        ? 'Enter Prisoner Block (Cells 1–8, Guards & Sanatory)'
        : 'Locked — Prisoner Block Gate Key in Patient Room 7',
      'prison',
      matMetal,
      !hasPrisonAccess,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -5.54, maxX: -5.26, minZ: -44.23, maxZ: -42.27, active: true });
    addFThresh('z', -5.4, -43.25, 1.94, matStainless);
    addRoomPlaque(-5.28, 2.94, -43.25, Math.PI / 2, 'DETENTION', 'CELLS 1–8');
    addFVent(-3.6, -41.4);
    addFlickerLight(-3.6, 3.35, -43.25, 2.35, 11.0, 1.8, true, {
      color: 0xd2e4ef,
      circuitId: 'circuit_forensic',
      initialOn: swForensicOn,
      unstableFlicker: true,
      roomBounds: [{ minX: -5.4, maxX: -1.8, minZ: -47.0, maxZ: -39.5 }],
    });

    // Spine Ceiling Utilities, Clutter & Cold Fluorescent Lighting
    addHangingSign(0, 3.06, -32.0, 0, '<- DETENTION | MORTUARY · AUTOPSY ->');
    addCeilingConduit(0, -49.5, 0, -6.2, 3.45);
    addFVent(0.95, -14.0);
    addFVent(0.95, -30.25);
    addFVent(0.95, -45.25);
    addDebrisScatter(0, -19.5, 1.2, 4);
    addDebrisScatter(0, -39.0, 1.2, 4);
    addOverturnedChair(-0.9, -29.5, 0.35);
    addStainDecal(0.1, 0.012, -37.2, 1.6, 1.2, 0.2, 'rust');

    for (const [sz, dead] of [
      [-10.0, false],
      [-18.0, false],
      [-26.0, true],
      [-34.5, false],
      [-42.5, false],
      [-48.0, false],
    ] as const) {
      addFlickerLight(0, 3.35, sz, 2.45, 12.5, 1.85, true, {
        color: 0xd2e4ef,
        circuitId: 'circuit_forensic',
        initialOn: dead ? false : swForensicOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        fixtureRotY: Math.PI / 2,
        roomBounds: [{ minX: -1.8, maxX: 1.8, minZ: -50.0, maxZ: -6.0 }],
      });
    }
  } else if (zoneId === 'ward_01') {
    // ==========================================================================
    // STANDALONE INTERIOR: WARD 01 MALE (22m x 15m) & WARD 1 BATHROOMS (8m x 15m)
    // Door offset 4.8m from north wall (z = -2.7) matches Floor 1X (z = +5.2 vs +0.4) 1:1
    // ==========================================================================
    spawnPos = new THREE.Vector3(9.3, 1.65, -2.7);
    spawnYaw = Math.PI / 2;

    addFloorCeiling(-11.0, 11.0, -7.5, 7.5, matTerrazzo, true, 3.6, 0, matCeilingWard);
    addFloorCeiling(-19.0, -11.0, -7.5, 7.5, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    surfaceZones.push({ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5, surface: 'tile' });

    addWall(-11.0, -7.5, 11.0, -7.5);
    addWall(-11.0, 7.5, 11.0, 7.5);
    addWall(11.0, -7.5, 11.0, -3.68);
    addWall(11.0, -1.72, 11.0, 7.5);
    addDoorLintel(11.0, -3.68, 11.0, -1.72, 2.68, 3.6);
    addDoorPortal(
      'door_ward1_exit',
      11.0,
      -2.7,
      -Math.PI / 2,
      'Return to First Floor (1F)',
      'Step back into First Floor West Corridor',
      'first_floor',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: false }
    );
    colliders.push({ minX: 10.86, maxX: 11.14, minZ: -3.7, maxZ: -1.7, active: true });
    addRoomPlaque(10.88, 2.94, -2.7, -Math.PI / 2, 'FLOOR 1F');

    addWall(-11.0, -7.5, -11.0, -0.7);
    addSwingingDoor('swing_ward1_bath', 'z', -11.0, 0, 1.4, matDoorSage, 'Ward 1 Bathrooms', {
      hasViewport: true,
    });
    addWall(-11.0, 0.7, -11.0, 7.5);
    addRoomPlaque(-10.88, 2.86, 0, Math.PI / 2, 'BATHROOMS', 'MALE');

    addWall(-19.0, -7.5, -11.0, -7.5, 3.6, matTileWall);
    addWall(-19.0, 7.5, -11.0, 7.5, 3.6, matTileWall);
    addWall(-19.0, -7.5, -19.0, 7.5, 3.6, matTileWall);

    for (const wx of [-6.0, -1.6, 2.8]) {
      addExteriorWindow(wx, 1.85, -7.46, 0, 2.1, 1.55);
      addExteriorWindow(wx, 1.85, 7.46, Math.PI, 2.1, 1.55);
    }
    addExteriorWindow(-18.96, 1.85, -3.2, Math.PI / 2, 2.1, 1.5);
    addExteriorWindow(-18.96, 1.85, 3.2, Math.PI / 2, 2.1, 1.5);

    const bayXs = [-8.2, -3.8, 0.6, 5.0];
    for (let i = 0; i < bayXs.length; i++) {
      const bx = bayXs[i];
      addHospitalBed(bx, -6.0, 0, true);
      addNightstand(bx + 1.15, -6.85, 0);
      addHospitalBed(bx, 6.0, Math.PI, true);
      addNightstand(bx + 1.15, 6.85, Math.PI);
    }
    for (const cx of [-6.0, -1.6, 2.8, 7.2]) {
      addPrivacyCurtainDivider(cx, -5.85, 2.6, Math.PI / 2);
      addPrivacyCurtainDivider(cx, 5.85, 2.6, Math.PI / 2);
    }
    addIvStand(-6.7, -5.2);
    addIvStand(-2.3, 5.2);
    addIvStand(2.1, -5.2);

    addDesk(8.8, 3.6, -Math.PI / 2, true);
    addOverturnedChair(9.55, 3.6, 0.5);
    addMedicalCabinet(10.35, -4.6, -Math.PI / 2);
    addWheelchair(7.6, -4.2, -0.45);
    addFramedPoster(10.88, 1.88, -0.3, -Math.PI / 2, 0, 19);
    addFramedPoster(10.88, 1.88, 2.5, -Math.PI / 2, 2, 20);
    addDebrisScatter(0, 0, 5.0, 10);
    addStainDecal(-3.8, 0.012, -3.2, 1.4, 1.1, 0.3, 'rust');
    addStainDecal(-15.0, 0.012, -4.2, 1.6, 1.2, 0.6, 'blood');

    addNoteProp('note_ward1', 'Ward 01 Handover (LOG-03)', 8.75, 0.83, 3.25, -Math.PI / 2);
    addKeyItemProp(
      'item_nurses_card',
      'Nurses’ Station Keycard',
      'Unlocks Nurses’ Station Records (East of Reception)',
      8.8,
      0.83,
      3.9,
      'keycard'
    );
    addBatteryProp('bat_ward1', -7.05, 0.76, -6.85);

    addBathTubAndSinks(-16.8, -6.4, 0);
    addBathTubAndSinks(-13.8, -6.4, 0);
    // Sinks & mirrors mounted on the solid east partition wall (clear of west exterior windows)
    addSinkWithMirror(-11.08, -4.6, -Math.PI / 2);
    addSinkWithMirror(-11.08, -2.9, -Math.PI / 2);
    addSinkWithMirror(-11.08, -1.2, -Math.PI / 2);
    // Male wall-mounted urinals with modesty dividers along the southern east partition wall
    for (const uz of [1.8, 3.1, 4.4]) {
      addMaleUrinal(-11.08, uz, -Math.PI / 2);
    }
    for (const dz of [1.15, 2.45, 3.75, 5.05]) {
      const modDiv = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 1.28, 0.045)), matStainless);
      modDiv.position.set(-11.31, 1.04, dz);
      root.add(modDiv);
    }
    const ward1Toilets = [-17.2, -15.0, -12.8];
    for (let i = 0; i < ward1Toilets.length; i++) {
      const tx = ward1Toilets[i];
      addBathroomFixture(tx, 7.12, Math.PI);
      const leftPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      leftPilaster.position.set(tx - 0.81, 1.025, 5.78);
      const rightPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      rightPilaster.position.set(tx + 0.81, 1.025, 5.78);
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.07, 0.07)), matStainless);
      topRail.position.set(tx, 2.015, 5.78);
      root.add(leftPilaster, rightPilaster, topRail);
      colliders.push(
        { minX: tx - 1.1, maxX: tx - 0.5, minZ: 5.72, maxZ: 5.84, active: true },
        { minX: tx + 0.5, maxX: tx + 1.1, minZ: 5.72, maxZ: 5.84, active: true }
      );
      addToiletStallDoor(`stall_ward1_${i}`, tx, 5.78, 1.04, `Ward 1 Toilet Stall ${i + 1}`);
    }
    for (const px of [-18.3, -16.1, -13.9, -11.7]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.05, 1.65)), matStainless);
      part.position.set(px, 1.025, 6.6);
      root.add(part);
      colliders.push({ minX: px - 0.06, maxX: px + 0.06, minZ: 5.75, maxZ: 7.45, active: true });
    }

    const swWard1On = addWallLightSwitch(
      'sw_ward1_lights',
      'circuit_ward1',
      10.88,
      1.35,
      -1.18,
      -Math.PI / 2,
      'Ward 01 & Bath Wing Lighting',
      undefined,
      isSetActive('circuit_ward1'),
      true
    );
    addAmberBulkhead(10.86, 2.9, -2.7, -Math.PI / 2, 0.56, 7.2, {
      emergency: true,
      roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addAmberBulkhead(-10.86, 2.9, 0, Math.PI / 2, 0.48, 6.8, {
      emergency: false,
      roomBounds: [{ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5 }],
    });
    for (const lx of [-6.0, 0.0, 6.0]) {
      addFlickerLight(lx, 3.0, 0, 1.8, 10.6, 1.7, true, {
        circuitId: 'circuit_ward1',
        initialOn: swWard1On,
        decay: 1.92,
        unstableFlicker: true,
        schoolhouseGlobe: true,
        roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
      });
    }
    addFlickerLight(-15.0, 3.35, -3.2, 1.65, 9.8, 1.9, true, {
      circuitId: 'circuit_ward1',
      initialOn: swWard1On,
      decay: 1.92,
      unstableFlicker: true,
      roomBounds: [{ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addFlickerLight(-15.0, 3.35, 3.2, 1.65, 9.8, 1.9, true, {
      circuitId: 'circuit_ward1',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -19.0, maxX: -11.0, minZ: -7.5, maxZ: 7.5 }],
    });
  } else if (zoneId === 'ward_02') {
    // ==========================================================================
    // STANDALONE INTERIOR: WARD 02 FEMALE (22m x 15m) & WARD 2 BATHROOMS (8m x 15m)
    // Door offset 2.8m from north wall (z = -4.7) matches Floor 1X (z = +3.2 vs +0.4) 1:1
    // ==========================================================================
    spawnPos = new THREE.Vector3(-9.3, 1.65, -4.7);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-11.0, 11.0, -7.5, 7.5, matTerrazzo, true, 3.6, 0, matCeilingWard);
    addFloorCeiling(11.0, 19.0, -7.5, 7.5, matTileFloor, true, 3.6, 0, matCeilingSanitary);
    surfaceZones.push({ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5, surface: 'tile' });

    addWall(-11.0, -7.5, 11.0, -7.5);
    addWall(-11.0, 7.5, 11.0, 7.5);
    addWall(-11.0, -7.5, -11.0, -5.68);
    addWall(-11.0, -3.72, -11.0, 7.5);
    addDoorLintel(-11.0, -5.68, -11.0, -3.72, 2.68, 3.6);
    addDoorPortal(
      'door_ward2_exit',
      -11.0,
      -4.7,
      Math.PI / 2,
      'Return to First Floor (1F)',
      'Step back into First Floor East Corridor',
      'first_floor',
      matDoorSage,
      false,
      0,
      { kickplateBrass: true, frostedGlass: false }
    );
    colliders.push({ minX: -11.14, maxX: -10.86, minZ: -5.7, maxZ: -3.7, active: true });
    addRoomPlaque(-10.88, 2.94, -4.7, Math.PI / 2, 'FLOOR 1F');

    addWall(11.0, -7.5, 11.0, -0.7);
    addSwingingDoor('swing_ward2_bath', 'z', 11.0, 0, 1.4, matDoorSage, 'Ward 2 Bathrooms', {
      hasViewport: true,
    });
    addWall(11.0, 0.7, 11.0, 7.5);
    addRoomPlaque(10.88, 2.86, 0, -Math.PI / 2, 'BATHROOMS', 'FEMALE');

    addWall(11.0, -7.5, 19.0, -7.5, 3.6, matTileWall);
    addWall(11.0, 7.5, 19.0, 7.5, 3.6, matTileWall);
    addWall(19.0, -7.5, 19.0, 7.5, 3.6, matTileWall);

    // North exterior windows only east of Power & Utility Plant (x_world > 29.5 => x_local > +3.7)
    addExteriorWindow(6.0, 1.85, -7.46, 0, 2.1, 1.55);
    addExteriorWindow(15.3, 1.85, -7.46, 0, 2.1, 1.5);
    for (const wx of [-2.8, 1.6, 6.0]) {
      addExteriorWindow(wx, 1.85, 7.46, Math.PI, 2.1, 1.55);
    }
    addExteriorWindow(18.96, 1.85, -3.2, -Math.PI / 2, 2.1, 1.5);
    addExteriorWindow(18.96, 1.85, 3.2, -Math.PI / 2, 2.1, 1.5);

    const bayXs = [-5.0, -0.6, 3.8, 8.2];
    for (let i = 0; i < bayXs.length; i++) {
      const bx = bayXs[i];
      addHospitalBed(bx, -6.0, 0, true);
      addNightstand(bx - 1.15, -6.85, 0);
      addHospitalBed(bx, 6.0, Math.PI, true);
      addNightstand(bx - 1.15, 6.85, Math.PI);
    }
    for (const cx of [-7.2, -2.8, 1.6]) {
      addPrivacyCurtainDivider(cx, -5.85, 2.6, Math.PI / 2);
      addPrivacyCurtainDivider(cx, 5.85, 2.6, Math.PI / 2);
    }
    addPrivacyCurtainDivider(6.0, -5.85, 2.6, Math.PI / 2);
    // Bay 7 curtain pulled crookedly across the south-east bed bay
    const bay7Curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(2.45, 2.02)), matCurtain);
    bay7Curtain.position.set(6.0, 1.48, 5.85);
    bay7Curtain.rotation.y = Math.PI / 2 + 0.14;
    const bay7Rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 2.6, 8)), matStainless);
    bay7Rail.rotation.x = Math.PI / 2;
    bay7Rail.position.set(6.0, 2.52, 5.85);
    root.add(bay7Curtain, bay7Rail);
    const bay7Cloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.08, 0.24)), matPaper);
    bay7Cloth.position.set(8.8, 0.04, 6.9);
    bay7Cloth.rotation.y = 0.4;
    root.add(bay7Cloth);
    addMarbasAnchor('marbas_ward2', 7.6, 4.8, -Math.PI * 0.75, false);
    addBabyReflectionShadow(11.14, 1.54, 3.92, Math.PI / 2);

    addIvStand(-3.5, -5.2);
    addIvStand(0.9, 5.2);
    addIvStand(5.3, -5.2);

    addDesk(-8.8, 3.6, Math.PI / 2, true);
    addChair(-9.55, 3.6, Math.PI / 2);
    addMedicalCabinet(-10.35, -1.6, Math.PI / 2);
    addWheelchair(-7.6, -2.1, 0.45);
    addFramedPoster(-10.88, 1.88, 0.2, Math.PI / 2, 1, 21);
    addFramedPoster(-10.88, 1.88, 2.5, Math.PI / 2, 0, 22);
    addDebrisScatter(0, 0, 5.0, 10);
    addOverturnedChair(2.2, 1.2, -0.6);
    addStainDecal(3.8, 0.012, 3.2, 1.4, 1.1, 0.2, 'rust');
    addStainDecal(15.2, 0.012, -3.5, 1.5, 1.3, -0.4, 'blood');

    addNoteProp('note_ward2', 'Ward 02 Supply Note (LOG-05)', -8.75, 0.83, 3.25, Math.PI / 2);
    addKeyItemProp(
      'item_med_card',
      'Medicine Storage Keycard',
      'Unlocks Medicine Storage Room 01 (North-West Cross-Corridor)',
      -8.8,
      0.83,
      3.9,
      'keycard'
    );
    addBatteryProp('bat_ward2', 7.05, 0.76, 6.85);

    addBathTubAndSinks(13.8, -6.4, 0);
    addBathTubAndSinks(16.8, -6.4, 0);
    // Sinks & mirrors mounted on the solid west partition wall (clear of east exterior windows)
    addSinkWithMirror(11.08, -4.6, Math.PI / 2);
    addSinkWithMirror(11.08, -2.9, Math.PI / 2);
    addSinkWithMirror(11.08, -1.2, Math.PI / 2);

    // Female Privacy Changing Stall (z: 1.35..2.75) with sheared brass latch & Vanity Counter (z: 2.85..5.05)
    for (const pz of [1.35, 2.75]) {
      const privWall = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 2.05, 0.055)), matStainless);
      privWall.position.set(11.67, 1.025, pz);
      root.add(privWall);
      colliders.push({ minX: 11.08, maxX: 12.26, minZ: pz - 0.05, maxZ: pz + 0.05, active: true });
    }
    const privCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(1.22, 1.92)), matCurtain);
    privCurtain.position.set(12.24, 1.12, 2.02);
    privCurtain.rotation.y = Math.PI / 2 + 0.16;
    const privBench = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.44, 1.1)), matWood);
    privBench.position.set(11.34, 0.22, 2.05);
    const hiddenCloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.09, 0.22)), matPaper);
    hiddenCloth.position.set(11.42, 0.06, 1.56);
    const brokenBolt = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.02, 0.05)), matBrass);
    brokenBolt.position.set(12.34, 0.015, 2.52);
    brokenBolt.rotation.y = 0.65;
    root.add(privCurtain, privBench, hiddenCloth, brokenBolt);
    addStainDecal(12.35, 0.012, 2.05, 0.9, 0.8, 0.2, 'rust');

    const vanityTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.055, 2.15)), matCreamPanel);
    vanityTop.position.set(11.33, 0.77, 3.92);
    const vanityBracketA = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.72, 0.06)), matStainless);
    vanityBracketA.position.set(11.31, 0.37, 2.95);
    const vanityBracketB = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.72, 0.06)), matStainless);
    vanityBracketB.position.set(11.31, 0.37, 4.9);
    const vanityMirrorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.94, 1.82)), matStainless);
    vanityMirrorFrame.position.set(11.1, 1.54, 3.92);
    const vanityMirrorFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.72, 0.86)), matFrostSteel);
    vanityMirrorFace.rotation.y = Math.PI / 2;
    vanityMirrorFace.position.set(11.125, 1.54, 3.92);
    root.add(vanityTop, vanityBracketA, vanityBracketB, vanityMirrorFrame, vanityMirrorFace);
    colliders.push({ minX: 11.08, maxX: 11.62, minZ: 2.84, maxZ: 5.0, active: true });

    for (const sz of [3.4, 4.45]) {
      const stoolPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.045, 0.44, 8)), matStainless);
      stoolPost.position.set(11.88, 0.22, sz);
      const stoolPad = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12)), matCreamPanel);
      stoolPad.position.set(11.88, 0.46, sz);
      root.add(stoolPost, stoolPad);
      colliders.push({ minX: 11.68, maxX: 12.08, minZ: sz - 0.2, maxZ: sz + 0.2, active: true });
    }
    // Sanitary disposal bin near stalls & redacted night shift memo on vanity counter
    const sanBin = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.46, 0.24)), matStainless);
    sanBin.position.set(18.55, 0.23, 5.25);
    root.add(sanBin);
    addNoteProp('note_ward2_redacted', 'Ward 02 Night Incident (LOG-17)', 11.34, 0.805, 3.65, Math.PI / 2);

    const ward2Toilets = [12.8, 15.0, 17.2];
    for (let i = 0; i < ward2Toilets.length; i++) {
      const tx = ward2Toilets[i];
      addBathroomFixture(tx, 7.12, Math.PI);
      const leftPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      leftPilaster.position.set(tx - 0.81, 1.025, 5.78);
      const rightPilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 2.05, 0.06)), matStainless);
      rightPilaster.position.set(tx + 0.81, 1.025, 5.78);
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.07, 0.07)), matStainless);
      topRail.position.set(tx, 2.015, 5.78);
      root.add(leftPilaster, rightPilaster, topRail);
      colliders.push(
        { minX: tx - 1.1, maxX: tx - 0.5, minZ: 5.72, maxZ: 5.84, active: true },
        { minX: tx + 0.5, maxX: tx + 1.1, minZ: 5.72, maxZ: 5.84, active: true }
      );
      addToiletStallDoor(
        `stall_ward2_${i}`,
        tx,
        5.78,
        1.04,
        `Ward 2 Toilet Stall ${i + 1}`,
        i === 1 ? { brokenLatch: true, startAjar: 0.28 } : undefined
      );
    }
    for (const px of [11.7, 13.9, 16.1, 18.3]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.05, 1.65)), matStainless);
      part.position.set(px, 1.025, 6.6);
      root.add(part);
      colliders.push({ minX: px - 0.06, maxX: px + 0.06, minZ: 5.75, maxZ: 7.45, active: true });
    }

    const swWard2On = addWallLightSwitch(
      'sw_ward2_lights',
      'circuit_ward2',
      -10.88,
      1.35,
      -3.05,
      Math.PI / 2,
      'Ward 02 & Bath Wing Lighting',
      undefined,
      isSetActive('circuit_ward2'),
      true
    );
    addAmberBulkhead(-10.86, 2.9, -4.7, Math.PI / 2, 0.56, 7.2, {
      emergency: true,
      roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addAmberBulkhead(10.86, 2.9, 0, -Math.PI / 2, 0.48, 6.8, {
      emergency: false,
      roomBounds: [{ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5 }],
    });
    for (const lx of [-6.0, 0.0, 6.0]) {
      addFlickerLight(lx, 3.0, 0, 1.8, 10.6, 1.8, true, {
        circuitId: 'circuit_ward2',
        initialOn: swWard2On,
        decay: 1.92,
        unstableFlicker: true,
        schoolhouseGlobe: true,
        roomBounds: [{ minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 }],
      });
    }
    addFlickerLight(15.0, 3.35, -3.2, 1.65, 9.8, 1.8, true, {
      circuitId: 'circuit_ward2',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5 }],
    });
    addFlickerLight(15.0, 3.35, 3.2, 1.65, 9.8, 1.8, true, {
      circuitId: 'circuit_ward2',
      initialOn: swWard2On,
      decay: 1.92,
      unstableFlicker: true,
      roomBounds: [{ minX: 11.0, maxX: 19.0, minZ: -7.5, maxZ: 7.5 }],
    });
  } else if (zoneId === 'prison') {
    // ==========================================================================
    // STANDALONE INTERIOR: PRISONER DETENTION BLOCK (CELLS 1–8, GUARDS BOOTH & SANATORY)
    // ==========================================================================
    spawnPos = new THREE.Vector3(12.2, 1.65, 0);
    spawnYaw = Math.PI / 2;

    surfaceZones.push({ minX: 4.6, maxX: 14.0, minZ: 3.2, maxZ: 10.2, surface: 'tile' });
    surfaceZones.push({ minX: -20.5, maxX: 14.0, minZ: -8.4, maxZ: 8.4, surface: 'concrete' });

    // Floors & Ceilings (Jointed Concrete + Ceramic Sanatory Tile)
    addFloorCeiling(-20.5, -14.0, -6.2, 6.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Guards Booth
    addFloorCeiling(-14.0, 4.0, -8.4, 8.4, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Cells 1–8 & Grand Hall
    addFloorCeiling(4.0, 14.0, -3.2, 3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // East Entry Hall
    addFloorCeiling(4.6, 14.0, 3.2, 10.2, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Prisoner Sanatory

    // East Entry Wall (x = +14.0) with Return Double Portal to Floor 1X Corridor
    addWall(14.0, -3.2, 14.0, -0.98, 3.6, matPrisonWall);
    addWall(14.0, 0.98, 14.0, 3.2, 3.6, matPrisonWall);
    addDoorLintel(14.0, -0.98, 14.0, 0.98, 2.68, 3.6, matPrisonWall);
    addDoorPortal(
      'door_prison_exit',
      14.0,
      0,
      -Math.PI / 2,
      'Return to Forensic Wing',
      'Step back into Forensic Detention Vestibule',
      'forensic_wing',
      matMetal,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 13.86, maxX: 14.14, minZ: -1.0, maxZ: 1.0, active: true });
    addRoomPlaque(13.88, 2.94, 0, -Math.PI / 2, 'FORENSIC WING');

    // Entry Hall North Wall & Intake/Locker Furnishings
    addWall(4.0, -3.2, 14.0, -3.2, 3.6, matPrisonWall);
    addExteriorWindow(9.2, 1.9, -3.16, 0, 2.1, 1.35);
    addDesk(10.4, -2.35, 0, true);
    addOverturnedChair(10.4, -1.4, 0.6);
    addMedicalCabinet(6.6, -2.85, 0);
    addFilingCabinet(5.4, -2.75, 0);
    addWallCorkboard(12.3, 1.85, -3.08, 0, 1.2, 0.8);

    // Entry Hall South Wall (z = +3.2) & Sanatory Room (x: +4.6..+14.0, z: +3.2..+10.2)
    addWall(4.0, 3.2, 8.2, 3.2, 3.6, matPrisonWall);
    addOpenDoorway('x', 9.2, 3.2, 2.0, matPrisonWall);
    addWall(10.2, 3.2, 14.0, 3.2, 3.6, matPrisonWall);
    addRoomPlaque(9.2, 2.86, 3.08, Math.PI, 'SANATORY');

    addWall(4.6, 3.2, 4.6, 10.2, 3.6, matPrisonWall);
    addWall(4.6, 10.2, 14.0, 10.2, 3.6, matPrisonWall);
    addWall(14.0, 3.2, 14.0, 10.2, 3.6, matPrisonWall);

    const addSanatoryTileLiner = (cx: number, cz: number, w: number, d: number) => {
      const geo = track(new THREE.BoxGeometry(w, 3.58, d));
      applyBoxWorldUvs(geo, w, 3.58, d, matTileWall);
      const liner = new THREE.Mesh(geo, matTileWall);
      liner.position.set(cx, 1.79, cz);
      root.add(liner);
    };
    addSanatoryTileLiner(6.4, 3.302, 3.56, 0.024);
    addSanatoryTileLiner(12.1, 3.302, 3.76, 0.024);
    addSanatoryTileLiner(4.702, 6.7, 0.024, 6.96);
    addSanatoryTileLiner(13.898, 6.7, 0.024, 6.96);
    addSanatoryTileLiner(9.3, 10.098, 9.36, 0.024);

    // Open Prisoner Sanatory Toilets (no stall doors), Washbasins & Bath
    for (const tz of [4.8, 6.8, 8.8]) {
      addBathroomFixture(13.48, tz, -Math.PI / 2);
    }
    for (const pz of [3.85, 5.8, 7.8, 9.75]) {
      const div = new THREE.Mesh(track(new THREE.BoxGeometry(1.65, 2.05, 0.06)), matStainless);
      div.position.set(13.05, 1.025, pz);
      root.add(div);
      colliders.push({ minX: 12.2, maxX: 13.9, minZ: pz - 0.06, maxZ: pz + 0.06, active: true });
    }
    for (const sz of [4.8, 6.7, 8.6]) {
      addSinkWithMirror(4.76, sz, Math.PI / 2);
    }
    addBathTubAndSinks(7.4, 9.52, 0);
    addBathTubAndSinks(10.0, 9.52, 0);
    const sanDrain = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.015, 0.45)), matDarkMetal);
    sanDrain.position.set(9.2, 0.01, 6.7);
    root.add(sanDrain);
    addStainDecal(8.8, 0.012, 6.5, 1.7, 1.4, 0.35, 'blood');
    addDebrisScatter(9.2, 6.2, 2.2, 5);

    // Cell Block Outer & Divider Walls (8 Large Cells: x = -14.0..+4.0)
    addWall(-14.0, -8.4, 4.0, -8.4, 3.6, matPrisonWall);
    addWall(-14.0, 8.4, 4.0, 8.4, 3.6, matPrisonWall);
    addWall(4.0, -8.4, 4.0, -3.2, 3.6, matPrisonWall);
    addWall(4.0, 3.2, 4.0, 8.4, 3.6, matPrisonWall);
    for (const dx of [-9.5, -5.0, -0.5]) {
      addWall(dx, -8.4, dx, -3.2, 3.6, matPrisonWall);
      addWall(dx, 3.2, dx, 8.4, 3.6, matPrisonWall);
    }

    const addCellComboFixture = (fx: number, fz: number, rotY: number) => {
      const g = new THREE.Group();
      g.position.set(fx, 0, fz);
      g.rotation.y = rotY;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.78, 0.52)), matStainless);
      body.position.y = 0.39;
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.14, 0.38, 10)), matStainless);
      bowl.position.set(0, 0.22, 0.32);
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8)), matDarkMetal);
      faucet.position.set(0, 0.84, -0.1);
      g.add(body, bowl, faucet);
      root.add(g);
      colliders.push({ minX: fx - 0.34, maxX: fx + 0.34, minZ: fz - 0.34, maxZ: fz + 0.34, active: true });
    };

    const addBarredCellFront = (
      id: string,
      x1: number,
      z: number,
      label: string,
      isSolitary = false
    ) => {
      const x2 = x1 + 4.5;
      addWall(x1, z, x1 + 0.9, z, 3.6, matPrisonWall);
      addWall(x2 - 0.9, z, x2, z, 3.6, matPrisonWall);
      addDoorLintel(x1 + 0.9, z, x2 - 0.9, z, 2.55, 3.6, matPrisonWall);

      // Horizontal steel track headers across full 2.7m bay
      const topTrack = new THREE.Mesh(track(new THREE.BoxGeometry(2.74, 0.09, 0.14)), matDarkMetal);
      topTrack.position.set(x1 + 2.25, 2.52, z);
      const botTrack = new THREE.Mesh(track(new THREE.BoxGeometry(2.74, 0.04, 0.14)), matDarkMetal);
      botTrack.position.set(x1 + 2.25, 0.02, z);
      root.add(topTrack, botTrack);

      // Fixed Left Barred Grille (x1 + 0.9 .. x1 + 2.25)
      const midRail = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.05)), matDarkMetal);
      midRail.position.set(x1 + 1.575, 1.25, z);
      root.add(midRail);
      for (let b = 0; b <= 6; b++) {
        const bx = x1 + 0.95 + b * 0.21;
        const bar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.022, 0.022, 2.48, 8)),
          isSolitary ? matMetal : matDarkMetal
        );
        bar.position.set(bx, 1.26, z);
        root.add(bar);
      }
      colliders.push({
        minX: x1 + 0.88,
        maxX: x1 + 2.26,
        minZ: z - 0.11,
        maxZ: z + 0.11,
        active: true,
      });

      // Interactive Sliding Right Bar Gate (slides -X behind fixed bars)
      const gateZ = z > 0 ? z + 0.065 : z - 0.065;
      const gateGroup = new THREE.Group();
      gateGroup.position.set(x1 + 2.925, 0, gateZ);

      const gTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gTop.position.y = 2.44;
      const gBot = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gBot.position.y = 0.07;
      const gMid = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.06, 0.045)), matDarkMetal);
      gMid.position.y = 1.22;
      const gLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 2.42, 0.05)), matDarkMetal);
      gLeft.position.set(-0.655, 1.25, 0);
      const gRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 2.42, 0.05)), matDarkMetal);
      gRight.position.set(0.655, 1.25, 0);
      const lockPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.24, 0.068)), matBrass);
      lockPlate.position.set(0.56, 1.12, 0);
      gateGroup.add(gTop, gBot, gMid, gLeft, gRight, lockPlate);

      for (let b = 1; b <= 5; b++) {
        const bx = -0.655 + b * 0.218;
        const bar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.02, 0.02, 2.38, 8)),
          isSolitary ? matMetal : matDarkMetal
        );
        bar.position.set(bx, 1.25, 0);
        gateGroup.add(bar);
      }
      root.add(gateGroup);

      const gateCollider: AabbCollider = {
        minX: x1 + 2.24,
        maxX: x2 - 0.88,
        minZ: z - 0.11,
        maxZ: z + 0.11,
        id,
        active: true,
      };
      colliders.push(gateCollider);

      const gateInteractable = registerInteractable(
        id,
        'cell_gate',
        `${label} Bar Gate`,
        gateGroup,
        new THREE.Vector3(x1 + 2.925, 1.26, z),
        [1.36, 2.42, 0.62],
        'Slide Cell Gate Open',
        id
      );

      slidingDoors.push({
        id,
        axis: 'x',
        leftLeaf: gateGroup,
        leftClosedCoord: x1 + 2.925,
        slideDist: 1.28,
        currentSlide: 0,
        targetSlide: 0,
        isOpen: false,
        collider: gateCollider,
        interactable: gateInteractable,
      });
    };

    const addBarredSlitWindow = (wx: number, wz: number, rotY: number) => {
      addExteriorWindow(wx, 2.25, wz, rotY, 1.45, 0.78);
      for (const bx of [-0.45, -0.15, 0.15, 0.45]) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6)), matDarkMetal);
        bar.position.set(wx + bx, 2.25, wz + (rotY === 0 ? 0.12 : -0.12));
        root.add(bar);
      }
    };

    // North Cells: Cell 5 (Solitary) .. Cell 8
    const northCellList = [
      { id: 'cell_5', name: 'SOLITARY CELL 5', x1: -14.0, solitary: true },
      { id: 'cell_6', name: 'CELL 6', x1: -9.5, solitary: false },
      { id: 'cell_7', name: 'CELL 7', x1: -5.0, solitary: false },
      { id: 'cell_8', name: 'CELL 8', x1: -0.5, solitary: false },
    ];
    for (let idx = 0; idx < northCellList.length; idx++) {
      const c = northCellList[idx];
      const cx = c.x1 + 2.25;
      addBarredCellFront(`gate_${c.id}`, c.x1, -3.2, c.name, c.solitary);
      addRoomPlaque(cx, 2.92, -3.08, 0, c.name, c.solitary ? 'ISOLATION' : undefined);
      addBarredSlitWindow(cx, -8.36, 0);

      if (c.solitary) {
        // Solitary Cell 5: Central bolted restraint table/chair with iron wrist & ankle cuffs
        const plate = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.03, 2.3)), matDarkMetal);
        plate.position.set(cx, 0.015, -5.8);
        const grate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.02, 0.42)), matMetal);
        grate.position.set(cx, 0.03, -4.9);
        const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 1.2)), matDarkMetal);
        ped.position.set(cx, 0.3, -5.95);
        const slab = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.09, 2.02)), matMetal);
        slab.position.set(cx, 0.62, -5.95);
        const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.14, 0.28)), matDarkMetal);
        headrest.position.set(cx, 0.72, -6.78);
        root.add(plate, grate, ped, slab, headrest);

        for (const [rx, rz] of [
          [-0.36, -6.22],
          [0.36, -6.22],
          [-0.26, -5.18],
          [0.26, -5.18],
        ]) {
          const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.018, 8, 12)), matBrass);
          cuff.rotation.x = Math.PI / 2;
          cuff.position.set(cx + rx, 0.7, rz);
          root.add(cuff);
        }
        colliders.push({
          minX: cx - 0.5,
          maxX: cx + 0.5,
          minZ: -7.02,
          maxZ: -4.88,
          active: true,
        });
        addCellComboFixture(c.x1 + 3.85, -7.8, 0);
        addStainDecal(cx, 0.032, -5.9, 1.85, 1.65, 0.3, 'blood');
      } else {
        const bunk = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.45, 2.0)), matConcrete);
        bunk.position.set(c.x1 + 0.62, 0.225, -6.85);
        const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 1.9)), matTapeLabel);
        pad.position.set(c.x1 + 0.62, 0.49, -6.85);
        const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.07, 0.3)), matPaper);
        pillow.position.set(c.x1 + 0.62, 0.56, -7.62);
        root.add(bunk, pad, pillow);
        colliders.push({
          minX: c.x1 + 0.14,
          maxX: c.x1 + 1.1,
          minZ: -7.88,
          maxZ: -5.82,
          active: true,
        });
        addCellComboFixture(c.x1 + 3.85, -7.8, 0);
        addDebrisScatter(cx + 0.3, -5.6, 1.0, 3);
        if (idx === 2) {
          addStainDecal(cx + 0.2, 0.012, -5.8, 1.25, 0.95, -0.3, 'rust');
        }
      }
    }

    // South Cells: Cell 4 .. Cell 1
    const southCellList = [
      { id: 'cell_4', name: 'CELL 4', x1: -14.0 },
      { id: 'cell_3', name: 'CELL 3', x1: -9.5 },
      { id: 'cell_2', name: 'CELL 2', x1: -5.0 },
      { id: 'cell_1', name: 'CELL 1', x1: -0.5 },
    ];
    for (let idx = 0; idx < southCellList.length; idx++) {
      const c = southCellList[idx];
      const cx = c.x1 + 2.25;
      addBarredCellFront(`gate_${c.id}`, c.x1, 3.2, c.name, false);
      addRoomPlaque(cx, 2.92, 3.08, Math.PI, c.name);
      addBarredSlitWindow(cx, 8.36, Math.PI);

      const bunk = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.45, 2.0)), matConcrete);
      bunk.position.set(c.x1 + 0.62, 0.225, 6.85);
      const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.08, 1.9)), matTapeLabel);
      pad.position.set(c.x1 + 0.62, 0.49, 6.85);
      const pillow = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.07, 0.3)), matPaper);
      pillow.position.set(c.x1 + 0.62, 0.56, 7.62);
      root.add(bunk, pad, pillow);
      colliders.push({
        minX: c.x1 + 0.14,
        maxX: c.x1 + 1.1,
        minZ: 5.82,
        maxZ: 7.88,
        active: true,
      });
      addCellComboFixture(c.x1 + 3.85, 7.8, Math.PI);
      addDebrisScatter(cx + 0.3, 5.6, 1.0, 3);
      if (idx === 1 || idx === 2) {
        addStainDecal(cx + 0.2, 0.012, 5.8, 1.2, 1.0, 0.25, idx === 1 ? 'blood' : 'rust');
      }
    }

    // Grand Central Cell Hall Conduit, Grates & Debris
    addCeilingConduit(-13.2, 0, 13.2, 0, 3.44);
    addDebrisScatter(-4.5, 0.2, 4.8, 10);
    addStainDecal(-9.2, 0.012, -1.6, 1.9, 1.3, 0.4, 'blood');

    // Glass-Fronted Cell Guards Control Booth (x: -20.5..-14.0, z: -6.2..+6.2)
    addWall(-20.5, -6.2, -20.5, 6.2, 3.6, matPrisonWall);
    addWall(-20.5, -6.2, -14.0, -6.2, 3.6, matPrisonWall);
    addWall(-20.5, 6.2, -14.0, 6.2, 3.6, matPrisonWall);
    addWall(-14.0, -6.2, -14.0, -3.2, 3.6, matPrisonWall);
    addWall(-14.0, 3.2, -14.0, 6.2, 3.6, matPrisonWall);

    // Steel Control Booth Entry Door (z = +2.3) & Armored Glass Observation Bay (z: -3.2..+1.65)
    addWall(-14.0, 2.95, -14.0, 3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_guards_door', 'z', -14.0, 2.3, 1.3, matMetal, 'Cell Guards Control Booth', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addRoomPlaque(-13.88, 2.86, 2.3, Math.PI / 2, 'GUARD BOOTH');

    addWall(-14.0, -3.2, -14.0, 1.65, 1.05, matPrisonWall, true);
    addDoorLintel(-14.0, -3.2, -14.0, 1.65, 2.52, 3.6, matPrisonWall);
    const boothGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.44, 4.78)), matServiceGlass);
    boothGlass.position.set(-14.0, 1.78, -0.775);
    root.add(boothGlass);
    for (const mz of [-3.15, -1.55, 0.05, 1.6]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.48, 0.065)), matDarkMetal);
      mullion.position.set(-14.0, 1.78, mz);
      root.add(mullion);
    }

    addExteriorWindow(-20.46, 1.85, -2.6, Math.PI / 2, 2.0, 1.4);
    addExteriorWindow(-20.46, 1.85, 2.6, Math.PI / 2, 2.0, 1.4);

    // Guards Control Desk + 3-Screen CRT Surveillance Monitor Bank facing East/Interior
    addDesk(-15.5, -0.65, Math.PI / 2, true);
    addDesk(-15.5, -2.5, Math.PI / 2, true);
    addChair(-16.45, -1.1, Math.PI / 2);
    addRotaryPhone(-15.5, 0.83, -2.95, Math.PI / 2);

    const crtSpecs: Array<{ z: number; cam: string; sub: string; variant: 'hall' | 'solitary' | 'static' }> = [
      { z: -2.05, cam: 'CAM-01 // HALL', sub: 'CELLS 1-8 CORRIDOR', variant: 'hall' },
      { z: -1.42, cam: 'CAM-02 // CELL 5', sub: 'SOLITARY MOTION', variant: 'solitary' },
      { z: -0.79, cam: 'CAM-03 // ENTRY', sub: 'NO SIGNAL 02:14', variant: 'static' },
    ];
    for (const crt of crtSpecs) {
      const casing = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.42, 0.48)), matDarkMetal);
      casing.position.set(-15.32, 1.03, crt.z);
      const bezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.36, 0.42)), matTrim);
      bezel.position.set(-15.54, 1.03, crt.z);
      const screen = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.36, 0.28)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createCrtMonitorTexture(crt.cam, crt.sub, crt.variant)),
            emissive: crt.variant === 'solitary' ? 0x450a0a : 0x062e1a,
            emissiveIntensity: 0.45,
            roughness: 0.28,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      screen.rotation.y = -Math.PI / 2;
      screen.position.set(-15.565, 1.03, crt.z);
      root.add(casing, bezel, screen);
    }

    addFilingCabinet(-19.8, -4.6, Math.PI / 2);
    addMedicalCabinet(-19.8, 4.4, Math.PI / 2);
    addWallCorkboard(-20.36, 1.85, 0, Math.PI / 2, 1.25, 0.85);
    addOverturnedChair(-17.8, 4.1, 0.55);
    addDebrisScatter(-17.8, 0.6, 2.4, 7);

    // Required Progression Loot inside Cell Guards Control Booth
    addNoteProp('note_guards', 'Cell Guards Roster (LOG-06)', -15.4, 0.83, -0.1, -Math.PI / 2);
    addKeyItemProp(
      'item_heavy_torch',
      'Heavy Inspection Torch [Q]',
      'High-output inspection beam — toggle with [Q]',
      -15.45,
      0.83,
      -2.55,
      'torch'
    );
    addBatteryProp('bat_guards', -19.8, 1.49, -4.6);

    // Prisoner Block Lighting + Solitary Cell 5 Red Warning Strobe Beacon
    const swPrisonOn = addWallLightSwitch(
      'sw_prison_lights',
      'circuit_prison',
      13.88,
      1.35,
      -1.45,
      -Math.PI / 2,
      'Prisoner Block Lighting',
      undefined,
      isSetActive('circuit_prison'),
      true
    );
    addAmberBulkhead(13.86, 2.9, 0, -Math.PI / 2, 0.56, 7.2, {
      emergency: true,
      roomBounds: [{ minX: -14.0, maxX: 14.0, minZ: -8.4, maxZ: 8.4 }],
    });
    addAmberBulkhead(-14.12, 2.9, 0, -Math.PI / 2, 0.48, 6.8, {
      emergency: false,
      roomBounds: [{ minX: -20.5, maxX: -14.0, minZ: -6.2, maxZ: 6.2 }],
    });
    for (const lx of [7.5, -2.0, -9.5]) {
      addFlickerLight(lx, 3.35, 0, 1.75, 10.5, 1.6, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        decay: 1.92,
        unstableFlicker: false,
        roomBounds: [{ minX: -14.0, maxX: 14.0, minZ: -8.4, maxZ: 8.4 }],
      });
    }
    // Individual Caged Cell Overhead Fixtures (Cells 6–8 North & Cells 1–4 South)
    for (const c of northCellList) {
      if (c.solitary) continue;
      addFlickerLight(c.x1 + 2.25, 3.35, -5.8, 1.55, 9.4, 1.6, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        color: 0xf4efe2,
        decay: 1.94,
        unstableFlicker: false,
        roomBounds: [{ minX: c.x1, maxX: c.x1 + 4.5, minZ: -8.4, maxZ: -3.2 }],
      });
    }
    for (const c of southCellList) {
      addFlickerLight(c.x1 + 2.25, 3.35, 5.8, 1.55, 9.4, 1.6, true, {
        circuitId: 'circuit_prison',
        initialOn: swPrisonOn,
        color: 0xf4efe2,
        decay: 1.94,
        unstableFlicker: false,
        roomBounds: [{ minX: c.x1, maxX: c.x1 + 4.5, minZ: 3.2, maxZ: 8.4 }],
      });
    }
    addFlickerLight(-17.3, 3.35, -0.4, 1.7, 10.2, 1.6, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      decay: 1.92,
      unstableFlicker: false,
      roomBounds: [{ minX: -20.5, maxX: -14.0, minZ: -6.2, maxZ: 6.2 }],
    });
    addFlickerLight(9.2, 3.35, 6.7, 1.6, 9.8, 1.5, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      decay: 1.92,
      unstableFlicker: false,
      roomBounds: [{ minX: 4.6, maxX: 14.0, minZ: 3.2, maxZ: 10.2 }],
    });

    // Solitary Cell 5 Caged Red Warning Strobe Beacon (isolated crimson contrast + dim emergency glow)
    const strobeCage = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10)), matDarkMetal);
    strobeCage.position.set(-11.75, 3.45, -4.1);
    root.add(strobeCage);
    addFlickerLight(-11.75, 3.22, -4.1, 2.2, 9.5, 3.6, true, {
      circuitId: 'circuit_prison',
      initialOn: swPrisonOn,
      color: 0xdc2626,
      decay: 1.9,
      emergencyIntensity: 0.42,
      strobePulse: true,
      unstableFlicker: false,
      roomBounds: [{ minX: -14.0, maxX: -9.5, minZ: -8.4, maxZ: -3.2 }],
    });
  } else if (zoneId === 'autopsy') {
    // ==========================================================================
    // STANDALONE INTERIOR: AUTOPSY & PREPARE ROOM (16m x 16m) + ROOM Z OFFICE (6m x 16m)
    // ==========================================================================
    spawnPos = new THREE.Vector3(-9.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-11.0, 5.0, -8.0, 8.0, matTileFloor, true, 3.6, 0, matCeilingForensic);
    addFloorCeiling(5.0, 11.0, -8.0, 8.0, matLinoleum, true, 3.6, 0, matCeilingAcoustic);
    surfaceZones.push({ minX: -11.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0, surface: 'tile' });

    // Outer Perimeter
    addWall(-11.0, -8.0, 11.0, -8.0, 3.6, matTileWall);
    addWall(-11.0, 8.0, 11.0, 8.0, 3.6, matTileWall);
    addWall(11.0, -8.0, 11.0, 8.0, 3.6, matSageWall);

    // West wall (x = -11.0) with return portal to Floor 1X Service Spine
    addWall(-11.0, -8.0, -11.0, -0.95, 3.6, matTileWall);
    addWall(-11.0, 0.95, -11.0, 8.0, 3.6, matTileWall);
    addDoorLintel(-11.0, -0.95, -11.0, 0.95, 2.68, 3.6, matTileWall);
    addDoorPortal(
      'door_autopsy_exit',
      -11.0,
      0,
      Math.PI / 2,
      'Return to Forensic Wing',
      'Step back into Standalone Forensic Service Spine',
      'forensic_wing',
      matStainless,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -11.16, maxX: -10.84, minZ: -0.98, maxZ: 0.98, active: true });
    addRoomPlaque(-10.88, 2.94, 0, Math.PI / 2, 'FORENSIC SPINE');

    // Divider between Autopsy Hall and Room Z Observation Office (x = +5.0)
    addWall(5.0, -8.0, 5.0, -5.0, 3.6, matSageWall);
    addSwingingDoor('swing_room_z', 'z', 5.0, -4.2, 1.6, matWood, 'Room Z Observation Office', {
      hasViewport: true,
    });
    addRoomPlaque(4.88, 2.75, -4.2, -Math.PI / 2, 'ROOM Z', 'OBSERVATION');
    addWall(5.0, -3.4, 5.0, -1.6, 3.6, matSageWall);
    addWall(5.0, -1.6, 5.0, 4.6, 1.05, matSageWall, true);
    addDoorLintel(5.0, -1.6, 5.0, 4.6, 2.45, 3.6, matSageWall);
    addWall(5.0, 4.6, 5.0, 8.0, 3.6, matSageWall);

    const obsGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.36, 6.14)), matServiceGlass);
    obsGlass.position.set(5.0, 1.75, 1.5);
    root.add(obsGlass);
    addBabyReflectionShadow(4.95, 1.58, 1.45, -Math.PI / 2);
    for (const mz of [-1.55, 0.5, 2.55, 4.55]) {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.4, 0.06)), matDarkMetal);
      mullion.position.set(5.0, 1.75, mz);
      root.add(mullion);
    }

    // Main Autopsy Prep Hall Tables, Drains, Fluid Buckets, Instrument Trays & Specimen Racks
    addStainlessTable(-5.2, -2.8, 0);
    addStainlessTable(-0.4, 2.2, Math.PI / 2);
    addMayoInstrumentTray(-4.1, -2.9, 0.35);
    addMayoInstrumentTray(-0.6, 3.25, -0.4);
    addSpecimenShelf(-8.5, -7.45, 0);
    addSpecimenShelf(-3.2, -7.45, 0);
    addSpecimenShelf(2.2, -7.45, 0);
    addMedicalCabinet(-10.4, -4.8, Math.PI / 2);
    addMedicalCabinet(-10.4, 4.8, Math.PI / 2);
    addTippedGurney(-6.4, 4.8, 0.38);
    addOverturnedChair(-1.4, -4.6, 0.85);

    // Floor Drains & Fluid Buckets
    for (const [dx, dz] of [
      [-5.2, -2.8],
      [-0.4, 2.2],
    ]) {
      const grate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.015, 0.42)), matDarkMetal);
      grate.position.set(dx, 0.01, dz + 0.55);
      const bucket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 12)), matStainless);
      bucket.position.set(dx + 0.65, 0.17, dz + 0.72);
      root.add(grate, bucket);
    }

    // Triple Stainless Scrub Sink Bank along South Wall
    const scrubBank = new THREE.Group();
    scrubBank.position.set(-4.5, 0, 7.45);
    const scrubBasin = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.28, 0.64)), matStainless);
    scrubBasin.position.y = 0.86;
    const scrubBack = new THREE.Mesh(track(new THREE.BoxGeometry(3.1, 0.48, 0.08)), matStainless);
    scrubBack.position.set(0, 1.2, 0.28);
    scrubBank.add(scrubBasin, scrubBack);
    for (const fx of [-1.0, 0, 1.0]) {
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8)), matStainless);
      faucet.position.set(fx, 1.12, 0.14);
      scrubBank.add(faucet);
    }
    root.add(scrubBank);
    colliders.push({ minX: -6.1, maxX: -2.9, minZ: 7.05, maxZ: 7.85, active: true });

    // Dimmed Wall X-ray Lightboxes (unlit in blackness)
    for (const lx of [1.2, 3.2]) {
      const xrayBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.9, 0.08)), matStainless);
      xrayBox.position.set(lx, 1.85, 7.88);
      const xrayFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.36, 0.78)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createXrayLightboxTexture()),
            roughness: 0.45,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      xrayFace.rotation.y = Math.PI;
      xrayFace.position.set(lx, 1.85, 7.83);
      root.add(xrayBox, xrayFace);
    }

    const autopsyBoard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.8, 1.05)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createChalkboardTexture()),
          roughness: 0.86,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    autopsyBoard.rotation.y = Math.PI / 2;
    autopsyBoard.position.set(-10.87, 1.9, -2.95);
    root.add(autopsyBoard);

    addStainDecal(-5.2, 0.012, -2.8, 2.2, 1.8, 0.3, 'blood');
    addStainDecal(-0.4, 0.012, 2.2, 2.0, 1.5, -0.5, 'blood');
    addDebrisScatter(-3.0, 0.4, 4.5, 11);

    // Room Z Observation Office Props (x: +5..+11)
    addDesk(8.2, 2.2, -Math.PI / 2, true);
    addChair(9.05, 2.2, -Math.PI / 2);
    addTypewriter(8.15, 0.83, 1.72, -Math.PI / 2);
    addRotaryPhone(8.25, 0.83, 2.68, -1.2);
    addFloorToCeilingShelves(10.4, 5.5, 3.6, Math.PI / 2, 2.9);
    addFilingCabinet(10.2, -5.8, -Math.PI / 2);
    addWallCorkboard(10.88, 1.85, 1.8, -Math.PI / 2);
    addDebrisScatter(8.0, -1.0, 2.4, 6);

    addNoteProp('note_autopsy', 'Pathology Log (LOG-08)', 8.05, 0.83, 2.15, -Math.PI / 2);
    addNoteProp('note_alvaro_exorcism_1', 'Father Alvaro’s Exorcism Notes — Part I', 8.15, 0.83, 1.88, -Math.PI / 2);
    addKeyItemProp(
      'item_mortuary_key',
      'Mortuary 01 Key',
      'Unlocks Mortuary 01 (North-East Spine)',
      8.35,
      0.83,
      2.4,
      'brass_key'
    );
    addKeyItemProp(
      'item_surgical_records',
      'Elizabeth’s Surgical Records (1978)',
      'Evidence of Unauthorized Craniotomy & Blackout Cover-Up',
      -0.4,
      0.89,
      2.2,
      'records'
    );
    addMarbasAnchor('marbas_autopsy', -0.9, 2.9, -Math.PI * 0.45, false);
    addBatteryProp('bat_autopsy', 10.2, 1.49, -5.8);

    const swAutopsyOn = addWallLightSwitch(
      'sw_autopsy_lights',
      'circuit_autopsy',
      -10.88,
      1.35,
      -1.45,
      Math.PI / 2,
      'Autopsy & Room Z Lighting',
      'service_breaker',
      isSetActive('circuit_autopsy'),
      true
    );
    addAmberBulkhead(-10.86, 2.9, 0, Math.PI / 2, 0.54, 7.0, {
      emergency: true,
      roomBounds: [{ minX: -11.0, maxX: 5.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-5.2, 2.15, -2.8, 2.1, 9.8, 1.6, true, {
      circuitId: 'circuit_autopsy',
      initialOn: false,
      permanentlyDead: true,
      circularSurgicalHood: true,
      hangingCordLen: 1.32,
      roomBounds: [{ minX: -11.0, maxX: 5.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-0.4, 2.25, 2.2, 2.35, 10.0, 2.2, true, {
      circuitId: 'circuit_autopsy',
      initialOn: swAutopsyOn,
      color: 0xdff5ea,
      decay: 2.05,
      unstableFlicker: true,
      circularSurgicalHood: true,
      hangingCordLen: 1.25,
      roomBounds: [{ minX: -11.0, maxX: 5.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, 2.0, 1.65, 9.8, 1.8, true, {
      circuitId: 'circuit_autopsy',
      initialOn: swAutopsyOn,
      decay: 1.92,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 5.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, -4.5, 1.6, 9.6, 1.8, true, {
      circuitId: 'circuit_autopsy',
      initialOn: false,
      permanentlyDead: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 5.0, maxX: 11.0, minZ: -8.0, maxZ: 8.0 }],
    });
  } else if (zoneId === 'basement') {
    // ==========================================================================
    // STANDALONE INTERIOR: HOSPITAL SUB-LEVEL BASEMENT
    // (Stairwell Landing, Main Pipe Spine, Boiler & Incinerator Plant,
    //  Sump & Pipe Tunnels, Central Laundry & Linen Chute, Storage & Shop)
    // ==========================================================================
    // Spawn at Top Landing (y = 3.6 + 1.65 = 5.25) looking West down the 1-floor staircase
    spawnPos = new THREE.Vector3(23.1, 5.25, 0);
    spawnYaw = Math.PI / 2;

    surfaceZones.push({ minX: 2.0, maxX: 14.0, minZ: 3.2, maxZ: 12.0, surface: 'tile' });
    surfaceZones.push({ minX: -16.0, maxX: 24.5, minZ: -12.5, maxZ: 12.0, surface: 'concrete' });

    // Floors & Ceilings
    addFloorCeiling(-2.0, 15.6, -3.2, 3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Main Pipe Spine
    addFloorCeiling(15.6, 18.0, -1.25, 1.25, matPrisonFloor, false, 3.6, 0); // Stairwell Foot (side aisles handled below)
    addFloorCeiling(15.6, 18.0, -3.2, -1.25, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // North Side Aisle Ceiling
    addFloorCeiling(15.6, 18.0, 1.25, 3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // South Side Aisle Ceiling
    addFloorCeiling(-16.0, -2.0, -12.5, 7.5, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Boiler Plant & Incinerator
    addFloorCeiling(-2.0, 10.0, -12.5, -3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Pipe & Sump Tunnels
    addFloorCeiling(2.0, 14.0, 3.2, 12.0, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Central Laundry & Linen Chute
    addFloorCeiling(10.0, 18.0, -12.5, -3.2, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Maintenance & Archive Vault

    // 1. Centered 1-Floor Concrete Stairwell & Elevated Exit Landing (x: 15.6..24.4, z: -1.25..+1.25, y: 0..3.6)
    addWall(18.0, -3.2, 18.0, -1.25, 3.6, matPrisonWall);
    addWall(18.0, 1.25, 18.0, 3.2, 3.6, matPrisonWall);
    addWall(18.0, -1.25, 24.4, -1.25, 7.2, matPrisonWall);
    addWall(18.0, 1.25, 24.4, 1.25, 7.2, matPrisonWall);
    addFloorCeiling(22.0, 24.4, -1.25, 1.25, matPrisonFloor, true, 7.2, 3.6, matCeilingConcrete);
    const landingBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 3.58, 2.48)), matPrisonWall);
    landingBase.position.set(23.2, 1.79, 0);
    root.add(landingBase);

    // 18 Solid Concrete Steps Rising Eastward Directly In Front of Elevated Door (x: 15.6..22.0, y: 0..3.6)
    const bStairSteps = 18;
    const bStairRun = 6.4;
    const bTreadD = bStairRun / bStairSteps;
    const bStepRise = 3.6 / bStairSteps;
    for (let st = 0; st < bStairSteps; st++) {
      const stepTopY = (st + 1) * bStepRise;
      const treadX = 15.6 + (st + 0.5) * bTreadD;
      const step = new THREE.Mesh(track(new THREE.BoxGeometry(bTreadD + 0.02, stepTopY, 2.38)), matPrisonFloor);
      step.position.set(treadX, stepTopY / 2, 0);
      const nosing = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.024, 2.38)), matHazardYellow);
      nosing.position.set(treadX - bTreadD / 2 + 0.025, stepTopY + 0.008, 0);
      root.add(step, nosing);
    }

    // Sloped Stairwell Shaft Ceiling (3.6m headroom above stairs) & Cheek Sideliner Curbs
    const bSlopeLen = Math.hypot(bStairRun, 3.6);
    const bSlopeAngle = Math.atan2(3.6, bStairRun);
    const bSlopeCeiling = new THREE.Mesh(
      track(new THREE.BoxGeometry(bSlopeLen + 0.25, 0.24, 2.68)),
      matCeilingConcrete
    );
    bSlopeCeiling.rotation.z = bSlopeAngle;
    bSlopeCeiling.position.set(18.8, 5.52, 0);
    root.add(bSlopeCeiling);

    for (const cz of [-1.25, 1.25]) {
      const cheekWall = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 3.6, 0.16)), matPrisonWall);
      cheekWall.position.set(16.8, 5.4, cz);
      root.add(cheekWall);
      const curb = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.25, 0.14)), matPrisonWall);
      curb.position.set(16.8, 1.125, cz);
      root.add(curb);
      colliders.push({ minX: 15.58, maxX: 18.02, minZ: cz - 0.1, maxZ: cz + 0.1, active: true });
    }

    // Tubular Steel Handrails Flanking the 1-Floor Staircase
    for (const rz of [-1.12, 1.12]) {
      const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, bSlopeLen, 8)), matDarkMetal);
      rail.rotation.z = bSlopeAngle - Math.PI / 2;
      rail.position.set(18.8, 2.75, rz);
      root.add(rail);
      for (let rp = 0; rp <= 5; rp++) {
        const rx = 15.9 + rp * 1.15;
        const ry = ((rx - 15.6) / bStairRun) * 3.6;
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8)), matDarkMetal);
        post.position.set(rx, ry + 0.47, rz);
        root.add(post);
      }
    }

    // Elevated Exit Wall & Return Portal at Top Landing (x = 24.4, z = 0, baseY = 3.6)
    addWall(24.4, -1.25, 24.4, 1.25, 3.6, matPrisonWall, false, undefined, 0);
    addWall(24.4, -1.25, 24.4, -0.64, 3.6, matPrisonWall, true, undefined, 3.6);
    addWall(24.4, 0.64, 24.4, 1.25, 3.6, matPrisonWall, true, undefined, 3.6);
    addDoorLintel(24.4, -0.64, 24.4, 0.64, 3.6 + 2.68, 7.2, matPrisonWall);
    addDoorPortal(
      'door_basement_exit',
      24.4,
      0,
      -Math.PI / 2,
      'Return to Utility Plant (1F)',
      'Return to Floor 1F Power & Utility Plant',
      'first_floor',
      matMetal,
      false,
      3.6,
      { singleWidth: 1.24, kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: 24.26, maxX: 24.54, minZ: -1.25, maxZ: 1.25, active: true });
    addRoomPlaque(24.28, 3.6 + 2.94, 0, -Math.PI / 2, 'FLOOR 1F', 'UTILITY');

    // 2. Main Pipe Spine Perimeter Walls & Multi-Color Overhead Utility Pipe Runs
    addWall(-2.0, -3.2, 2.9, -3.2, 3.6, matPrisonWall);
    addOpenDoorway('x', 4.0, -3.2, 2.2, matPrisonWall);
    addWall(5.1, -3.2, 11.85, -3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_basement_storage', 'x', 12.5, -3.2, 1.3, matMetal, 'Maintenance & Archive Vault', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addWall(13.15, -3.2, 18.0, -3.2, 3.6, matPrisonWall);
    addRoomPlaque(4.0, 2.86, -3.08, 0, 'PIPE TUNNELS');
    addRoomPlaque(12.5, 2.86, -3.08, 0, 'MAINTENANCE');

    addWall(-2.0, 3.2, 7.05, 3.2, 3.6, matPrisonWall);
    addSwingingDoor('swing_basement_laundry', 'x', 8.0, 3.2, 1.9, matStainless, 'Central Hospital Laundry', {
      doubleLeaf: true,
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addWall(8.95, 3.2, 18.0, 3.2, 3.6, matPrisonWall);
    addRoomPlaque(8.0, 2.86, 3.08, Math.PI, 'LAUNDRY');

    const addPipeRun = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      y: number,
      radius: number,
      mat: THREE.Material
    ) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) return;
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
      pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      pipe.rotation.x = Math.PI / 2;
      pipe.rotation.z = -Math.atan2(dx, dz);
      root.add(pipe);
    };

    // Main Spine Overhead Steam (Lagged White), Chilled Water (Blue) & Condensate/Copper Mains
    addPipeRun(-14.0, -2.55, 17.6, -2.55, 3.16, 0.11, matPaper);
    addPipeRun(-14.0, -2.15, 17.6, -2.15, 3.22, 0.075, matPipeBlue);
    addPipeRun(-14.0, -1.85, 17.6, -1.85, 3.24, 0.055, matPipeCopper);
    addPipeRun(-14.0, 2.45, 13.2, 2.45, 3.18, 0.09, matPipeRed);
    for (let px = -1.0; px <= 16.0; px += 4.2) {
      const hanger = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 1.1)), matDarkMetal);
      hanger.position.set(px, 3.38, -2.2);
      root.add(hanger);
    }
    // Wall Valve Manifold inside Main Pipe Spine
    for (let vx = 0.4; vx <= 2.0; vx += 0.8) {
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8)), matPipeRed);
      riser.position.set(vx, 1.6, -3.02);
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.024, 8, 14)), matHazardYellow);
      wheel.position.set(vx, 1.45, -2.92);
      root.add(riser, wheel);
    }
    addStainDecal(6.2, 0.012, -0.4, 2.2, 1.4, 0.25, 'rust');
    addDebrisScatter(10.5, 0.4, 2.8, 7);

    // 3. Central Boiler & Chiller Plant + Clinical Waste Incinerator (x: -16.0..-2.0, z: -12.5..+7.5)
    addDoorLintel(-2.0, -3.2, -2.0, 3.2, 2.85, 3.6, matPrisonWall);
    for (const pz of [-3.08, 3.08]) {
      const pilaster = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 3.6, 0.28)), matDarkMetal);
      pilaster.position.set(-2.0, 1.8, pz);
      root.add(pilaster);
    }
    addRoomPlaque(-1.88, 3.05, 0, -Math.PI / 2, 'BOILER PLANT');

    addWall(-16.0, -12.5, -16.0, 7.5, 3.6, matPrisonWall);
    addWall(-16.0, 7.5, -2.0, 7.5, 3.6, matPrisonWall);
    addWall(-16.0, -12.5, -2.0, -12.5, 3.6, matPrisonWall);
    addWall(-2.0, 3.2, -2.0, 7.5, 3.6, matPrisonWall);
    addWall(-2.0, -12.5, -2.0, -8.9, 3.6, matPrisonWall);
    addOpenDoorway('z', -2.0, -7.8, 2.2, matPrisonWall);
    addWall(-2.0, -6.7, -2.0, -3.2, 3.6, matPrisonWall);

    // Incinerator Alcove Partition (x: -16.0..-9.5, z: -12.5..-8.0)
    addWall(-16.0, -8.0, -13.6, -8.0, 3.6, matPrisonWall);
    addOpenDoorway('x', -12.4, -8.0, 2.4, matPrisonWall);
    addWall(-11.2, -8.0, -9.5, -8.0, 3.6, matPrisonWall);
    addWall(-9.5, -12.5, -9.5, -8.0, 3.6, matPrisonWall);
    addRoomPlaque(-12.4, 2.86, -7.88, 0, 'INCINERATOR');

    // Twin Heavy Steam Boilers at (-10.8, -2.2) & (-10.8, +2.4)
    for (const bz of [-2.2, 2.4]) {
      const cradleF = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.65, 1.55)), matDarkMetal);
      cradleF.position.set(-8.8, 0.325, bz);
      const cradleR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.65, 1.55)), matDarkMetal);
      cradleR.position.set(-12.6, 0.325, bz);
      const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 0.88, 4.4, 18)), matDarkMetal);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(-10.8, 1.38, bz);
      for (const bandX of [-12.2, -10.8, -9.4]) {
        const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.91, 0.91, 0.11, 18)), matMetal);
        band.rotation.z = Math.PI / 2;
        band.position.set(bandX, 1.38, bz);
        root.add(band);
      }
      const burner = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 12)), matMetal);
      burner.rotation.z = Math.PI / 2;
      burner.position.set(-8.35, 1.05, bz);
      const fireboxGlow = new THREE.Mesh(
        track(new THREE.CircleGeometry(0.14, 12)),
        track(
          new THREE.MeshStandardMaterial({
            color: 0xb45309,
            emissive: 0x993300,
            emissiveIntensity: 0.75,
            roughness: 0.4,
          })
        )
      );
      fireboxGlow.rotation.y = Math.PI / 2;
      fireboxGlow.position.set(-7.98, 1.08, bz);
      const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12)), matPaper);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-8.55, 2.02, bz + 0.34);
      const flue = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.26, 1.45, 12)), matDarkMetal);
      flue.position.set(-12.2, 2.88, bz);
      root.add(cradleF, cradleR, drum, burner, fireboxGlow, dial, flue);

      colliders.push({
        minX: -13.15,
        maxX: -8.0,
        minZ: bz - 0.95,
        maxZ: bz + 0.95,
        active: true,
      });
    }

    // 1978 Bricked-Up False Wall in Boiler Plant West Wall between Twin Boilers (x = -15.86, z = 0)
    const brickWallMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createBrickedWallTexture()),
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    const brickPatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.65, 2.45)), brickWallMat);
    brickPatch.position.set(-15.88, 1.325, 0);
    const mortarPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.14, 2.54)), matPrisonWall);
    mortarPlinth.position.set(-15.84, 0.07, 0);
    const mortarVoidCrack = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.48, 0.08)), matNightBackdrop);
    mortarVoidCrack.position.set(-15.79, 1.36, -0.18);
    root.add(brickPatch, mortarPlinth, mortarVoidCrack);
    colliders.push({ minX: -16.0, maxX: -15.68, minZ: -1.32, maxZ: 1.32, active: true });
    addStainDecal(-15.45, 0.012, 0.0, 1.2, 2.1, 0.12, 'blood');
    registerInteractable(
      'inspect_boiler_wall',
      'lore_inspect',
      'Inspect Bricked-Up False Wall (1978)',
      brickPatch,
      new THREE.Vector3(-15.55, 1.32, 0),
      [1.1, 2.4, 2.2],
      state.solvedPuzzles.has('elizabeth_wall_inspected')
        ? 'Freshly mortared brick sealing Elizabeth Franklin (Feb 1978)'
        : 'Examine crooked 1978 brickwork & seepage',
      'elizabeth_wall_inspected'
    );
    addMarbasAnchor('marbas_boiler_climax', -8.1, 0.15, -Math.PI / 2, false);
    addGhostTableau(
      'tableau_elizabeth',
      -15.1,
      0,
      0.0,
      Math.PI / 2,
      true,
      state.solvedPuzzles.has('marbas_exorcised') || Boolean(state.directorsPass)
    );

    // Condensate Surge Tank & Duplex Feedwater Pumps (x: -5.2, z: +5.4)
    const surgeTank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.62, 2.5, 14)), matMetal);
    surgeTank.rotation.z = Math.PI / 2;
    surgeTank.position.set(-5.2, 1.15, 5.5);
    const pumpSkid = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.14, 1.4)), matDarkMetal);
    pumpSkid.position.set(-5.2, 0.07, 5.5);
    root.add(surgeTank, pumpSkid);
    for (const px of [-5.8, -4.6]) {
      const pump = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 10)), matPipeBlue);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(px, 0.36, 4.95);
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8)), matPipeCopper);
      riser.position.set(px, 1.9, 5.5);
      root.add(pump, riser);
    }
    colliders.push({ minX: -6.6, maxX: -3.8, minZ: 4.65, maxZ: 6.35, active: true });

    // Clinical Waste Incinerator Furnace & Rolling Ash Cart (x: -12.8, z: -11.4)
    const furnaceBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 2.35, 1.85)), matBrickFurnace);
    furnaceBody.position.set(-12.8, 1.175, -11.45);
    const furnaceFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 1.25, 0.12)), matDarkMetal);
    furnaceFrame.position.set(-12.8, 0.98, -10.48);
    const emberSlit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.75, 0.14, 0.06)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x7f1d1d,
          emissive: 0x991b1b,
          emissiveIntensity: 0.9,
          roughness: 0.4,
        })
      )
    );
    emberSlit.position.set(-12.8, 0.55, -10.42);
    const furnaceChimney = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 1.3, 12)), matDarkMetal);
    furnaceChimney.position.set(-12.8, 2.95, -11.55);
    root.add(furnaceBody, furnaceFrame, emberSlit, furnaceChimney);
    colliders.push({ minX: -14.28, maxX: -11.32, minZ: -12.42, maxZ: -10.35, active: true });

    const ashCart = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.72, 0.65)), matMetal);
    ashCart.position.set(-10.35, 0.38, -10.65);
    root.add(ashCart);
    colliders.push({ minX: -10.88, maxX: -9.82, minZ: -11.02, maxZ: -10.28, active: true });
    addStainDecal(-12.8, 0.012, -9.6, 2.1, 1.5, 0.1, 'rust');

    // 4. Sub-Level Pipe & Sump Utility Tunnels (x: -2.0..10.0, z: -12.5..-3.2)
    addWall(-2.0, -12.5, 10.0, -12.5, 3.6, matPrisonWall);
    addWall(10.0, -12.5, 10.0, -9.0, 3.6, matPrisonWall);
    addOpenDoorway('z', 10.0, -8.0, 2.0, matPrisonWall);
    addWall(10.0, -7.0, 10.0, -3.2, 3.6, matPrisonWall);

    // Concrete Support Piers & Overhead Tunnel Pipe Banks
    for (const px of [1.2, 6.8]) {
      const pier = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 3.6, 0.55)), matPrisonWall);
      pier.position.set(px, 1.8, -6.2);
      root.add(pier);
      colliders.push({ minX: px - 0.3, maxX: px + 0.3, minZ: -6.5, maxZ: -5.9, active: true });
    }
    addPipeRun(-1.8, -7.2, 9.8, -7.2, 3.15, 0.095, matPaper);
    addPipeRun(-1.8, -6.7, 9.8, -6.7, 3.2, 0.075, matPipeBlue);
    addPipeRun(4.0, -12.0, 4.0, -3.4, 3.1, 0.08, matPipeRed);

    // Recessed Grated Sump Pit & Duplex Submersible Pumps (x: 5.8, z: -9.5)
    const sumpBorder = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.08, 2.1)), matHazardYellow);
    sumpBorder.position.set(5.8, 0.04, -9.5);
    const sumpBasin = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.09, 1.75)), matNightBackdrop);
    sumpBasin.position.set(5.8, 0.045, -9.5);
    root.add(sumpBorder, sumpBasin);
    for (let gBar = -3; gBar <= 3; gBar++) {
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.025, 0.04)), matDarkMetal);
      bar.position.set(5.8, 0.09, -9.5 + gBar * 0.24);
      root.add(bar);
    }
    for (const sx of [5.3, 6.3]) {
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8)), matPipeBlue);
      riser.position.set(sx, 1.7, -9.5);
      const valve = new THREE.Mesh(track(new THREE.TorusGeometry(0.12, 0.022, 6, 12)), matPipeRed);
      valve.position.set(sx, 1.25, -9.42);
      root.add(riser, valve);
    }
    const floatPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.72, 0.22)), matDarkMetal);
    floatPanel.position.set(5.8, 1.55, -12.35);
    root.add(floatPanel);
    colliders.push({ minX: 4.72, maxX: 6.88, minZ: -10.58, maxZ: -8.42, active: true });
    addStainDecal(3.2, 0.012, -7.8, 2.4, 1.8, 0.4, 'rust');

    // 5. Central Hospital Laundry & Linen Chute Bay (x: +2.0..14.0, z: +3.2..12.0)
    addWall(2.0, 3.2, 2.0, 12.0, 3.6, matPrisonWall);
    addWall(14.0, 3.2, 14.0, 12.0, 3.6, matPrisonWall);
    addWall(2.0, 12.0, 14.0, 12.0, 3.6, matPrisonWall);

    // 4 Commercial Stainless Drum Washers & Steam Extractors along South Wall (z = +11.1)
    for (let w = 0; w < 4; w++) {
      const wx = 3.4 + w * 2.0;
      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 1.62, 1.18)), matStainless);
      cab.position.set(wx, 0.81, 11.25);
      const doorRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.045, 8, 18)), matDarkMetal);
      doorRing.position.set(wx, 0.84, 10.65);
      const porthole = new THREE.Mesh(track(new THREE.CircleGeometry(0.28, 14)), matDoorGlass);
      porthole.rotation.y = Math.PI;
      porthole.position.set(wx, 0.84, 10.64);
      const ventPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.0, 8)), matMetal);
      ventPipe.position.set(wx, 2.6, 11.45);
      root.add(cab, doorRing, porthole, ventPipe);
    }
    colliders.push({ minX: 2.55, maxX: 10.2, minZ: 10.55, maxZ: 11.9, active: true });

    // Overhead Galvanized Linen Chute Shaft & Rolling Canvas Carts (x: 12.4, z: 10.6)
    const chuteShaft = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.35, 1.1)), matStainless);
    chuteShaft.position.set(12.4, 2.42, 10.8);
    const chuteMouth = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.22, 1.22)), matDarkMetal);
    chuteMouth.position.set(12.4, 1.28, 10.8);
    root.add(chuteShaft, chuteMouth);
    for (const [cx, cz] of [
      [12.4, 9.65],
      [12.4, 7.65],
    ]) {
      const bin = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.82, 0.82)), matPaper);
      bin.position.set(cx, 0.49, cz);
      const rim = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.06, 0.87)), matStainless);
      rim.position.set(cx, 0.9, cz);
      root.add(bin, rim);
      colliders.push({ minX: cx - 0.64, maxX: cx + 0.64, minZ: cz - 0.46, maxZ: cz + 0.46, active: true });
    }

    // Stainless Linen Folding Tables & Wall Sinks
    for (const tx of [5.4, 9.2]) {
      const top = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.06, 0.96)), matStainless);
      top.position.set(tx, 0.86, 6.6);
      const legBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.82, 0.78)), matDarkMetal);
      legBox.position.set(tx, 0.41, 6.6);
      const linenStack = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.24, 0.42)), matPaper);
      linenStack.position.set(tx - 0.45, 1.01, 6.6);
      root.add(top, legBox, linenStack);
      colliders.push({ minX: tx - 1.1, maxX: tx + 1.1, minZ: 6.08, maxZ: 7.12, active: true });
    }
    addSinkWithMirror(2.08, 5.4, Math.PI / 2);
    addSinkWithMirror(2.08, 8.0, Math.PI / 2);
    const laundryDrain = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.015, 0.5)), matDarkMetal);
    laundryDrain.position.set(7.4, 0.01, 8.8);
    root.add(laundryDrain);
    addStainDecal(7.4, 0.012, 8.8, 1.8, 1.5, 0.3, 'rust');

    // 6. Dr. Thorne's Hidden Basement Lab & Maintenance Archive Vault (x: +10.0..18.0, z: -12.5..-3.2)
    addWall(10.0, -12.5, 18.0, -12.5, 3.6, matPrisonWall);
    addWall(18.0, -12.5, 18.0, -3.2, 3.6, matPrisonWall);

    // Wire-Mesh Archive Cage Divider along z = -8.0 (x: 13.8..18.0)
    const cageFrameTop = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.08, 0.08)), matDarkMetal);
    cageFrameTop.position.set(15.9, 2.8, -8.0);
    const cageFrameMid = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.06, 0.06)), matDarkMetal);
    cageFrameMid.position.set(15.9, 1.4, -8.0);
    root.add(cageFrameTop, cageFrameMid);
    for (let cx = 13.9; cx <= 17.9; cx += 0.32) {
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 2.8, 6)), matDarkMetal);
      bar.position.set(cx, 1.4, -8.0);
      root.add(bar);
    }
    colliders.push({ minX: 13.8, maxX: 18.0, minZ: -8.1, maxZ: -7.9, active: true });

    // Dr. Thorne's Hidden Private Lab & Surgical Termination Bay (x: 10..18, z: -12.5..-8.0)
    addRoomPlaque(12.0, 2.86, -7.88, 0, 'PRIVATE LAB', '1976-DELTA');
    addFloorToCeilingShelves(14.0, -11.95, 6.2, 0, 2.95);
    addStainlessTable(16.0, -10.1, Math.PI / 2);
    addMayoInstrumentTray(15.05, -10.65, 0.3);
    addStainDecal(16.0, 0.012, -10.1, 2.0, 1.5, 0.2, 'blood');
    addDesk(11.8, -11.1, 0, true);
    addNoteProp('note_thorne_diary', 'Dr. Thorne’s Hidden Diary (1976–1978)', 11.48, 0.84, -11.05, 0.2);
    addNoteProp('note_thorne_ledger', 'Dr. Thorne’s Surgical Ledger (1976-Delta)', 12.14, 0.84, -11.08, -0.15);
    addDebrisScatter(13.2, -5.8, 2.2, 6);

    const shopBench = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.88, 2.4)), matWood);
    shopBench.position.set(17.35, 0.44, -5.5);
    const shopVise = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.18, 0.24)), matDarkMetal);
    shopVise.position.set(17.05, 0.97, -6.2);
    root.add(shopBench, shopVise);
    colliders.push({ minX: 16.88, maxX: 17.88, minZ: -6.75, maxZ: -4.25, active: true });

    addNoteProp('note_basement', 'Sub-Level Engineering Log (LOG-11)', 17.3, 0.89, -5.55, -Math.PI / 2);
    addBatteryProp('bat_basement', 17.3, 0.89, -4.75);

    // 7. Basement Lighting, Fuse Box & Circuit Switch
    const boilerPowerOn = state.solvedPuzzles.has('basement_fuse_box') || Boolean(state.directorsPass);
    addFuseBox(
      'basement_fuse_box',
      2.2,
      1.48,
      -3.08,
      0,
      'Boiler & Thorne Lab Fuse Box',
      boilerPowerOn
        ? '20A Boiler Circuit Fuse Seated — Partial Power Restored'
        : 'Missing 20A Boiler Circuit Fuse (Medicine Storage Room 01)',
      'basement_fuse_box'
    );

    const swBasementOn = addWallLightSwitch(
      'sw_basement_lights',
      'circuit_basement',
      16.4,
      1.35,
      -3.08,
      0,
      'Hospital Basement Lighting',
      undefined,
      isSetActive('circuit_basement'),
      true
    );

    addAmberBulkhead(24.25, 6.45, 0, -Math.PI / 2, 0.55, 7.2, {
      emergency: true,
      roomBounds: [{ minX: 15.6, maxX: 24.4, minZ: -1.25, maxZ: 1.25 }],
    });
    // Main Pipe Spine & Elevated 1-Floor Stairwell Lights
    for (const [lx, ly, lz, dead] of [
      [23.1, 6.95, 0, false],
      [19.0, 5.15, 0, false],
      [14.2, 3.35, 0, false],
      [8.0, 3.35, 0, false],
      [1.0, 3.35, 0, false],
    ] as const) {
      addFlickerLight(lx, ly, lz, 1.8, 10.2, 1.9, true, {
        circuitId: 'circuit_basement',
        initialOn: dead ? false : swBasementOn,
        permanentlyDead: dead,
        unstableFlicker: !dead,
        decay: 1.94,
        color: 0xeadfc6,
        noFloorPool: ly > 3.8,
        roomBounds:
          ly > 3.8
            ? [{ minX: 15.6, maxX: 24.4, minZ: -1.25, maxZ: 1.25 }]
            : [{ minX: -2.0, maxX: 15.6, minZ: -3.2, maxZ: 3.2 }],
      });
    }
    // Central Boiler Plant Lights (Restored via 20A Boiler Circuit Fuse Box)
    addFlickerLight(-6.0, 3.35, 0, 1.85, 10.5, 2.0, true, {
      circuitId: 'circuit_basement_boiler',
      initialOn: boilerPowerOn,
      color: 0xf2c98a,
      decay: 1.92,
      unstableFlicker: true,
      roomBounds: [
        { minX: -16.0, maxX: -2.0, minZ: -8.0, maxZ: 7.5 },
        { minX: -9.5, maxX: -2.0, minZ: -12.5, maxZ: -8.0 },
      ],
    });
    addFlickerLight(-11.2, 3.35, 4.8, 1.65, 9.8, 1.8, true, {
      circuitId: 'circuit_basement_boiler',
      initialOn: boilerPowerOn,
      color: 0xf2c98a,
      decay: 1.92,
      unstableFlicker: true,
      roomBounds: [
        { minX: -16.0, maxX: -2.0, minZ: -8.0, maxZ: 7.5 },
        { minX: -9.5, maxX: -2.0, minZ: -12.5, maxZ: -8.0 },
      ],
    });
    addFlickerLight(-12.6, 2.6, -9.8, 1.45, 8.2, 2.4, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xd97706,
      decay: 2.15,
      unstableFlicker: true,
      roomBounds: [{ minX: -16.0, maxX: -9.5, minZ: -12.5, maxZ: -8.0 }],
    });
    // Pipe & Sump Tunnels Lights (with 1 burnt fixture)
    addFlickerLight(3.8, 3.35, -7.8, 1.65, 9.8, 2.1, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xdfeae8,
      decay: 1.95,
      unstableFlicker: true,
      roomBounds: [{ minX: -2.0, maxX: 10.0, minZ: -12.5, maxZ: -3.2 }],
    });
    addFlickerLight(8.2, 3.35, -10.2, 1.5, 9.4, 1.7, true, {
      circuitId: 'circuit_basement',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -2.0, maxX: 10.0, minZ: -12.5, maxZ: -3.2 }],
    });
    // Central Laundry & Dr. Thorne's Lab Lights
    addFlickerLight(8.0, 3.35, 7.6, 1.8, 10.2, 1.8, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xf0f4f8,
      decay: 1.92,
      unstableFlicker: true,
      roomBounds: [{ minX: 2.0, maxX: 14.0, minZ: 3.2, maxZ: 12.0 }],
    });
    addFlickerLight(14.2, 3.35, -5.6, 1.85, 10.0, 1.5, true, {
      circuitId: 'circuit_basement',
      initialOn: swBasementOn,
      color: 0xf5ebd4,
      decay: 1.92,
      unstableFlicker: false,
      roomBounds: [{ minX: 10.0, maxX: 18.0, minZ: -12.5, maxZ: -3.2 }],
    });
    addFlickerLight(14.2, 3.35, -10.4, 1.7, 9.8, 1.5, true, {
      circuitId: 'circuit_basement_boiler',
      initialOn: boilerPowerOn,
      color: 0xf5ebd4,
      decay: 1.92,
      unstableFlicker: false,
      roomBounds: [{ minX: 10.0, maxX: 18.0, minZ: -12.5, maxZ: -3.2 }],
    });
  } else if (zoneId === 'mortuary') {
    // ==========================================================================
    // STANDALONE INTERIOR: MORTUARY 01 (16m x 16m) & COLD STORAGE FREEZER (8m x 16m)
    // ==========================================================================
    spawnPos = new THREE.Vector3(-10.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-12.0, 4.0, -8.0, 8.0, matTileFloor, true, 3.6, 0, matCeilingForensic);
    addFloorCeiling(4.0, 12.0, -8.0, 8.0, matConcrete, true, 3.6, 0, matCeilingForensic);
    surfaceZones.push({ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0, surface: 'tile' });
    surfaceZones.push({ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0, surface: 'concrete' });

    // Outer Perimeter
    addWall(-12.0, -8.0, 4.0, -8.0, 3.6, matTileWall);
    addWall(4.0, -8.0, 12.0, -8.0, 3.6, matStainless);
    addWall(-12.0, 8.0, 4.0, 8.0, 3.6, matTileWall);
    addWall(4.0, 8.0, 12.0, 8.0, 3.6, matStainless);
    addWall(12.0, -8.0, 12.0, 8.0, 3.6, matStainless);

    // West wall (x = -12.0) with return portal to Floor 1X Service Spine
    addWall(-12.0, -8.0, -12.0, -0.95, 3.6, matTileWall);
    addWall(-12.0, 0.95, -12.0, 8.0, 3.6, matTileWall);
    addDoorLintel(-12.0, -0.95, -12.0, 0.95, 2.68, 3.6, matTileWall);
    addDoorPortal(
      'door_mortuary_exit',
      -12.0,
      0,
      Math.PI / 2,
      'Return to Forensic Wing',
      'Step back into Standalone Forensic Service Spine',
      'forensic_wing',
      matStainless,
      false,
      0,
      { kickplateBrass: true, frostedGlass: true }
    );
    colliders.push({ minX: -12.16, maxX: -11.84, minZ: -0.98, maxZ: 0.98, active: true });
    addRoomPlaque(-11.88, 2.94, 0, Math.PI / 2, 'FORENSIC SPINE');

    // Insulated Cold Storage Divider Wall (x = +4.0)
    addWall(4.0, -8.0, 4.0, -0.95, 3.6, matStainless);
    addWall(4.0, 0.95, 4.0, 8.0, 3.6, matStainless);
    addSwingingDoor('swing_cold_door', 'z', 4.0, 0, 1.9, matFrostSteel, 'Cold Storage Freezer', {
      locked: true,
      requiredItem: 'item_cold_key',
      doubleLeaf: true,
      hasViewport: true,
      lintelMat: matStainless,
    });
    addRoomPlaque(3.88, 2.85, 0, -Math.PI / 2, 'COLD STORAGE');

    // Frost vinyl strip curtain mounted east of the double-door swing arc
    for (let s = -4; s <= 4; s++) {
      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 2.35, 0.16)), matServiceGlass);
      strip.position.set(5.08, 1.38, s * 0.18);
      root.add(strip);
    }

    // Refrigerated Cadaver Drawer Banks along North Wall + Pulled-Out Shrouded Tray
    addMortuaryFreezerBank(-5.8, -7.28, 4);
    addMortuaryFreezerBank(0.2, -7.28, 3);
    const openTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.05, 1.45)), matStainless);
    openTray.position.set(-5.22, 0.54, -6.12);
    const shroud = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 1.25, 10)), matPaper);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(-5.22, 0.74, -6.15);
    root.add(openTray, shroud);
    colliders.push({ minX: -5.68, maxX: -4.76, minZ: -6.86, maxZ: -5.36, active: true });

    // Three Hydraulic Prep Tables, Specimen Rack, Gurney & Registrar Desk
    addStainlessTable(-5.8, -1.8, 0);
    addStainlessTable(-1.0, 2.0, 0);
    addStainlessTable(1.6, -2.2, 0);
    addMayoInstrumentTray(-4.7, -1.8, 0.25);
    addSpecimenShelf(-11.4, 4.5, Math.PI / 2);
    addTippedGurney(-8.2, -4.6, 0.42);
    addDesk(-7.8, 5.2, Math.PI, true);
    addChair(-7.8, 6.0, 0);
    addDebrisScatter(-3.2, 1.0, 4.2, 9);
    addStainDecal(-5.2, 0.012, -5.8, 1.6, 1.3, 0.2, 'blood');
    addStainDecal(-1.0, 0.012, 2.0, 1.8, 1.4, -0.3, 'rust');

    addNoteProp('note_mortuary', 'Mortuary Register (LOG-09)', -8.1, 0.83, 5.15, Math.PI);
    addKeyItemProp(
      'item_cold_key',
      'Cold Storage Key',
      'Unlocks Cold Storage Freezer Chamber',
      -7.45,
      0.83,
      5.2,
      'brass_key'
    );
    addBatteryProp('bat_mortuary', -1.0, 0.89, 2.0);

    // Sealed Incinerator Ash Pit & Drainage Crawlspace (South-East Mortuary Alcove x: +1.8, z: +6.1)
    const ashChute = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 1.38, 0.68)), matBrickFurnace);
    ashChute.position.set(1.8, 0.69, 7.62);
    const chuteHatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.72, 0.08)), matDarkMetal);
    chuteHatch.position.set(1.8, 0.64, 7.26);
    const grateRim = new THREE.Mesh(track(new THREE.BoxGeometry(1.68, 0.08, 1.38)), matHazardYellow);
    grateRim.position.set(1.8, 0.04, 6.18);
    const grateVoid = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.085, 1.12)), matNightBackdrop);
    grateVoid.position.set(1.8, 0.045, 6.18);
    root.add(ashChute, chuteHatch, grateRim, grateVoid);
    for (let gb = -2; gb <= 2; gb++) {
      const bar = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.024, 0.04)), matDarkMetal);
      bar.position.set(1.8, 0.09, 6.18 + gb * 0.2);
      root.add(bar);
    }
    colliders.push({ minX: 0.92, maxX: 2.68, minZ: 5.45, maxZ: 7.95, active: true });
    addStainDecal(1.8, 0.012, 5.2, 1.6, 1.2, 0.2, 'rust');
    registerInteractable(
      'inspect_ash_pit',
      'lore_inspect',
      'Inspect Sealed Incinerator Ash Pit (1976-Delta)',
      chuteHatch,
      new THREE.Vector3(1.8, 0.72, 6.18),
      [1.8, 1.8, 2.0],
      state.solvedPuzzles.has('ash_pit_inspected')
        ? 'Bolted grate over ash & fetal remains (Elena V., 1976)'
        : 'Examine bolted drainage grate & spilled ash',
      'ash_pit_inspected'
    );
    addGhostTableau(
      'tableau_elena',
      1.8,
      0,
      5.05,
      Math.PI,
      false,
      state.solvedPuzzles.has('ash_pit_inspected') || Boolean(state.directorsPass)
    );

    // Cold Storage Evaporator Coils, Shelving, Desk & Exit Key (x: +4..+12)
    for (const ez of [-7.65, 7.65]) {
      const evap = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.62, 0.45)), matFrostSteel);
      evap.position.set(8.0, 2.88, ez);
      root.add(evap);
    }
    addCeilingConduit(8.0, -7.5, 8.0, 7.5, 3.38);
    addCeilingConduit(4.4, 0, 11.6, 0, 3.38);
    addFloorToCeilingShelves(11.3, -3.5, 4.8, Math.PI / 2, 2.9);
    addFloorToCeilingShelves(11.3, 3.5, 4.8, Math.PI / 2, 2.9);
    addDesk(7.8, -4.5, 0, true);
    addOverturnedChair(7.8, -3.2, 0.4);
    addStainDecal(7.4, 0.012, 1.2, 1.7, 1.4, 0.5, 'blood');
    addDebrisScatter(7.8, 0.5, 2.5, 6);

    addNoteProp('note_cold_storage', 'Final Clearance (LOG-10)', 7.45, 0.83, -4.5, 0);
    addKeyItemProp(
      'item_exit_key',
      'Main Entrance Exit Key',
      'Return to Floor 1X South Entrance Doors to Finish',
      8.15,
      0.83,
      -4.5,
      'brass_key'
    );

    const swMortuaryOn = addWallLightSwitch(
      'sw_mortuary_lights',
      'circuit_mortuary',
      -11.88,
      1.35,
      -2.4,
      Math.PI / 2,
      'Mortuary & Cold Storage Lighting',
      'service_breaker',
      isSetActive('circuit_mortuary'),
      true
    );
    addAmberBulkhead(-11.86, 2.9, 0, Math.PI / 2, 0.54, 7.0, {
      emergency: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addAmberBulkhead(3.86, 2.9, 0, -Math.PI / 2, 0.45, 6.5, {
      emergency: false,
      roomBounds: [{ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-6.0, 3.35, -2.5, 1.7, 9.8, 1.9, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xdff2ff,
      decay: 1.94,
      unstableFlicker: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(-1.0, 3.35, 3.0, 1.6, 9.4, 1.9, true, {
      circuitId: 'circuit_mortuary',
      initialOn: false,
      permanentlyDead: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(1.2, 3.35, -3.0, 1.7, 9.8, 2.1, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xdff2ff,
      decay: 1.94,
      unstableFlicker: true,
      roomBounds: [{ minX: -12.0, maxX: 4.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, -2.5, 1.75, 9.8, 2.2, true, {
      circuitId: 'circuit_mortuary',
      initialOn: swMortuaryOn,
      color: 0xbde6ff,
      decay: 1.94,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0 }],
    });
    addFlickerLight(8.0, 3.35, 3.5, 1.6, 9.4, 1.8, true, {
      circuitId: 'circuit_mortuary',
      initialOn: false,
      permanentlyDead: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 4.0, maxX: 12.0, minZ: -8.0, maxZ: 8.0 }],
    });
  } else if (zoneId === 'second_floor') {
    // --------------------------------------------------------------------------
    // SECOND FLOOR (PLAN 2X): CENTRAL ADMIN HUB | EAST PSYCHIATRY | WARD AIRLOCK
    // --------------------------------------------------------------------------
    spawnPos = new THREE.Vector3(7.4, 1.65, 8.3);
    spawnYaw = Math.PI / 2;

    // --------------------------------------------------------------------------
    // A. FLOORS & CEILINGS (ADMIN HUB + EAST PSYCHIATRY + WEST AIRLOCK PORTAL)
    // --------------------------------------------------------------------------
    addFloorCeiling(-6.2, 6.2, 5.0, 12.6, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // 2F Elevator Lobby
    addFloorCeiling(6.2, 8.6, 7.2, 9.4, matFloor2Linoleum, true, 2.9, 0, matCeilingConcrete); // Elevator Shaft
    addFloorCeiling(-7.5, 9.0, -2.0, 5.0, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // Central Admin Spine
    addFloorCeiling(-7.5, 1.6, -9.5, -2.0, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // Typist Pool
    addFloorCeiling(1.6, 9.0, -13.0, -2.0, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // Records & Billing Archive
    addFloorCeiling(-7.5, 1.6, -15.5, -9.5, matWood, true, 3.6, 0, matCeilingLobby); // Director's Executive Suite

    // East Psychiatry & EEG Suite
    addFloorCeiling(9.0, 23.0, -0.5, 5.5, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // Psychiatry Hallway
    addFloorCeiling(9.0, 23.0, -9.0, -0.5, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // 3 Psychiatrist Offices
    addFloorCeiling(23.0, 27.0, -9.0, 5.5, matFloor2Linoleum, true, 3.6, 0, matCeilingForensic); // EEG Control + Bay

    // West Mental Ward Security Airlock Vestibule
    addFloorCeiling(-10.5, -7.5, -0.5, 3.5, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal);

    surfaceZones.push(
      { minX: -7.5, maxX: 1.6, minZ: -15.5, maxZ: -9.5, surface: 'wood' }
    );

    // --------------------------------------------------------------------------
    // B. 1960s–70s WEATHERED SERVICE ELEVATOR SHAFT & CAB (2F ARRIVAL)
    // --------------------------------------------------------------------------
    addWall(6.2, 5.0, 6.2, 7.6, 3.6, matTealPeelWall);
    addDoorLintel(6.2, 7.6, 6.2, 9.0, 2.45, 3.6, matTealPeelWall);
    addWall(6.2, 9.0, 6.2, 12.6, 3.6, matTealPeelWall);
    addWall(6.2, 7.2, 8.6, 7.2, 3.6, matTealPeelWall);
    addWall(8.6, 7.2, 8.6, 9.4, 3.6, matTealPeelWall);
    addWall(6.2, 9.4, 8.6, 9.4, 3.6, matTealPeelWall);

    for (const jz of [7.58, 9.02]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.46, 0.085)), matLiftPaintedSteel);
      jamb.position.set(6.2, 1.23, jz);
      root.add(jamb);
    }
    const elevHeader2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.14, 1.54)), matLiftPaintedSteel);
    elevHeader2.position.set(6.2, 2.5, 8.3);
    addFloor2Threshold('z', 6.2, 8.3, 1.44, matDarkMetal);
    root.add(elevHeader2);

    const dialHousing2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 0.72)), matDarkMetal);
    dialHousing2.position.set(6.08, 2.78, 8.3);
    const dialMat2 = track(
      new THREE.MeshStandardMaterial({
        map: track(createVintageElevatorDialTexture('2')),
        roughness: 0.62,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const dialFace2 = new THREE.Mesh(track(new THREE.PlaneGeometry(0.66, 0.37)), dialMat2);
    dialFace2.rotation.y = -Math.PI / 2;
    dialFace2.position.set(6.046, 2.78, 8.3);
    root.add(dialHousing2, dialFace2);

    const callBox2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.3, 0.16)), matTarnishedSteelPlate);
    callBox2.position.set(6.085, 1.24, 7.38);
    const callBtnUp2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 10)), matDarkMetal);
    callBtnUp2.rotation.z = Math.PI / 2;
    callBtnUp2.position.set(6.055, 1.29, 7.38);
    const callBtnDn2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 10)), matAmber);
    callBtnDn2.rotation.z = Math.PI / 2;
    callBtnDn2.position.set(6.055, 1.19, 7.38);
    root.add(callBox2, callBtnUp2, callBtnDn2);

    const buildElevLeaf2 = (): THREE.Group => {
      const leaf = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 2.42, 0.05)), matLiftPaintedSteel);
      const lamInset = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 1.72, 0.054)), matAgedLiftLaminate);
      lamInset.position.set(-0.04, 0.2, 0);
      const kickPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.42, 0.056)), matDarkMetal);
      kickPlate.position.set(-0.02, -0.98, 0);
      const rubberAstragal = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 2.42, 0.064)), matLiftRubberBumper);
      rubberAstragal.position.x = 0.315;
      const visionFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.54, 0.06)), matDarkMetal);
      visionFrame.position.set(0.04, 0.46, 0);
      const visionGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.46, 0.064)), matServiceGlass);
      visionGlass.position.set(0.04, 0.46, 0);
      const wireBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.46, 0.066)), matDarkMetal);
      wireBar.position.set(0.04, 0.46, 0);
      leaf.add(body, lamInset, kickPlate, rubberAstragal, visionFrame, visionGlass, wireBar);
      return leaf;
    };

    const elevDoorGroup2 = new THREE.Group();
    const elevLeftLeaf2 = buildElevLeaf2();
    elevLeftLeaf2.rotation.y = -Math.PI / 2;
    elevLeftLeaf2.position.set(6.2, 1.21, 7.96);
    const elevRightLeaf2 = buildElevLeaf2();
    elevRightLeaf2.rotation.y = Math.PI / 2;
    elevRightLeaf2.position.set(6.2, 1.21, 8.64);
    elevDoorGroup2.add(elevLeftLeaf2, elevRightLeaf2);
    root.add(elevDoorGroup2);

    const elevCollider2: AabbCollider = {
      minX: 6.06,
      maxX: 6.34,
      minZ: 7.6,
      maxZ: 9.0,
      id: 'sliding_elevator_door_2f',
      active: true,
    };
    colliders.push(elevCollider2);

    const elevInteractable2 = registerInteractable(
      'sliding_elevator_door_2f',
      'elevator_door',
      '1960s Patient Service Elevator (Floor 2X)',
      elevDoorGroup2,
      new THREE.Vector3(6.2, 1.26, 8.3),
      [0.85, 2.4, 1.5],
      'Open Elevator Doors',
      'sliding_elevator_door_2f'
    );
    registerInteractable(
      'elevator_call_button_2f',
      'elevator_door',
      'Steel Elevator Call Plate',
      callBox2,
      new THREE.Vector3(6.05, 1.24, 7.38),
      [0.44, 0.56, 0.44],
      'Open / Close Elevator Doors',
      'sliding_elevator_door_2f'
    );
    slidingDoors.push({
      id: 'sliding_elevator_door_2f',
      axis: 'z',
      leftLeaf: elevLeftLeaf2,
      rightLeaf: elevRightLeaf2,
      leftClosedCoord: 7.96,
      rightClosedCoord: 8.64,
      slideDist: 0.45,
      currentSlide: 0,
      targetSlide: 0,
      isOpen: false,
      collider: elevCollider2,
      interactable: elevInteractable2,
    });

    // Worn 1960s–70s Faded Laminate & Painted Steel Cab Interior (x: 6.32..8.48, z: 7.32..9.28)
    const cabFloor2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.03, 1.94)), matRibbedLiftFloor);
    cabFloor2.position.set(7.4, 0.015, 8.3);
    const cabCeilCanopy2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.06, 1.94)), matLiftPaintedSteel);
    cabCeilCanopy2.position.set(7.4, 2.74, 8.3);
    const cabDiffuserFrame2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.04, 1.26)), matDarkMetal);
    cabDiffuserFrame2.position.set(7.4, 2.705, 8.3);
    const cabDiffuserMat2F = track(new THREE.MeshBasicMaterial({ color: 0xb89656 }));
    const cabDiffuser2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.024, 1.16)), cabDiffuserMat2F);
    cabDiffuser2.position.set(7.4, 2.685, 8.3);
    const cabDiffGridX2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.012, 0.028)), matDarkMetal);
    cabDiffGridX2.position.set(7.4, 2.671, 8.3);
    const cabDiffGridZ2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.012, 1.18)), matDarkMetal);
    cabDiffGridZ2.position.set(7.4, 2.671, 8.3);
    root.add(cabDiffuserFrame2, cabDiffGridX2, cabDiffGridZ2);
    const cabEscapeTrim2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.022, 0.52)), matDarkMetal);
    cabEscapeTrim2.position.set(7.85, 2.708, 8.3);
    const cabBaseTrimE2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.22, 1.92)), matDarkMetal);
    cabBaseTrimE2.position.set(8.46, 0.11, 8.3);
    const cabPanelEast2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 2.68, 1.92)), matAgedLiftLaminate);
    cabPanelEast2.position.set(8.475, 1.37, 8.3);
    const cabPanelN2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matAgedLiftLaminate);
    cabPanelN2.position.set(7.4, 1.37, 7.325);
    const cabPanelS2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 2.68, 0.03)), matAgedLiftLaminate);
    cabPanelS2.position.set(7.4, 1.37, 9.275);
    root.add(cabFloor2, cabCeilCanopy2, cabDiffuser2, cabEscapeTrim2, cabBaseTrimE2, cabPanelEast2, cabPanelN2, cabPanelS2);

    for (const rz of [7.68, 8.3, 8.92]) {
      const steelReveal2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 2.62, 0.04)), matDarkMetal);
      steelReveal2.position.set(8.455, 1.37, rz);
      root.add(steelReveal2);
    }
    for (const rx of [6.95, 7.85]) {
      const revealN2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 2.62, 0.025)), matDarkMetal);
      revealN2.position.set(rx, 1.37, 7.345);
      const revealS2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 2.62, 0.025)), matDarkMetal);
      revealS2.position.set(rx, 1.37, 9.255);
      root.add(revealN2, revealS2);
    }
    for (const ry of [0.38, 0.92]) {
      const bumperE2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.09, 1.78)), matLiftRubberBumper);
      bumperE2.position.set(8.43, ry, 8.3);
      const bumperS2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.94, 0.09, 0.045)), matLiftRubberBumper);
      bumperS2.position.set(7.44, ry, 9.23);
      const bumperN2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.09, 0.045)), matLiftRubberBumper);
      bumperN2.position.set(7.68, ry, 7.37);
      root.add(bumperE2, bumperS2, bumperN2);
    }
    const capPlaqueMat2 = track(
      new THREE.MeshStandardMaterial({
        map: track(createAgedElevatorCapacityPlaqueTexture()),
        roughness: 0.65,
        metalness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const capPlaque2 = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.26)), capPlaqueMat2);
    capPlaque2.rotation.y = -Math.PI / 2;
    capPlaque2.position.set(8.452, 1.72, 8.3);
    root.add(capPlaque2);

    const cabPanelCtrl2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.56, 0.045)), matTarnishedSteelPlate);
    cabPanelCtrl2.position.set(6.58, 1.26, 7.365);
    for (const [by, colMat] of [
      [1.4, matAmber],
      [1.31, matTapeLabel],
      [1.22, matTapeLabel],
      [1.11, matFireRed],
    ] as const) {
      const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10)), colMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(6.58, by, 7.392);
      root.add(btn);
    }
    root.add(cabPanelCtrl2);
    addStainDecal(7.45, 0.033, 8.35, 1.15, 0.95, 0.28, 'rust');
    registerInteractable(
      'elevator_floor_panel_2f',
      'elevator_panel',
      'Weathered Steel Car Panel (Return to Floor 1X)',
      cabPanelCtrl2,
      new THREE.Vector3(6.58, 1.26, 7.39),
      [0.44, 0.68, 0.4],
      'Ride Lift Down to Floor 1X',
      'elevator_floor_panel_2f'
    );
    // 2F Patient Elevator Cab: dim, slightly flickering warm acrylic ceiling diffuser + soft interior bounce
    addFlickerLight(7.4, 2.58, 8.3, 1.55, 5.2, 2.1, false, {
      color: 0xe6be72,
      decay: 1.85,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      forceSpot: true,
      angle: Math.PI * 0.44,
      penumbra: 0.78,
      flickerMode: 'incandescent',
      customBulbMat: cabDiffuserMat2F,
      customBulbMesh: cabDiffuser2,
      roomBounds: [{ minX: 6.2, maxX: 8.6, minZ: 7.2, maxZ: 9.4 }],
    });
    addFlickerLight(7.35, 2.18, 8.3, 0.44, 3.6, 2.1, false, {
      color: 0xdcb46c,
      decay: 2.0,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      noFloorPool: true,
      flickerMode: 'incandescent',
      roomBounds: [{ minX: 6.2, maxX: 8.6, minZ: 7.2, maxZ: 9.4 }],
    });

    // --------------------------------------------------------------------------
    // C. CENTRAL ADMINISTRATIVE HUB (LOBBY, SPINE, TYPIST POOL, RECORDS, DIRECTOR)
    // --------------------------------------------------------------------------
    // 2F Elevator Lobby Perimeter
    addWall(-6.2, 12.6, 6.2, 12.6, 3.6, matTealPeelWall);
    addWall(-6.2, 5.0, -6.2, 12.6, 3.6, matTealPeelWall);
    addWall(-6.2, 5.0, -2.2, 5.0, 3.6, matTealPeelWall);
    addOpenDoorway('x', 0, 5.0, 4.4, matTealPeelWall);
    addWall(2.2, 5.0, 6.2, 5.0, 3.6, matTealPeelWall);

    addBoardedWindow(-3.6, 1.85, 12.48, Math.PI, 2.1, 1.55);
    addBoardedWindow(3.6, 1.85, 12.48, Math.PI, 2.1, 1.55);

    const dir2Panel = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 1.42, 0.06)), matMahogany);
    dir2Panel.position.set(0, 1.86, 12.48);
    const dir2Face = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.0, 1.28)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createFloor2DirectoryTexture()),
          roughness: 0.64,
          metalness: 0.08,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    dir2Face.rotation.y = Math.PI;
    dir2Face.position.set(0, 1.86, 12.44);
    root.add(dir2Panel, dir2Face);

    // Check-in counter in Lobby
    const lobbyCounter = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 1.04, 0.72)), matMahogany);
    lobbyCounter.position.set(-4.1, 0.52, 7.2);
    root.add(lobbyCounter);
    colliders.push({ minX: -5.54, maxX: -2.66, minZ: 6.82, maxZ: 7.58, active: true });
    addRotaryPhone(-4.8, 1.05, 7.15, 0.35);
    addServiceBell(-3.1, 1.05, 7.35);
    addNoteProp('note_2f_lobby', 'LOG-12 // Floor 2X Transfer Ledger', -3.9, 1.06, 7.22, -0.2);

    addWaitingBench(-5.5, 10.6, Math.PI / 2, 2.2);
    addWaitingBench(4.5, 11.9, Math.PI, 2.1);
    addWheelchair(3.4, 10.2, -2.4);
    addOverturnedChair(-1.8, 9.8, 0.6);
    addDebrisScatter(0.5, 9.2, 3.2, 8);
    addStainDecal(-0.6, 0.012, 8.2, 1.8, 1.1, 0.4, 'rust');
    addHangingSign(0, 3.06, 5.8, 0, 'ADMIN · WARDS');
    addCorridorHandrail(-6.06, 5.4, -6.06, 12.2, 0.96);

    // Central Admin Spine Perimeter (x: -7.5..+9.0, z: -2.0..+5.0)
    addWall(-7.5, 5.0, -6.2, 5.0, 3.6, matTealPeelWall);
    addWall(6.2, 5.0, 9.0, 5.0, 3.6, matTealPeelWall);
    addWall(-7.5, -2.0, -3.95, -2.0, 3.6, matTealPeelWall);
    addWall(-2.05, -2.0, 4.15, -2.0, 3.6, matTealPeelWall);
    addWall(6.05, -2.0, 9.0, -2.0, 3.6, matTealPeelWall);
    addWall(9.0, -2.0, 9.0, 1.0, 3.6, matTealPeelWall);
    addOpenDoorway('z', 9.0, 2.2, 2.4, matTealPeelWall);
    addWall(9.0, 3.4, 9.0, 5.5, 3.6, matTealPeelWall);
    addWall(-7.5, -2.0, -7.5, 0.3, 3.6, matTealPeelWall);
    addOpenDoorway('z', -7.5, 1.5, 2.4, matTealPeelWall);
    addWall(-7.5, 2.7, -7.5, 5.0, 3.6, matTealPeelWall);

    addHangingSign(7.5, 3.06, 2.2, -Math.PI / 2, 'PSYCHIATRY ->');
    addHangingSign(-6.1, 3.06, 1.5, Math.PI / 2, '<- MENTAL WARD');
    addRoomPlaque(-3.0, 2.78, -1.86, 0, 'STENOGRAPHY', '201');
    addRoomPlaque(5.1, 2.78, -1.86, 0, 'RECORDS', '202');

    // Stenography & Typist Pool (x: -7.5..+1.6, z: -9.5..-2.0)
    addWall(-7.5, -9.5, -7.5, -2.0, 3.6, matTealPeelWall);
    addWall(1.6, -13.0, 1.6, -2.0, 3.6, matTealPeelWall);
    addWall(-7.5, -9.5, -3.95, -9.5, 3.6, matTealPeelWall);
    addWall(-2.05, -9.5, 1.6, -9.5, 3.6, matTealPeelWall);
    addSwingingDoor('swing_2f_typo_door', 'x', -3.0, -2.0, 1.9, matDoorSage, 'Stenography & Typist Pool', {
      hasViewport: true,
      doubleLeaf: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    for (const [dx, dz] of [
      [-5.2, -4.4],
      [-1.1, -4.4],
      [-5.2, -7.2],
      [-1.1, -7.2],
    ]) {
      addDesk(dx, dz, 0, true);
      addChair(dx, dz - 0.72, 0);
      addTypewriter(dx + 0.12, 0.82, dz, 0.1);
    }
    addFilingCabinet(-7.1, -3.4, Math.PI / 2);
    addFilingCabinet(-7.1, -6.0, Math.PI / 2);
    addWallCorkboard(-7.36, 1.82, -7.9, Math.PI / 2, 1.5, 0.9);
    addBatteryProp('bat_2f_admin', -5.3, 0.84, -7.25);

    // Records & Billing Archive (x: +1.6..+9.0, z: -13.0..-2.0)
    addWall(1.6, -13.0, 9.0, -13.0, 3.6, matTealPeelWall);
    addWall(9.0, -13.0, 9.0, -2.0, 3.6, matTealPeelWall);
    addSwingingDoor('swing_2f_records_door', 'x', 5.1, -2.0, 1.9, matDoorSage, 'Records & Billing Archive', {
      hasViewport: true,
      doubleLeaf: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addFloorToCeilingShelves(3.5, -5.2, 2.8, Math.PI / 2, 3.0);
    addFloorToCeilingShelves(6.8, -5.2, 2.8, Math.PI / 2, 3.0);
    addFloorToCeilingShelves(3.5, -9.1, 2.8, Math.PI / 2, 3.0);
    addFloorToCeilingShelves(6.8, -9.1, 2.8, Math.PI / 2, 3.0);
    addDesk(5.1, -11.4, 0, true);
    addNoteProp('note_2f_records', 'LOG-13 // Unbilled Ward Transfers', 5.05, 0.84, -11.38, 0.25);
    addNoteProp('note_2f_superintendent', 'LOG-18 // Transfer Order [REDACTED]', 4.65, 0.84, -11.35, -0.2);
    addFilingCabinet(8.55, -7.0, -Math.PI / 2);
    addOverturnedChair(5.3, -7.4, -0.7);
    addDebrisScatter(5.1, -7.8, 2.5, 7);

    // Locked Medical Director's Executive Suite (x: -7.5..+1.6, z: -15.5..-9.5)
    addWall(-7.5, -15.5, -7.5, -9.5, 3.6, matTealPeelWall);
    addWall(1.6, -15.5, 1.6, -13.0, 3.6, matTealPeelWall);
    addWall(-7.5, -15.5, 1.6, -15.5, 3.6, matTealPeelWall);
    addRoomPlaque(-3.0, 2.78, -9.36, 0, 'DIRECTOR', 'DR. THORNE');
    addSwingingDoor('swing_2f_director_door', 'x', -3.0, -9.5, 1.9, matMahogany, 'Supt. Dr. Thorne’s Suite', {
      locked: true,
      requiredItem: 'item_2f_director_key',
      doubleLeaf: true,
      hasViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    const dirRug = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.2, 2.8)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createWovenRugTexture()),
          roughness: 0.92,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    dirRug.rotation.x = -Math.PI / 2;
    dirRug.position.set(-3.0, 0.012, -12.6);
    root.add(dirRug);
    addDesk(-3.0, -13.2, 0, true);
    addChair(-3.0, -14.1, 0);
    addRotaryPhone(-3.6, 0.84, -13.15, 0.2);
    addNoteProp('note_2f_director', 'LOG-16 // Director’s Tape Memorandum', -3.05, 0.84, -13.18, -0.15);
    addBatteryProp('bat_2f_director', -2.32, 0.84, -13.25);
    addPigeonholeRack(-7.15, -12.5, Math.PI / 2, 2.4, 2.1);
    addFilingCabinet(1.15, -12.5, -Math.PI / 2);

    const sw2fAdminOn = addWallLightSwitch(
      'sw_2f_admin_lights',
      'circuit_2f_admin',
      3.4,
      1.35,
      5.15,
      0,
      '2F Admin Wing Breakers',
      undefined,
      true
    );

    // --------------------------------------------------------------------------
    // D. EAST PSYCHIATRY & EEG SUITE (x: +9.0..+27.0, z: -9.0..+5.5)
    // --------------------------------------------------------------------------
    addWall(9.0, 5.5, 23.0, 5.5, 3.6, matTealPeelWall);
    addWall(9.0, -9.0, 27.0, -9.0, 3.6, matTealPeelWall);
    // Corridor South wall Rorschach boards, handrails & benches
    addCorridorHandrail(9.4, 5.36, 22.6, 5.36, 0.96);
    addWaitingBench(13.2, 4.85, Math.PI, 2.0);
    addWaitingBench(18.8, 4.85, Math.PI, 2.0);
    for (const rx of [12.0, 17.2]) {
      const rFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 1.15, 0.04)), matWood);
      rFrame.position.set(rx, 1.85, 5.38);
      const rArt = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.78, 1.02)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createRorschachChartTexture()),
            roughness: 0.78,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      rArt.rotation.y = Math.PI;
      rArt.position.set(rx, 1.85, 5.35);
      root.add(rFrame, rArt);
    }

    // Psychiatry offices partition along z = -0.5
    addWall(9.0, -0.5, 10.6, -0.5, 3.6, matTealPeelWall);
    addWall(12.0, -0.5, 15.2, -0.5, 3.6, matTealPeelWall);
    addWall(16.6, -0.5, 19.9, -0.5, 3.6, matTealPeelWall);
    addWall(21.3, -0.5, 23.0, -0.5, 3.6, matTealPeelWall);
    addWall(13.6, -9.0, 13.6, -0.5, 3.6, matTealPeelWall);
    addWall(18.2, -9.0, 18.2, -0.5, 3.6, matTealPeelWall);

    addRoomPlaque(11.3, 2.78, -0.36, 0, 'ROOM 204', 'PRIVATE WARD');
    addRoomPlaque(15.9, 2.78, -0.36, 0, 'DR. KESSLER', '205');
    addRoomPlaque(20.6, 2.78, -0.36, 0, 'DR. MERCER', '206');

    addSwingingDoor('swing_2f_office1_door', 'x', 11.3, -0.5, 1.4, matDoorSage, 'Room 204 — Dr. Thorne’s Private Ward', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_2f_office2_door', 'x', 15.9, -0.5, 1.4, matDoorSage, 'Dr. Kessler’s Office', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_2f_office3_door', 'x', 20.6, -0.5, 1.4, matDoorSage, 'Dr. Mercer’s Office', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });

    // Room 204 — Dr. Aris Thorne's Private Abuse & Seclusion Suite (1976-Delta)
    addDesk(11.2, -6.6, 0, true);
    addChair(11.2, -7.5, 0);
    addPsychiatricBed(12.6, -4.4, 0, { messy: true, flippedPillow: true, blanketColor: 'cobalt' });
    addOverturnedChair(10.2, -4.4, 0.5);
    addStainDecal(12.4, 0.012, -4.2, 1.4, 1.1, 0.25, 'blood');
    addNoteProp('note_204_visitation', 'Room 204 After-Hours Visitation Log (1976)', 10.95, 0.84, -6.54, 0.15);
    addNoteProp('note_alvaro_exorcism_2', 'Father Alvaro’s Exorcism Notes — Part II', 11.45, 0.84, -6.66, -0.22);

    // Office 2 (Dr. Kessler)
    addDesk(15.8, -6.6, 0, true);
    addChair(15.8, -7.5, 0);
    addExamCouch(14.5, -3.8, 0);
    addFilingCabinet(17.7, -7.8, -Math.PI / 2);
    addBatteryProp('bat_2f_psych', 16.2, 0.84, -6.5);

    // Office 3 (Dr. Mercer)
    addDesk(20.5, -6.6, 0, true);
    addChair(20.5, -7.5, 0);
    addExamCouch(21.9, -3.8, 0);
    addMedicalCabinet(19.0, -7.9, 0);
    addNoteProp('note_2f_psychiatry', 'LOG-14 // Dr. Mercer’s EEG Notes', 20.25, 0.84, -6.55, 0.2);
    addKeyItemProp(
      'item_2f_director_key',
      'Director’s Suite Brass Key',
      'Unlocks Medical Director’s Office (Central Admin)',
      21.05,
      0.84,
      -6.62,
      'brass_key'
    );

    // EEG & One-Way Observation Suite (x: +23.0..+27.0, z: -9.0..+5.5)
    addWall(27.0, -9.0, 27.0, 5.5, 3.6, matTealPeelWall);
    addWall(23.0, 5.5, 27.0, 5.5, 3.6, matTealPeelWall);
    addWall(23.0, -9.0, 23.0, -5.85, 3.6, matTealPeelWall);
    addWall(23.0, -4.55, 23.0, 1.25, 3.6, matTealPeelWall);
    addWall(23.0, 3.15, 23.0, 5.5, 3.6, matTealPeelWall);

    addSwingingDoor('swing_2f_eeg_obs_door', 'z', 23.0, 2.2, 1.9, matDoorSage, 'EEG Observation Room', {
      hasViewport: true,
      doubleLeaf: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_2f_eeg_bay_door', 'z', 23.0, -5.2, 1.3, matDoorSage, 'EEG Exam Bay', {
      hasViewport: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addRoomPlaque(22.86, 2.78, 2.2, -Math.PI / 2, 'EEG LAB', '207');

    // One-way glass observation wall at z = -1.5 (x: 23.0..27.0)
    addWall(23.5, -1.5, 26.5, -1.5, 1.05, matTealPeelWall, true);
    addDoorLintel(23.5, -1.5, 26.5, -1.5, 2.35, 3.6, matTealPeelWall);
    addWall(23.0, -1.5, 23.5, -1.5, 3.6, matTealPeelWall, true);
    addWall(26.5, -1.5, 27.0, -1.5, 3.6, matTealPeelWall, true);
    const obsGlass = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 1.3, 0.06)), matDoorGlass);
    obsGlass.position.set(25.0, 1.7, -1.5);
    root.add(obsGlass);
    addBabyReflectionShadow(25.0, 1.62, -1.44, 0);
    addMarbasAnchor('marbas_2f_eeg', 25.0, -4.2, 0, false);

    // EEG Control Console facing North glass
    const eegConsole = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.92, 0.65)), matDarkMetal);
    eegConsole.position.set(25.0, 0.46, -0.78);
    const eegScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.68, 0.46)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createEegTraceTexture()),
          emissive: 0x3b2408,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    eegScreen.rotation.y = Math.PI;
    eegScreen.position.set(24.75, 1.24, -0.75);
    const eegBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.54, 0.42)), matDarkMetal);
    eegBox.position.set(24.75, 1.2, -0.54);
    root.add(eegConsole, eegBox, eegScreen);
    colliders.push({ minX: 23.9, maxX: 26.1, minZ: -1.12, maxZ: -0.44, active: true });

    // EEG Restraint Chair & Mayo tray inside bay + Vanishing Silhouette
    const eegChairSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.14, 0.72)), matDarkMetal);
    eegChairSeat.position.set(25.0, 0.56, -5.2);
    const eegChairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.95, 0.14)), matDarkMetal);
    eegChairBack.position.set(25.0, 1.06, -5.52);
    const eegChairBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.32, 0.52, 10)), matStainless);
    eegChairBase.position.set(25.0, 0.26, -5.2);
    root.add(eegChairSeat, eegChairBack, eegChairBase);
    colliders.push({ minX: 24.55, maxX: 25.45, minZ: -5.65, maxZ: -4.75, active: true });
    addMayoInstrumentTray(26.15, -4.65, -0.5);
    addStainDecal(25.0, 0.012, -5.0, 1.6, 1.4, 0.1, 'rust');

    const sw2fPsychOn = addWallLightSwitch(
      'sw_2f_psych_lights',
      'circuit_2f_psych',
      9.75,
      1.35,
      -0.36,
      0,
      '2F Psychiatry Suite Breakers',
      undefined,
      true
    );

    // --------------------------------------------------------------------------
    // E. WEST MENTAL WARD AIRLOCK PORTAL (TO STANDALONE MENTAL WARD ZONE)
    // --------------------------------------------------------------------------
    addWall(-10.5, -0.5, -7.5, -0.5, 3.6, matTealPeelWall);
    addWall(-10.5, 3.5, -7.5, 3.5, 3.6, matTealPeelWall);
    addWall(-10.5, -0.5, -10.5, 0.55, 3.6, matTealPeelWall);
    addWall(-10.5, 2.45, -10.5, 3.5, 3.6, matTealPeelWall);
    addDoorLintel(-10.5, 0.55, -10.5, 2.45, 2.68, 3.6, matTealPeelWall);
    addDoorPortal(
      'door_mental_ward_enter',
      -10.5,
      1.5,
      Math.PI / 2,
      'Mental Ward Wing (2A & 2B)',
      'Enter Standalone Psychiatric & Seclusion Wing',
      'mental_ward',
      matMetal,
      false,
      0,
      { hollowViewport: true }
    );
    colliders.push({ minX: -10.66, maxX: -10.34, minZ: 0.55, maxZ: 2.45, active: true });
    addRoomPlaque(-7.64, 2.78, 1.5, -Math.PI / 2, 'MENTAL WARD', '2A · 2B');
    addCorridorHandrail(-10.2, 3.36, -7.8, 3.36, 0.96);
    addChair(-8.8, 2.85, Math.PI);

    // --------------------------------------------------------------------------
    // F. FLOOR 2X LIGHTING (LOCALIZED POOLS + DEEP UNLIT SHADOWS)
    // --------------------------------------------------------------------------
    addAmberBulkhead(0, 2.9, 12.48, Math.PI, 0.68, 8.2, {
      emergency: true,
      roomBounds: [{ minX: -6.2, maxX: 6.2, minZ: 5.0, maxZ: 12.6 }],
    });
    addAmberBulkhead(5.8, 2.9, 8.3, -Math.PI / 2, 0.64, 7.6, {
      emergency: false,
      roomBounds: [{ minX: -6.2, maxX: 6.2, minZ: 5.0, maxZ: 12.6 }],
    });
    addAmberBulkhead(-3.0, 2.9, -15.38, 0, 0.58, 7.4, {
      emergency: false,
      roomBounds: [{ minX: -7.5, maxX: 1.6, minZ: -15.5, maxZ: -9.5 }],
    });
    addAmberBulkhead(16.0, 2.9, 5.38, Math.PI, 0.64, 8.0, {
      emergency: false,
      roomBounds: [{ minX: 9.0, maxX: 23.0, minZ: -0.5, maxZ: 5.5 }],
    });
    addAmberBulkhead(25.0, 2.9, 5.38, Math.PI, 0.58, 7.5, {
      emergency: false,
      roomBounds: [{ minX: 23.0, maxX: 27.0, minZ: -1.5, maxZ: 5.5 }],
    });
    addAmberBulkhead(-9.0, 2.9, 3.38, Math.PI, 0.64, 7.8, {
      emergency: true,
      roomBounds: [{ minX: -10.5, maxX: -7.5, minZ: -0.5, maxZ: 3.5 }],
    });

    // Admin Hub & Airlock Flicker Lights
    addFlickerLight(-3.2, 3.35, 9.0, 1.95, 11.2, 1.3, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xeaeccf,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -6.2, maxX: 6.2, minZ: 5.0, maxZ: 12.6 }],
    });
    addFlickerLight(3.2, 3.35, 9.0, 1.95, 11.2, 1.45, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xeaeccf,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -6.2, maxX: 6.2, minZ: 5.0, maxZ: 12.6 }],
    });
    addFlickerLight(-3.5, 3.35, 1.5, 1.95, 11.2, 1.5, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xe6e8d2,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -7.5, maxX: 9.0, minZ: -2.0, maxZ: 5.0 }],
    });
    addFlickerLight(4.2, 3.35, 1.5, 1.95, 11.2, 1.6, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xe6e8d2,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -7.5, maxX: 9.0, minZ: -2.0, maxZ: 5.0 }],
    });
    addFlickerLight(-9.0, 3.35, 1.5, 1.8, 10.2, 1.7, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xdce8dc,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -10.5, maxX: -7.5, minZ: -0.5, maxZ: 3.5 }],
    });
    addFlickerLight(-3.0, 3.35, -5.8, 2.0, 11.0, 1.65, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xe6e8d2,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -7.5, maxX: 1.6, minZ: -9.5, maxZ: -2.0 }],
    });
    addFlickerLight(5.2, 3.35, -4.8, 1.85, 10.5, 1.75, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xe6e8d2,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 1.6, maxX: 9.0, minZ: -13.0, maxZ: -2.0 }],
    });
    addFlickerLight(5.2, 3.35, -10.2, 1.85, 10.5, 1.85, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xe6e8d2,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 1.6, maxX: 9.0, minZ: -13.0, maxZ: -2.0 }],
    });
    addFlickerLight(-3.0, 3.35, -12.5, 2.15, 10.8, 1.2, true, {
      circuitId: 'circuit_2f_admin',
      initialOn: sw2fAdminOn,
      color: 0xf7daaa,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -7.5, maxX: 1.6, minZ: -15.5, maxZ: -9.5 }],
    });

    // East Psychiatry & EEG Lights
    for (const px of [11.5, 16.5, 21.2]) {
      addFlickerLight(px, 3.35, 2.5, 1.9, 10.8, 1.55, true, {
        circuitId: 'circuit_2f_psych',
        initialOn: sw2fPsychOn,
        color: 0xe0e8d4,
        decay: 1.88,
        unstableFlicker: true,
        roomBounds: [{ minX: 9.0, maxX: 23.0, minZ: -0.5, maxZ: 5.5 }],
      });
    }
    addFlickerLight(11.3, 3.35, -4.8, 1.95, 10.5, 1.5, true, {
      circuitId: 'circuit_2f_psych',
      initialOn: sw2fPsychOn,
      color: 0xece3cc,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: 9.0, maxX: 13.6, minZ: -9.0, maxZ: -0.5 }],
    });
    addFlickerLight(15.9, 3.35, -4.8, 1.95, 10.5, 1.7, true, {
      circuitId: 'circuit_2f_psych',
      initialOn: sw2fPsychOn,
      color: 0xece3cc,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: 13.6, maxX: 18.2, minZ: -9.0, maxZ: -0.5 }],
    });
    addFlickerLight(20.6, 3.35, -4.8, 1.95, 10.5, 1.6, true, {
      circuitId: 'circuit_2f_psych',
      initialOn: sw2fPsychOn,
      color: 0xece3cc,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: 18.2, maxX: 23.0, minZ: -9.0, maxZ: -0.5 }],
    });
    addFlickerLight(25.0, 3.35, 2.0, 1.85, 10.2, 1.65, true, {
      circuitId: 'circuit_2f_psych',
      initialOn: sw2fPsychOn,
      color: 0xdbe6dc,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 23.0, maxX: 27.0, minZ: -1.5, maxZ: 5.5 }],
    });
    addFlickerLight(25.0, 2.35, -5.2, 2.6, 9.8, 2.0, true, {
      circuitId: 'circuit_2f_psych',
      initialOn: sw2fPsychOn,
      color: 0xf7e4b4,
      decay: 1.85,
      circularSurgicalHood: true,
      hangingCordLen: 1.2,
      unstableFlicker: true,
      roomBounds: [{ minX: 23.0, maxX: 27.0, minZ: -9.0, maxZ: -1.5 }],
    });
  } else if (zoneId === 'mental_ward') {
    // --------------------------------------------------------------------------
    // STANDALONE MENTAL WARD (2A & 2B): AIRLOCK | DAYROOM | NURSES | ECT | CELLS | HYDRO
    // --------------------------------------------------------------------------
    spawnPos = new THREE.Vector3(-15.8, 1.65, 1.5);
    spawnYaw = -Math.PI / 2;

    // A. FLOORS & CEILINGS
    addFloorCeiling(-18.0, -10.5, -2.0, 5.0, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // West Security Airlock
    addFloorCeiling(-10.5, 6.5, -2.0, 10.5, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // Patient Dayroom Lounge
    addFloorCeiling(6.5, 21.5, -2.0, 10.5, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // Ward 2A Acute Dormitory
    addFloorCeiling(-10.5, -1.5, -9.5, -2.0, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // Enclosed Nurses' Station
    addFloorCeiling(-10.5, -1.5, -18.0, -9.5, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // ECT & Restraint Suite
    addFloorCeiling(-1.5, 2.5, -18.0, -2.0, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // North Cross-Hall
    addFloorCeiling(2.5, 17.5, -18.0, -2.0, matFloor2Linoleum, true, 3.6, 0, matCeilingTeal); // Ward 2B Seclusion Wing & Gallery
    addFloorCeiling(17.5, 21.5, -18.0, -2.0, matFloor2Terrazzo, true, 3.6, 0, matCeilingTeal); // Linen Room & East Connector
    addFloorCeiling(21.5, 28.5, -18.0, -2.0, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Hydrotherapy Bay
    addFloorCeiling(1.8, 10.4, 10.5, 17.2, matTileFloor, true, 3.6, 0, matCeilingSanitary); // Shared Unsegregated Washroom

    surfaceZones.push(
      { minX: 21.5, maxX: 28.5, minZ: -18.0, maxZ: -2.0, surface: 'concrete' },
      { minX: 1.8, maxX: 10.4, minZ: 10.5, maxZ: 17.2, surface: 'tile' }
    );

    // B. WEST SECURITY AIRLOCK & ORDERLY CHECK-IN (x: -18.0..-10.5, z: -2.0..+5.0)
    addWall(-18.0, -2.0, -18.0, 0.55, 3.6, matTealPeelWall);
    addWall(-18.0, 2.45, -18.0, 5.0, 3.6, matTealPeelWall);
    addDoorLintel(-18.0, 0.55, -18.0, 2.45, 2.68, 3.6, matTealPeelWall);
    addDoorPortal(
      'door_mental_ward_exit',
      -18.0,
      1.5,
      Math.PI / 2,
      'Return to Floor 2X Lobby',
      'Exit Mental Ward to Floor 2X Central Admin',
      'second_floor',
      matMetal,
      false,
      0,
      { hollowViewport: true }
    );
    colliders.push({ minX: -18.16, maxX: -17.84, minZ: 0.55, maxZ: 2.45, active: true });
    addRoomPlaque(-17.86, 2.78, 1.5, Math.PI / 2, 'FLOOR 2F');

    addWall(-18.0, -2.0, -10.5, -2.0, 3.6, matTealPeelWall);
    addWall(-18.0, 5.0, -10.5, 5.0, 3.6, matTealPeelWall);
    addBoardedWindow(-14.25, 1.85, 4.88, Math.PI, 2.2, 1.55, true);
    addCorridorHandrail(-17.5, 4.86, -11.0, 4.86, 0.96);

    addWall(-10.5, -2.0, -10.5, 0.45, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_airlock_inner', 'z', -10.5, 1.5, 2.1, matMetal, 'Mental Ward Inner Security Gate', {
      doubleLeaf: true,
      hasViewport: true,
      hollowViewport: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addWall(-10.5, 2.55, -10.5, 5.0, 3.6, matTealPeelWall);
    addRoomPlaque(-10.64, 2.78, 1.5, -Math.PI / 2, 'DAYROOM', '2A · 2B');

    addDesk(-14.2, -0.75, 0, true);
    addChair(-14.2, -1.48, 0);
    addRotaryPhone(-14.65, 0.84, -0.72, 0.25);
    addServiceBell(-13.7, 0.84, -0.68);
    addFilingCabinet(-17.45, -1.25, Math.PI / 2);

    // 3-gang switch bank mounted on open east airlock wall (clear of desk & chair)
    const swMwDayroomOn = addWallLightSwitch(
      'sw_mw_dayroom',
      'circuit_mw_dayroom',
      -12.55,
      1.35,
      -1.86,
      0,
      'Dayroom & Nurses Station Lights',
      undefined,
      true
    );
    const swMwWardsOn = addWallLightSwitch(
      'sw_mw_wards',
      'circuit_mw_wards',
      -12.0,
      1.35,
      -1.86,
      0,
      'Ward 2A & ECT Suite Lights',
      undefined,
      true
    );
    const swMwSeclusionOn = addWallLightSwitch(
      'sw_mw_seclusion',
      'circuit_mw_seclusion',
      -11.45,
      1.35,
      -1.86,
      0,
      'Ward 2B Seclusion & Hydro Lights',
      undefined,
      true
    );

    // C. CENTRAL PATIENT DAYROOM LOUNGE (x: -10.5..+6.5, z: -2.0..+10.5)
    addWall(-10.5, 5.0, -10.5, 10.5, 3.6, matTealPeelWall);
    addWall(-10.5, 10.5, 6.5, 10.5, 3.6, matTealPeelWall);
    addBoardedWindow(-6.0, 1.85, 10.38, Math.PI, 2.3, 1.6, true);
    addBoardedWindow(-1.5, 1.85, 10.38, Math.PI, 2.3, 1.6, true);
    addCorridorHandrail(-10.0, 10.36, 6.0, 10.36, 0.96);

    // North Dayroom wall (Observation Glass into Nurses' Station + North Cross-Hallway Portal)
    addWall(-10.5, -2.0, -9.0, -2.0, 3.6, matTealPeelWall);
    addWall(-9.0, -2.0, -3.2, -2.0, 1.05, matTealPeelWall, true);
    addDoorLintel(-9.0, -2.0, -3.2, -2.0, 2.35, 3.6, matTealPeelWall);
    const dayObsGlass = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 1.3, 0.04)), matServiceGlass);
    dayObsGlass.position.set(-6.1, 1.7, -2.0);
    root.add(dayObsGlass);
    for (const mx of [-7.55, -6.1, -4.65]) {
      const mull = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.3, 0.08)), matDarkMetal);
      mull.position.set(mx, 1.7, -2.0);
      root.add(mull);
    }
    addWall(-3.2, -2.0, -0.6, -2.0, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_seclusion_entry', 'x', 0.5, -2.0, 2.2, matMetal, 'Ward 2B & ECT Corridor', {
      doubleLeaf: true,
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addWall(1.6, -2.0, 2.5, -2.0, 3.6, matTealPeelWall);
    addRoomPlaque(0.5, 2.78, -1.86, 0, 'WARD 2B', 'ECT · HYDRO');

    // East wall into Ward 2A Acute Bay
    addWall(6.5, -2.0, 6.5, 3.05, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_ward2a_door', 'z', 6.5, 4.2, 2.3, matDoorSage, 'Ward 2A Acute Bay', {
      doubleLeaf: true,
      hasViewport: true,
      hollowViewport: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addWall(6.5, 5.35, 6.5, 10.5, 3.6, matTealPeelWall);
    addRoomPlaque(6.36, 2.78, 4.2, -Math.PI / 2, 'WARD 2A', 'BEDS 1–6');

    // Dayroom CRT Television corner & lounge furniture
    const tvStand = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.85, 0.72)), matDarkMetal);
    tvStand.position.set(-9.1, 0.425, 9.1);
    const tvBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.62, 0.56)), matDarkMetal);
    tvBody.position.set(-9.1, 1.16, 9.1);
    tvBody.rotation.y = Math.PI * 0.75;
    const tvScreenMat = track(
      new THREE.MeshStandardMaterial({
        map: track(createEegTraceTexture()),
        emissive: 0x3b6068,
        emissiveIntensity: 0.85,
        roughness: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const tvScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.6, 0.44)), tvScreenMat);
    tvScreen.position.set(-8.88, 1.16, 8.88);
    tvScreen.rotation.y = Math.PI * 0.75;
    root.add(tvStand, tvBody, tvScreen);
    colliders.push({ minX: -9.7, maxX: -8.5, minZ: 8.7, maxZ: 9.55, active: true });

    addWaitingBench(-5.8, 9.75, Math.PI, 2.4);
    addWaitingBench(0.2, 9.75, Math.PI, 2.4);
    addDesk(-2.4, 5.6, 0, true);
    addChair(-2.4, 4.75, 0);
    addChair(-2.4, 6.45, Math.PI);
    addDesk(2.6, 5.9, Math.PI / 2, true);
    addChair(1.75, 5.9, Math.PI / 2);
    addWheelchair(-5.6, 2.4, -0.7);
    addOverturnedChair(-0.4, 8.2, 0.85);
    addPigeonholeRack(4.6, -1.65, 0, 2.2, 2.1);
    addDebrisScatter(-1.5, 4.0, 3.5, 9);
    addStainDecal(-5.2, 0.012, 6.8, 1.8, 1.3, 0.4, 'rust');

    // D. ENCLOSED NURSES' OBSERVATION STATION (x: -10.5..-1.5, z: -9.5..-2.0)
    addWall(-10.5, -9.5, -10.5, -2.0, 3.6, matTealPeelWall);
    addWall(-1.5, -9.5, -1.5, -6.2, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_nurses_door', 'z', -1.5, -5.5, 1.4, matDoorSage, 'Nurses’ Observation Station', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addWall(-1.5, -4.8, -1.5, -2.0, 3.6, matTealPeelWall);
    addRoomPlaque(-1.36, 2.78, -5.5, Math.PI / 2, 'NURSES');

    // North observation window into ECT Suite
    addWall(-10.5, -9.5, -8.8, -9.5, 3.6, matTealPeelWall);
    addWall(-8.8, -9.5, -3.2, -9.5, 1.05, matTealPeelWall, true);
    addDoorLintel(-8.8, -9.5, -3.2, -9.5, 2.35, 3.6, matTealPeelWall);
    const ectObsGlass = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 1.3, 0.04)), matServiceGlass);
    ectObsGlass.position.set(-6.0, 1.7, -9.5);
    root.add(ectObsGlass);
    addBabyReflectionShadow(-6.0, 1.62, -9.44, 0);
    for (const mx of [-7.4, -6.0, -4.6]) {
      const mull = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.3, 0.08)), matDarkMetal);
      mull.position.set(mx, 1.7, -9.5);
      root.add(mull);
    }
    addWall(-3.2, -9.5, -1.5, -9.5, 3.6, matTealPeelWall);

    addDesk(-5.9, -3.2, Math.PI, true);
    addRotaryPhone(-6.4, 0.84, -3.15, 0.2);
    addNoteProp('note_2f_ward2b', 'LOG-15 // Ward 2B Seclusion Roster', -5.75, 0.84, -3.18, -0.15);
    addBatteryProp('bat_2f_wards', -5.15, 0.84, -3.25);
    addDesk(-6.0, -6.2, 0, true);
    addChair(-6.0, -7.0, 0);
    addMedicalCabinet(-9.95, -4.0, Math.PI / 2);
    addFilingCabinet(-9.95, -6.2, Math.PI / 2);
    addFilingCabinet(-9.95, -7.6, Math.PI / 2);
    addFloorToCeilingShelves(-3.4, -7.9, 2.6, 0, 2.8);

    // E. ELECTROSHOCK (ECT) & RESTRAINT TREATMENT SUITE (x: -10.5..-1.5, z: -18.0..-9.5)
    addWall(-10.5, -18.0, -10.5, -9.5, 3.6, matTealPeelWall);
    addWall(-10.5, -18.0, -1.5, -18.0, 3.6, matTealPeelWall);
    addWall(-1.5, -18.0, -1.5, -14.2, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_ect_door', 'z', -1.5, -13.5, 1.4, matMetal, 'ECT & Restraint Treatment Suite', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addWall(-1.5, -12.8, -1.5, -9.5, 3.6, matTealPeelWall);
    addRoomPlaque(-1.36, 2.78, -13.5, Math.PI / 2, 'ECT SUITE', '209');

    // Central padded treatment table & leather restraint straps
    const ectFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.82, 2.35)), matStainless);
    ectFrame.position.set(-6.0, 0.41, -14.0);
    const ectPad = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.14, 2.3)), matDarkMetal);
    ectPad.position.set(-6.0, 0.88, -14.0);
    root.add(ectFrame, ectPad);
    colliders.push({ minX: -6.62, maxX: -5.38, minZ: -15.25, maxZ: -12.75, active: true });
    for (const sz of [-14.7, -14.0, -13.2]) {
      const strap = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.04, 0.11)), matVintageBronze);
      strap.position.set(-6.0, 0.96, sz);
      root.add(strap);
    }

    // Electroshock console cart & Mayo instrument tray
    const ectCart = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 1.08, 0.65)), matDarkMetal);
    ectCart.position.set(-7.6, 0.54, -14.1);
    const ectDialPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.42, 0.46)), matStainless);
    ectDialPanel.position.set(-7.6, 1.28, -14.1);
    const ectDial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12)), matAmber);
    ectDial.rotation.z = Math.PI / 2;
    ectDial.position.set(-7.25, 1.32, -14.1);
    root.add(ectCart, ectDialPanel, ectDial);
    colliders.push({ minX: -8.08, maxX: -7.12, minZ: -14.48, maxZ: -13.72, active: true });
    addMayoInstrumentTray(-4.4, -13.8, -0.35);
    addIvStand(-4.5, -15.0);
    addSinkWithMirror(-10.42, -16.2, Math.PI / 2);
    addMedicalCabinet(-8.6, -17.45, 0);
    addStainDecal(-6.0, 0.012, -14.0, 2.1, 1.8, 0.2, 'blood');

    // F. NORTH CROSS-HALLWAY (x: -1.5..+2.5, z: -18.0..-2.0)
    addWall(-1.5, -18.0, 2.5, -18.0, 3.6, matTealPeelWall);
    addWall(2.5, -18.0, 2.5, -11.5, 3.6, matTealPeelWall);
    addOpenDoorway('z', 2.5, -10.0, 3.0, matTealPeelWall);
    addWall(2.5, -8.5, 2.5, -2.0, 3.6, matTealPeelWall);
    addHangingSign(2.3, 3.06, -10.0, -Math.PI / 2, 'SECLUSION 2B ->');
    addCorridorHandrail(-1.36, -12.4, -1.36, -6.5, 0.96);

    // G. ENLARGED WARD 2B SECLUSION GALLERY & 6 UPGRADED CELLS (x: +2.5..+17.5)
    // Outer north/south bounds (z = -18.0 and z = -2.0)
    addWall(2.5, -18.0, 17.5, -18.0, 3.6, matTealPeelWall);
    addWall(2.5, -2.0, 17.5, -2.0, 3.6, matTealPeelWall);

    // Cell side partitions at x = 7.5, 12.5, 17.5 (North cells z:-18..-12, South cells z:-8..-2)
    for (const cx of [7.5, 12.5, 17.5]) {
      addWall(cx, -18.0, cx, -12.0, 3.6, matTealPeelWall);
      addWall(cx, -8.0, cx, -2.0, 3.6, matTealPeelWall);
    }

    // North Seclusion Cells Corridor Wall (z = -12.0, doors centered at x = 5.0, 10.0, 15.0, width = 1.45m)
    addWall(2.5, -12.0, 4.275, -12.0, 3.6, matTealPeelWall);
    addWall(5.725, -12.0, 9.275, -12.0, 3.6, matTealPeelWall);
    addWall(10.725, -12.0, 14.275, -12.0, 3.6, matTealPeelWall);
    addWall(15.725, -12.0, 17.5, -12.0, 3.6, matTealPeelWall);

    // South Seclusion Cells Corridor Wall (z = -8.0, doors centered at x = 5.0, 10.0, 15.0, width = 1.45m)
    addWall(2.5, -8.0, 4.275, -8.0, 3.6, matTealPeelWall);
    addWall(5.725, -8.0, 9.275, -8.0, 3.6, matTealPeelWall);
    addWall(10.725, -8.0, 14.275, -8.0, 3.6, matTealPeelWall);
    addWall(15.725, -8.0, 17.5, -8.0, 3.6, matTealPeelWall);

    // Padded Cell Liners for all 6 enlarged 5.0m x 6.0m cells
    addPaddedCellLiner(2.5, 7.5, -18.0, -12.0, 'south', 5.0, 1.45); // 2B-1
    addPaddedCellLiner(7.5, 12.5, -18.0, -12.0, 'south', 10.0, 1.45); // 2B-2
    addPaddedCellLiner(12.5, 17.5, -18.0, -12.0, 'south', 15.0, 1.45); // 2B-3
    addPaddedCellLiner(2.5, 7.5, -8.0, -2.0, 'north', 5.0, 1.45); // 2B-4
    addPaddedCellLiner(7.5, 12.5, -8.0, -2.0, 'north', 10.0, 1.45); // 2B-5
    addPaddedCellLiner(12.5, 17.5, -8.0, -2.0, 'north', 15.0, 1.45); // 2B-6

    // Upgraded Heavy Steel Doors with See-Through Glass Viewports
    addSwingingDoor('swing_mw_cell_2b1', 'x', 5.0, -12.0, 1.45, matMetal, 'Seclusion Cell 2B-1', {
      hasViewport: true,
      hollowViewport: true,
      startOpen: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_mw_cell_2b2', 'x', 10.0, -12.0, 1.45, matMetal, 'Seclusion Cell 2B-2', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_mw_cell_2b3', 'x', 15.0, -12.0, 1.45, matMetal, 'Seclusion Cell 2B-3', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_mw_cell_2b4', 'x', 5.0, -8.0, 1.45, matMetal, 'Seclusion Cell 2B-4', {
      hasViewport: true,
      hollowViewport: true,
      locked: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_mw_cell_2b5', 'x', 10.0, -8.0, 1.45, matMetal, 'Seclusion Cell 2B-5', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addSwingingDoor('swing_mw_cell_2b6', 'x', 15.0, -8.0, 1.45, matMetal, 'Seclusion Cell 2B-6', {
      hasViewport: true,
      hollowViewport: true,
      locked: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });

    addRoomPlaque(5.0, 2.78, -11.86, 0, 'CELL 2B-1', 'OBSERVATION');
    addRoomPlaque(10.0, 2.78, -11.86, 0, 'CELL 2B-2', 'PADDING');
    addRoomPlaque(15.0, 2.78, -11.86, 0, 'CELL 2B-3', 'ISOLATION');
    addRoomPlaque(5.0, 2.78, -8.14, Math.PI, 'CELL 2B-4', 'DO NOT OPEN');
    addRoomPlaque(10.0, 2.78, -8.14, Math.PI, 'CELL 2B-5', 'RESTRAINT');
    addRoomPlaque(15.0, 2.78, -8.14, Math.PI, 'CELL 2B-6', 'SEALED');

    // Bolted psychiatric beds, tamper-proof sanitary combos, bolted desks, trays & ceiling vents for Cells 2B-1..2B-6
    for (const cell of [
      { cx: 5.0, row: 'north' as const, messy: false, flippedPillow: false, blanketColor: 'teal' as const, hasLinen: true, hasSheet: false, messyTray: false },
      { cx: 10.0, row: 'north' as const, messy: true, flippedPillow: true, blanketColor: 'cobalt' as const, hasLinen: true, hasSheet: false, messyTray: true },
      { cx: 15.0, row: 'north' as const, messy: false, flippedPillow: false, blanketColor: 'teal' as const, hasLinen: true, hasSheet: false, messyTray: false },
      { cx: 5.0, row: 'south' as const, messy: true, flippedPillow: true, blanketColor: 'cobalt' as const, hasLinen: false, hasSheet: true, messyTray: true },
      { cx: 10.0, row: 'south' as const, messy: false, flippedPillow: false, blanketColor: 'teal' as const, hasLinen: true, hasSheet: true, messyTray: false },
      { cx: 15.0, row: 'south' as const, messy: true, flippedPillow: false, blanketColor: 'cobalt' as const, hasLinen: true, hasSheet: false, messyTray: true },
    ]) {
      const isNorth = cell.row === 'north';
      const bedZ = isNorth ? -16.68 : -3.32;
      const bedRot = isNorth ? 0 : Math.PI;
      const sanZ = isNorth ? -17.55 : -2.45;
      const sanRot = isNorth ? 0 : Math.PI;
      const deskZ = isNorth ? -14.7 : -5.3;
      const ventZ = isNorth ? -16.55 : -3.45;

      addPsychiatricBed(cell.cx - 1.7, bedZ, bedRot, {
        messy: cell.messy,
        flippedPillow: cell.flippedPillow,
        blanketColor: cell.blanketColor,
      });
      addSeclusionSanitaryUnit(cell.cx + 1.68, sanZ, sanRot);
      addBoltedCellDesk(cell.cx + 2.0, deskZ, -Math.PI / 2, {
        hasTray: true,
        hasCup: true,
        hasLinen: cell.hasLinen,
        hasSheet: cell.hasSheet,
        messyTray: cell.messyTray,
      });
      addCellCeilingVent(cell.cx, ventZ, bedRot);
    }

    // Interior cell props & spooky details visible through the door glass
    addNoteProp('note_mw_segregation', 'Ward 2A/2B Segregation Audit (LOG-19)', 6.96, 0.77, -14.44, -Math.PI / 2);
    addStainDecal(5.0, 0.012, -14.8, 1.4, 1.2, 0.3, 'blood');
    // Tampered Cell 2B-2 latch plate & tucked linen evidence beside bed plinth
    const priedLatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.02, 0.055)), matBrass);
    priedLatch.position.set(9.42, 0.015, -12.34);
    priedLatch.rotation.y = 0.5;
    const cell2b2Cloth = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.08, 0.2)), matPaper);
    cell2b2Cloth.position.set(8.88, 0.045, -16.8);
    cell2b2Cloth.rotation.y = -0.35;
    root.add(priedLatch, cell2b2Cloth);
    addOverturnedChair(10.0, -15.4, 0.7);
    addBatteryProp('bat_mw_cell2b3', 16.95, 0.763, -14.32);
    addOverturnedChair(14.6, -5.1, -0.5);
    addStainDecal(15.0, 0.012, -5.0, 1.6, 1.3, -0.2, 'blood');
    // Bloody dragged hand-smudges on padded walls of Seclusion Cells 2B-2, 2B-4, 2B-6 (1976-Delta trauma)
    addHandSmudgeDecal(7.64, 1.42, -14.8, Math.PI / 2);
    addHandSmudgeDecal(7.36, 1.38, -5.1, -Math.PI / 2);
    addHandSmudgeDecal(17.36, 1.45, -4.8, -Math.PI / 2);
    addMarbasAnchor('marbas_mental_ward', 15.0, -10.0, -Math.PI / 2, false);

    // H. LINEN ROOM, EAST CONNECTOR & EXPANDED HYDROTHERAPY BAY (x: +17.5..+28.5)
    addWall(17.5, -18.0, 21.5, -18.0, 3.6, matTealPeelWall);
    addWall(17.5, -12.0, 18.8, -12.0, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_linen', 'x', 19.5, -12.0, 1.4, matDoorSage, 'Restraint & Sterile Linen Room', {
      hasViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addWall(20.2, -12.0, 21.5, -12.0, 3.6, matTealPeelWall);
    addFloorToCeilingShelves(18.2, -15.0, 4.4, Math.PI / 2, 2.9);
    addFloorToCeilingShelves(20.8, -15.0, 4.4, Math.PI / 2, 2.9);
    addDesk(19.5, -17.0, 0, true);
    addBatteryProp('bat_mw_linen', 19.5, 0.84, -17.0);

    // East wall into Hydrotherapy Bay (open archway at z = -10.0)
    addWall(21.5, -18.0, 21.5, -11.2, 3.6, matTileWall);
    addOpenDoorway('z', 21.5, -10.0, 2.4, matTileWall);
    addWall(21.5, -8.8, 21.5, -2.0, 3.6, matTileWall);
    addRoomPlaque(21.36, 2.78, -10.0, -Math.PI / 2, 'HYDROTHERAPY');

    // South wall of East Connector into Ward 2A Acute Bay
    addWall(17.5, -2.0, 18.4, -2.0, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_ward2a_north', 'x', 19.5, -2.0, 2.2, matDoorSage, 'Ward 2A North Entrance', {
      doubleLeaf: true,
      hasViewport: true,
      hollowViewport: true,
      swingDir: 1,
      lintelMat: matTealPeelWall,
    });
    addWall(20.6, -2.0, 21.5, -2.0, 3.6, matTealPeelWall);

    // Expanded Hydrotherapy & Wet-Pack Bay (x: +21.5..+28.5, z: -18.0..-2.0)
    addWall(21.5, -18.0, 28.5, -18.0, 3.6, matTileWall);
    addWall(28.5, -18.0, 28.5, -2.0, 3.6, matTileWall);
    addWall(21.5, -2.0, 28.5, -2.0, 3.6, matTileWall);
    addBathTubAndSinks(25.2, -5.0, Math.PI / 2);
    addBathTubAndSinks(25.2, -10.0, Math.PI / 2);
    addBathTubAndSinks(25.2, -15.0, Math.PI / 2);
    addSinkWithMirror(23.5, -2.08, Math.PI);
    addDiagnosticTrolley(22.6, -15.2, 0);
    addStainDecal(24.8, 0.012, -10.0, 2.4, 2.0, 0.15, 'rust');
    addStainDecal(24.6, 0.012, -5.2, 1.9, 1.6, -0.3, 'rust');

    // I. WARD 2A ACUTE INPATIENT DORMITORY (x: +6.5..+21.5, z: -2.0..+10.5)
    addWall(21.5, -2.0, 21.5, 10.5, 3.6, matTealPeelWall);
    addWall(6.5, 10.5, 6.75, 10.5, 3.6, matTealPeelWall);
    addSwingingDoor('swing_mw_washroom', 'x', 7.45, 10.5, 1.4, matDoorSage, 'Shared Washroom', {
      hasViewport: true,
      hollowViewport: true,
      swingDir: -1,
      lintelMat: matTealPeelWall,
    });
    addWall(8.15, 10.5, 21.5, 10.5, 3.6, matTealPeelWall);
    addRoomPlaque(7.45, 2.78, 10.36, Math.PI, 'WASHROOM');
    addBoardedWindow(11.0, 1.85, 10.38, Math.PI, 2.2, 1.55, true);
    addBoardedWindow(16.5, 1.85, 10.38, Math.PI, 2.2, 1.55, true);
    addBoardedWindow(21.38, 1.85, 2.0, -Math.PI / 2, 2.1, 1.55, true);
    addBoardedWindow(21.38, 1.85, 7.0, -Math.PI / 2, 2.1, 1.55, true);

    // 6 Inpatient Beds + Privacy Curtains + Washroom Alcove (mixed unsegregated housing clues)
    for (const bx of [9.2, 12.9, 16.6]) {
      addHospitalBed(bx, 0.2, 0, true);
      addHospitalBed(bx, 8.2, Math.PI, true);
      addIvStand(bx + 1.15, 0.65);
    }
    addPrivacyCurtainDivider(11.05, 0.2, 2.4, Math.PI / 2);
    addPrivacyCurtainDivider(14.75, 0.2, 2.4, Math.PI / 2);
    addPrivacyCurtainDivider(11.05, 8.2, 2.4, Math.PI / 2);
    const ward2aSkewCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(2.25, 2.02)), matCurtain);
    ward2aSkewCurtain.position.set(14.75, 1.48, 8.2);
    ward2aSkewCurtain.rotation.y = Math.PI / 2 - 0.16;
    const ward2aSkewRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 2.4, 8)), matStainless);
    ward2aSkewRail.rotation.x = Math.PI / 2;
    ward2aSkewRail.position.set(14.75, 2.52, 8.2);
    root.add(ward2aSkewCurtain, ward2aSkewRail);
    addNightstand(11.05, -1.25, 0);
    addNightstand(14.75, -1.25, 0);
    // Alternating mixed-gender garment folds on Ward 2A nightstands & subtle IR clue
    const garmentA = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.06, 0.2)), matCobalt);
    garmentA.position.set(11.05, 0.78, -1.25);
    const garmentB = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.06, 0.2)), matCreamPanel);
    garmentB.position.set(14.75, 0.78, -1.25);
    root.add(garmentA, garmentB);
    addTippedGurney(12.2, 4.3, 0.28);
    addWheelchair(16.4, 4.6, -1.2);
    addSinkWithMirror(21.42, 9.2, -Math.PI / 2);
    addCorridorHandrail(8.6, 10.36, 20.5, 10.36, 0.96);

    // I2. MENTAL WARD SHARED UNSEGREGATED WASHROOM (x: +1.8..+10.4, z: +10.5..+17.2)
    // Accessible via a single swinging door from Ward 2A Dormitory (x = 7.45)
    addWall(1.8, 10.5, 1.8, 17.2, 3.6, matTileWall);
    addWall(10.4, 10.5, 10.4, 17.2, 3.6, matTileWall);
    addWall(1.8, 17.2, 10.4, 17.2, 3.6, matTileWall);
    for (const [lx1, lx2] of [
      [1.8, 6.75],
      [8.15, 10.4],
    ] as const) {
      const liner = new THREE.Mesh(
        track(new THREE.BoxGeometry(lx2 - lx1, 3.58, 0.024)),
        matTileWall
      );
      liner.position.set((lx1 + lx2) / 2, 1.79, 10.602);
      root.add(liner);
    }

    // West Wall: 3 Anti-Ligature Stainless Washbasins & Shatterproof Mirrors + Sanitary Bin
    for (const sz of [11.9, 13.3, 14.7]) {
      addSinkWithMirror(1.9, sz, Math.PI / 2);
    }
    const mwSanBin = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.46, 0.24)), matStainless);
    mwSanBin.position.set(2.14, 0.23, 15.85);
    root.add(mwSanBin);

    // East Wall: Side-by-side Unsegregated Urinals & Open Observation Toilets (No Stall Doors)
    for (const uz of [11.75, 12.85]) {
      addMaleUrinal(10.22, uz, -Math.PI / 2);
    }
    for (const pz of [11.2, 12.3, 13.4]) {
      const uDiv = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 1.28, 0.045)), matStainless);
      uDiv.position.set(10.08, 1.12, pz);
      root.add(uDiv);
    }
    for (const tz of [14.3, 15.7]) {
      addBathroomFixture(9.88, tz, -Math.PI / 2);
    }
    for (const pz of [13.6, 15.0, 16.4]) {
      const tPart = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 1.55, 0.055)), matStainless);
      tPart.position.set(9.64, 0.775, pz);
      root.add(tPart);
      colliders.push({ minX: 8.95, maxX: 10.35, minZ: pz - 0.06, maxZ: pz + 0.06, active: true });
    }
    const mwTornRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 1.18, 8)), matStainless);
    mwTornRod.rotation.z = Math.PI / 2;
    mwTornRod.rotation.y = 0.34;
    mwTornRod.position.set(8.85, 0.018, 15.55);
    root.add(mwTornRod);

    // South Wet Shower Bay (x: 3.4..8.4, z: 15.3..17.1) with Overhead Plumbing & Drains
    for (const bx of [3.4, 8.4]) {
      const splashWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.05, 1.65)), matTileWall);
      splashWall.position.set(bx, 1.025, 16.28);
      root.add(splashWall);
      colliders.push({ minX: bx - 0.08, maxX: bx + 0.08, minZ: 15.44, maxZ: 17.12, active: true });
    }
    const showerHeaderPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 4.9, 10)), matStainless);
    showerHeaderPipe.rotation.z = Math.PI / 2;
    showerHeaderPipe.position.set(5.9, 2.38, 16.96);
    root.add(showerHeaderPipe);
    for (const sx of [4.4, 5.9, 7.4]) {
      const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8)), matStainless);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(sx, 2.34, 16.86);
      const head = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.022, 0.06, 10)), matStainless);
      head.rotation.x = 0.55;
      head.position.set(sx, 2.31, 16.75);
      const drain = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.014, 0.32)), matDarkMetal);
      drain.position.set(sx, 0.008, 16.25);
      root.add(arm, head, drain);
    }
    const mwShowerCurtain = new THREE.Mesh(track(new THREE.PlaneGeometry(1.42, 1.9)), matCurtain);
    mwShowerCurtain.position.set(3.54, 1.15, 16.18);
    mwShowerCurtain.rotation.y = Math.PI / 2 - 0.14;
    root.add(mwShowerCurtain);

    // Center Changing Bench with Mixed Patient Garments, Battery & Subtle IR Clue
    const mwBenchTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.72, 0.055, 0.44)), matWood);
    mwBenchTop.position.set(5.6, 0.44, 13.15);
    const mwBenchLegL = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.42, 0.4)), matDarkMetal);
    mwBenchLegL.position.set(4.92, 0.21, 13.15);
    const mwBenchLegR = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.42, 0.4)), matDarkMetal);
    mwBenchLegR.position.set(6.28, 0.21, 13.15);
    const mwFoldMale = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.06, 0.2)), matCobalt);
    mwFoldMale.position.set(5.1, 0.5, 13.14);
    const mwFoldFemale = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.06, 0.2)), matCreamPanel);
    mwFoldFemale.position.set(6.08, 0.5, 13.16);
    root.add(mwBenchTop, mwBenchLegL, mwBenchLegR, mwFoldMale, mwFoldFemale);
    colliders.push({ minX: 4.72, maxX: 6.48, minZ: 12.9, maxZ: 13.4, active: true });

    addBatteryProp('bat_mw_washroom', 5.58, 0.47, 13.15);
    addStainDecal(5.9, 0.012, 16.0, 2.6, 1.5, 0.12, 'rust');
    addStainDecal(2.55, 0.012, 13.3, 1.1, 1.8, 0.05, 'rust');

    // J. MENTAL WARD REALISTIC LOCAL LIGHT POOLS + AMBER BULKHEADS
    addAmberBulkhead(-14.2, 2.9, 4.88, Math.PI, 0.64, 7.8, {
      emergency: true,
      roomBounds: [{ minX: -18.0, maxX: -10.5, minZ: -2.0, maxZ: 5.0 }],
    });
    addAmberBulkhead(-2.0, 2.9, 10.38, Math.PI, 0.68, 8.2, {
      emergency: false,
      roomBounds: [{ minX: -10.5, maxX: 6.5, minZ: -2.0, maxZ: 10.5 }],
    });
    addAmberBulkhead(7.45, 2.9, 10.62, 0, 0.58, 7.4, {
      emergency: false,
      roomBounds: [{ minX: 1.8, maxX: 10.4, minZ: 10.5, maxZ: 17.2 }],
    });
    addAmberBulkhead(13.5, 2.9, 10.38, Math.PI, 0.66, 8.2, {
      emergency: false,
      roomBounds: [{ minX: 6.5, maxX: 21.5, minZ: -2.0, maxZ: 10.5 }],
    });
    addAmberBulkhead(21.5, 2.9, -10.0, Math.PI / 2, 0.64, 7.8, {
      emergency: false,
      roomBounds: [{ minX: 21.5, maxX: 28.5, minZ: -18.0, maxZ: -2.0 }],
    });
    addAmberBulkhead(-6.0, 2.9, -17.88, 0, 0.6, 7.6, {
      emergency: false,
      roomBounds: [{ minX: -10.5, maxX: -1.5, minZ: -18.0, maxZ: -9.5 }],
    });

    // CRT TV pale cyan glow
    addFlickerLight(-8.7, 1.25, 8.7, 0.72, 4.8, 6.2, false, {
      circuitId: 'circuit_mw_dayroom',
      initialOn: swMwDayroomOn,
      color: 0x9edbe6,
      decay: 1.9,
      unstableFlicker: false,
    });

    // Airlock & Dayroom & Nurses Station Lights
    addFlickerLight(-14.2, 3.35, 1.5, 1.9, 10.4, 1.5, true, {
      circuitId: 'circuit_mw_dayroom',
      initialOn: swMwDayroomOn,
      color: 0xe6ead6,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -18.0, maxX: -10.5, minZ: -2.0, maxZ: 5.0 }],
    });
    for (const [lx, lz] of [
      [-6.0, 2.0],
      [2.0, 2.0],
      [-5.5, 7.2],
      [2.2, 7.2],
    ]) {
      addFlickerLight(lx, 3.35, lz, 1.95, 11.0, 1.6, true, {
        circuitId: 'circuit_mw_dayroom',
        initialOn: swMwDayroomOn,
        color: 0xe2e8d4,
        decay: 1.88,
        unstableFlicker: true,
        roomBounds: [{ minX: -10.5, maxX: 6.5, minZ: -2.0, maxZ: 10.5 }],
      });
    }
    addFlickerLight(-6.0, 3.35, -5.8, 1.95, 10.4, 1.5, true, {
      circuitId: 'circuit_mw_dayroom',
      initialOn: swMwDayroomOn,
      color: 0xe8ead6,
      decay: 1.88,
      unstableFlicker: true,
      roomBounds: [{ minX: -10.5, maxX: -1.5, minZ: -9.5, maxZ: -2.0 }],
    });

    // ECT Suite, Ward 2A & Shared Unsegregated Washroom Lights
    addFlickerLight(-6.0, 2.35, -14.0, 2.55, 10.2, 1.9, true, {
      circuitId: 'circuit_mw_wards',
      initialOn: swMwWardsOn,
      color: 0xf7e8c0,
      decay: 1.85,
      circularSurgicalHood: true,
      hangingCordLen: 1.2,
      unstableFlicker: true,
      roomBounds: [{ minX: -10.5, maxX: -1.5, minZ: -18.0, maxZ: -9.5 }],
    });
    for (const [lx, lz] of [
      [10.8, 2.2],
      [17.5, 2.2],
      [10.8, 7.5],
      [17.5, 7.5],
    ]) {
      addFlickerLight(lx, 3.35, lz, 1.9, 11.0, 1.65, true, {
        circuitId: 'circuit_mw_wards',
        initialOn: swMwWardsOn,
        color: 0xdce6d6,
        decay: 1.88,
        unstableFlicker: true,
        roomBounds: [{ minX: 6.5, maxX: 21.5, minZ: -2.0, maxZ: 10.5 }],
      });
    }
    for (const [wx, wz] of [
      [4.1, 13.9],
      [8.2, 13.7],
    ]) {
      addFlickerLight(wx, 3.35, wz, 1.85, 9.8, 1.75, true, {
        circuitId: 'circuit_mw_wards',
        initialOn: swMwWardsOn,
        color: 0xd9e8de,
        decay: 1.9,
        unstableFlicker: true,
        roomBounds: [{ minX: 1.8, maxX: 10.4, minZ: 10.5, maxZ: 17.2 }],
      });
    }

    // Cross-Hall, Ward 2B Gallery, East Connector, Linen & Hydrotherapy Lights
    addFlickerLight(0.5, 3.35, -6.5, 1.8, 10.4, 1.7, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xdce6d4,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: -1.5, maxX: 2.5, minZ: -18.0, maxZ: -2.0 }],
    });
    addFlickerLight(0.5, 3.35, -13.5, 1.8, 10.4, 1.75, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xdce6d4,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: -1.5, maxX: 2.5, minZ: -18.0, maxZ: -2.0 }],
    });
    for (const gx of [5.0, 10.0, 15.0, 19.5]) {
      addFlickerLight(gx, 3.35, -10.0, 1.85, 10.2, 1.8, true, {
        circuitId: 'circuit_mw_seclusion',
        initialOn: swMwSeclusionOn,
        color: 0xd8e4d4,
        decay: 1.88,
        unstableFlicker: true,
        roomBounds: [{ minX: 2.5, maxX: 21.5, minZ: -12.0, maxZ: -8.0 }],
      });
    }
    addFlickerLight(19.5, 3.35, -15.0, 1.75, 9.6, 1.6, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xe6ead6,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 17.5, maxX: 21.5, minZ: -18.0, maxZ: -12.0 }],
    });
    addFlickerLight(19.5, 3.35, -5.0, 1.75, 9.6, 1.6, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xe6ead6,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 17.5, maxX: 21.5, minZ: -8.0, maxZ: -2.0 }],
    });

    // Individual overhead fixture inside EVERY enlarged seclusion cell (2B-4 keeps a lone dim pilot visible through glass)
    for (const [cx, cz, alwaysLit] of [
      [5.0, -15.0, false],
      [10.0, -15.0, false],
      [15.0, -15.0, false],
      [5.0, -5.0, true],
      [10.0, -5.0, false],
      [15.0, -5.0, false],
    ] as const) {
      addFlickerLight(cx, 3.35, cz, 1.7, 9.2, 1.5, true, {
        circuitId: 'circuit_mw_seclusion',
        initialOn: swMwSeclusionOn || alwaysLit,
        color: 0xe4e8d8,
        decay: 1.9,
        emergencyIntensity: alwaysLit ? 0.45 : 0,
        unstableFlicker: true,
        roomBounds: [{ minX: cx - 2.5, maxX: cx + 2.5, minZ: cz - 3.0, maxZ: cz + 3.0 }],
      });
    }

    // Hydrotherapy Bay Lights
    addFlickerLight(25.0, 3.35, -6.0, 1.85, 10.6, 1.9, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xc2eaf2,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 21.5, maxX: 28.5, minZ: -18.0, maxZ: -2.0 }],
    });
    addFlickerLight(25.0, 3.35, -14.0, 1.85, 10.6, 2.0, true, {
      circuitId: 'circuit_mw_seclusion',
      initialOn: swMwSeclusionOn,
      color: 0xc2eaf2,
      decay: 1.88,
      unstableFlicker: true,
      fixtureRotY: Math.PI / 2,
      roomBounds: [{ minX: 21.5, maxX: 28.5, minZ: -18.0, maxZ: -2.0 }],
    });
  } else if (zoneId === 'basement_service') {
    // ==========================================================================
    // STANDALONE INTERIOR: SUB-LEVEL B1-EAST — CENTRAL SUPPLY, ARCHIVES & FREIGHT ANNEX
    // Completely isolated from the Utility Plant Basement (sealed 1974 bulkhead at x = -23.0).
    // Reached exclusively via the large Staff Service / Freight Elevator from Floor 1F.
    // 10 Named Spaces | Span X: -23.0..+19.0 (42m), Z: -12.0..+14.0 (26m)
    // ==========================================================================
    spawnPos = new THREE.Vector3(13.0, 1.65, 11.9);
    spawnYaw = 0; // Facing North out of the Freight Elevator cab into Receiving Bay

    surfaceZones.push({ minX: -18.0, maxX: -9.0, minZ: 2.6, maxZ: 11.0, surface: 'water' });
    surfaceZones.push({ minX: 0.0, maxX: 8.0, minZ: 2.6, maxZ: 10.0, surface: 'tile' });
    surfaceZones.push({ minX: -23.0, maxX: 19.0, minZ: -12.0, maxZ: 14.0, surface: 'concrete' });

    // Local composite prop helpers (grounded bottom-center pivots, shared PBR materials)
    const addPalletCrateStack = (px: number, pz: number, rotY = 0, tiers = 2, crateTint: 'wood' | 'cream' | 'teal' = 'wood') => {
      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      g.rotation.y = rotY;
      const pallet = new THREE.Mesh(track(new THREE.BoxGeometry(1.24, 0.12, 1.04)), matWood);
      pallet.position.y = 0.06;
      g.add(pallet);
      for (const sx of [-0.46, 0, 0.46]) {
        const slat = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.025, 1.04)), matDarkMetal);
        slat.position.set(sx, 0.125, 0);
        g.add(slat);
      }
      const cMat = crateTint === 'cream' ? matCreamPanel : crateTint === 'teal' ? matDoorSage : matMahogany;
      const c1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.48, 0.46)), cMat);
      c1.position.set(-0.28, 0.37, -0.22);
      const c2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.44, 0.48)), matCreamPanel);
      c2.position.set(0.29, 0.35, 0.18);
      const c3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.38, 0.4)), matWood);
      c3.position.set(-0.26, 0.32, 0.25);
      g.add(c1, c2, c3);
      if (tiers >= 2) {
        const t1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.4, 0.42)), cMat);
        t1.position.set(-0.24, 0.81, -0.18);
        t1.rotation.y = 0.08;
        const t2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.36, 0.38)), matTapeLabel);
        t2.position.set(0.28, 0.75, 0.16);
        t2.rotation.y = -0.12;
        g.add(t1, t2);
      }
      root.add(g);
      colliders.push({ minX: px - 0.65, maxX: px + 0.65, minZ: pz - 0.56, maxZ: pz + 0.56, active: true });
    };

    const addIndustrialRack = (rx: number, rz: number, rotY = 0, len = 3.2, withBankerBoxes = false) => {
      const g = new THREE.Group();
      g.position.set(rx, 0, rz);
      g.rotation.y = rotY;
      const depth = 0.76;
      const h = 2.55;
      for (const sx of [-len / 2 + 0.04, 0, len / 2 - 0.04]) {
        for (const sz of [-depth / 2 + 0.04, depth / 2 - 0.04]) {
          const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, h, 0.055)), matDarkMetal);
          post.position.set(sx, h / 2, sz);
          g.add(post);
        }
      }
      for (const sy of [0.22, 0.96, 1.72, 2.46]) {
        const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.045, depth)), matMetal);
        shelf.position.y = sy;
        g.add(shelf);
        if (sy < 2.2) {
          const slots = Math.max(2, Math.floor(len / 0.62));
          for (let i = 0; i < slots; i++) {
            const bx = -len / 2 + 0.34 + i * ((len - 0.68) / Math.max(1, slots - 1));
            if (withBankerBoxes) {
              const box = new THREE.Mesh(
                track(new THREE.BoxGeometry(0.42, 0.32, 0.52)),
                i % 3 === 0 ? matTapeLabel : matCreamPanel
              );
              box.position.set(bx, sy + 0.18, ((i + Math.round(sy * 3)) % 2 === 0 ? 0.04 : -0.04));
              box.rotation.y = ((i % 3) - 1) * 0.04;
              const lid = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.04, 0.54)), matPaper);
              lid.position.set(bx, sy + 0.35, box.position.z);
              const label = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.09, 0.01)), matDarkMetal);
              label.position.set(bx, sy + 0.19, box.position.z + 0.265);
              g.add(box, lid, label);
            } else {
              const hBox = 0.28 + ((i * 7 + Math.round(sy * 5)) % 3) * 0.1;
              const matC = i % 3 === 0 ? matDoorSage : i % 2 === 0 ? matCreamPanel : matWood;
              const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, hBox, 0.5)), matC);
              box.position.set(bx, sy + hBox / 2 + 0.02, 0);
              g.add(box);
            }
          }
        }
      }
      root.add(g);
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = isRot ? depth / 2 + 0.04 : len / 2 + 0.04;
      const hd = isRot ? len / 2 + 0.04 : depth / 2 + 0.04;
      colliders.push({ minX: rx - hw, maxX: rx + hw, minZ: rz - hd, maxZ: rz + hd, active: true });
    };

    const addSteelDrum = (dx: number, dz: number, bodyMat: THREE.Material) => {
      const g = new THREE.Group();
      g.position.set(dx, 0, dz);
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 14)), bodyMat);
      body.position.y = 0.44;
      const band1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.304, 0.304, 0.04, 14)), matHazardYellow);
      band1.position.y = 0.62;
      const band2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.304, 0.304, 0.04, 14)), matDarkMetal);
      band2.position.y = 0.28;
      const bung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8)), matStainless);
      bung.position.set(0.12, 0.89, 0.04);
      g.add(body, band1, band2, bung);
      root.add(g);
      colliders.push({ minX: dx - 0.32, maxX: dx + 0.32, minZ: dz - 0.32, maxZ: dz + 0.32, active: true });
    };

    const addHandTruck = (hx: number, hz: number, rotY: number) => {
      const g = new THREE.Group();
      g.position.set(hx, 0, hz);
      g.rotation.y = rotY;
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.025, 0.34)), matDarkMetal);
      plate.position.set(0, 0.02, 0.12);
      for (const sx of [-0.22, 0.22]) {
        const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 1.28, 8)), matFireRed);
        rail.position.set(sx, 0.64, -0.04);
        rail.rotation.x = -0.14;
        const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12)), matLiftRubberBumper);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx + (sx < 0 ? -0.04 : 0.04), 0.11, -0.08);
        g.add(rail, wheel);
      }
      for (const hy of [0.36, 0.72, 1.08]) {
        const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.032, 0.022)), matFireRed);
        bar.position.set(0, hy, -0.04 - (hy - 0.64) * 0.14);
        g.add(bar);
      }
      root.add(g);
    };

    const addB1Threshold = (axis: 'x' | 'z', cx: number, cz: number, len: number) => {
      const m = new THREE.Mesh(
        track(new THREE.BoxGeometry(axis === 'x' ? len : 0.22, 0.016, axis === 'x' ? 0.22 : len)),
        matStainless
      );
      m.position.set(cx, 0.008, cz);
      root.add(m);
    };

    // Floors & Ceilings (disjoint rectangles, zero Z-fighting)
    addFloorCeiling(-23.0, 19.0, -2.6, 2.6, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Bulkhead Bay + Central Service Gallery
    addFloorCeiling(8.0, 19.0, 2.6, 10.0, matConcrete, true, 3.6, 0, matCeilingConcrete); // Receiving Bay & Lift Vestibule
    addFloorCeiling(11.4, 14.6, 10.0, 13.8, matConcrete, true, 3.6, 0, matCeilingConcrete); // Staff Service Elevator Cab Shaft
    addFloorCeiling(14.6, 19.0, 10.0, 14.0, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Chemical & Cold Solvent Storage
    addFloorCeiling(0.0, 8.0, 2.6, 10.0, matTileFloor, true, 3.6, 0, matCeilingAcoustic); // Orderly Break & Locker Alcove
    addFloorCeiling(-9.0, 0.0, 2.6, 11.0, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Electrical Switchgear & Pump Annex
    addFloorCeiling(-18.0, -9.0, 2.6, 11.0, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Flooded Sump & Drainage Passage
    addFloorCeiling(10.0, 19.0, -12.0, -2.6, matConcrete, true, 3.6, 0, matCeilingConcrete); // Freight Ramp & Street Roll-Up Dock
    addFloorCeiling(0.0, 10.0, -12.0, -2.6, matConcrete, true, 3.6, 0, matCeilingConcrete); // Bulk Medical & Sterile Supply Depot
    addFloorCeiling(-10.0, 0.0, -12.0, -2.6, matConcrete, true, 3.6, 0, matCeilingConcrete); // Sealed Patient Records & Microfilm Vault
    addFloorCeiling(-20.0, -10.0, -12.0, -2.6, matPrisonFloor, true, 3.6, 0, matCeilingConcrete); // Decommissioned Equipment & Gurney Yard

    // Two Independent Sub-Level Light Switches mounted on Receiving Bay North Archway Piers
    const swB1EEastOn = addWallLightSwitch(
      'sw_b1e_east',
      'circuit_b1e_east',
      10.65,
      1.36,
      2.72,
      0,
      'B1-East Receiving & Supply Lights',
      undefined,
      true,
      true
    );
    const swB1EWestOn = addWallLightSwitch(
      'sw_b1e_west',
      'circuit_b1e_west',
      15.35,
      1.36,
      2.72,
      0,
      'B1-East Archives, Sump & Yard Lights',
      undefined,
      false,
      true
    );

    // --------------------------------------------------------------------------
    // 1. STAFF SERVICE / FREIGHT ELEVATOR CAB (x: 11.4..14.6, z: 10.0..13.8)
    // --------------------------------------------------------------------------
    addWall(11.4, 10.0, 12.05, 10.0, 3.6, matConcrete);
    addWall(13.95, 10.0, 14.6, 10.0, 3.6, matConcrete);
    addDoorLintel(12.05, 10.0, 13.95, 10.0, 2.66, 3.6, matConcrete);
    addWall(11.4, 10.0, 11.4, 13.8, 3.6, matConcrete);
    addWall(14.6, 10.0, 14.6, 13.8, 3.6, matConcrete);
    addWall(11.4, 13.8, 14.6, 13.8, 3.6, matConcrete);

    for (const jx of [12.03, 13.97]) {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 2.66, 0.26)), matDarkMetal);
      jamb.position.set(jx, 1.33, 10.0);
      const guard = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.1, 0.08)), matHazardYellow);
      guard.position.set(jx + (jx < 13.0 ? -0.05 : 0.05), 0.55, 9.86);
      root.add(jamb, guard);
    }
    const bHeader = new THREE.Mesh(track(new THREE.BoxGeometry(2.06, 0.16, 0.26)), matDarkMetal);
    bHeader.position.set(13.0, 2.7, 10.0);
    const bSill = new THREE.Mesh(track(new THREE.BoxGeometry(2.02, 0.024, 0.28)), matDarkMetal);
    bSill.position.set(13.0, 0.012, 10.0);
    const bSillHaz = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.012, 0.16)), matHazardYellow);
    bSillHaz.position.set(13.0, 0.008, 9.78);
    root.add(bHeader, bSill, bSillHaz);

    const bDialHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.4, 0.06)), matDarkMetal);
    bDialHousing.position.set(13.0, 3.04, 9.88);
    const bDialFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.68, 0.34)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createVintageElevatorDialTexture('B')),
          roughness: 0.58,
          metalness: 0.18,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    bDialFace.rotation.y = Math.PI;
    bDialFace.position.set(13.0, 3.04, 9.846);
    root.add(bDialHousing, bDialFace);
    addRoomPlaque(13.0, 3.38, 9.88, Math.PI, 'FREIGHT LIFT', 'FLOOR 1F');

    const bCallBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.055)), matTarnishedSteelPlate);
    bCallBox.position.set(11.74, 1.28, 9.88);
    const bCallBtn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 10)), matAmber);
    bCallBtn.rotation.x = Math.PI / 2;
    bCallBtn.position.set(11.74, 1.28, 9.845);
    root.add(bCallBox, bCallBtn);

    const buildB1FreightLeaf = (): THREE.Group => {
      const leaf = new THREE.Group();
      const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 2.6, 0.065)), matMetal);
      const inset = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.1, 0.072)), matLiftPaintedSteel);
      inset.position.set(0, 0.45, 0);
      const kick = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.56, 0.076)), matDarkMetal);
      kick.position.set(0, -0.98, 0);
      const haz = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.09, 0.078)), matHazardYellow);
      haz.position.set(0, -0.64, 0);
      const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.6, 0.08)), matLiftRubberBumper);
      rib.position.set(0.445, 0, 0);
      const vpFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.52, 0.082)), matDarkMetal);
      vpFrame.position.set(0.14, 0.52, 0);
      const vpGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.44, 0.086)), matServiceGlass);
      vpGlass.position.set(0.14, 0.52, 0);
      leaf.add(plate, inset, kick, haz, rib, vpFrame, vpGlass);
      return leaf;
    };
    const bDoorGrp = new THREE.Group();
    const bLeftLeaf = buildB1FreightLeaf();
    bLeftLeaf.position.set(12.525, 1.31, 10.0);
    const bRightLeaf = buildB1FreightLeaf();
    bRightLeaf.rotation.y = Math.PI;
    bRightLeaf.position.set(13.475, 1.31, 10.0);
    bDoorGrp.add(bLeftLeaf, bRightLeaf);
    root.add(bDoorGrp);

    const bElevCol: AabbCollider = {
      minX: 12.02,
      maxX: 13.98,
      minZ: 9.86,
      maxZ: 10.14,
      id: 'sliding_service_elevator_b1e',
      active: true,
    };
    colliders.push(bElevCol);

    const bElevInteract = registerInteractable(
      'sliding_service_elevator_b1e',
      'elevator_door',
      'Staff Service / Freight Elevator (B1-E)',
      bDoorGrp,
      new THREE.Vector3(13.0, 1.32, 10.0),
      [1.95, 2.55, 0.9],
      'Open Freight Elevator Gates',
      'sliding_service_elevator_b1e'
    );
    registerInteractable(
      'service_elev_call_b1e',
      'elevator_door',
      'Freight Elevator Call Plate',
      bCallBox,
      new THREE.Vector3(11.74, 1.28, 9.84),
      [0.48, 0.62, 0.48],
      'Open / Close Freight Elevator Gates',
      'sliding_service_elevator_b1e'
    );
    slidingDoors.push({
      id: 'sliding_service_elevator_b1e',
      axis: 'x',
      leftLeaf: bLeftLeaf,
      rightLeaf: bRightLeaf,
      leftClosedCoord: 12.525,
      rightClosedCoord: 13.475,
      slideDist: 0.61,
      currentSlide: 0,
      targetSlide: 0,
      isOpen: false,
      collider: bElevCol,
      interactable: bElevInteract,
    });

    // Freight Cab Interior (x: 11.52..14.48, z: 10.12..13.68, ceiling y = 3.02)
    const bDeck = new THREE.Mesh(track(new THREE.BoxGeometry(2.94, 0.036, 3.54)), matRibbedLiftFloor);
    bDeck.position.set(13.0, 0.018, 11.9);
    const bDeckStripe = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.008, 0.14)), matHazardYellow);
    bDeckStripe.position.set(13.0, 0.038, 10.22);
    const bCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(2.96, 0.08, 3.56)), matDarkMetal);
    bCanopy.position.set(13.0, 3.04, 11.9);
    const bHatch = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.03, 0.72)), matMetal);
    bHatch.position.set(13.0, 2.99, 11.9);
    const bWallW = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 2.98, 3.54)), matMetal);
    bWallW.position.set(11.53, 1.51, 11.9);
    const bWallE = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 2.98, 3.54)), matMetal);
    bWallE.position.set(14.47, 1.51, 11.9);
    const bWallS = new THREE.Mesh(track(new THREE.BoxGeometry(2.94, 2.98, 0.04)), matMetal);
    bWallS.position.set(13.0, 1.51, 13.67);
    root.add(bDeck, bDeckStripe, bCanopy, bHatch, bWallW, bWallE, bWallS);

    for (const ry of [0.34, 0.88, 1.38]) {
      const railMat = ry === 0.88 ? matWood : matLiftRubberBumper;
      const rW = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.11, 2.68)), railMat);
      rW.position.set(11.58, ry, 12.22);
      const rE = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.11, 3.36)), railMat);
      rE.position.set(14.42, ry, 11.9);
      const rS = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.11, 0.055)), railMat);
      rS.position.set(13.0, ry, 13.62);
      root.add(rW, rE, rS);
    }
    const bCapPlaque = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.54, 0.32)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createAgedElevatorCapacityPlaqueTexture()),
          roughness: 0.62,
          metalness: 0.25,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    bCapPlaque.rotation.y = Math.PI;
    bCapPlaque.position.set(13.0, 1.92, 13.64);
    root.add(bCapPlaque);
    addRoomPlaque(13.0, 2.34, 13.63, Math.PI, 'CAP. 4,000 LBS', 'B1-EAST');
    addStainDecal(13.15, 0.04, 12.15, 1.65, 1.35, 0.28, 'rust');

    const bCtrl = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.64, 0.28)), matTarnishedSteelPlate);
    bCtrl.position.set(11.59, 1.28, 10.55);
    for (const [by, colMat] of [
      [1.46, matAmber],
      [1.33, matTapeLabel],
      [1.18, matFireRed],
    ] as const) {
      const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 10)), colMat);
      btn.rotation.z = Math.PI / 2;
      btn.position.set(11.625, by, 10.55);
      root.add(btn);
    }
    root.add(bCtrl);
    registerInteractable(
      'service_elev_panel_b1e',
      'elevator_panel',
      'Freight Car Panel (Return to Forensic Airlock)',
      bCtrl,
      new THREE.Vector3(11.63, 1.28, 10.55),
      [0.48, 0.72, 0.48],
      'Ascend to Forensic Wing Airlock (Floor 1F)',
      'service_elev_panel_b1e'
    );

    // Matching dual dim, slightly flickering wire-caged industrial ceiling lights inside B1-East Freight Cab
    for (const [idx, lz] of ([11.02, 12.78] as const).entries()) {
      const cageH = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 0.06, 0.34)), matDarkMetal);
      cageH.position.set(13.0, 2.975, lz);
      const lensMat = track(new THREE.MeshBasicMaterial({ color: 0xaab484 }));
      const lensMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 0.028, 0.2)), lensMat);
      lensMesh.position.set(13.0, 2.935, lz);
      root.add(cageH, lensMesh);
      for (const barX of [-0.42, -0.14, 0.14, 0.42]) {
        const wire = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.042, 0.28)), matDarkMetal);
        wire.position.set(13.0 + barX, 2.928, lz);
        root.add(wire);
      }
      addFlickerLight(13.0, 2.86, lz, 1.28, 5.8, idx === 0 ? 1.9 : 2.6, false, {
        color: 0xcad2a2,
        decay: 1.85,
        requiresGenerator: false,
        initialOn: true,
        unclampedBase: true,
        unstableFlicker: false,
        forceSpot: true,
        angle: Math.PI * 0.46,
        penumbra: 0.78,
        flickerMode: 'fluorescent',
        customBulbMat: lensMat,
        customBulbMesh: lensMesh,
        roomBounds: [{ minX: 11.4, maxX: 14.6, minZ: 10.0, maxZ: 13.8 }],
      });
    }
    addFlickerLight(13.0, 2.3, 11.9, 0.46, 4.4, 2.2, false, {
      color: 0xc2ca9c,
      decay: 2.0,
      requiresGenerator: false,
      initialOn: true,
      unclampedBase: true,
      unstableFlicker: false,
      noFloorPool: true,
      flickerMode: 'incandescent',
      roomBounds: [{ minX: 11.4, maxX: 14.6, minZ: 10.0, maxZ: 13.8 }],
    });

    // --------------------------------------------------------------------------
    // 2. RECEIVING BAY (x: 8.0..19.0, z: 2.6..10.0) & CHEMICAL STORAGE (14.6..19.0, 10.0..14.0)
    // --------------------------------------------------------------------------
    addWall(8.0, 2.6, 8.0, 10.0, 3.6, matPrisonWall);
    addWall(19.0, 2.6, 19.0, 14.0, 3.6, matPrisonWall);
    addWall(8.0, 10.0, 11.4, 10.0, 3.6, matPrisonWall);
    addWall(14.6, 10.0, 16.0, 10.0, 3.6, matPrisonWall);
    addWall(17.6, 10.0, 19.0, 10.0, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_chem', 'x', 16.8, 10.0, 1.6, matMetal, 'Chemical & Solvent Storage', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', 16.8, 10.0, 1.6);
    addRoomPlaque(16.8, 2.84, 9.88, Math.PI, 'CHEM STORAGE');
    addWall(14.6, 14.0, 19.0, 14.0, 3.6, matPrisonWall);

    // Wide 3.6m receiving archway into Central Gallery (z = 2.6, x: 11.2..14.8)
    addWall(8.0, 2.6, 11.2, 2.6, 3.6, matPrisonWall);
    addWall(14.8, 2.6, 19.0, 2.6, 3.6, matPrisonWall);
    addOpenDoorway('x', 13.0, 2.6, 3.6, matPrisonWall);
    addHangingSign(13.0, 3.05, 5.4, Math.PI, 'RECEIVING BAY');

    // Receiving Lane Stripes + Props
    for (const sx of [11.6, 14.4]) {
      const lane = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.008, 6.2)), matHazardYellow);
      lane.position.set(sx, 0.006, 6.2);
      root.add(lane);
    }
    addDesk(9.6, 7.6, Math.PI / 2, true);
    addChair(8.8, 7.6, Math.PI / 2);
    addRotaryPhone(9.65, 0.78, 7.2, Math.PI / 2);
    addBatteryProp('bat_b1e_receiving', 9.55, 0.8, 8.02);
    addPalletCrateStack(16.9, 5.2, 0.08, 2, 'cream');
    addPalletCrateStack(17.1, 7.4, -0.06, 2, 'wood');
    addPalletCrateStack(9.6, 4.4, 0.14, 1, 'teal');
    addHandTruck(15.4, 8.6, -2.5);
    addHandTruck(10.6, 9.1, 0.45);
    addDebrisScatter(13.2, 6.2, 1.8, 5);

    // Chemical Storage Interior (14.6..19.0, 10.0..14.0)
    const spillCurb = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.08, 1.8)), matHazardYellow);
    spillCurb.position.set(16.8, 0.04, 12.8);
    root.add(spillCurb);
    addSteelDrum(15.4, 12.9, matCobalt);
    addSteelDrum(16.15, 13.05, matFireRed);
    addSteelDrum(16.9, 12.9, matCobalt);
    addSteelDrum(17.65, 13.0, matDarkMetal);
    addSteelDrum(18.3, 12.5, matFireRed);
    addSpecimenShelf(18.4, 11.1, -Math.PI / 2);
    const fumeHood = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.36, 1.1)), matStainless);
    fumeHood.position.set(16.8, 2.55, 13.0);
    const fumeDuct = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.18, 0.95, 10)), matStainless);
    fumeDuct.position.set(16.8, 3.16, 13.0);
    root.add(fumeHood, fumeDuct);

    // --------------------------------------------------------------------------
    // 3. CENTRAL SUB-LEVEL SERVICE GALLERY & SEALED 1974 BULKHEAD (x: -23.0..19.0, z: -2.6..2.6)
    // --------------------------------------------------------------------------
    addWall(19.0, -2.6, 19.0, 2.6, 3.6, matPrisonWall);
    addWall(-23.0, -2.6, -20.0, -2.6, 3.6, matPrisonWall);
    addWall(-23.0, 2.6, -18.0, 2.6, 3.6, matPrisonWall);

    // Massive Reinforced Concrete Bulkhead at x = -23.0 (total separation from Boiler Basement)
    addWall(-23.0, -2.6, -23.0, 2.6, 3.6, matConcrete);
    for (const bz of [-1.8, -0.6, 0.6, 1.8]) {
      const ibeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 3.55, 0.14)), matDarkMetal);
      ibeam.position.set(-22.88, 1.78, bz);
      root.add(ibeam);
    }
    for (const by of [0.85, 2.25]) {
      const brace = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.18, 5.05)), matDarkMetal);
      brace.position.set(-22.84, by, 0);
      root.add(brace);
    }
    const bulkHaz = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.24, 4.9)), matHazardYellow);
    bulkHaz.position.set(-22.82, 1.48, 0);
    root.add(bulkHaz);
    addRoomPlaque(-22.76, 1.88, 0, Math.PI / 2, 'SEALED WALL', '1974');

    // Note ENG-74 on inspection crate near West Bulkhead
    addPalletCrateStack(-20.4, -1.4, 0.18, 1, 'wood');
    addNoteProp('note_b1e_bulkhead', 'Bulkhead Seal Order (ENG-74)', -20.12, 0.59, -1.24, 0.25);

    // Overhead Pipe Manifolds & Cable Tray along Central Gallery
    for (const [py, pz, pMat] of [
      [3.32, -1.65, matPipeRed],
      [3.12, -1.85, matPipeBlue],
      [3.24, 1.72, matPipeCopper],
    ] as const) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 41.2, 10)), pMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(-2.0, py, pz);
      root.add(pipe);
    }
    const cableTray = new THREE.Mesh(track(new THREE.BoxGeometry(40.8, 0.05, 0.52)), matMetal);
    cableTray.position.set(-2.0, 3.38, 0);
    root.add(cableTray);
    for (const px of [-16, -8, 0, 8, 16]) {
      const drain = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.012, 0.62)), matDarkMetal);
      drain.position.set(px, 0.006, 0);
      root.add(drain);
      addStainDecal(px + 0.3, 0.012, (px % 16 === 0 ? 0.5 : -0.4), 1.4, 1.1, 0.18, 'rust');
    }
    addCeilingConduit(-22.0, 0, 18.4, 0, 3.48);
    addHangingSign(1.5, 3.04, 0, Math.PI / 2, 'SERVICE GALLERY');
    addTippedGurney(-11.8, 0.55, 0.42);
    addDebrisScatter(-4.5, -0.3, 2.2, 6);

    // --------------------------------------------------------------------------
    // 4. SOUTH ROW: ORDERLY BREAK (0..8), SWITCHGEAR (-9..0), FLOODED SUMP (-18..-9)
    // --------------------------------------------------------------------------
    // Orderly Break & Locker Alcove (x: 0.0..8.0, z: 2.6..10.0)
    addWall(0.0, 2.6, 3.1, 2.6, 3.6, matPrisonWall);
    addWall(4.9, 2.6, 8.0, 2.6, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_break', 'x', 4.0, 2.6, 1.8, matMetal, 'Orderly Break & Locker Alcove', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', 4.0, 2.6, 1.8);
    addRoomPlaque(4.0, 2.86, 2.48, Math.PI, 'STAFF BREAK');
    addWall(0.0, 10.0, 8.0, 10.0, 3.6, matPrisonWall);
    addWall(0.0, 2.6, 0.0, 11.0, 3.6, matPrisonWall);
    // 6 Steel Staff Lockers along West Wall (x = 0.36)
    for (let i = 0; i < 6; i++) {
      const lz = 4.4 + i * 0.62;
      const lk = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 1.96, 0.56)), matDoorSage);
      lk.position.set(0.34, 0.98, lz);
      const vent = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.22, 0.32)), matDarkMetal);
      vent.position.set(0.585, 1.66, lz);
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.14, 0.03)), matStainless);
      handle.position.set(0.59, 1.04, lz + 0.18);
      root.add(lk, vent, handle);
    }
    colliders.push({ minX: 0.08, maxX: 0.62, minZ: 4.08, maxZ: 7.82, active: true });
    addWaitingBench(1.55, 6.0, Math.PI / 2, 2.6);
    addDesk(5.1, 6.4, 0, true);
    addChair(4.5, 5.6, 0.2);
    addChair(5.6, 5.6, -0.3);
    addOverturnedChair(5.2, 7.45, 0.8);
    addWallCorkboard(7.86, 1.62, 6.4, -Math.PI / 2, 1.6, 0.95);
    const brkCounter = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.88, 0.64)), matCreamPanel);
    brkCounter.position.set(5.4, 0.44, 9.56);
    const brkTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.66, 0.06, 0.68)), matStainless);
    brkTop.position.set(5.4, 0.91, 9.56);
    const urn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.15, 0.42, 10)), matStainless);
    urn.position.set(4.7, 1.15, 9.56);
    root.add(brkCounter, brkTop, urn);
    colliders.push({ minX: 4.08, maxX: 6.72, minZ: 9.2, maxZ: 9.92, active: true });
    addBatteryProp('bat_b1e_break', 6.1, 0.96, 9.56);

    // Electrical Switchgear & Pump Annex (x: -9.0..0.0, z: 2.6..11.0)
    addWall(-9.0, 2.6, -5.3, 2.6, 3.6, matPrisonWall);
    addWall(-3.7, 2.6, 0.0, 2.6, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_switchgear', 'x', -4.5, 2.6, 1.6, matMetal, 'Electrical Switchgear Annex', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', -4.5, 2.6, 1.6);
    addRoomPlaque(-4.5, 2.86, 2.48, Math.PI, 'SWITCHGEAR');
    addWall(-9.0, 11.0, 0.0, 11.0, 3.6, matPrisonWall);
    addWall(-9.0, 2.6, -9.0, 11.0, 3.6, matPrisonWall);
    for (let i = 0; i < 4; i++) {
      const cx = -7.6 + i * 1.65;
      const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 2.38, 0.86)), matMetal);
      cab.position.set(cx, 1.19, 10.32);
      const meter = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.22, 0.04)), matDarkMetal);
      meter.position.set(cx - 0.28, 1.82, 9.88);
      const meterFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.15, 0.045)), matAmber);
      meterFace.position.set(cx - 0.28, 1.82, 9.88);
      const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.26, 0.14)), matFireRed);
      lever.position.set(cx + 0.34, 1.32, 9.86);
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(1.26, 0.09, 0.02)), matHazardYellow);
      stripe.position.set(cx, 0.24, 9.88);
      root.add(cab, meter, meterFace, lever, stripe);
    }
    colliders.push({ minX: -8.35, maxX: -1.9, minZ: 9.82, maxZ: 10.8, active: true });
    // Central Step-Down Transformer
    const xfmr = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.68, 1.32)), matDarkMetal);
    xfmr.position.set(-2.3, 0.84, 6.8);
    const xfmrPad = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.08, 1.72)), matHazardYellow);
    xfmrPad.position.set(-2.3, 0.04, 6.8);
    root.add(xfmr, xfmrPad);
    for (const bx of [-2.9, -2.3, -1.7]) {
      const bush = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 0.38, 10)), matCreamPanel);
      bush.position.set(bx, 1.86, 6.8);
      root.add(bush);
    }
    colliders.push({ minX: -3.45, maxX: -1.15, minZ: 6.04, maxZ: 7.56, active: true });

    // Flooded Sump & Drainage Passage (x: -18.0..-9.0, z: 2.6..11.0)
    addWall(-18.0, 2.6, -14.7, 2.6, 3.6, matPrisonWall);
    addWall(-12.3, 2.6, -9.0, 2.6, 3.6, matPrisonWall);
    addOpenDoorway('x', -13.5, 2.6, 2.4, matPrisonWall);
    addRoomPlaque(-13.5, 2.94, 2.48, Math.PI, 'SUMP BASIN');
    addWall(-18.0, 2.6, -18.0, 11.0, 3.6, matPrisonWall);
    addWall(-18.0, 11.0, -9.0, 11.0, 3.6, matPrisonWall);
    // Shallow reflective dark standing water film across sump bay
    const waterFilm = new THREE.Mesh(
      track(new THREE.PlaneGeometry(8.6, 7.8)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x1c2c2d,
          roughness: 0.14,
          metalness: 0.32,
          transparent: true,
          opacity: 0.58,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    waterFilm.rotation.x = -Math.PI / 2;
    waterFilm.position.set(-13.5, 0.018, 6.8);
    root.add(waterFilm);
    // Grated Sump Pit & Twin Submersible Pumps
    const pitRim = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.14, 2.4)), matHazardYellow);
    pitRim.position.set(-13.5, 0.07, 7.6);
    const pitGrate = new THREE.Mesh(track(new THREE.BoxGeometry(3.05, 0.16, 2.05)), matDarkMetal);
    pitGrate.position.set(-13.5, 0.075, 7.6);
    root.add(pitRim, pitGrate);
    for (const px of [-14.25, -12.75]) {
      const pump = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 0.92, 12)), matPipeBlue);
      pump.position.set(px, 0.62, 7.6);
      const riser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 10)), matPipeBlue);
      riser.position.set(px, 2.2, 7.6);
      root.add(pump, riser);
    }
    colliders.push({ minX: -14.7, maxX: -12.3, minZ: 7.1, maxZ: 8.1, active: true });

    // --------------------------------------------------------------------------
    // 5. NORTH ROW: STREET DOCK (10..19), SUPPLY (0..10), MICROFILM VAULT (-10..0), YARD (-20..-10)
    // --------------------------------------------------------------------------
    // Shared Outer North Perimeter (z = -12.0) & Dividers
    addWall(-20.0, -12.0, 19.0, -12.0, 3.6, matPrisonWall);
    addWall(19.0, -12.0, 19.0, -2.6, 3.6, matPrisonWall);
    addWall(10.0, -12.0, 10.0, -2.6, 3.6, matPrisonWall);
    addWall(0.0, -12.0, 0.0, -2.6, 3.6, matPrisonWall);
    addWall(-10.0, -12.0, -10.0, -2.6, 3.6, matPrisonWall);
    addWall(-20.0, -12.0, -20.0, -2.6, 3.6, matPrisonWall);

    // 5A. Freight Ramp & Closed Street Roll-Up Dock (x: 10.0..19.0, z: -12.0..-2.6)
    addWall(10.0, -2.6, 12.9, -2.6, 3.6, matPrisonWall);
    addWall(16.1, -2.6, 19.0, -2.6, 3.6, matPrisonWall);
    addOpenDoorway('x', 14.5, -2.6, 3.2, matPrisonWall);
    addRoomPlaque(14.5, 3.12, -2.48, 0, 'LOADING DOCK');
    // Corrugated steel roll-up shutter on North Wall (z = -11.88)
    const shutter = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 3.05, 0.1)), matMetal);
    shutter.position.set(14.5, 1.525, -11.86);
    root.add(shutter);
    for (let sl = 0; sl < 11; sl++) {
      const slat = new THREE.Mesh(track(new THREE.BoxGeometry(5.55, 0.04, 0.13)), matDarkMetal);
      slat.position.set(14.5, 0.24 + sl * 0.26, -11.85);
      root.add(slat);
    }
    const shutterDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 5.8, 12)), matDarkMetal);
    shutterDrum.rotation.z = Math.PI / 2;
    shutterDrum.position.set(14.5, 3.24, -11.72);
    root.add(shutterDrum);
    for (const bx of [11.4, 17.6]) {
      const bollard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.12, 1.05, 10)), matHazardYellow);
      bollard.position.set(bx, 0.525, -10.85);
      const bCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), matDarkMetal);
      bCap.position.set(bx, 1.05, -10.85);
      root.add(bollard, bCap);
      colliders.push({ minX: bx - 0.16, maxX: bx + 0.16, minZ: -11.02, maxZ: -10.68, active: true });
    }
    addPalletCrateStack(11.8, -6.2, 0.05, 2, 'wood');
    addPalletCrateStack(17.2, -5.8, -0.08, 2, 'cream');
    addPalletCrateStack(17.1, -8.4, 0.1, 1, 'teal');

    // 5B. Bulk Medical & Sterile Supply Depot (x: 0.0..10.0, z: -12.0..-2.6)
    addWall(0.0, -2.6, 4.0, -2.6, 3.6, matPrisonWall);
    addWall(6.0, -2.6, 10.0, -2.6, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_supply', 'x', 5.0, -2.6, 2.0, matMetal, 'Bulk Medical Supply Depot', {
      doubleLeaf: true,
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', 5.0, -2.6, 2.0);
    addRoomPlaque(5.0, 2.86, -2.48, 0, 'SUPPLY DEPOT');
    addIndustrialRack(2.1, -5.8, Math.PI / 2, 3.8, false);
    addIndustrialRack(7.9, -5.8, Math.PI / 2, 3.8, false);
    addIndustrialRack(5.0, -10.8, 0, 5.2, false);
    addPalletCrateStack(5.0, -6.6, 0.04, 2, 'cream');
    // Oxygen Tank Rack (6 tall teal cylinders with brass valves)
    const o2Back = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.35, 0.12)), matDarkMetal);
    o2Back.position.set(1.9, 0.68, -11.45);
    root.add(o2Back);
    for (let i = 0; i < 6; i++) {
      const tx = 1.05 + i * 0.34;
      const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 1.32, 10)), matTeal);
      cyl.position.set(tx, 0.66, -11.18);
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), matTeal);
      dome.position.set(tx, 1.32, -11.18);
      const valve = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 8)), matBrass);
      valve.position.set(tx, 1.48, -11.18);
      root.add(cyl, dome, valve);
    }
    colliders.push({ minX: 0.85, maxX: 2.95, minZ: -11.55, maxZ: -10.95, active: true });

    // 5C. Sealed Patient Records & Microfilm Vault (x: -10.0..0.0, z: -12.0..-2.6)
    addWall(-10.0, -2.6, -5.9, -2.6, 3.6, matPrisonWall);
    addWall(-4.1, -2.6, 0.0, -2.6, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_vault', 'x', -5.0, -2.6, 1.8, matMetal, 'Patient Records & Microfilm Vault', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', -5.0, -2.6, 1.8);
    addRoomPlaque(-5.0, 2.86, -2.48, 0, 'RECORDS VAULT');
    addIndustrialRack(-8.1, -6.2, Math.PI / 2, 4.4, true);
    addIndustrialRack(-1.9, -6.2, Math.PI / 2, 4.4, true);
    addIndustrialRack(-5.0, -10.9, 0, 5.4, true);
    addFilingCabinet(-9.35, -10.2, Math.PI / 2);
    addFilingCabinet(-9.35, -11.0, Math.PI / 2);
    // Microfilm Reader Desk + Note INV-78
    addDesk(-5.0, -6.4, 0, true);
    addChair(-5.0, -5.5, 0);
    const readerBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.14, 0.46)), matDarkMetal);
    readerBase.position.set(-5.32, 0.84, -6.45);
    const readerHood = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.44, 0.36)), matMetal);
    readerHood.position.set(-5.32, 1.12, -6.5);
    const readerScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.36, 0.28)),
      track(new THREE.MeshBasicMaterial({ color: 0x3b4a3e }))
    );
    readerScreen.position.set(-5.32, 1.12, -6.316);
    root.add(readerBase, readerHood, readerScreen);
    addNoteProp('note_b1e_manifest', 'Microfilm Transfer Manifest (INV-78)', -4.65, 0.79, -6.36, -0.18);
    addBatteryProp('bat_b1e_vault', -4.35, 0.8, -6.55);

    // 5D. Decommissioned Equipment & Gurney Yard (x: -20.0..-10.0, z: -12.0..-2.6)
    addWall(-20.0, -2.6, -15.95, -2.6, 3.6, matPrisonWall);
    addWall(-14.05, -2.6, -10.0, -2.6, 3.6, matPrisonWall);
    addSwingingDoor('swing_b1e_yard', 'x', -15.0, -2.6, 1.9, matMetal, 'Decommissioned Equipment Yard', {
      hasViewport: true,
      lintelMat: matPrisonWall,
    });
    addB1Threshold('x', -15.0, -2.6, 1.9);
    addRoomPlaque(-15.0, 2.86, -2.48, 0, 'EQUIPMENT YARD');
    addHospitalBed(-17.8, -9.8, Math.PI / 2 + 0.14);
    addHospitalBed(-17.6, -6.4, Math.PI / 2 - 0.12);
    addTippedGurney(-12.6, -8.8, 0.52);
    addTippedGurney(-13.4, -5.6, -0.35);
    addWheelchair(-11.4, -10.5, -0.7);
    addWheelchair(-16.2, -4.4, 1.15);
    addPalletCrateStack(-14.8, -10.2, 0.22, 2, 'teal');
    addDebrisScatter(-15.0, -7.2, 2.4, 7);

    // --------------------------------------------------------------------------
    // 6. ROOM-BOUNDED INDUSTRIAL LIGHTING (2 independent circuits + dim emergency glow)
    // --------------------------------------------------------------------------
    // East Circuit: Receiving Bay, East/Mid Gallery, Loading Dock, Supply Depot, Chemical Storage, Break Room
    addFlickerLight(13.0, 3.35, 6.2, 2.25, 11.5, 1.7, true, {
      circuitId: 'circuit_b1e_east',
      initialOn: swB1EEastOn,
      emergencyIntensity: 0.48,
      unstableFlicker: false,
      color: 0xdce4c6,
      roomBounds: [{ minX: 8.0, maxX: 19.0, minZ: 2.6, maxZ: 10.0 }],
    });
    addFlickerLight(16.8, 3.35, 12.0, 1.75, 7.5, 2.0, true, {
      circuitId: 'circuit_b1e_east',
      initialOn: swB1EEastOn,
      emergencyIntensity: 0.25,
      unstableFlicker: true,
      color: 0xd8e0b8,
      roomBounds: [{ minX: 14.6, maxX: 19.0, minZ: 10.0, maxZ: 14.0 }],
    });
    for (const gx of [13.0, 5.0, -3.5]) {
      addFlickerLight(gx, 3.35, 0, 2.1, 11.5, 1.85, true, {
        circuitId: 'circuit_b1e_east',
        initialOn: swB1EEastOn,
        emergencyIntensity: gx === 13.0 ? 0.36 : 0.18,
        unstableFlicker: gx === -3.5,
        color: 0xd9e0c8,
        roomBounds: [{ minX: -23.0, maxX: 19.0, minZ: -2.6, maxZ: 2.6 }],
      });
    }
    addFlickerLight(14.5, 3.35, -7.2, 2.1, 11.5, 1.8, true, {
      circuitId: 'circuit_b1e_east',
      initialOn: swB1EEastOn,
      unstableFlicker: true,
      color: 0xd4dcbe,
      roomBounds: [{ minX: 10.0, maxX: 19.0, minZ: -12.0, maxZ: -2.6 }],
    });
    addFlickerLight(5.0, 3.35, -7.2, 2.2, 11.5, 1.75, true, {
      circuitId: 'circuit_b1e_east',
      initialOn: swB1EEastOn,
      unstableFlicker: false,
      color: 0xe2e4cc,
      roomBounds: [{ minX: 0.0, maxX: 10.0, minZ: -12.0, maxZ: -2.6 }],
    });
    addFlickerLight(4.0, 3.35, 6.2, 2.0, 10.0, 1.6, true, {
      circuitId: 'circuit_b1e_east',
      initialOn: swB1EEastOn,
      unstableFlicker: false,
      color: 0xf0deb8,
      roomBounds: [{ minX: 0.0, maxX: 8.0, minZ: 2.6, maxZ: 10.0 }],
    });

    // West Circuit: West Gallery, Bulkhead Amber Lamp, Microfilm Vault, Equipment Yard, Switchgear, Flooded Sump
    for (const gx of [-12.0, -20.0]) {
      addFlickerLight(gx, 3.35, 0, 1.9, 10.5, 2.1, true, {
        circuitId: 'circuit_b1e_west',
        initialOn: swB1EWestOn,
        emergencyIntensity: gx === -20.0 ? 0.42 : 0.14,
        unstableFlicker: true,
        color: gx === -20.0 ? 0xe6a856 : 0xcdd8ce,
        roomBounds: [{ minX: -23.0, maxX: 19.0, minZ: -2.6, maxZ: 2.6 }],
      });
    }
    addFlickerLight(-5.0, 3.35, -7.2, 2.05, 10.8, 1.9, true, {
      circuitId: 'circuit_b1e_west',
      initialOn: swB1EWestOn,
      emergencyIntensity: 0.22,
      unstableFlicker: true,
      color: 0xe6d6ae,
      roomBounds: [{ minX: -10.0, maxX: 0.0, minZ: -12.0, maxZ: -2.6 }],
    });
    addFlickerLight(-15.0, 3.35, -7.2, 1.85, 10.5, 2.25, true, {
      circuitId: 'circuit_b1e_west',
      initialOn: swB1EWestOn,
      unstableFlicker: true,
      color: 0xc8d2c6,
      roomBounds: [{ minX: -20.0, maxX: -10.0, minZ: -12.0, maxZ: -2.6 }],
    });
    addFlickerLight(-4.5, 3.35, 6.8, 1.95, 10.0, 1.8, true, {
      circuitId: 'circuit_b1e_west',
      initialOn: swB1EWestOn,
      emergencyIntensity: 0.2,
      unstableFlicker: false,
      color: 0xd0d8c8,
      roomBounds: [{ minX: -9.0, maxX: 0.0, minZ: 2.6, maxZ: 11.0 }],
    });
    addFlickerLight(-13.5, 3.25, 6.8, 1.55, 9.6, 2.4, true, {
      circuitId: 'circuit_b1e_west',
      initialOn: swB1EWestOn,
      emergencyIntensity: 0.34,
      unstableFlicker: true,
      color: 0xb6d0c8,
      roomBounds: [{ minX: -18.0, maxX: -9.0, minZ: 2.6, maxZ: 11.0 }],
    });
  }

  // Subtle ambient indoor dust motes or frost mist
  const particles = addAtmosphericParticles(
    180,
    zoneId === 'first_floor'
      ? 56
      : zoneId === 'inpatient_wing'
        ? 38
        : zoneId === 'forensic_wing'
          ? 26
          : zoneId === 'second_floor'
            ? 44
            : zoneId === 'mental_ward'
              ? 52
              : zoneId === 'basement' || zoneId === 'basement_service'
                ? 42
                : 30,
    zoneId === 'first_floor'
      ? 42
      : zoneId === 'inpatient_wing'
        ? 40
        : zoneId === 'forensic_wing'
          ? 54
          : zoneId === 'second_floor' || zoneId === 'mental_ward'
            ? 34
            : zoneId === 'basement' || zoneId === 'basement_service'
              ? 28
              : 18,
    0.3,
    3.4,
    zoneId === 'mortuary' ? 0.032 : 0.025,
    zoneId === 'mortuary'
      ? 0.2
      : zoneId === 'second_floor' || zoneId === 'mental_ward' || zoneId === 'forensic_wing'
        ? 0.16
        : 0.14,
    zoneId === 'mortuary'
      ? 0xaad8e6
      : zoneId === 'forensic_wing'
        ? 0xb4c2cc
        : zoneId === 'basement_service'
          ? 0xbec4b0
          : 0xcac4b5,
    zoneId === 'first_floor'
      ? 4
      : zoneId === 'inpatient_wing'
        ? -23
        : zoneId === 'second_floor'
          ? 8
          : zoneId === 'mental_ward'
            ? 5
            : zoneId === 'forensic_wing'
              ? 3
              : zoneId === 'basement_service'
                ? -2
                : 0,
    zoneId === 'inpatient_wing'
      ? -24
      : zoneId === 'forensic_wing'
        ? -25
        : zoneId === 'second_floor' || zoneId === 'mental_ward'
          ? -4
          : zoneId === 'basement_service'
            ? 1
            : 0
  );
  const particleDriftY = -0.014;

  // Safeguard: guarantee zero ceiling ventilation grille overlaps with any ceiling light fixture
  const ventClearGap = 0.18;
  const ventOverlapsAny = (vx: number, vz: number, hs: number) =>
    placedCeilingFixtures.some(
      (f) => Math.abs(vx - f.x) < f.halfX + hs + ventClearGap && Math.abs(vz - f.z) < f.halfZ + hs + ventClearGap
    );
  for (const vent of placedCeilingVents) {
    const ox = vent.group.position.x;
    const oz = vent.group.position.z;
    const hs = vent.halfSize;
    if (!ventOverlapsAny(ox, oz, hs)) continue;
    const hit = placedCeilingFixtures.find(
      (f) => Math.abs(ox - f.x) < f.halfX + hs + ventClearGap && Math.abs(oz - f.z) < f.halfZ + hs + ventClearGap
    );
    const bounds = hit?.roomBounds?.find((b) => ox >= b.minX && ox <= b.maxX && oz >= b.minZ && oz <= b.maxZ);
    const pad = hs + 0.14;
    const stepX = (hit ? hit.halfX : 0.52) + hs + ventClearGap + 0.08;
    const stepZ = (hit ? hit.halfZ : 0.3) + hs + ventClearGap + 0.08;
    const candidates: Array<[number, number]> = [
      [ox, oz - stepZ],
      [ox, oz + stepZ],
      [ox - stepX, oz],
      [ox + stepX, oz],
      [ox - stepX, oz - stepZ],
      [ox + stepX, oz - stepZ],
      [ox - stepX, oz + stepZ],
      [ox + stepX, oz + stepZ],
    ];
    for (const [cx, cz] of candidates) {
      if (bounds && (cx < bounds.minX + pad || cx > bounds.maxX - pad || cz < bounds.minZ + pad || cz > bounds.maxZ - pad)) {
        continue;
      }
      if (!ventOverlapsAny(cx, cz, hs)) {
        vent.group.position.x = cx;
        vent.group.position.z = cz;
        break;
      }
    }
  }

  return {
    zoneId,
    root,
    spawnPos,
    spawnYaw,
    defaultSurface,
    surfaceZones,
    colliders,
    interactables,
    swingingDoors,
    slidingDoors,
    flickerLights,
    lightSwitches,
    displaceableProps,
    marbasAnchors,
    tableauAnchors,
    babyReflectionMeshes,
    particles,
    particleDriftY,
    fogDensity,
    ambientIntensity,
    dispose: () => {
      zoneDisposed = true;
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
