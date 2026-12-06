import * as THREE from 'three';

export interface ProceduralTextureSet {
  plasterWall: THREE.CanvasTexture;
  sageWainscotWall: THREE.CanvasTexture;
  linoleumFloor: THREE.CanvasTexture;
  terrazzoFloor: THREE.CanvasTexture;
  hydroTile: THREE.CanvasTexture;
  rustedMetal: THREE.CanvasTexture;
  concreteFloor: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  mahoganyWood: THREE.CanvasTexture;
  curtainFabric: THREE.CanvasTexture;
  gravelGround: THREE.CanvasTexture;
  treeBark: THREE.CanvasTexture;
  pineNeedles: THREE.CanvasTexture;
  paperSheet: THREE.CanvasTexture;
  staticScreen: THREE.CanvasTexture;
  ashlarStone: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  agedBrick: THREE.CanvasTexture;
  ceilingAcousticTile: THREE.CanvasTexture;
  ceilingConcreteSlab: THREE.CanvasTexture;
  ceilingWoodPlank: THREE.CanvasTexture;
  ceilingLobbyCoffered: THREE.CanvasTexture;
  ceilingIvoryPlaster: THREE.CanvasTexture;
  ceilingSanitaryTile: THREE.CanvasTexture;
  ceilingForensicSteel: THREE.CanvasTexture;
  ceilingTealPlaster: THREE.CanvasTexture;
  ceilingWardPlaster: THREE.CanvasTexture;
  prisonCinderblockWall: THREE.CanvasTexture;
  prisonJointedConcreteFloor: THREE.CanvasTexture;
  sageWallBump: THREE.CanvasTexture;
  terrazzoBump: THREE.CanvasTexture;
  terrazzoRoughness: THREE.CanvasTexture;
  tileRoughness: THREE.CanvasTexture;
  linoleumRoughness: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
  floorLightPool: THREE.CanvasTexture;
  floorLightPoolLinear: THREE.CanvasTexture;
  floorLightPoolBulkhead: THREE.CanvasTexture;
  stoneMasonryBump: THREE.CanvasTexture;
  brickMasonryBump: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  tealPeelWall: THREE.CanvasTexture;
  paddedCellWall: THREE.CanvasTexture;
  agedLiftLaminate: THREE.CanvasTexture;
  ribbedLiftFloor: THREE.CanvasTexture;
  inpatientIvoryWall: THREE.CanvasTexture;
  inpatientIvoryBump: THREE.CanvasTexture;
  forensicLabTile: THREE.CanvasTexture;
  forensicLabTileBump: THREE.CanvasTexture;
  forensicLabTileRoughness: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Peeling stained institutional sage-cream plaster wall
  const [plasterC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#8e9686';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 96 + Math.floor(Math.random() * 75);
    pCtx.fillStyle = `rgb(${v + 4},${v + 12},${v - 4})`;
    pCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  // Dampness & rust-brown water streaks from ceiling/floor
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256;
    const g = pCtx.createLinearGradient(x, 0, x, 256);
    g.addColorStop(0, 'rgba(42,36,26,0.45)');
    g.addColorStop(0.5, 'rgba(68,62,44,0.10)');
    g.addColorStop(1, 'rgba(32,26,18,0.65)');
    pCtx.fillStyle = g;
    pCtx.fillRect(x - 6, 0, 12 + Math.random() * 14, 256);
  }
  // Hairline cracks
  pCtx.strokeStyle = 'rgba(30,28,22,0.55)';
  pCtx.lineWidth = 1;
  for (let c = 0; c < 8; c++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    pCtx.beginPath();
    pCtx.moveTo(cx, cy);
    for (let s = 0; s < 10; s++) {
      cx += (Math.random() - 0.5) * 28;
      cy += Math.random() * 20;
      pCtx.lineTo(cx, cy);
    }
    pCtx.stroke();
  }
  const plasterWall = finalizeTexture(plasterC, 2, 1, maxAnisotropy);

  // 2. Scuffed 1980s institutional olive-green & warm ivory checkered linoleum floor
  const [linoC, lCtx] = makeCanvas(256, 256);
  const tileSize = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const dark = (x + y) % 2 === 0;
      const jitter = Math.floor((Math.random() - 0.5) * 14);
      if (dark) {
        const r = 42 + jitter;
        const g = 58 + jitter;
        const b = 46 + jitter;
        lCtx.fillStyle = `rgb(${r},${g},${b})`;
      } else {
        const r = 152 + jitter;
        const g = 144 + jitter;
        const b = 122 + jitter;
        lCtx.fillStyle = `rgb(${r},${g},${b})`;
      }
      lCtx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      lCtx.strokeStyle = 'rgba(20,24,18,0.52)';
      lCtx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }
  for (let i = 0; i < 1200; i++) {
    const v = 30 + Math.floor(Math.random() * 48);
    lCtx.fillStyle = `rgba(${v + 12},${v + 6},${v},0.34)`;
    lCtx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 1 + Math.random() * 2);
  }
  const linoleumFloor = finalizeTexture(linoC, 6, 6, maxAnisotropy);

  // 3. Grimy Hydrotherapy seafoam-teal clinical subway tiles
  const [hydroC, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#6f8784';
  hCtx.fillRect(0, 0, 256, 256);
  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < 8; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c < 5; c++) {
      const shade = 112 + Math.floor(Math.random() * 44);
      hCtx.fillStyle = `rgb(${shade - 14},${shade + 12},${shade + 10})`;
      hCtx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  // Rust & mold grime overlay
  for (let i = 0; i < 2000; i++) {
    const v = 22 + Math.floor(Math.random() * 38);
    hCtx.fillStyle = i % 3 === 0 ? `rgba(${v + 38},${v + 16},${v},0.26)` : `rgba(${v},${v + 10},${v + 6},0.28)`;
    hCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const hydroTile = finalizeTexture(hydroC, 3, 2, maxAnisotropy);

  // 4. Rusted riveted oxidized iron & warm patina
  const [metalC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#4c3f38';
  mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 30 + Math.floor(Math.random() * 72);
    const rustBoost = i % 4 === 0 ? 32 : 8;
    mCtx.fillStyle = `rgba(${v + rustBoost},${v + 4},${Math.max(12, v - 8)},0.48)`;
    mCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
  }
  mCtx.strokeStyle = '#241c18';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(4, 4, 248, 248);
  for (let p = 20; p <= 236; p += 36) {
    for (const edge of [14, 242]) {
      mCtx.fillStyle = '#8b7362';
      mCtx.beginPath();
      mCtx.arc(p, edge, 3.5, 0, Math.PI * 2);
      mCtx.fill();
    }
  }
  const rustedMetal = finalizeTexture(metalC, 2, 2, maxAnisotropy);

  // 5. Wet Slate-Gray Concrete Floor with mineral stains
  const [concC, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#3b4046';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = 30 + Math.floor(Math.random() * 60);
    cCtx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const concreteFloor = finalizeTexture(concC, 6, 6, maxAnisotropy);

  // 6. Warm Aged Walnut / Mahogany Wood Planks (Doors & Trim)
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#4e3524';
  wCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const base = 62 + Math.floor(Math.random() * 32);
    wCtx.fillStyle = `rgb(${base + 24},${base + 4},${Math.max(16, base - 16)})`;
    wCtx.fillRect(0, y + 1, 256, 30);
    for (let g = 0; g < 35; g++) {
      const gv = base - 14 + Math.floor(Math.random() * 24);
      wCtx.fillStyle = `rgba(${gv + 18},${gv},${Math.max(10, gv - 16)},0.55)`;
      wCtx.fillRect(0, y + Math.random() * 30, 256, 1.5);
    }
    wCtx.fillStyle = '#21150d';
    wCtx.fillRect(0, y, 256, 2);
  }
  const darkWood = finalizeTexture(woodC, 3, 3, maxAnisotropy);

  // 7. Gravel / Drainage Grit
  const [gravC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#2d2d2a';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 22 + Math.floor(Math.random() * 72);
    gCtx.fillStyle = `rgb(${v + 4},${v + 2},${v - 2})`;
    gCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  const gravelGround = finalizeTexture(gravC, 10, 10, maxAnisotropy);

  // 1b. Abandoned 1950s Institutional Sage-Green Upper Wall + Peeling Cream Wainscoting (mapped 1:1 to 3.6m wall height)
  const [sageC, sgCtx] = makeCanvas(256, 256);
  // Aged upper sage plaster (top 67% -> y: 0..172)
  sgCtx.fillStyle = '#759180';
  sgCtx.fillRect(0, 0, 256, 172);
  for (let i = 0; i < 2800; i++) {
    const j = Math.floor((Math.random() - 0.5) * 20);
    sgCtx.fillStyle = `rgb(${114 + j},${142 + j},${125 + j})`;
    sgCtx.fillRect(Math.random() * 256, Math.random() * 170, 3 + Math.random() * 5, 3 + Math.random() * 4);
  }
  // Water-leak streaks dripping from ceiling crown & yellowed dampness patches
  for (let i = 0; i < 18; i++) {
    const lx = Math.random() * 256;
    const lh = 45 + Math.random() * 125;
    const grad = sgCtx.createLinearGradient(lx, 0, lx, lh);
    grad.addColorStop(0, 'rgba(28, 30, 22, 0.58)');
    grad.addColorStop(0.55, 'rgba(54, 52, 34, 0.24)');
    grad.addColorStop(1, 'rgba(42, 40, 28, 0)');
    sgCtx.fillStyle = grad;
    sgCtx.fillRect(lx, 0, 4 + Math.random() * 12, lh);
  }
  // Peeling paint blisters exposing raw dark plaster
  for (let p = 0; p < 10; p++) {
    const px = 12 + Math.random() * 232;
    const py = 20 + Math.random() * 205;
    const pw = 8 + Math.random() * 18;
    const ph = 6 + Math.random() * 14;
    sgCtx.fillStyle = 'rgba(44, 42, 36, 0.62)';
    sgCtx.fillRect(px, py, pw, ph);
    sgCtx.strokeStyle = 'rgba(215, 206, 182, 0.48)';
    sgCtx.lineWidth = 1;
    sgCtx.strokeRect(px, py, pw, ph);
  }
  // Hairline plaster fractures
  sgCtx.strokeStyle = 'rgba(26, 26, 22, 0.45)';
  sgCtx.lineWidth = 1;
  for (let c = 0; c < 5; c++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 200;
    sgCtx.beginPath();
    sgCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 24;
      cy += Math.random() * 18;
      sgCtx.lineTo(cx, cy);
    }
    sgCtx.stroke();
  }
  // Crown molding shadow strip at ceiling edge (top 14px)
  sgCtx.fillStyle = '#aba490';
  sgCtx.fillRect(0, 0, 256, 11);
  sgCtx.fillStyle = 'rgba(28, 32, 26, 0.48)';
  sgCtx.fillRect(0, 11, 256, 3);
  // Weathered wood/taupe chair rail separating sage upper wall from cream wainscot (y: 170..180)
  sgCtx.fillStyle = '#574e40';
  sgCtx.fillRect(0, 170, 256, 10);
  sgCtx.fillStyle = 'rgba(230,222,204,0.20)';
  sgCtx.fillRect(0, 170, 256, 2);
  sgCtx.fillStyle = 'rgba(18,16,12,0.48)';
  sgCtx.fillRect(0, 178, 256, 2.5);
  // Grimy aged cream-ivory lower wainscoting (y: 180..247)
  sgCtx.fillStyle = '#b8b099';
  sgCtx.fillRect(0, 180, 256, 67);
  for (let i = 0; i < 1400; i++) {
    const j = Math.floor((Math.random() - 0.5) * 16);
    sgCtx.fillStyle = `rgb(${182 + j},${174 + j},${152 + j})`;
    sgCtx.fillRect(Math.random() * 256, 180 + Math.random() * 66, 3, 3);
  }
  // Dark mold & scuff grime rising from baseboard
  const baseGrime = sgCtx.createLinearGradient(0, 212, 0, 256);
  baseGrime.addColorStop(0, 'rgba(22, 24, 18, 0)');
  baseGrime.addColorStop(1, 'rgba(18, 20, 15, 0.55)');
  sgCtx.fillStyle = baseGrime;
  sgCtx.fillRect(0, 212, 256, 44);
  // Subtle recessed wainscoting vertical panel grooves
  sgCtx.strokeStyle = 'rgba(72,68,56,0.34)';
  sgCtx.lineWidth = 2;
  for (let px = 16; px < 256; px += 64) {
    sgCtx.strokeRect(px, 188, 48, 52);
  }
  // Darkened institutional cove baseboard (bottom 9px)
  sgCtx.fillStyle = '#3f433a';
  sgCtx.fillRect(0, 247, 256, 9);
  const sageWainscotWall = finalizeTexture(sageC, 1, 1, maxAnisotropy);

  // 2b. Abandoned Scuffed Hospital Terrazzo Floor (dirty mineral flecks, scuffs & cracks)
  const [terrC, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#a8a192';
  tCtx.fillRect(0, 0, 256, 256);
  const chipPalette = ['#736e60', '#4f574f', '#8d795f', '#3d3a33', '#bdb6a6', '#5c665d'];
  for (let i = 0; i < 3800; i++) {
    tCtx.fillStyle = chipPalette[i % chipPalette.length];
    const sz = 1 + Math.random() * 2.6;
    tCtx.fillRect(Math.random() * 256, Math.random() * 256, sz, sz);
  }
  // Dust, water & rust stains + scuff streaks across floor
  for (let s = 0; s < 14; s++) {
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    const sr = 18 + Math.random() * 44;
    const sGrad = tCtx.createRadialGradient(sx, sy, 3, sx, sy, sr);
    sGrad.addColorStop(0, 'rgba(38, 34, 26, 0.34)');
    sGrad.addColorStop(1, 'rgba(38, 34, 26, 0)');
    tCtx.fillStyle = sGrad;
    tCtx.beginPath();
    tCtx.arc(sx, sy, sr, 0, Math.PI * 2);
    tCtx.fill();
  }
  for (let i = 0; i < 450; i++) {
    tCtx.fillStyle = 'rgba(26, 24, 20, 0.28)';
    tCtx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 10, 1.5);
  }
  // Weathered terrazzo divider seams & hairline fracture
  tCtx.strokeStyle = 'rgba(66, 58, 42, 0.45)';
  tCtx.lineWidth = 1.5;
  tCtx.strokeRect(0.5, 0.5, 127, 127);
  tCtx.strokeRect(128.5, 0.5, 127, 127);
  tCtx.strokeRect(0.5, 128.5, 127, 127);
  tCtx.strokeRect(128.5, 128.5, 127, 127);
  tCtx.strokeStyle = 'rgba(28, 25, 22, 0.5)';
  tCtx.lineWidth = 1;
  tCtx.beginPath();
  tCtx.moveTo(22, 40);
  tCtx.lineTo(86, 98);
  tCtx.lineTo(148, 126);
  tCtx.stroke();
  const terrazzoFloor = finalizeTexture(terrC, 4, 4, maxAnisotropy);

  // 6b. Polished Reddish Mahogany Wood (Reception Counter & Nameplates)
  const [mahC, mhCtx] = makeCanvas(256, 256);
  mhCtx.fillStyle = '#6f3b24';
  mhCtx.fillRect(0, 0, 256, 256);
  for (let g = 0; g < 180; g++) {
    const y = Math.random() * 256;
    const tone = 30 + Math.floor(Math.random() * 44);
    mhCtx.fillStyle = `rgba(${tone + 68},${tone + 18},${tone},0.38)`;
    mhCtx.fillRect(0, y, 256, 1 + Math.random() * 2.4);
  }
  const mahoganyWood = finalizeTexture(mahC, 2, 2, maxAnisotropy);

  // 6c. Hospital Privacy Curtain Pleated Fabric
  const [curtC, cuCtx] = makeCanvas(128, 128);
  cuCtx.fillStyle = '#c8d6cd';
  cuCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) {
    const grad = cuCtx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, 'rgba(72,94,84,0.22)');
    grad.addColorStop(0.5, 'rgba(245,250,246,0.20)');
    grad.addColorStop(1, 'rgba(72,94,84,0.22)');
    cuCtx.fillStyle = grad;
    cuCtx.fillRect(x, 0, 16, 128);
  }
  const curtainFabric = finalizeTexture(curtC, 2, 1, maxAnisotropy);

  // 8. Clinical Manila Paper Sheet Prop
  const [paperC, paCtx] = makeCanvas(128, 128);
  paCtx.fillStyle = '#dfd4b8';
  paCtx.fillRect(0, 0, 128, 128);
  paCtx.fillStyle = 'rgba(180, 62, 58, 0.45)';
  paCtx.fillRect(11, 0, 1.5, 128);
  paCtx.fillStyle = '#2c3544';
  for (let y = 18; y < 110; y += 11) {
    paCtx.fillRect(16, y, 56 + Math.random() * 40, 3);
  }
  const paperSheet = finalizeTexture(paperC, 1, 1, maxAnisotropy);

  // 9. Static / Snow Screen
  const [statC, sCtx] = makeCanvas(128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = Math.floor(Math.random() * 255);
      sCtx.fillStyle = `rgb(${v},${v},${v})`;
      sCtx.fillRect(x, y, 2, 2);
    }
  }
  const staticScreen = finalizeTexture(statC, 1, 1, maxAnisotropy);

  // 10. Deeply Furrowed Woodland Tree Bark
  const [barkC, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#2d2620';
  bCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 42; s++) {
    const xBase = (s / 42) * 256 + (Math.random() - 0.5) * 4;
    const shade = 22 + Math.floor(Math.random() * 28);
    bCtx.strokeStyle = `rgb(${shade + 4},${shade},${shade - 3})`;
    bCtx.lineWidth = 2.5 + Math.random() * 4.5;
    bCtx.beginPath();
    let x = xBase;
    bCtx.moveTo(x, 0);
    for (let y = 16; y <= 256; y += 16) {
      x += (Math.random() - 0.5) * 6;
      bCtx.lineTo(x, y);
    }
    bCtx.stroke();
  }
  for (let r = 0; r < 65; r++) {
    const rx = Math.random() * 256;
    const ry = Math.random() * 256;
    const v = 54 + Math.floor(Math.random() * 34);
    bCtx.fillStyle = `rgba(${v + 4},${v},${v - 5},0.55)`;
    bCtx.fillRect(rx, ry, 2 + Math.random() * 4, 8 + Math.random() * 22);
  }
  for (let l = 0; l < 180; l++) {
    const lv = 18 + Math.floor(Math.random() * 42);
    bCtx.fillStyle = `rgba(${lv},${lv + 3},${lv - 2},0.45)`;
    bCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 5);
  }
  const treeBark = finalizeTexture(barkC, 2, 3, maxAnisotropy);

  // 11. Alpha-Cutout Pine Needle Bough Cluster
  const [pineC, pnCtx] = makeCanvas(256, 256);
  pnCtx.clearRect(0, 0, 256, 256);
  // Central twig + side sub-twigs
  pnCtx.strokeStyle = '#2d241c';
  pnCtx.lineCap = 'round';
  pnCtx.lineWidth = 6;
  pnCtx.beginPath();
  pnCtx.moveTo(128, 250);
  pnCtx.quadraticCurveTo(126, 130, 128, 18);
  pnCtx.stroke();

  const twigs: Array<[number, number, number, number]> = [
    [128, 200, 48, 148],
    [128, 194, 208, 142],
    [128, 148, 42, 92],
    [128, 144, 214, 88],
    [128, 96, 62, 42],
    [128, 92, 194, 38],
  ];
  pnCtx.lineWidth = 3.5;
  for (const [x1, y1, x2, y2] of twigs) {
    pnCtx.beginPath();
    pnCtx.moveTo(x1, y1);
    pnCtx.lineTo(x2, y2);
    pnCtx.stroke();

    // Dense needles radiating along each sub-twig
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const baseAng = Math.atan2(y2 - y1, x2 - x1);
      for (const side of [-1, 1]) {
        const ang = baseAng + side * (0.45 + Math.random() * 0.55);
        const len = (18 + Math.random() * 20) * (1 - t * 0.35);
        const gShade = 32 + Math.floor(Math.random() * 34);
        pnCtx.strokeStyle = `rgb(${Math.floor(gShade * 0.72)},${gShade + 6},${Math.floor(gShade * 0.68)})`;
        pnCtx.lineWidth = 2.0 + Math.random() * 1.4;
        pnCtx.beginPath();
        pnCtx.moveTo(sx, sy);
        pnCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        pnCtx.stroke();
      }
    }
  }
  // Needles along main central stem
  for (let y = 24; y <= 232; y += 5) {
    for (const side of [-1, 1]) {
      const ang = -Math.PI / 2 + side * (0.55 + Math.random() * 0.5);
      const len = 18 + Math.random() * 22;
      const gShade = 28 + Math.floor(Math.random() * 36);
      pnCtx.strokeStyle = `rgb(${Math.floor(gShade * 0.72)},${gShade + 7},${Math.floor(gShade * 0.68)})`;
      pnCtx.lineWidth = 2.2;
      pnCtx.beginPath();
      pnCtx.moveTo(128, y);
      pnCtx.lineTo(128 + Math.cos(ang) * len, y + Math.sin(ang) * len);
      pnCtx.stroke();
    }
  }
  const pineNeedles = new THREE.CanvasTexture(pineC);
  pineNeedles.colorSpace = THREE.SRGBColorSpace;
  pineNeedles.wrapS = THREE.ClampToEdgeWrapping;
  pineNeedles.wrapT = THREE.ClampToEdgeWrapping;
  pineNeedles.anisotropy = maxAnisotropy;
  pineNeedles.needsUpdate = true;

  // 12. Weathered Coursed Ashlar Stone Masonry (Sanatorium Exterior Facade)
  const [stoneC, stCtx] = makeCanvas(512, 512);
  stCtx.fillStyle = '#333638';
  stCtx.fillRect(0, 0, 512, 512);
  const stoneRows = 16;
  const stoneRowH = 512 / stoneRows;
  for (let r = 0; r < stoneRows; r++) {
    const y = r * stoneRowH;
    const cols = r % 2 === 0 ? 8 : 7;
    const stagger = r % 2 === 0 ? 0 : 28;
    let x = -stagger;
    for (let c = 0; c <= cols + 1; c++) {
      const bw = 512 / cols + ((r * 13 + c * 7) % 14) - 7;
      const base = 66 + ((r * 19 + c * 29) % 34);
      const cool = (c + r) % 3 === 0 ? 4 : -2;
      stCtx.fillStyle = `rgb(${base},${base + 2},${base + 4 + cool})`;
      stCtx.fillRect(x + 2, y + 2, bw - 4, stoneRowH - 4);
      // Subtle top highlight bevel & bottom shadow bevel on each dressed stone block
      stCtx.fillStyle = 'rgba(210, 215, 222, 0.12)';
      stCtx.fillRect(x + 2, y + 2, bw - 4, 3);
      stCtx.fillStyle = 'rgba(8, 10, 12, 0.34)';
      stCtx.fillRect(x + 2, y + stoneRowH - 5, bw - 4, 3);
      x += bw;
    }
    // Deep recessed mortar line
    stCtx.fillStyle = 'rgba(14, 15, 17, 0.72)';
    stCtx.fillRect(0, y, 512, 2.5);
  }
  // Stone grain pitting & vertical rainwater/soot grime streaks
  for (let i = 0; i < 6500; i++) {
    const v = 24 + Math.floor(Math.random() * 88);
    stCtx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.22)`;
    stCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 2);
  }
  for (let s = 0; s < 34; s++) {
    const sx = Math.random() * 512;
    const sw = 8 + Math.random() * 22;
    const grad = stCtx.createLinearGradient(sx, 0, sx, 512);
    grad.addColorStop(0, 'rgba(10,12,14,0.42)');
    grad.addColorStop(0.45, 'rgba(14,16,18,0.12)');
    grad.addColorStop(1, 'rgba(8,14,10,0.46)');
    stCtx.fillStyle = grad;
    stCtx.fillRect(sx, 0, sw, 512);
  }
  const ashlarStone = finalizeTexture(stoneC, 4, 3, maxAnisotropy);

  // 13. Wet Overlapping Slate Roof Shingles
  const [slateC, slCtx] = makeCanvas(512, 512);
  slCtx.fillStyle = '#181b1e';
  slCtx.fillRect(0, 0, 512, 512);
  const shingleRows = 20;
  const shH = 512 / shingleRows;
  const shW = 42;
  for (let r = 0; r < shingleRows; r++) {
    const y = r * shH;
    const off = (r % 2) * (shW / 2);
    for (let cx = -shW; cx < 512 + shW; cx += shW) {
      const tone = 24 + ((r * 17 + Math.round(cx) * 11) % 24);
      slCtx.fillStyle = `rgb(${tone},${tone + 3},${tone + 7})`;
      slCtx.fillRect(cx + off + 1, y + 1, shW - 2, shH - 2);
      // Wet slate edge sheen
      slCtx.fillStyle = 'rgba(140, 158, 174, 0.16)';
      slCtx.fillRect(cx + off + 1, y + shH - 3, shW - 2, 2);
      // Mossy weathering on scattered shingles
      if ((r * 7 + Math.round(cx)) % 11 === 0) {
        slCtx.fillStyle = 'rgba(42, 54, 42, 0.35)';
        slCtx.fillRect(cx + off + 3, y + 3, shW - 8, shH - 6);
      }
    }
    slCtx.fillStyle = 'rgba(6, 7, 9, 0.78)';
    slCtx.fillRect(0, y, 512, 2);
  }
  const slateRoof = finalizeTexture(slateC, 5, 3, maxAnisotropy);

  // 14. Aged Dark Chimney & Trim Brick
  const [brickC, brCtx] = makeCanvas(256, 256);
  brCtx.fillStyle = '#252120';
  brCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const off = (r % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      const v = 42 + ((r * 13 + x * 5) % 28);
      brCtx.fillStyle = `rgb(${v + 8},${v},${v - 2})`;
      brCtx.fillRect(x + off + 1.5, y + 1.5, 29, 13);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const v = 12 + Math.floor(Math.random() * 28);
    brCtx.fillStyle = `rgba(${v},${v},${v},0.34)`;
    brCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const agedBrick = finalizeTexture(brickC, 2, 3, maxAnisotropy);

  // 15. Stained Suspended 2x2 Acoustic Ceiling Tiles (Clinical / Admin Wings)
  const [acC, acCtx] = makeCanvas(512, 512);
  acCtx.fillStyle = '#7c7b74';
  acCtx.fillRect(0, 0, 512, 512);
  const acCells = 4;
  const acSize = 512 / acCells;
  for (let r = 0; r < acCells; r++) {
    for (let c = 0; c < acCells; c++) {
      const tx = c * acSize;
      const ty = r * acSize;
      const tone = 114 + ((r * 19 + c * 31) % 24);
      acCtx.fillStyle = `rgb(${tone + 2},${tone + 1},${tone - 5})`;
      acCtx.fillRect(tx + 3, ty + 3, acSize - 6, acSize - 6);
      // Subtle acoustic fiber stipple & pinholes inside each tile
      for (let p = 0; p < 220; p++) {
        const pv = 48 + Math.floor(Math.random() * 68);
        acCtx.fillStyle = `rgba(${pv},${pv},${pv - 4},0.48)`;
        acCtx.fillRect(
          tx + 5 + Math.random() * (acSize - 10),
          ty + 5 + Math.random() * (acSize - 10),
          1.6,
          1.6
        );
      }
      // Subtle edge grime shadow against T-bar grid
      acCtx.strokeStyle = 'rgba(28,28,26,0.45)';
      acCtx.lineWidth = 2;
      acCtx.strokeRect(tx + 4, ty + 4, acSize - 8, acSize - 8);
    }
  }
  // Moisture leak rings across a few acoustic tiles
  for (let w = 0; w < 5; w++) {
    const wx = 48 + Math.random() * 416;
    const wy = 48 + Math.random() * 416;
    const wr = 24 + Math.random() * 42;
    const wGrad = acCtx.createRadialGradient(wx, wy, wr * 0.2, wx, wy, wr);
    wGrad.addColorStop(0, 'rgba(64,58,42,0.22)');
    wGrad.addColorStop(0.75, 'rgba(54,48,34,0.34)');
    wGrad.addColorStop(1, 'rgba(42,38,28,0)');
    acCtx.fillStyle = wGrad;
    acCtx.beginPath();
    acCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    acCtx.fill();
  }
  // Darkened metal T-bar suspension grid
  acCtx.fillStyle = '#2d2f2e';
  for (let g = 0; g < acCells; g++) {
    const pos = g * acSize;
    acCtx.fillRect(pos, 0, 5, 512);
    acCtx.fillRect(0, pos, 512, 5);
  }
  const ceilingAcousticTile = finalizeTexture(acC, 1, 1, maxAnisotropy);

  // 16. Damp Board-Formed Concrete Slab Ceiling (Detention, Hydrotherapy, Sub-Basement, Crypt, Vault)
  const [ccC, ccCtx] = makeCanvas(512, 512);
  ccCtx.fillStyle = '#47494a';
  ccCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) {
    const y = r * 128;
    const base = 66 + ((r * 13) % 14);
    ccCtx.fillStyle = `rgb(${base},${base + 2},${base + 3})`;
    ccCtx.fillRect(0, y + 2, 512, 124);
    ccCtx.fillStyle = 'rgba(18,20,22,0.65)';
    ccCtx.fillRect(0, y, 512, 3);
  }
  for (let c = 0; c < 2; c++) {
    ccCtx.fillStyle = 'rgba(20,22,24,0.58)';
    ccCtx.fillRect(c * 256, 0, 3, 512);
  }
  for (let i = 0; i < 5500; i++) {
    const v = 32 + Math.floor(Math.random() * 68);
    ccCtx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.34)`;
    ccCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2, 2);
  }
  for (let m = 0; m < 10; m++) {
    const mx = Math.random() * 512;
    const my = Math.random() * 512;
    const mr = 28 + Math.random() * 64;
    const mGrad = ccCtx.createRadialGradient(mx, my, 4, mx, my, mr);
    mGrad.addColorStop(0, 'rgba(16,18,18,0.45)');
    mGrad.addColorStop(1, 'rgba(16,18,18,0)');
    ccCtx.fillStyle = mGrad;
    ccCtx.beginPath();
    ccCtx.arc(mx, my, mr, 0, Math.PI * 2);
    ccCtx.fill();
  }
  ccCtx.strokeStyle = 'rgba(18,18,18,0.5)';
  ccCtx.lineWidth = 1.2;
  for (let k = 0; k < 6; k++) {
    let kx = Math.random() * 512;
    let ky = Math.random() * 512;
    ccCtx.beginPath();
    ccCtx.moveTo(kx, ky);
    for (let s = 0; s < 8; s++) {
      kx += (Math.random() - 0.5) * 38;
      ky += (Math.random() - 0.5) * 38;
      ccCtx.lineTo(kx, ky);
    }
    ccCtx.stroke();
  }
  const ceilingConcreteSlab = finalizeTexture(ccC, 1, 1, maxAnisotropy);

  // 16b. Warm Coffered Cream Plaster Ceiling (Grand Lobby & Entrance)
  const [lcC, lcCtx] = makeCanvas(512, 512);
  lcCtx.fillStyle = '#c8c0ae';
  lcCtx.fillRect(0, 0, 512, 512);
  for (let cy = 0; cy < 2; cy++) {
    for (let cx = 0; cx < 2; cx++) {
      const bx = cx * 256;
      const by = cy * 256;
      // Outer raised molding beam
      lcCtx.fillStyle = '#cfc7b5';
      lcCtx.fillRect(bx, by, 256, 256);
      lcCtx.strokeStyle = 'rgba(72,64,50,0.45)';
      lcCtx.lineWidth = 4;
      lcCtx.strokeRect(bx + 18, by + 18, 220, 220);
      // Inner recessed coffer panel
      lcCtx.fillStyle = '#bfb6a2';
      lcCtx.fillRect(bx + 26, by + 26, 204, 204);
      // Subtle inset highlight & bevel shadow
      lcCtx.strokeStyle = 'rgba(245,238,224,0.38)';
      lcCtx.lineWidth = 2;
      lcCtx.strokeRect(bx + 32, by + 32, 192, 192);
      lcCtx.strokeStyle = 'rgba(84,74,58,0.28)';
      lcCtx.lineWidth = 2;
      lcCtx.strokeRect(bx + 2, by + 2, 252, 252);
    }
  }
  for (let i = 0; i < 3200; i++) {
    const v = 165 + Math.floor(Math.random() * 48);
    lcCtx.fillStyle = `rgba(${v},${v - 6},${v - 16},0.16)`;
    lcCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let w = 0; w < 4; w++) {
    const wx = Math.random() * 512;
    const wy = Math.random() * 512;
    const wr = 28 + Math.random() * 54;
    const g = lcCtx.createRadialGradient(wx, wy, wr * 0.25, wx, wy, wr);
    g.addColorStop(0, 'rgba(118,104,80,0.12)');
    g.addColorStop(0.75, 'rgba(98,84,62,0.18)');
    g.addColorStop(1, 'rgba(98,84,62,0)');
    lcCtx.fillStyle = g;
    lcCtx.beginPath();
    lcCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    lcCtx.fill();
  }
  lcCtx.strokeStyle = 'rgba(72,64,52,0.28)';
  lcCtx.lineWidth = 0.9;
  for (let k = 0; k < 4; k++) {
    let kx = Math.random() * 512;
    let ky = Math.random() * 512;
    lcCtx.beginPath();
    lcCtx.moveTo(kx, ky);
    for (let s = 0; s < 6; s++) {
      kx += (Math.random() - 0.5) * 32;
      ky += (Math.random() - 0.5) * 32;
      lcCtx.lineTo(kx, ky);
    }
    lcCtx.stroke();
  }
  const ceilingLobbyCoffered = finalizeTexture(lcC, 1, 1, maxAnisotropy);

  // 16c. Soft Warm Ivory Painted Plaster Ceiling (Standalone Inpatient Care Wing & Private Suites)
  const [ipC, ipCtx] = makeCanvas(512, 512);
  ipCtx.fillStyle = '#d5cec0';
  ipCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 2; r++) {
    ipCtx.fillStyle = r === 0 ? 'rgba(222,215,200,0.35)' : 'rgba(208,200,185,0.35)';
    ipCtx.fillRect(0, r * 256, 512, 256);
    ipCtx.fillStyle = 'rgba(128,120,106,0.22)';
    ipCtx.fillRect(0, r * 256, 512, 2);
  }
  ipCtx.fillStyle = 'rgba(128,120,106,0.18)';
  ipCtx.fillRect(256, 0, 2, 512);
  for (let i = 0; i < 4200; i++) {
    const v = 186 + Math.floor(Math.random() * 40);
    ipCtx.fillStyle = `rgba(${v},${v - 4},${v - 11},0.16)`;
    ipCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2, 2);
  }
  for (let w = 0; w < 4; w++) {
    const wx = Math.random() * 512;
    const wy = Math.random() * 512;
    const wr = 32 + Math.random() * 58;
    const g = ipCtx.createRadialGradient(wx, wy, 6, wx, wy, wr);
    g.addColorStop(0, 'rgba(136,124,104,0.12)');
    g.addColorStop(1, 'rgba(136,124,104,0)');
    ipCtx.fillStyle = g;
    ipCtx.beginPath();
    ipCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    ipCtx.fill();
  }
  const ceilingIvoryPlaster = finalizeTexture(ipC, 1, 1, maxAnisotropy);

  // 16d. Moisture-Sealed Sanitary Ceramic / PVC Panel Ceiling (Restrooms, Baths & Decontam)
  const [stC, sanCtx] = makeCanvas(512, 512);
  sanCtx.fillStyle = '#aeb6b2';
  sanCtx.fillRect(0, 0, 512, 512);
  const stCells = 4;
  const stSize = 512 / stCells;
  for (let ry = 0; ry < stCells; ry++) {
    for (let rx = 0; rx < stCells; rx++) {
      const shade = 178 + (((rx * 11 + ry * 17) % 12) - 6);
      sanCtx.fillStyle = `rgb(${shade - 4},${shade + 2},${shade})`;
      sanCtx.fillRect(rx * stSize + 3, ry * stSize + 3, stSize - 6, stSize - 6);
      sanCtx.strokeStyle = 'rgba(232,240,238,0.28)';
      sanCtx.lineWidth = 1;
      sanCtx.strokeRect(rx * stSize + 4.5, ry * stSize + 4.5, stSize - 9, stSize - 9);
    }
  }
  sanCtx.fillStyle = '#5a6360';
  for (let g = 0; g < stCells; g++) {
    sanCtx.fillRect(g * stSize, 0, 3, 512);
    sanCtx.fillRect(0, g * stSize, 512, 3);
  }
  for (let w = 0; w < 5; w++) {
    const wx = Math.random() * 512;
    const wy = Math.random() * 512;
    const wr = 20 + Math.random() * 44;
    const g = sanCtx.createRadialGradient(wx, wy, 4, wx, wy, wr);
    g.addColorStop(0, 'rgba(66,78,76,0.16)');
    g.addColorStop(1, 'rgba(66,78,76,0)');
    sanCtx.fillStyle = g;
    sanCtx.beginPath();
    sanCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    sanCtx.fill();
  }
  const ceilingSanitaryTile = finalizeTexture(stC, 1, 1, maxAnisotropy);

  // 16e. Sterile Cold Brushed-Steel / Composite Lab Panel Ceiling (Forensic, Autopsy & Mortuary)
  const [fsC, fsCtx] = makeCanvas(512, 512);
  fsCtx.fillStyle = '#6f7c82';
  fsCtx.fillRect(0, 0, 512, 512);
  for (let ry = 0; ry < 2; ry++) {
    for (let rx = 0; rx < 4; rx++) {
      const px = rx * 128;
      const py = ry * 256;
      const tone = 114 + ((rx * 7 + ry * 11) % 10);
      fsCtx.fillStyle = `rgb(${tone - 4},${tone + 5},${tone + 11})`;
      fsCtx.fillRect(px + 2, py + 2, 124, 252);
      // Fastener rivet dots
      fsCtx.fillStyle = 'rgba(32,40,44,0.55)';
      for (const [fx, fy] of [[10, 10], [118, 10], [10, 246], [118, 246]]) {
        fsCtx.beginPath();
        fsCtx.arc(px + fx, py + fy, 2.2, 0, Math.PI * 2);
        fsCtx.fill();
      }
    }
  }
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * 512;
    const v = 90 + Math.floor(Math.random() * 58);
    fsCtx.fillStyle = `rgba(${v},${v + 8},${v + 12},0.09)`;
    fsCtx.fillRect(Math.random() * 480, y, 18 + Math.random() * 34, 1);
  }
  fsCtx.fillStyle = '#384348';
  for (let x = 0; x < 512; x += 128) fsCtx.fillRect(x, 0, 3, 512);
  for (let y = 0; y < 512; y += 256) fsCtx.fillRect(0, y, 512, 3);
  for (let w = 0; w < 5; w++) {
    const wx = Math.random() * 512;
    const wy = Math.random() * 512;
    const wr = 24 + Math.random() * 48;
    const g = fsCtx.createRadialGradient(wx, wy, 4, wx, wy, wr);
    g.addColorStop(0, 'rgba(30,42,48,0.22)');
    g.addColorStop(1, 'rgba(30,42,48,0)');
    fsCtx.fillStyle = g;
    fsCtx.beginPath();
    fsCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    fsCtx.fill();
  }
  const ceilingForensicSteel = finalizeTexture(fsC, 1, 1, maxAnisotropy);

  // 16f. Aged Muted Teal-Gray Peeling Plaster Ceiling (Floor 2X & Mental Ward 2A/2B)
  const [tpC, tpCtx] = makeCanvas(512, 512);
  tpCtx.fillStyle = '#758582';
  tpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const v = 96 + Math.floor(Math.random() * 46);
    tpCtx.fillStyle = `rgba(${v - 6},${v + 6},${v + 3},0.22)`;
    tpCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2, 2);
  }
  // Subtle plaster seam grid
  tpCtx.fillStyle = 'rgba(42,50,48,0.28)';
  tpCtx.fillRect(0, 255, 512, 2);
  tpCtx.fillRect(255, 0, 2, 512);
  // Subtle flaking paint patches exposing pale lime undercoat
  for (let p = 0; p < 12; p++) {
    const px = Math.random() * 460 + 20;
    const py = Math.random() * 460 + 20;
    const pw = 14 + Math.random() * 34;
    const ph = 10 + Math.random() * 24;
    tpCtx.fillStyle = 'rgba(46,52,50,0.32)';
    tpCtx.fillRect(px - 2, py - 1, pw + 4, ph + 3);
    tpCtx.fillStyle = 'rgba(164,162,150,0.45)';
    tpCtx.fillRect(px, py, pw, ph);
  }
  for (let m = 0; m < 6; m++) {
    const mx = Math.random() * 512;
    const my = Math.random() * 512;
    const mr = 28 + Math.random() * 62;
    const g = tpCtx.createRadialGradient(mx, my, 6, mx, my, mr);
    g.addColorStop(0, 'rgba(34,44,42,0.24)');
    g.addColorStop(1, 'rgba(34,44,42,0)');
    tpCtx.fillStyle = g;
    tpCtx.beginPath();
    tpCtx.arc(mx, my, mr, 0, Math.PI * 2);
    tpCtx.fill();
  }
  tpCtx.strokeStyle = 'rgba(36,42,40,0.42)';
  tpCtx.lineWidth = 1.0;
  for (let k = 0; k < 5; k++) {
    let kx = Math.random() * 512;
    let ky = Math.random() * 512;
    tpCtx.beginPath();
    tpCtx.moveTo(kx, ky);
    for (let s = 0; s < 7; s++) {
      kx += (Math.random() - 0.5) * 34;
      ky += (Math.random() - 0.5) * 34;
      tpCtx.lineTo(kx, ky);
    }
    tpCtx.stroke();
  }
  const ceilingTealPlaster = finalizeTexture(tpC, 1, 1, maxAnisotropy);

  // 16g. Aged Sage-Cream Plasterboard & Seam Joist Ceiling (Ward 01 Male & Ward 02 Female)
  const [wpC, wpCtx] = makeCanvas(512, 512);
  wpCtx.fillStyle = '#aeb3a5';
  wpCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) {
    const y = r * 128;
    const base = 166 + ((r * 9) % 10);
    wpCtx.fillStyle = `rgb(${base},${base + 5},${base - 6})`;
    wpCtx.fillRect(0, y + 3, 512, 122);
    wpCtx.fillStyle = 'rgba(68,74,64,0.42)';
    wpCtx.fillRect(0, y, 512, 4);
  }
  for (let i = 0; i < 3400; i++) {
    const v = 136 + Math.floor(Math.random() * 46);
    wpCtx.fillStyle = `rgba(${v},${v + 4},${v - 6},0.18)`;
    wpCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let w = 0; w < 5; w++) {
    const wx = Math.random() * 512;
    const wy = Math.random() * 512;
    const wr = 26 + Math.random() * 54;
    const g = wpCtx.createRadialGradient(wx, wy, 6, wx, wy, wr);
    g.addColorStop(0, 'rgba(92,88,68,0.18)');
    g.addColorStop(1, 'rgba(92,88,68,0)');
    wpCtx.fillStyle = g;
    wpCtx.beginPath();
    wpCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    wpCtx.fill();
  }
  const ceilingWardPlaster = finalizeTexture(wpC, 1, 1, maxAnisotropy);

  // 17. Aged Timber Plank & Joist Ceiling (Attic & Boathouse)
  const [cwC, cwCtx] = makeCanvas(512, 512);
  cwCtx.fillStyle = '#312b25';
  cwCtx.fillRect(0, 0, 512, 512);
  const plankCount = 12;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y = p * plankH;
    const base = 54 + ((p * 17) % 24);
    cwCtx.fillStyle = `rgb(${base + 6},${base},${base - 6})`;
    cwCtx.fillRect(0, y + 1.5, 512, plankH - 3);
    for (let g = 0; g < 36; g++) {
      const gv = base - 16 + Math.floor(Math.random() * 24);
      cwCtx.fillStyle = `rgba(${gv + 4},${gv},${gv - 4},0.48)`;
      cwCtx.fillRect(0, y + 2 + Math.random() * (plankH - 4), 512, 1.5);
    }
    cwCtx.fillStyle = '#14110e';
    cwCtx.fillRect(0, y, 512, 2.5);
  }
  // Subtle cross purlin / butt-joint seams
  cwCtx.fillStyle = 'rgba(18,15,12,0.72)';
  for (let p = 0; p < plankCount; p++) {
    const jx = ((p * 193 + 90) % 440) + 32;
    cwCtx.fillRect(jx, p * plankH, 2.5, plankH);
  }
  const ceilingWoodPlank = finalizeTexture(cwC, 1, 1, maxAnisotropy);

  // 18. Institutional Painted CMU Cinderblock Wall (Prisoner Detention Block)
  const [cmuC, cmuCtx] = makeCanvas(512, 512);
  cmuCtx.fillStyle = '#2d3135'; // Dark recessed mortar bed
  cmuCtx.fillRect(0, 0, 512, 512);
  const cmuRows = 12;
  const cmuRowH = 512 / cmuRows;
  const cmuBlockW = 128;
  for (let r = 0; r < cmuRows; r++) {
    const y = r * cmuRowH;
    const stagger = (r % 2) * (cmuBlockW * 0.5);
    for (let bx = -cmuBlockW; bx < 512 + cmuBlockW; bx += cmuBlockW) {
      const rx = bx + stagger;
      const hash = Math.abs(Math.sin((r + 1) * 31.7 + (bx + 17) * 19.3));
      const base = 76 + Math.floor(hash * 22);
      const dampShift = r >= cmuRows - 3 ? -8 : 0;
      cmuCtx.fillStyle = `rgb(${base + dampShift},${base + 3 + dampShift},${base + 6 + dampShift})`;
      cmuCtx.fillRect(rx + 3, y + 3, cmuBlockW - 6, cmuRowH - 6);

      // Top chamfer light catch & bottom shadow lip per cinderblock
      cmuCtx.fillStyle = 'rgba(205, 214, 222, 0.10)';
      cmuCtx.fillRect(rx + 3, y + 3, cmuBlockW - 6, 3);
      cmuCtx.fillStyle = 'rgba(14, 16, 18, 0.28)';
      cmuCtx.fillRect(rx + 3, y + cmuRowH - 6, cmuBlockW - 6, 3);

      // Porous masonry aggregate inside block
      for (let g = 0; g < 65; g++) {
        const px = rx + 5 + Math.random() * (cmuBlockW - 10);
        const py = y + 5 + Math.random() * (cmuRowH - 10);
        const pv = 52 + Math.floor(Math.random() * 58);
        cmuCtx.fillStyle = `rgba(${pv},${pv + 2},${pv + 4},0.35)`;
        cmuCtx.fillRect(px, py, 2 + Math.random() * 2, 2);
      }
    }
    // Recessed horizontal mortar joint highlight
    cmuCtx.fillStyle = 'rgba(16, 18, 20, 0.72)';
    cmuCtx.fillRect(0, y, 512, 3);
  }
  // Vertical mineral efflorescence & lower-course damp seepage
  const baseSeep = cmuCtx.createLinearGradient(0, 360, 0, 512);
  baseSeep.addColorStop(0, 'rgba(26, 28, 26, 0)');
  baseSeep.addColorStop(1, 'rgba(20, 22, 20, 0.42)');
  cmuCtx.fillStyle = baseSeep;
  cmuCtx.fillRect(0, 360, 512, 152);
  for (let s = 0; s < 16; s++) {
    const sx = Math.random() * 512;
    const sw = 10 + Math.random() * 22;
    const sGrad = cmuCtx.createLinearGradient(sx, 0, sx, 512);
    sGrad.addColorStop(0, 'rgba(22, 24, 24, 0.34)');
    sGrad.addColorStop(0.5, 'rgba(130, 134, 128, 0.08)');
    sGrad.addColorStop(1, 'rgba(20, 22, 18, 0.38)');
    cmuCtx.fillStyle = sGrad;
    cmuCtx.fillRect(sx, 0, sw, 512);
  }
  const prisonCinderblockWall = finalizeTexture(cmuC, 1, 1, maxAnisotropy);

  // 19. Saw-Cut Jointed Industrial Concrete Slab Floor (Prisoner Detention Block)
  const [pFlC, pfCtx] = makeCanvas(512, 512);
  pfCtx.fillStyle = '#474c52';
  pfCtx.fillRect(0, 0, 512, 512);
  for (let qy = 0; qy < 2; qy++) {
    for (let qx = 0; qx < 2; qx++) {
      const ox = qx * 256;
      const oy = qy * 256;
      const slabShift = ((qx + qy * 2) * 5) - 6;
      pfCtx.fillStyle = `rgb(${70 + slabShift},${75 + slabShift},${80 + slabShift})`;
      pfCtx.fillRect(ox + 3, oy + 3, 250, 250);
    }
  }
  // Fine trowel swirl & aggregate speckles
  for (let i = 0; i < 8500; i++) {
    const v = 42 + Math.floor(Math.random() * 56);
    pfCtx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.34)`;
    pfCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  // Oil & rust wear blotches
  for (let b = 0; b < 9; b++) {
    const bx = Math.random() * 512;
    const by = Math.random() * 512;
    const br = 24 + Math.random() * 56;
    const bGrad = pfCtx.createRadialGradient(bx, by, 4, bx, by, br);
    bGrad.addColorStop(0, b % 2 === 0 ? 'rgba(24, 24, 22, 0.32)' : 'rgba(54, 42, 30, 0.24)');
    bGrad.addColorStop(1, 'rgba(30, 30, 30, 0)');
    pfCtx.fillStyle = bGrad;
    pfCtx.beginPath();
    pfCtx.arc(bx, by, br, 0, Math.PI * 2);
    pfCtx.fill();
  }
  // Saw-cut slab control joints & chamfer edges
  pfCtx.fillStyle = '#202428';
  pfCtx.fillRect(0, 0, 512, 5);
  pfCtx.fillRect(0, 254, 512, 5);
  pfCtx.fillRect(0, 0, 5, 512);
  pfCtx.fillRect(254, 0, 5, 512);
  pfCtx.fillStyle = 'rgba(180, 190, 200, 0.14)';
  pfCtx.fillRect(0, 5, 512, 2);
  pfCtx.fillRect(0, 259, 512, 2);
  pfCtx.fillRect(5, 0, 2, 512);
  pfCtx.fillRect(259, 0, 2, 512);
  const prisonJointedConcreteFloor = finalizeTexture(pFlC, 1, 1, maxAnisotropy);

  // 20. Sage Wainscot Wall Bump Map (1:1 aligned with sageWainscotWall, NoColorSpace)
  const [swBC, swBCtx] = makeCanvas(256, 256);
  swBCtx.fillStyle = '#8a8a8a';
  swBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 122 + Math.floor(Math.random() * 34);
    swBCtx.fillStyle = `rgb(${v},${v},${v})`;
    swBCtx.fillRect(Math.random() * 256, Math.random() * 170, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  // Crown & chair rail raised moldings + recessed wainscot panel grooves
  swBCtx.fillStyle = '#d4d4d4';
  swBCtx.fillRect(0, 0, 256, 11);
  swBCtx.fillRect(0, 170, 256, 9);
  swBCtx.fillStyle = '#505050';
  swBCtx.fillRect(0, 11, 256, 3);
  swBCtx.fillRect(0, 178, 256, 3);
  swBCtx.strokeStyle = '#626262';
  swBCtx.lineWidth = 3;
  for (let px = 16; px < 256; px += 64) {
    swBCtx.strokeRect(px, 188, 48, 52);
  }
  swBCtx.fillStyle = '#c8c8c8';
  swBCtx.fillRect(0, 247, 256, 9);
  const sageWallBump = finalizeTexture(swBC, 1, 1, maxAnisotropy, THREE.NoColorSpace);

  // 21. Terrazzo Bump & Roughness Maps (4:4 aligned with terrazzoFloor, NoColorSpace)
  const [tBC, tBCtx] = makeCanvas(256, 256);
  tBCtx.fillStyle = '#929292';
  tBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 132 + Math.floor(Math.random() * 36);
    tBCtx.fillStyle = `rgb(${v},${v},${v})`;
    tBCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  tBCtx.strokeStyle = '#484848';
  tBCtx.lineWidth = 2;
  tBCtx.strokeRect(0.5, 0.5, 127, 127);
  tBCtx.strokeRect(128.5, 0.5, 127, 127);
  tBCtx.strokeRect(0.5, 128.5, 127, 127);
  tBCtx.strokeRect(128.5, 128.5, 127, 127);
  const terrazzoBump = finalizeTexture(tBC, 4, 4, maxAnisotropy, THREE.NoColorSpace);

  const [tRC, tRCtx] = makeCanvas(256, 256);
  // Polished waxed terrazzo islands (~0.32 = 82) broken up by scuffed matte wear trails (~0.88 = 225)
  tRCtx.fillStyle = '#565656';
  tRCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 18; s++) {
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    const sr = 18 + Math.random() * 44;
    const grad = tRCtx.createRadialGradient(sx, sy, 3, sx, sy, sr);
    grad.addColorStop(0, s % 3 === 0 ? 'rgba(46, 46, 46, 0.72)' : 'rgba(222, 222, 222, 0.72)');
    grad.addColorStop(1, 'rgba(130, 130, 130, 0)');
    tRCtx.fillStyle = grad;
    tRCtx.beginPath();
    tRCtx.arc(sx, sy, sr, 0, Math.PI * 2);
    tRCtx.fill();
  }
  for (let i = 0; i < 650; i++) {
    const v = 135 + Math.floor(Math.random() * 98);
    tRCtx.fillStyle = `rgba(${v},${v},${v},0.46)`;
    tRCtx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 12, 1.5);
  }
  tRCtx.strokeStyle = '#dadada';
  tRCtx.lineWidth = 2;
  tRCtx.strokeRect(0.5, 0.5, 127, 127);
  tRCtx.strokeRect(128.5, 0.5, 127, 127);
  tRCtx.strokeRect(0.5, 128.5, 127, 127);
  tRCtx.strokeRect(128.5, 128.5, 127, 127);
  const terrazzoRoughness = finalizeTexture(tRC, 4, 4, maxAnisotropy, THREE.NoColorSpace);

  // 21b. Damp Glazed Ceramic Tile Floor Roughness Map (3:2 aligned with hydroTile, NoColorSpace)
  const [tlRC, tlRCtx] = makeCanvas(256, 256);
  tlRCtx.fillStyle = '#d4d4d4';
  tlRCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const offset = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const shade = 78 + Math.floor(Math.random() * 54);
      tlRCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      tlRCtx.fillRect(c * 64 + offset + 2, r * 32 + 2, 60, 28);
    }
  }
  for (let i = 0; i < 1200; i++) {
    const v = 158 + Math.floor(Math.random() * 78);
    tlRCtx.fillStyle = `rgba(${v},${v},${v},0.34)`;
    tlRCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const tileRoughness = finalizeTexture(tlRC, 3, 2, maxAnisotropy, THREE.NoColorSpace);

  // 21c. Waxed Institutional Linoleum Roughness Map (6:6 aligned with linoleumFloor, NoColorSpace)
  const [lnRC, lnRCtx] = makeCanvas(256, 256);
  lnRCtx.fillStyle = '#5c5c5c';
  lnRCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const tileR = 72 + (((x * 19 + y * 31) % 36));
      lnRCtx.fillStyle = `rgb(${tileR},${tileR},${tileR})`;
      lnRCtx.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      lnRCtx.strokeStyle = 'rgba(215, 215, 215, 0.72)';
      lnRCtx.strokeRect(x * 32 + 0.5, y * 32 + 0.5, 31, 31);
    }
  }
  for (let i = 0; i < 900; i++) {
    const v = 138 + Math.floor(Math.random() * 94);
    lnRCtx.fillStyle = `rgba(${v},${v},${v},0.38)`;
    lnRCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 8, 1.5);
  }
  const linoleumRoughness = finalizeTexture(lnRC, 6, 6, maxAnisotropy, THREE.NoColorSpace);

  // 21d. Damp Concrete Slab Roughness Map (6:6 aligned with concreteFloor, NoColorSpace)
  const [cnRC, cnRCtx] = makeCanvas(256, 256);
  cnRCtx.fillStyle = '#dcdcdc';
  cnRCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 165 + Math.floor(Math.random() * 75);
    cnRCtx.fillStyle = `rgb(${v},${v},${v})`;
    cnRCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2);
  }
  for (let p = 0; p < 9; p++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const pr = 18 + Math.random() * 40;
    const pGrad = cnRCtx.createRadialGradient(px, py, 4, px, py, pr);
    pGrad.addColorStop(0, 'rgba(44, 44, 44, 0.88)');
    pGrad.addColorStop(0.65, 'rgba(72, 72, 72, 0.54)');
    pGrad.addColorStop(1, 'rgba(215, 215, 215, 0)');
    cnRCtx.fillStyle = pGrad;
    cnRCtx.beginPath();
    cnRCtx.arc(px, py, pr, 0, Math.PI * 2);
    cnRCtx.fill();
  }
  const concreteRoughness = finalizeTexture(cnRC, 6, 6, maxAnisotropy, THREE.NoColorSpace);

  // 21e. Soft Radial Ceiling Light Floor-Pool & Specular Sheen Texture (ClampToEdge)
  const [poolC, poolCtx] = makeCanvas(256, 256);
  const poolGrad = poolCtx.createRadialGradient(128, 128, 4, 128, 128, 124);
  poolGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  poolGrad.addColorStop(0.22, 'rgba(255, 255, 255, 0.56)');
  poolGrad.addColorStop(0.54, 'rgba(255, 255, 255, 0.16)');
  poolGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.035)');
  poolGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  poolCtx.fillStyle = poolGrad;
  poolCtx.fillRect(0, 0, 256, 256);
  const floorLightPool = new THREE.CanvasTexture(poolC);
  floorLightPool.colorSpace = THREE.SRGBColorSpace;
  floorLightPool.wrapS = THREE.ClampToEdgeWrapping;
  floorLightPool.wrapT = THREE.ClampToEdgeWrapping;
  floorLightPool.anisotropy = maxAnisotropy;
  floorLightPool.needsUpdate = true;

  // 21f. Linear Twin-Tube Fluorescent Floor Specular Reflection Texture (aligned along U)
  const [linC, linCtx] = makeCanvas(256, 256);
  linCtx.clearRect(0, 0, 256, 256);
  // Broad soft rectangular ambient wash
  const linWash = linCtx.createRadialGradient(128, 128, 6, 128, 128, 122);
  linWash.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  linWash.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
  linWash.addColorStop(0.85, 'rgba(255, 255, 255, 0.025)');
  linWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
  linCtx.save();
  linCtx.translate(128, 128);
  linCtx.scale(1.0, 0.62);
  linCtx.translate(-128, -128);
  linCtx.fillStyle = linWash;
  linCtx.fillRect(0, 0, 256, 256);
  linCtx.restore();
  // Twin crisp specular tube reflections centered horizontally along U
  for (const tubeY of [112, 144]) {
    const tubeGrad = linCtx.createRadialGradient(128, tubeY, 2, 128, tubeY, 96);
    tubeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    tubeGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.42)');
    tubeGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.08)');
    tubeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    linCtx.save();
    linCtx.translate(128, tubeY);
    linCtx.scale(1.08, 0.22);
    linCtx.translate(-128, -tubeY);
    linCtx.fillStyle = tubeGrad;
    linCtx.fillRect(0, 0, 256, 256);
    linCtx.restore();
  }
  // Smooth outer vignette so edges never clip hard
  const linEdgeX = linCtx.createLinearGradient(0, 0, 256, 0);
  linEdgeX.addColorStop(0, 'rgba(0, 0, 0, 1)');
  linEdgeX.addColorStop(0.14, 'rgba(0, 0, 0, 0)');
  linEdgeX.addColorStop(0.86, 'rgba(0, 0, 0, 0)');
  linEdgeX.addColorStop(1, 'rgba(0, 0, 0, 1)');
  linCtx.globalCompositeOperation = 'destination-out';
  linCtx.fillStyle = linEdgeX;
  linCtx.fillRect(0, 0, 256, 256);
  linCtx.globalCompositeOperation = 'source-over';
  const floorLightPoolLinear = new THREE.CanvasTexture(linC);
  floorLightPoolLinear.colorSpace = THREE.SRGBColorSpace;
  floorLightPoolLinear.wrapS = THREE.ClampToEdgeWrapping;
  floorLightPoolLinear.wrapT = THREE.ClampToEdgeWrapping;
  floorLightPoolLinear.anisotropy = maxAnisotropy;
  floorLightPoolLinear.needsUpdate = true;

  // 21g. Wall-Mounted Bulkhead Asymmetric Forward Cone Reflection Texture (wall at v=1 / y=0 -> forward v=0 / y=256)
  const [blkC, blkCtx] = makeCanvas(256, 256);
  blkCtx.clearRect(0, 0, 256, 256);
  const blkGrad = blkCtx.createRadialGradient(128, 62, 4, 128, 108, 126);
  blkGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
  blkGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.52)');
  blkGrad.addColorStop(0.62, 'rgba(255, 255, 255, 0.16)');
  blkGrad.addColorStop(0.88, 'rgba(255, 255, 255, 0.03)');
  blkGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  blkCtx.save();
  blkCtx.translate(128, 62);
  blkCtx.scale(0.95, 1.32);
  blkCtx.translate(-128, -62);
  blkCtx.fillStyle = blkGrad;
  blkCtx.fillRect(0, 0, 256, 256);
  blkCtx.restore();
  // Softly fade the top 14% near the wall line so it hugs the baseboard naturally
  const blkWallFade = blkCtx.createLinearGradient(0, 0, 0, 42);
  blkWallFade.addColorStop(0, 'rgba(0, 0, 0, 1)');
  blkWallFade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  blkCtx.globalCompositeOperation = 'destination-out';
  blkCtx.fillStyle = blkWallFade;
  blkCtx.fillRect(0, 0, 256, 42);
  blkCtx.globalCompositeOperation = 'source-over';
  const floorLightPoolBulkhead = new THREE.CanvasTexture(blkC);
  floorLightPoolBulkhead.colorSpace = THREE.SRGBColorSpace;
  floorLightPoolBulkhead.wrapS = THREE.ClampToEdgeWrapping;
  floorLightPoolBulkhead.wrapT = THREE.ClampToEdgeWrapping;
  floorLightPoolBulkhead.anisotropy = maxAnisotropy;
  floorLightPoolBulkhead.needsUpdate = true;

  // 22. Exterior Ashlar Stone & Brick Masonry Bump Maps (NoColorSpace)
  const [stBC, stBCtx] = makeCanvas(256, 256);
  stBCtx.fillStyle = '#404040';
  stBCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const cols = r % 2 === 0 ? 8 : 7;
    const stagger = r % 2 === 0 ? 0 : 14;
    let x = -stagger;
    for (let c = 0; c <= cols + 1; c++) {
      const bw = 256 / cols + ((r * 13 + c * 7) % 8) - 4;
      const shade = 152 + ((r * 11 + c * 17) % 36);
      stBCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      stBCtx.fillRect(x + 1.5, y + 1.5, bw - 3, 13);
      x += bw;
    }
  }
  const stoneMasonryBump = finalizeTexture(stBC, 4, 3, maxAnisotropy, THREE.NoColorSpace);

  const [brBC, brBCtx] = makeCanvas(256, 256);
  brBCtx.fillStyle = '#3c3c3c';
  brBCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const off = (r % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      const shade = 148 + ((r * 13 + x * 5) % 40);
      brBCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      brBCtx.fillRect(x + off + 1.5, y + 1.5, 29, 13);
    }
  }
  const brickMasonryBump = finalizeTexture(brBC, 2, 3, maxAnisotropy, THREE.NoColorSpace);

  // 23. Industrial Concrete Bump Map (6:6 aligned with concreteFloor, NoColorSpace)
  const [cBC, cBCtx] = makeCanvas(256, 256);
  cBCtx.fillStyle = '#808080';
  cBCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 90 + Math.floor(Math.random() * 88);
    cBCtx.fillStyle = `rgb(${v},${v},${v})`;
    cBCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  const concreteBump = finalizeTexture(cBC, 6, 6, maxAnisotropy, THREE.NoColorSpace);

  // 24. Second Floor Peeling Dark Teal-Grey Institutional Plaster + Grimed Wainscoting
  const [tealC, tlCtx] = makeCanvas(256, 256);
  tlCtx.fillStyle = '#334648';
  tlCtx.fillRect(0, 0, 256, 172);
  for (let i = 0; i < 3000; i++) {
    const j = Math.floor((Math.random() - 0.5) * 18);
    tlCtx.fillStyle = `rgb(${48 + j},${68 + j},${70 + j})`;
    tlCtx.fillRect(Math.random() * 256, Math.random() * 170, 3 + Math.random() * 5, 3 + Math.random() * 4);
  }
  for (let i = 0; i < 22; i++) {
    const lx = Math.random() * 256;
    const lh = 55 + Math.random() * 135;
    const grad = tlCtx.createLinearGradient(lx, 0, lx, lh);
    grad.addColorStop(0, 'rgba(12, 18, 18, 0.68)');
    grad.addColorStop(0.55, 'rgba(22, 30, 28, 0.34)');
    grad.addColorStop(1, 'rgba(20, 24, 22, 0)');
    tlCtx.fillStyle = grad;
    tlCtx.fillRect(lx, 0, 5 + Math.random() * 14, lh);
  }
  for (let p = 0; p < 14; p++) {
    const px = 10 + Math.random() * 234;
    const py = 18 + Math.random() * 210;
    const pw = 10 + Math.random() * 20;
    const ph = 7 + Math.random() * 16;
    tlCtx.fillStyle = 'rgba(24, 24, 22, 0.72)';
    tlCtx.fillRect(px, py, pw, ph);
    tlCtx.strokeStyle = 'rgba(128, 148, 146, 0.42)';
    tlCtx.lineWidth = 1;
    tlCtx.strokeRect(px, py, pw, ph);
  }
  tlCtx.strokeStyle = 'rgba(12, 16, 16, 0.55)';
  tlCtx.lineWidth = 1.2;
  for (let c = 0; c < 7; c++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 210;
    tlCtx.beginPath();
    tlCtx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (Math.random() - 0.5) * 26;
      cy += Math.random() * 18;
      tlCtx.lineTo(cx, cy);
    }
    tlCtx.stroke();
  }
  tlCtx.fillStyle = '#536260';
  tlCtx.fillRect(0, 0, 256, 11);
  tlCtx.fillStyle = 'rgba(12, 16, 16, 0.55)';
  tlCtx.fillRect(0, 11, 256, 3);
  tlCtx.fillStyle = '#2d2922';
  tlCtx.fillRect(0, 170, 256, 10);
  tlCtx.fillStyle = 'rgba(148, 162, 158, 0.16)';
  tlCtx.fillRect(0, 170, 256, 2);
  tlCtx.fillStyle = 'rgba(10, 12, 12, 0.58)';
  tlCtx.fillRect(0, 178, 256, 2.5);
  tlCtx.fillStyle = '#5a625c';
  tlCtx.fillRect(0, 180, 256, 67);
  for (let i = 0; i < 1600; i++) {
    const j = Math.floor((Math.random() - 0.5) * 18);
    tlCtx.fillStyle = `rgb(${84 + j},${92 + j},${88 + j})`;
    tlCtx.fillRect(Math.random() * 256, 180 + Math.random() * 66, 3, 3);
  }
  const tealBaseGrime = tlCtx.createLinearGradient(0, 206, 0, 256);
  tealBaseGrime.addColorStop(0, 'rgba(14, 18, 16, 0)');
  tealBaseGrime.addColorStop(1, 'rgba(10, 14, 12, 0.65)');
  tlCtx.fillStyle = tealBaseGrime;
  tlCtx.fillRect(0, 206, 256, 50);
  tlCtx.strokeStyle = 'rgba(32, 38, 36, 0.45)';
  tlCtx.lineWidth = 2;
  for (let px = 16; px < 256; px += 64) {
    tlCtx.strokeRect(px, 188, 48, 52);
  }
  tlCtx.fillStyle = '#1d2322';
  tlCtx.fillRect(0, 247, 256, 9);
  const tealPeelWall = finalizeTexture(tealC, 1, 1, maxAnisotropy);

  // 25. Ward 2B Quilted Padded Seclusion Cell Vinyl (stitched diamond pads & scuff stains)
  const [padC, pdCtx] = makeCanvas(256, 256);
  pdCtx.fillStyle = '#a89f8b';
  pdCtx.fillRect(0, 0, 256, 256);
  const stepX = 64;
  const stepY = 64;
  for (let gy = -stepY; gy <= 256 + stepY; gy += stepY) {
    for (let gx = -stepX; gx <= 256 + stepX; gx += stepX) {
      const grad = pdCtx.createRadialGradient(gx + 32, gy + 32, 3, gx + 32, gy + 32, 38);
      grad.addColorStop(0, 'rgba(225, 218, 198, 0.34)');
      grad.addColorStop(0.72, 'rgba(164, 155, 134, 0.14)');
      grad.addColorStop(1, 'rgba(54, 48, 38, 0.44)');
      pdCtx.fillStyle = grad;
      pdCtx.beginPath();
      pdCtx.moveTo(gx + 32, gy);
      pdCtx.lineTo(gx + 64, gy + 32);
      pdCtx.lineTo(gx + 32, gy + 64);
      pdCtx.lineTo(gx, gy + 32);
      pdCtx.closePath();
      pdCtx.fill();

      pdCtx.strokeStyle = 'rgba(48, 42, 34, 0.56)';
      pdCtx.lineWidth = 2;
      pdCtx.stroke();

      // Recessed upholstery button at diamond corners
      pdCtx.fillStyle = '#4a4337';
      pdCtx.beginPath();
      pdCtx.arc(gx, gy, 3.2, 0, Math.PI * 2);
      pdCtx.fill();
    }
  }
  for (let i = 0; i < 1800; i++) {
    const v = 54 + Math.floor(Math.random() * 48);
    pdCtx.fillStyle = `rgba(${v + 8},${v},${v - 8},0.20)`;
    pdCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2);
  }
  // Dark grime & faint fingernail scratch streaks near middle-lower height
  pdCtx.strokeStyle = 'rgba(38, 28, 22, 0.42)';
  pdCtx.lineWidth = 1.4;
  for (let s = 0; s < 14; s++) {
    const sx = 24 + Math.random() * 208;
    const sy = 124 + Math.random() * 96;
    pdCtx.beginPath();
    pdCtx.moveTo(sx, sy);
    pdCtx.lineTo(sx + (Math.random() - 0.5) * 14, sy + 10 + Math.random() * 18);
    pdCtx.stroke();
  }
  const paddedCellWall = finalizeTexture(padC, 1, 1, maxAnisotropy);

  // Faded 1960s-70s scuffed institutional olive-beige elevator laminate
  const [lamC, lamCtx] = makeCanvas(256, 256);
  lamCtx.fillStyle = '#6c6855';
  lamCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const tone = 92 + Math.floor(Math.sin(x * 0.25) * 6 + Math.random() * 14);
    lamCtx.fillStyle = `rgba(${tone + 6}, ${tone + 2}, ${tone - 14}, 0.28)`;
    lamCtx.fillRect(x, 0, 2, 256);
  }
  // Vertical panel seam & yellowed grime gradients at top/bottom/hand-height
  for (const sx of [64, 192]) {
    lamCtx.fillStyle = 'rgba(28, 24, 18, 0.55)';
    lamCtx.fillRect(sx - 1, 0, 2, 256);
    lamCtx.fillStyle = 'rgba(46, 38, 24, 0.22)';
    lamCtx.fillRect(sx + 1, 0, 4, 256);
  }
  const handGrime = lamCtx.createLinearGradient(0, 96, 0, 175);
  handGrime.addColorStop(0, 'rgba(34, 28, 18, 0)');
  handGrime.addColorStop(0.5, 'rgba(34, 28, 18, 0.26)');
  handGrime.addColorStop(1, 'rgba(34, 28, 18, 0)');
  lamCtx.fillStyle = handGrime;
  lamCtx.fillRect(0, 96, 256, 79);
  for (let i = 0; i < 45; i++) {
    lamCtx.strokeStyle = i % 3 === 0 ? 'rgba(175, 168, 145, 0.28)' : 'rgba(24, 22, 18, 0.42)';
    lamCtx.lineWidth = 1;
    const sx = Math.random() * 256;
    const sy = 50 + Math.random() * 190;
    lamCtx.beginPath();
    lamCtx.moveTo(sx, sy);
    lamCtx.lineTo(sx + (Math.random() - 0.5) * 32, sy + (Math.random() - 0.5) * 18);
    lamCtx.stroke();
  }
  const agedLiftLaminate = finalizeTexture(lamC, 1, 1, maxAnisotropy);

  // Worn 1960s dark ribbed rubber elevator cab floor
  const [ribC, ribCtx] = makeCanvas(256, 256);
  ribCtx.fillStyle = '#24221f';
  ribCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ribCtx.fillStyle = 'rgba(12, 11, 10, 0.72)';
    ribCtx.fillRect(0, y, 256, 3);
    ribCtx.fillStyle = 'rgba(72, 66, 58, 0.35)';
    ribCtx.fillRect(0, y + 3, 256, 2);
  }
  for (let i = 0; i < 1600; i++) {
    const v = 28 + Math.floor(Math.random() * 38);
    ribCtx.fillStyle = `rgba(${v + 8}, ${v + 4}, ${v}, 0.26)`;
    ribCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 1 + Math.random() * 3);
  }
  const wear = ribCtx.createRadialGradient(128, 128, 16, 128, 128, 115);
  wear.addColorStop(0, 'rgba(92, 82, 68, 0.28)');
  wear.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
  ribCtx.fillStyle = wear;
  ribCtx.fillRect(0, 0, 256, 256);
  const ribbedLiftFloor = finalizeTexture(ribC, 2, 2, maxAnisotropy);

  // 22. Warm Ivory Plaster with Cream Wood Wainscoting (Inpatient Care & Private Nursing Wings, 512x512, 1:1 to 3.6m height)
  const [invC, invCtx] = makeCanvas(512, 512);
  const [invBC, invBCtx] = makeCanvas(512, 512);
  // Upper warm ivory Venetian plaster (y: 0..336)
  const invUpperGrad = invCtx.createLinearGradient(0, 0, 0, 336);
  invUpperGrad.addColorStop(0, '#c8c0af');
  invUpperGrad.addColorStop(0.14, '#dad2c1');
  invUpperGrad.addColorStop(0.78, '#d4cbb8');
  invUpperGrad.addColorStop(1, '#c5bba7');
  invCtx.fillStyle = invUpperGrad;
  invCtx.fillRect(0, 0, 512, 336);
  invBCtx.fillStyle = '#8e8e8e';
  invBCtx.fillRect(0, 0, 512, 512);
  // Fine plaster trowel mottling & warm mineral stipple
  for (let i = 0; i < 6500; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 334;
    const d = Math.floor((Math.random() - 0.5) * 18);
    invCtx.fillStyle = `rgba(${210 + d}, ${201 + d}, ${183 + d}, 0.24)`;
    invCtx.fillRect(px, py, 2 + Math.random() * 6, 2 + Math.random() * 4);
    const bv = 132 + Math.floor(Math.random() * 26);
    invBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    invBCtx.fillRect(px, py, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  // Subtle aged warmth & gentle damp shading (refined, upscale 1984 hospital patina)
  for (let s = 0; s < 14; s++) {
    const sx = Math.random() * 512;
    const sw = 18 + Math.random() * 44;
    const sg = invCtx.createLinearGradient(sx, 0, sx, 334);
    sg.addColorStop(0, 'rgba(92, 80, 62, 0.14)');
    sg.addColorStop(0.35, 'rgba(130, 118, 96, 0.04)');
    sg.addColorStop(1, 'rgba(84, 72, 56, 0.12)');
    invCtx.fillStyle = sg;
    invCtx.fillRect(sx - sw * 0.5, 0, sw, 334);
  }
  // Delicate muted brass-gold picture-rail pinstripe just below crown
  invCtx.fillStyle = 'rgba(138, 120, 86, 0.55)';
  invCtx.fillRect(0, 29, 512, 2);
  invCtx.fillStyle = 'rgba(240, 232, 212, 0.35)';
  invCtx.fillRect(0, 31, 512, 1);

  // Cream painted wood crown molding (y: 0..22)
  const crownG = invCtx.createLinearGradient(0, 0, 0, 22);
  crownG.addColorStop(0, '#c6bda9');
  crownG.addColorStop(0.35, '#e5ddcb');
  crownG.addColorStop(0.72, '#cfc5b2');
  crownG.addColorStop(1, '#a99e8a');
  invCtx.fillStyle = crownG;
  invCtx.fillRect(0, 0, 512, 22);
  invCtx.fillStyle = 'rgba(54, 46, 36, 0.36)';
  invCtx.fillRect(0, 22, 512, 4);
  invBCtx.fillStyle = '#dcdcdc';
  invBCtx.fillRect(0, 0, 512, 20);
  invBCtx.fillStyle = '#525252';
  invBCtx.fillRect(0, 20, 512, 5);

  // Lower cream wood wainscoting field (y: 336..490)
  const wainG = invCtx.createLinearGradient(0, 336, 0, 490);
  wainG.addColorStop(0, '#cfc6b3');
  wainG.addColorStop(0.18, '#d9d0be');
  wainG.addColorStop(0.82, '#c8beaa');
  wainG.addColorStop(1, '#b6ab96');
  invCtx.fillStyle = wainG;
  invCtx.fillRect(0, 336, 512, 154);
  // Subtle vertical painted-wood brush grain
  for (let x = 0; x < 512; x += 2) {
    const gShift = Math.floor(Math.sin(x * 0.45) * 4 + (Math.random() - 0.5) * 6);
    invCtx.fillStyle = `rgba(${188 + gShift}, ${178 + gShift}, ${158 + gShift}, 0.14)`;
    invCtx.fillRect(x, 352, 2, 138);
  }
  // Profiled cream wood chair rail (y: 332..354)
  const railG = invCtx.createLinearGradient(0, 332, 0, 354);
  railG.addColorStop(0, '#ede6d6');
  railG.addColorStop(0.25, '#dcd3c0');
  railG.addColorStop(0.55, '#c7bda8');
  railG.addColorStop(0.8, '#e3dac8');
  railG.addColorStop(1, '#9d927e');
  invCtx.fillStyle = railG;
  invCtx.fillRect(0, 332, 512, 22);
  invCtx.fillStyle = 'rgba(48, 40, 32, 0.34)';
  invCtx.fillRect(0, 354, 512, 5);
  invBCtx.fillStyle = '#e8e8e8';
  invBCtx.fillRect(0, 332, 512, 21);
  invBCtx.fillStyle = '#4c4c4c';
  invBCtx.fillRect(0, 353, 512, 5);

  // 4 recessed Shaker / raised picture-frame wainscot panels per 3.6m repeat
  for (let p = 0; p < 4; p++) {
    const px = 16 + p * 128;
    const py = 368;
    const pw = 96;
    const ph = 108;
    // Outer shadow groove
    invCtx.fillStyle = '#9c927f';
    invCtx.fillRect(px, py, pw, ph);
    // Inner light/dark bevels (top/left shadow, bottom/right highlight for recessed outer frame)
    invCtx.fillStyle = '#e7dfd0';
    invCtx.fillRect(px + 2, py + ph - 4, pw - 2, 4);
    invCtx.fillRect(px + pw - 4, py + 2, 4, ph - 2);
    invCtx.fillStyle = '#8b816f';
    invCtx.fillRect(px, py, pw, 3);
    invCtx.fillRect(px, py, 3, ph);
    // Recessed field
    invCtx.fillStyle = '#ccc2ae';
    invCtx.fillRect(px + 4, py + 4, pw - 8, ph - 8);
    // Inner raised center panel bevel
    invCtx.fillStyle = '#e2d9c8';
    invCtx.fillRect(px + 12, py + 12, pw - 24, 3);
    invCtx.fillRect(px + 12, py + 12, 3, ph - 24);
    invCtx.fillStyle = '#a39884';
    invCtx.fillRect(px + 12, py + ph - 15, pw - 24, 3);
    invCtx.fillRect(px + pw - 15, py + 12, 3, ph - 24);
    invCtx.fillStyle = '#d7cebb';
    invCtx.fillRect(px + 15, py + 15, pw - 30, ph - 30);

    // Matching bump relief
    invBCtx.fillStyle = '#585858';
    invBCtx.fillRect(px, py, pw, ph);
    invBCtx.fillStyle = '#7c7c7c';
    invBCtx.fillRect(px + 4, py + 4, pw - 8, ph - 8);
    invBCtx.fillStyle = '#c2c2c2';
    invBCtx.fillRect(px + 12, py + 12, pw - 24, ph - 24);
    invBCtx.fillStyle = '#a6a6a6';
    invBCtx.fillRect(px + 16, py + 16, pw - 32, ph - 32);
  }
  // Subtle wheelchair/cart scuff marks near lower wainscoting
  for (let sc = 0; sc < 16; sc++) {
    invCtx.fillStyle = 'rgba(72, 62, 50, 0.11)';
    invCtx.fillRect(Math.random() * 490, 448 + Math.random() * 38, 8 + Math.random() * 24, 2);
  }
  // Baseboard plinth & dark shoe molding (y: 488..512)
  const baseG = invCtx.createLinearGradient(0, 488, 0, 512);
  baseG.addColorStop(0, '#c8beaa');
  baseG.addColorStop(0.22, '#9e937f');
  baseG.addColorStop(0.75, '#7e7362');
  baseG.addColorStop(1, '#4c443a');
  invCtx.fillStyle = baseG;
  invCtx.fillRect(0, 488, 512, 24);
  invCtx.fillStyle = 'rgba(42, 36, 28, 0.35)';
  invCtx.fillRect(0, 486, 512, 2);
  invBCtx.fillStyle = '#d4d4d4';
  invBCtx.fillRect(0, 488, 512, 24);
  invBCtx.fillStyle = '#4e4e4e';
  invBCtx.fillRect(0, 486, 512, 2);

  const inpatientIvoryWall = finalizeTexture(invC, 1, 1, maxAnisotropy, THREE.SRGBColorSpace);
  const inpatientIvoryBump = finalizeTexture(invBC, 1, 1, maxAnisotropy, THREE.NoColorSpace);

  // 23. Cold Steel-Gray Glazed Laboratory Subway Tile (Standalone Forensic Wing, 512x512, 1:1 to 3.6m height)
  const [ftC, ftCtx] = makeCanvas(512, 512);
  const [ftBC, ftBCtx] = makeCanvas(512, 512);
  const [ftRC, ftRCtx] = makeCanvas(512, 512);
  // Dark recessed charcoal epoxy grout base
  ftCtx.fillStyle = '#262d34';
  ftCtx.fillRect(0, 0, 512, 512);
  ftBCtx.fillStyle = '#2e2e2e';
  ftBCtx.fillRect(0, 0, 512, 512);
  ftRCtx.fillStyle = '#e0e0e0'; // matte rough grout (~0.88)
  ftRCtx.fillRect(0, 0, 512, 512);

  const fTileW = 64;
  const fTileH = 24;
  const grout = 2;
  const fRows = 20; // 20 * 24 = 480px (leaving 480..512 for sanitary cove baseboard)
  for (let row = 0; row < fRows; row++) {
    const ry = row * fTileH;
    const offset = row % 2 === 1 ? fTileW / 2 : 0;
    const isDatumBand = row === 13; // ~1.25m clinical steel-slate accent course
    for (let col = -1; col <= 8; col++) {
      const rx = col * fTileW + offset;
      const seed = Math.sin(row * 31.7 + col * 17.3) * 43758.5453;
      const rand = seed - Math.floor(seed);
      const jitter = Math.floor((rand - 0.5) * 14);
      const baseR = isDatumBand ? 66 + jitter : 106 + jitter;
      const baseG = isDatumBand ? 76 + jitter : 119 + jitter;
      const baseB = isDatumBand ? 86 + jitter : 130 + jitter;
      const tx = rx + grout * 0.5;
      const ty = ry + grout * 0.5;
      const tw = fTileW - grout;
      const th = fTileH - grout;
      // Subtle vertical glaze gradient per subway tile
      const tg = ftCtx.createLinearGradient(tx, ty, tx, ty + th);
      tg.addColorStop(0, `rgb(${baseR + 12}, ${baseG + 14}, ${baseB + 16})`);
      tg.addColorStop(0.18, `rgb(${baseR + 4}, ${baseG + 5}, ${baseB + 6})`);
      tg.addColorStop(0.84, `rgb(${baseR - 4}, ${baseG - 4}, ${baseB - 3})`);
      tg.addColorStop(1, `rgb(${baseR - 16}, ${baseG - 17}, ${baseB - 18})`);
      ftCtx.fillStyle = tg;
      ftCtx.fillRect(tx, ty, tw, th);
      // Chamfered glazed highlight top/left & dark bevel bottom/right
      ftCtx.fillStyle = 'rgba(218, 232, 242, 0.24)';
      ftCtx.fillRect(tx, ty, tw, 1.5);
      ftCtx.fillRect(tx, ty, 1.5, th);
      ftCtx.fillStyle = 'rgba(18, 24, 30, 0.34)';
      ftCtx.fillRect(tx, ty + th - 1.5, tw, 1.5);
      ftCtx.fillRect(tx + tw - 1.5, ty, 1.5, th);

      // Subtle ceramic bump cushion (bright center, tapered chamfer edges)
      ftBCtx.fillStyle = '#9a9a9a';
      ftBCtx.fillRect(tx, ty, tw, th);
      ftBCtx.fillStyle = '#dcdcdc';
      ftBCtx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
      // Slight wavy kiln roughness per tile (0.24..0.38 glazed specular feel)
      const rv = isDatumBand ? 72 + Math.floor(rand * 22) : 64 + Math.floor(rand * 30);
      ftRCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      ftRCtx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);
    }
  }
  // Subtle upper stainless cap line & realistic cold-room condensation/patina streaks
  ftCtx.fillStyle = '#3c464f';
  ftCtx.fillRect(0, 0, 512, 8);
  ftCtx.fillStyle = 'rgba(210, 224, 234, 0.28)';
  ftCtx.fillRect(0, 8, 512, 2);
  for (let d = 0; d < 18; d++) {
    const dx = Math.random() * 512;
    const dw = 10 + Math.random() * 28;
    const dg = ftCtx.createLinearGradient(dx, 0, dx, 480);
    dg.addColorStop(0, 'rgba(28, 36, 42, 0.24)');
    dg.addColorStop(0.45, 'rgba(42, 52, 58, 0.06)');
    dg.addColorStop(1, 'rgba(26, 32, 34, 0.30)');
    ftCtx.fillStyle = dg;
    ftCtx.fillRect(dx - dw * 0.5, 0, dw, 480);
    // Slightly duller/matte mineral residue inside drip streaks
    ftRCtx.fillStyle = 'rgba(150, 150, 150, 0.22)';
    ftRCtx.fillRect(dx - dw * 0.35, 0, dw * 0.7, 480);
  }
  // Fine micro-speckle dust along lower splash zone
  for (let sp = 0; sp < 1400; sp++) {
    const sx = Math.random() * 512;
    const sy = 360 + Math.random() * 120;
    ftCtx.fillStyle = 'rgba(34, 38, 40, 0.16)';
    ftCtx.fillRect(sx, sy, 2, 2);
  }
  // Sanitary coved dark-slate baseboard (y: 480..512)
  const coveG = ftCtx.createLinearGradient(0, 480, 0, 512);
  coveG.addColorStop(0, '#5a6670');
  coveG.addColorStop(0.14, '#3d4750');
  coveG.addColorStop(0.68, '#2d353c');
  coveG.addColorStop(0.88, '#46515a');
  coveG.addColorStop(1, '#1f252a');
  ftCtx.fillStyle = coveG;
  ftCtx.fillRect(0, 480, 512, 32);
  ftCtx.fillStyle = '#1b2025';
  ftCtx.fillRect(0, 478, 512, 2);
  ftBCtx.fillStyle = '#e0e0e0';
  ftBCtx.fillRect(0, 480, 512, 32);
  ftBCtx.fillStyle = '#363636';
  ftBCtx.fillRect(0, 478, 512, 2);
  ftRCtx.fillStyle = '#6e6e6e';
  ftRCtx.fillRect(0, 480, 512, 32);

  const forensicLabTile = finalizeTexture(ftC, 1, 1, maxAnisotropy, THREE.SRGBColorSpace);
  const forensicLabTileBump = finalizeTexture(ftBC, 1, 1, maxAnisotropy, THREE.NoColorSpace);
  const forensicLabTileRoughness = finalizeTexture(ftRC, 1, 1, maxAnisotropy, THREE.NoColorSpace);

  return {
    plasterWall,
    sageWainscotWall,
    linoleumFloor,
    terrazzoFloor,
    hydroTile,
    rustedMetal,
    concreteFloor,
    darkWood,
    mahoganyWood,
    curtainFabric,
    gravelGround,
    treeBark,
    pineNeedles,
    paperSheet,
    staticScreen,
    ashlarStone,
    slateRoof,
    agedBrick,
    ceilingAcousticTile,
    ceilingConcreteSlab,
    ceilingWoodPlank,
    ceilingLobbyCoffered,
    ceilingIvoryPlaster,
    ceilingSanitaryTile,
    ceilingForensicSteel,
    ceilingTealPlaster,
    ceilingWardPlaster,
    prisonCinderblockWall,
    prisonJointedConcreteFloor,
    sageWallBump,
    terrazzoBump,
    terrazzoRoughness,
    tileRoughness,
    linoleumRoughness,
    concreteRoughness,
    floorLightPool,
    floorLightPoolLinear,
    floorLightPoolBulkhead,
    stoneMasonryBump,
    brickMasonryBump,
    concreteBump,
    tealPeelWall,
    paddedCellWall,
    agedLiftLaminate,
    ribbedLiftFloor,
    inpatientIvoryWall,
    inpatientIvoryBump,
    forensicLabTile,
    forensicLabTileBump,
    forensicLabTileRoughness,
    dispose: () => {
      plasterWall.dispose();
      sageWainscotWall.dispose();
      linoleumFloor.dispose();
      terrazzoFloor.dispose();
      hydroTile.dispose();
      rustedMetal.dispose();
      concreteFloor.dispose();
      darkWood.dispose();
      mahoganyWood.dispose();
      curtainFabric.dispose();
      gravelGround.dispose();
      treeBark.dispose();
      pineNeedles.dispose();
      paperSheet.dispose();
      staticScreen.dispose();
      ashlarStone.dispose();
      slateRoof.dispose();
      agedBrick.dispose();
      ceilingAcousticTile.dispose();
      ceilingConcreteSlab.dispose();
      ceilingWoodPlank.dispose();
      ceilingLobbyCoffered.dispose();
      ceilingIvoryPlaster.dispose();
      ceilingSanitaryTile.dispose();
      ceilingForensicSteel.dispose();
      ceilingTealPlaster.dispose();
      ceilingWardPlaster.dispose();
      prisonCinderblockWall.dispose();
      prisonJointedConcreteFloor.dispose();
      sageWallBump.dispose();
      terrazzoBump.dispose();
      terrazzoRoughness.dispose();
      tileRoughness.dispose();
      linoleumRoughness.dispose();
      concreteRoughness.dispose();
      floorLightPool.dispose();
      floorLightPoolLinear.dispose();
      floorLightPoolBulkhead.dispose();
      stoneMasonryBump.dispose();
      brickMasonryBump.dispose();
      concreteBump.dispose();
      tealPeelWall.dispose();
      paddedCellWall.dispose();
      agedLiftLaminate.dispose();
      ribbedLiftFloor.dispose();
      inpatientIvoryWall.dispose();
      inpatientIvoryBump.dispose();
      forensicLabTile.dispose();
      forensicLabTileBump.dispose();
      forensicLabTileRoughness.dispose();
    },
  };
}

export function createRoomPlaqueTexture(title: string, code?: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(320, 92);
  ctx.fillStyle = '#181918';
  ctx.fillRect(0, 0, 320, 92);
  ctx.strokeStyle = '#9c927d';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 312, 84);
  ctx.fillStyle = '#9c927d';
  for (const [rx, ry] of [
    [14, 14],
    [306, 14],
    [14, 78],
    [306, 78],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (code) {
    ctx.font = 'bold 24px serif';
    ctx.fillStyle = '#ebe5d5';
    ctx.fillText(title, 160, 35, 276);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#bfb49a';
    ctx.fillText(code, 160, 64, 276);
  } else {
    ctx.font = 'bold 28px serif';
    ctx.fillStyle = '#ebe5d5';
    ctx.fillText(title, 160, 46, 276);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createWovenRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#212020';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle woven thread noise
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v = 26 + ((x * 7 + y * 13) % 16);
      ctx.fillStyle = `rgb(${v + 2},${v},${v - 1})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Ornate faded border bands
  ctx.strokeStyle = '#47433d';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.strokeStyle = '#5c554b';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 200);
  ctx.strokeStyle = '#383430';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 184, 184);
  // Central medallion motif
  ctx.strokeStyle = '#4e4840';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 66);
  ctx.lineTo(176, 128);
  ctx.lineTo(128, 190);
  ctx.lineTo(80, 128);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createChalkboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#1b221e';
  ctx.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 650; i++) {
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 2},0.16)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 160, 8, 2);
  }
  ctx.fillStyle = 'rgba(225,228,220,0.82)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('WRETCHWOOD PATHOLOGY', 16, 28);
  ctx.strokeStyle = 'rgba(225,228,220,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 36);
  ctx.lineTo(240, 36);
  ctx.stroke();
  ctx.font = '12px monospace';
  ctx.fillText('AUTOPSY WING · ROOM Z', 16, 58);
  ctx.fillText('MORTUARY 01 · COLD STOR', 16, 80);
  ctx.fillText('BREAKER: I UP II DN III UP', 16, 104);
  ctx.fillText('AUTOPSY CODE: 4812', 16, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createAnatomicalChartTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#d4ceb8';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#38342d';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#22201c';
  ctx.font = 'bold 11px serif';
  ctx.fillText('WRETCHWOOD ANATOMY ATLAS', 18, 26);
  // Cranial profile + thoracic ribcage diagram
  ctx.strokeStyle = '#262420';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(66, 76, 22, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(66, 104);
  ctx.lineTo(66, 142);
  ctx.stroke();
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.ellipse(142, 68 + r * 12, 26 - r * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d3830';
  ctx.font = '10px monospace';
  ctx.fillText('CRANIAL', 176, 68);
  ctx.fillText('THORACIC', 176, 88);
  ctx.fillText('VERTEBRAE', 176, 114);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createXrayLightboxTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#0c1014';
  ctx.fillRect(0, 0, 256, 160);
  // Two radiograph film sheets side by side
  for (const ox of [12, 134]) {
    ctx.fillStyle = '#18222a';
    ctx.fillRect(ox, 12, 110, 136);
    ctx.strokeStyle = '#5f7482';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, 12, 110, 136);
  }
  // Left X-ray: Normal cranial profile
  ctx.strokeStyle = 'rgba(208,228,240,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(67, 68, 22, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0a0e12';
  ctx.beginPath();
  ctx.arc(58, 64, 5, 0, Math.PI * 2);
  ctx.arc(76, 64, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(208,228,240,0.75)';
  ctx.strokeRect(58, 86, 18, 12);
  // Right X-ray: Thoracic spine & ribs
  ctx.beginPath();
  ctx.moveTo(189, 26);
  ctx.lineTo(189, 136);
  ctx.stroke();
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.ellipse(189, 44 + r * 14, 28 - r * 2, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createClockBacklitTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, '#9eb2c6');
  grad.addColorStop(0.75, '#4b5a69');
  grad.addColorStop(1, '#12161b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#14171a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();
  // Cross mullions + halted 04:08 shadow hands seen from inside attic
  ctx.lineWidth = 4;
  for (let t = 0; t < 12; t++) {
    const a = (t / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90);
    ctx.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - Math.sin(2.15) * 60, 128 - Math.cos(2.15) * 60);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - Math.sin(0.84) * 86, 128 - Math.cos(0.84) * 86);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createSignPlateTexture(
  text: string,
  options?: { bg?: string; fg?: string; border?: string; fontPx?: number }
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 112);
  ctx.fillStyle = options?.bg ?? '#5a301e';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = options?.border ?? '#c7ab7c';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 502, 102);
  ctx.fillStyle = options?.fg ?? '#f5efe2';
  ctx.font = `bold ${options?.fontPx ?? 34}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 56);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createVintagePosterTexture(variant: 0 | 1 | 2, catalogNum?: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(192, 256);
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, 192, 256);
  ctx.strokeStyle = '#383028';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 180, 244);

  const skyPalette = ['#739aa8', '#d28958', '#5b817c'];
  const hillPalette = ['#395449', '#6e4e39', '#314559'];
  ctx.fillStyle = skyPalette[variant];
  ctx.fillRect(16, 18, 160, 185);

  ctx.fillStyle = '#e8c98e';
  ctx.beginPath();
  ctx.arc(96, 82, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hillPalette[variant];
  ctx.beginPath();
  ctx.moveTo(16, 203);
  ctx.lineTo(16, 134);
  ctx.lineTo(74, 98);
  ctx.lineTo(128, 146);
  ctx.lineTo(176, 114);
  ctx.lineTo(176, 203);
  ctx.closePath();
  ctx.fill();

  if (catalogNum !== undefined) {
    const numLabel = String(catalogNum).padStart(2, '0');
    ctx.fillStyle = 'rgba(231, 223, 208, 0.88)';
    ctx.fillRect(132, 174, 40, 24);
    ctx.strokeStyle = '#383028';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(132, 174, 40, 24);
    ctx.fillStyle = '#25211c';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(numLabel, 152, 192);
  }

  ctx.fillStyle = '#25211c';
  ctx.font = 'bold 13px serif';
  ctx.textAlign = catalogNum !== undefined ? 'left' : 'center';
  const captions = ['WRETCHWOOD GROUNDS', 'NORTHERN PINES', 'COASTAL SANCTUARY'];
  ctx.fillText(captions[variant], catalogNum !== undefined ? 18 : 96, 228);

  if (catalogNum !== undefined) {
    ctx.fillStyle = '#5a4332';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`#${String(catalogNum).padStart(2, '0')}`, 174, 228);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const customPaintingImageCache = new Map<number, Promise<HTMLImageElement | null>>();

function fetchCustomPaintingImage(catalogNum: number): Promise<HTMLImageElement | null> {
  const existing = customPaintingImageCache.get(catalogNum);
  if (existing) return existing;

  const numStr = String(catalogNum).padStart(2, '0');
  const candidates = [
    `/assets/paintings/painting${numStr}.jpeg`,
    `/assets/paintings/painting${numStr}.jpg`,
  ];

  const loadPromise = (async (): Promise<HTMLImageElement | null> => {
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (!ctype.includes('image/jpeg') && !ctype.includes('image/jpg')) {
          continue;
        }
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error(`Failed to decode ${url}`));
            el.src = objUrl;
          });
          return img;
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      } catch {
        // Silently fall back to next candidate or built-in procedural painting
      }
    }
    return null;
  })();

  customPaintingImageCache.set(catalogNum, loadPromise);
  return loadPromise;
}

export async function loadCustomPaintingTexture(catalogNum: number): Promise<THREE.CanvasTexture | null> {
  const img = await fetchCustomPaintingImage(catalogNum);
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }

  const targetW = 512;
  const targetH = 682;
  const [canvas, ctx] = makeCanvas(targetW, targetH);

  // Center-crop source JPEG to fill the 3:4 portrait canvas without distortion
  const targetAspect = targetW / targetH;
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const srcAspect = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (srcAspect > targetAspect) {
    sw = srcH * targetAspect;
    sx = (srcW - sw) / 2;
  } else if (srcAspect < targetAspect) {
    sh = srcW / targetAspect;
    sy = (srcH - sh) / 2;
  }

  ctx.fillStyle = '#1b1814';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  // Subtle weathered frame recess shadow around the artwork perimeter
  ctx.strokeStyle = 'rgba(26, 22, 18, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, targetW - 10, targetH - 10);

  // Preserve subtle catalog number badge in bottom-right corner
  const numLabel = String(catalogNum).padStart(2, '0');
  ctx.fillStyle = 'rgba(231, 223, 208, 0.88)';
  ctx.fillRect(targetW - 88, targetH - 60, 68, 40);
  ctx.strokeStyle = '#383028';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(targetW - 88, targetH - 60, 68, 40);
  ctx.fillStyle = '#25211c';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numLabel, targetW - 54, targetH - 39);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBloodStainTexture(variant: 'rust' | 'blood' = 'blood'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const primary = variant === 'blood' ? [68, 12, 12] : [36, 28, 20];
  const edge = variant === 'blood' ? [38, 8, 8] : [20, 16, 12];

  for (let b = 0; b < 6; b++) {
    const cx = 80 + Math.random() * 96;
    const cy = 80 + Math.random() * 96;
    const r = 24 + Math.random() * 52;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
    grad.addColorStop(0, `rgba(${primary[0]},${primary[1]},${primary[2]},0.84)`);
    grad.addColorStop(0.65, `rgba(${edge[0]},${edge[1]},${edge[2]},0.52)`);
    grad.addColorStop(1, `rgba(${edge[0]},${edge[1]},${edge[2]},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let d = 0; d < 28; d++) {
    const dx = 36 + Math.random() * 184;
    const dy = 36 + Math.random() * 184;
    const dr = 2 + Math.random() * 7;
    ctx.fillStyle = `rgba(${primary[0]},${primary[1]},${primary[2]},${0.35 + Math.random() * 0.45})`;
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createCorkboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#6c4b32';
  ctx.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 2400; i++) {
    const v = 54 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v + 24},${v + 6},${v - 10},0.4)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 160, 2, 2);
  }
  // Pinned crooked memos, emergency blackout notices & floor tags
  const papers: Array<[number, number, number, number, number, string]> = [
    [18, 16, 62, 76, -0.06, '#d9d1ba'],
    [92, 22, 54, 62, 0.08, '#cfc5aa'],
    [164, 14, 72, 54, -0.04, '#dcd3bc'],
    [152, 82, 82, 58, 0.05, '#c7b893'],
    [32, 98, 76, 46, 0.03, '#b85c4a'],
  ];
  for (const [px, py, pw, ph, rot, col] of papers) {
    ctx.save();
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(-pw / 2 + 2, -ph / 2 + 2, pw, ph);
    ctx.fillStyle = col;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = '#2b2824';
    for (let ly = -ph / 2 + 10; ly < ph / 2 - 8; ly += 8) {
      ctx.fillRect(-pw / 2 + 6, ly, pw - 14 - Math.random() * 12, 2.5);
    }
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, -ph / 2 + 5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createWarningSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#a37b29';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = `rgba(38,28,12,${Math.random() * 0.35})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 3, 2);
  }
  ctx.fillStyle = '#181614';
  ctx.fillRect(8, 8, 240, 36);
  ctx.strokeStyle = '#181614';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#e6c25b';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 26);
  ctx.fillStyle = '#181614';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(subtitle, 128, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createVintageElevatorDialTexture(
  activeFloor: 'B' | '1' | '2' = '1'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 144);
  ctx.fillStyle = '#1b1815';
  ctx.fillRect(0, 0, 256, 144);

  // Oxidized pitted cast-iron & tarnished bronze housing
  ctx.strokeStyle = '#5c4d35';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 126, 108, Math.PI, 0, false);
  ctx.lineTo(20, 126);
  ctx.stroke();

  // Yellowed nicotine-stained aged milk-glass face
  const grad = ctx.createRadialGradient(128, 122, 14, 128, 122, 102);
  grad.addColorStop(0, '#5a4c2d');
  grad.addColorStop(0.68, '#382f1c');
  grad.addColorStop(1, '#1a160f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 124, 102, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();

  // Floor markings B · 1 · 2 · 3 along the upper arc
  const labels = ['B', '1', '2', '3'];
  const angles = [-Math.PI * 0.8, -Math.PI * 0.6, -Math.PI * 0.4, -Math.PI * 0.2];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((lbl, i) => {
    const a = angles[i];
    const lx = 128 + Math.cos(a) * 74;
    const ly = 124 + Math.sin(a) * 74;
    if (lbl === activeFloor) {
      ctx.fillStyle = 'rgba(208, 152, 68, 0.26)';
      ctx.beginPath();
      ctx.arc(lx, ly, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8b56c';
    } else {
      ctx.fillStyle = '#8b7b58';
    }
    ctx.font = 'bold 20px serif';
    ctx.fillText(lbl, lx, ly);
  });

  // Mechanical oxidized pointer needle on active floor
  const needleAngle = angles[activeFloor === 'B' ? 0 : activeFloor === '2' ? 2 : 1];
  ctx.strokeStyle = '#9c834c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 122);
  ctx.lineTo(128 + Math.cos(needleAngle) * 54, 122 + Math.sin(needleAngle) * 54);
  ctx.stroke();
  ctx.fillStyle = '#5c4d35';
  ctx.beginPath();
  ctx.arc(128, 122, 10, 0, Math.PI * 2);
  ctx.fill();

  // Hairline glass crack & soot spots
  ctx.strokeStyle = 'rgba(18, 16, 12, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(76, 44);
  ctx.lineTo(94, 72);
  ctx.lineTo(89, 98);
  ctx.stroke();
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = 'rgba(24, 20, 14, 0.35)';
    ctx.fillRect(28 + Math.random() * 200, 26 + Math.random() * 98, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createAgedElevatorCapacityPlaqueTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#2d3130';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#6c685e';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#b4ae98';
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('WRETCHWOOD STATE', 128, 36);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#99927f';
  ctx.fillText('PATIENT SERVICE LIFT NO. 2', 128, 60);
  ctx.fillText('MAX LOAD 2000 LBS · 12 PERS', 128, 88);
  ctx.fillStyle = '#a37b45';
  ctx.fillText('STATE INSP. EXPIRED 1983', 128, 122);
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = 'rgba(30, 22, 14, 0.38)';
    ctx.fillRect(Math.random() * 256, Math.random() * 160, 3, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createCrtMonitorTexture(
  camLabel: string,
  subText: string,
  variant: 'hall' | 'solitary' | 'static' = 'hall'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  const isAlert = variant === 'solitary';
  ctx.fillStyle = isAlert ? '#140807' : '#06120b';
  ctx.fillRect(0, 0, 256, 192);

  const glow = ctx.createRadialGradient(128, 96, 16, 128, 96, 130);
  glow.addColorStop(0, isAlert ? 'rgba(220, 48, 38, 0.34)' : 'rgba(56, 195, 118, 0.28)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0.82)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 192);

  ctx.strokeStyle = isAlert ? 'rgba(248, 113, 113, 0.42)' : 'rgba(110, 231, 183, 0.36)';
  ctx.lineWidth = 2;
  if (variant === 'hall') {
    ctx.strokeRect(64, 48, 128, 92);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(64, 48);
    ctx.moveTo(256, 12);
    ctx.lineTo(192, 48);
    ctx.moveTo(0, 180);
    ctx.lineTo(64, 140);
    ctx.moveTo(256, 180);
    ctx.lineTo(192, 140);
    ctx.stroke();
    for (let bx = 80; bx <= 176; bx += 24) {
      ctx.beginPath();
      ctx.moveTo(bx, 48);
      ctx.lineTo(bx, 140);
      ctx.stroke();
    }
  } else if (variant === 'solitary') {
    ctx.strokeRect(48, 36, 160, 118);
    ctx.strokeRect(96, 86, 64, 54);
    for (let bx = 64; bx <= 192; bx += 32) {
      ctx.beginPath();
      ctx.moveTo(bx, 36);
      ctx.lineTo(bx, 154);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 160; i++) {
      const sx = (i * 73) % 256;
      const sy = (i * 41) % 192;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(167, 243, 208, 0.28)' : 'rgba(16, 185, 129, 0.14)';
      ctx.fillRect(sx, sy, 6 + (i % 14), 2);
    }
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  for (let y = 0; y < 192; y += 4) {
    ctx.fillRect(0, y, 256, 2);
  }

  ctx.fillStyle = isAlert ? '#fca5a5' : '#a7f3d0';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(camLabel, 14, 24);
  ctx.font = '13px monospace';
  ctx.fillText(subText, 14, 174);

  ctx.fillStyle = isAlert ? '#ef4444' : '#34d399';
  ctx.beginPath();
  ctx.arc(232, 20, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createHospitalDirectoryTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#1b1d1b';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#9c8656';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 308);
  ctx.fillStyle = '#d4c398';
  ctx.fillRect(16, 16, 224, 42);
  ctx.fillStyle = '#1b1d1b';
  ctx.font = 'bold 13px serif';
  ctx.textAlign = 'center';
  ctx.fillText('WRETCHWOOD STATE HOSPITAL', 128, 34);
  ctx.font = 'bold 11px monospace';
  ctx.fillText('FLOOR 1X DIRECTORY', 128, 50);

  const rows: Array<[string, string]> = [
    ['ADMISSIONS / RECEPTION', 'CTR'],
    ['OPD EXAMINATION', 'WEST'],
    ['WARD 01 MALE', 'S-W'],
    ['WARD 02 FEMALE', 'S-E'],
    ['NURSES’ RECORDS', 'EAST'],
    ['DOCTOR ROOMS 1-4', 'NORTH'],
    ['PATIENT WING 1-8', 'N-W'],
    ['DETENTION CELLS 1-8', 'N-W'],
    ['MEDICINE STORAGE 01', 'N-01'],
    ['AUTOPSY & MORTUARY', 'SPINE'],
    ['POWER & UTILITY PLANT', 'E-END'],
  ];

  ctx.textAlign = 'left';
  rows.forEach(([name, loc], idx) => {
    const y = 78 + idx * 20;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0)';
    ctx.fillRect(14, y - 12, 228, 17);
    ctx.fillStyle = '#ded8c8';
    ctx.font = '10px monospace';
    ctx.fillText(name, 20, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c5ad74';
    ctx.fillText(loc, 236, y);
    ctx.textAlign = 'left';
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createSnellenChartTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(192, 256);
  ctx.fillStyle = '#dad3bf';
  ctx.fillRect(0, 0, 192, 256);
  ctx.strokeStyle = '#32302b';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 176, 240);

  const lines: Array<[string, number, number]> = [
    ['E', 42, 54],
    ['F  P', 28, 92],
    ['T  O  Z', 22, 124],
    ['L  P  E  D', 17, 152],
    ['P  E  C  F  D', 13, 176],
    ['E  D  F  C  Z  P', 10, 198],
  ];
  ctx.fillStyle = '#1b1a17';
  ctx.textAlign = 'center';
  for (const [txt, sz, y] of lines) {
    ctx.font = `bold ${sz}px serif`;
    ctx.fillText(txt, 96, y);
  }
  ctx.fillStyle = '#15803d';
  ctx.fillRect(28, 130, 136, 3);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(28, 182, 136, 2);

  // Subtle aging stain
  const grad = ctx.createRadialGradient(160, 220, 4, 160, 220, 44);
  grad.addColorStop(0, 'rgba(92,74,48,0.28)');
  grad.addColorStop(1, 'rgba(92,74,48,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(100, 170, 84, 78);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createSwitchgearPanelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = '#383f44';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#1c2023';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 376);

  // Upper analog meter bay
  ctx.fillStyle = '#252a2e';
  ctx.fillRect(18, 18, 220, 118);
  for (const [mx, label, ang] of [
    [76, '480V AC', -0.45],
    [180, 'LOAD A', -0.78],
  ] as const) {
    ctx.fillStyle = '#dcd5c3';
    ctx.beginPath();
    ctx.arc(mx, 72, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#141618';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, 78);
    ctx.lineTo(mx + Math.sin(ang) * 26, 78 - Math.cos(ang) * 26);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#181818';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, mx, 100);
  }

  // Mimic busbar schematic & warning tag
  ctx.fillStyle = '#1b1f22';
  ctx.fillRect(22, 152, 212, 128);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 214);
  ctx.lineTo(210, 214);
  ctx.moveTo(128, 174);
  ctx.lineTo(128, 254);
  ctx.stroke();
  ctx.fillStyle = '#a37b29';
  ctx.fillRect(42, 298, 172, 32);
  ctx.fillStyle = '#141414';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BUS 1X · 480V', 128, 319);

  // Louver vents at base
  ctx.fillStyle = '#15181a';
  for (let y = 342; y <= 366; y += 6) {
    ctx.fillRect(36, y, 184, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createNoticeFlyerTexture(variant: 0 | 1 = 0): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(192, 240);
  ctx.fillStyle = variant === 0 ? '#dbd3bc' : '#c7a444';
  ctx.fillRect(0, 0, 192, 240);
  ctx.strokeStyle = '#24211c';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 180, 228);

  ctx.fillStyle = variant === 0 ? '#7f1d1d' : '#181614';
  ctx.fillRect(14, 16, 164, 34);
  ctx.fillStyle = variant === 0 ? '#f4efe6' : '#e6c25b';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(variant === 0 ? 'NOTICE — WARD 1X' : 'DANGER 480 VOLTS', 96, 38);

  ctx.fillStyle = '#1e1c18';
  ctx.font = 'bold 13px sans-serif';
  if (variant === 0) {
    ctx.fillText('VISITING HOURS', 96, 82);
    ctx.fillText('SUSPENDED UNTIL', 96, 102);
    ctx.fillText('FURTHER ORDER', 96, 122);
    ctx.font = '11px monospace';
    ctx.fillText('BY SUPT. THORNE 02/78', 96, 196);
  } else {
    ctx.fillText('AUTHORIZED', 96, 84);
    ctx.fillText('ENGINEERING STAFF', 96, 106);
    ctx.fillText('ONLY BEYOND DOOR', 96, 128);
    ctx.font = '11px monospace';
    ctx.fillText('WEAR INSULATED GEAR', 96, 196);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createDoctorDiplomaTexture(
  doctorName: string,
  specialty: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#e6dec8';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#3f3528';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.strokeStyle = '#8b7346';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, 228, 164);

  ctx.fillStyle = '#241e16';
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px serif';
  ctx.fillText('MEDICAL BOARD CERTIFICATION', 128, 38);
  ctx.font = '10px serif';
  ctx.fillText('WRETCHWOOD CLINICAL STAFF', 128, 54);

  ctx.strokeStyle = '#6f5c3e';
  ctx.beginPath();
  ctx.moveTo(42, 66);
  ctx.lineTo(214, 66);
  ctx.stroke();

  ctx.font = 'bold 16px serif';
  ctx.fillStyle = '#1b1712';
  ctx.fillText(doctorName, 128, 94);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#5a301e';
  ctx.fillText(specialty, 128, 116);

  ctx.font = '9px serif';
  ctx.fillStyle = '#474036';
  ctx.fillText('LICENSED PRACTITIONER · FLOOR 1X', 128, 138);

  ctx.fillStyle = '#8f6b29';
  ctx.beginPath();
  ctx.arc(204, 152, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c2419';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 156);
  ctx.lineTo(132, 156);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createEcgMonitorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#06120c';
  ctx.fillRect(0, 0, 256, 192);

  ctx.strokeStyle = 'rgba(46, 168, 98, 0.22)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= 256; gx += 16) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 192);
    ctx.stroke();
  }
  for (let gy = 0; gy <= 192; gy += 16) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(256, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = '#5ef29e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(10, 86);
  const pts: Array<[number, number]> = [
    [38, 86], [46, 78], [54, 86], [62, 92], [68, 36], [76, 114], [84, 86], [96, 76], [108, 86],
    [138, 86], [146, 80], [154, 86], [160, 90], [166, 42], [174, 110], [182, 86], [194, 78], [206, 86],
    [246, 86],
  ];
  for (const [px, py] of pts) {
    ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.fillStyle = '#8ef7ba';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LEAD II · CARDIOLOGY', 12, 24);
  ctx.font = 'bold 18px monospace';
  ctx.fillText('HR 042 BPM', 12, 152);
  ctx.font = '12px monospace';
  ctx.fillText('BP 094/58   SPO2 89%', 12, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createDiagnosticChartTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 176);
  ctx.fillStyle = '#dad4c0';
  ctx.fillRect(0, 0, 256, 176);
  ctx.strokeStyle = '#2d2b26';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 160);

  ctx.fillStyle = '#1f363d';
  ctx.fillRect(14, 14, 228, 26);
  ctx.fillStyle = '#f2ede0';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CLINICAL DIAGNOSTIC REFERENCE', 128, 31);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1f1d19';
  ctx.font = 'bold 10px monospace';
  const rows = [
    'VITALS  HR 60-100  BP 120/80',
    'TEMP    36.5-37.4C ORAL',
    'REFLEX  0 ABSENT · 2+ NORMAL',
    'CRANIAL NERVES I-XII SCREEN',
    'AUSCULTATION: MITRAL / AORTIC',
  ];
  rows.forEach((line, i) => {
    ctx.fillText(line, 20, 62 + i * 20);
    ctx.strokeStyle = 'rgba(40,36,30,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(18, 68 + i * 20);
    ctx.lineTo(238, 68 + i * 20);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createFloor2DirectoryTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#151c1d';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#8b6f3d';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 310);

  ctx.fillStyle = '#c5ad74';
  ctx.fillRect(14, 14, 228, 42);
  ctx.fillStyle = '#151918';
  ctx.font = 'bold 13px serif';
  ctx.textAlign = 'center';
  ctx.fillText('WRETCHWOOD STATE HOSPITAL', 128, 34);
  ctx.font = 'bold 11px monospace';
  ctx.fillText('FLOOR 2X — PSYCHIATRIC', 128, 50);

  const rows: Array<[string, string]> = [
    ['2F RECEPTION / LIFT', 'SOUTH'],
    ['RECORDS & BILLING', 'ADMIN'],
    ['TYPIST POOL', 'CTR'],
    ['SUPT. THORNE SUITE', 'EXEC'],
    ['ROOM 204 PRIVATE WARD', 'EAST'],
    ['EEG & OBSERVATION', 'E-END'],
    ['WARD 2A ACUTE BAY', 'WEST'],
    ['WARD 2B PADDED CELLS', 'W-NR'],
    ['HYDROTHERAPY ALCOVE', 'W-END'],
  ];

  ctx.textAlign = 'left';
  rows.forEach(([name, loc], idx) => {
    const y = 84 + idx * 24;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0)';
    ctx.fillRect(14, y - 14, 228, 19);
    ctx.fillStyle = '#d3dcd9';
    ctx.font = '10px monospace';
    ctx.fillText(name, 20, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d49a4c';
    ctx.fillText(loc, 236, y);
    ctx.textAlign = 'left';
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createRorschachChartTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(192, 240);
  ctx.fillStyle = '#d2cbb6';
  ctx.fillRect(0, 0, 192, 240);
  ctx.strokeStyle = '#2b2824';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 176, 224);

  // Symmetric psychiatric inkblot
  ctx.fillStyle = '#18181b';
  for (let i = 0; i < 28; i++) {
    const dx = 4 + ((i * 17) % 44);
    const cy = 54 + ((i * 29) % 118);
    const rx = 5 + ((i * 7) % 14);
    const ry = 6 + ((i * 11) % 18);
    ctx.beginPath();
    ctx.ellipse(96 - dx, cy, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.ellipse(96 + dx, cy, rx, ry, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6f1d1b';
  ctx.beginPath();
  ctx.ellipse(96, 118, 9, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#24211c';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PLATE IV · PROJECTIVE SCREEN', 96, 214);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createEegTraceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#120d05';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = 'rgba(224, 145, 50, 0.22)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= 256; gx += 16) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 192);
    ctx.stroke();
  }
  for (let gy = 0; gy <= 192; gy += 16) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(256, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = '#f5a642';
  ctx.lineWidth = 1.8;
  for (let ch = 0; ch < 4; ch++) {
    const baseY = 44 + ch * 32;
    ctx.beginPath();
    ctx.moveTo(10, baseY);
    for (let x = 14; x <= 246; x += 6) {
      const spike = x > 142 && x < 186 ? Math.sin(x * 0.9 + ch) * 14 : Math.sin(x * 0.45 + ch * 2) * 4;
      ctx.lineTo(x, baseY + spike);
    }
    ctx.stroke();
  }

  ctx.fillStyle = '#f7c873';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('EEG-8CH · WARD 2B // PT-204', 12, 22);
  ctx.font = '11px monospace';
  ctx.fillText('DELTA SPIKE DETECTED · 02:14', 12, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBloodHandSmudgeTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(192, 256);
  ctx.clearRect(0, 0, 192, 256);

  // Dried crimson palm smear dragged downward across padded vinyl
  const palmGrad = ctx.createRadialGradient(96, 86, 6, 96, 94, 52);
  palmGrad.addColorStop(0, 'rgba(92, 10, 10, 0.86)');
  palmGrad.addColorStop(0.55, 'rgba(66, 8, 8, 0.56)');
  palmGrad.addColorStop(1, 'rgba(42, 6, 6, 0)');
  ctx.fillStyle = palmGrad;
  ctx.beginPath();
  ctx.ellipse(96, 92, 34, 42, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Four dragged finger streaks + thumb smear
  const fingers = [
    { x: 64, y1: 52, y2: 204, w: 9 },
    { x: 84, y1: 36, y2: 224, w: 10 },
    { x: 106, y1: 38, y2: 218, w: 10 },
    { x: 126, y1: 54, y2: 192, w: 8 },
    { x: 46, y1: 96, y2: 162, w: 8 },
  ];
  for (const f of fingers) {
    const grad = ctx.createLinearGradient(f.x, f.y1, f.x + 5, f.y2);
    grad.addColorStop(0, 'rgba(104, 12, 12, 0.82)');
    grad.addColorStop(0.5, 'rgba(72, 9, 9, 0.45)');
    grad.addColorStop(1, 'rgba(45, 6, 6, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = f.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y1);
    ctx.quadraticCurveTo(f.x - 4, (f.y1 + f.y2) * 0.5, f.x + 3, f.y2);
    ctx.stroke();
  }

  // Fine dried splatter droplets
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(88, 10, 10, ${0.22 + (i % 4) * 0.14})`;
    const dx = 38 + ((i * 37) % 116);
    const dy = 26 + ((i * 53) % 196);
    ctx.beginPath();
    ctx.arc(dx, dy, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBrickedWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  // Rough uneven 1978 patch mortar backing
  ctx.fillStyle = '#47433c';
  ctx.fillRect(0, 0, 256, 256);

  const brickW = 42;
  const brickH = 20;
  for (let row = 0; row < 13; row++) {
    const y = row * brickH;
    const offset = row % 2 === 0 ? 0 : brickW * 0.5;
    for (let col = -1; col < 7; col++) {
      const x = col * brickW + offset;
      const shade = 52 + ((row * 19 + col * 31) & 23);
      const r = shade + 18;
      const g = shade - 6;
      const b = shade - 12;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 3, y + 3, brickW - 6, brickH - 5);

      // Sloppy smeared excess mortar along seams
      ctx.fillStyle = 'rgba(130, 124, 110, 0.28)';
      if ((row + col) % 3 === 0) {
        ctx.fillRect(x + 6, y + brickH - 4, brickW - 14, 4);
      }
    }
  }

  // Dark damp seepage streaks & cracked void along mid-left bricks
  const seep = ctx.createLinearGradient(0, 48, 0, 256);
  seep.addColorStop(0, 'rgba(16, 12, 10, 0)');
  seep.addColorStop(0.65, 'rgba(18, 12, 10, 0.42)');
  seep.addColorStop(1, 'rgba(12, 8, 7, 0.78)');
  ctx.fillStyle = seep;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#090707';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(108, 76);
  ctx.lineTo(122, 104);
  ctx.lineTo(114, 134);
  ctx.lineTo(128, 168);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}





