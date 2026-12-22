import * as THREE from 'three';

export interface WatchTextures {
  dialColor: THREE.CanvasTexture;
  dialLume: THREE.CanvasTexture;
  dialBump: THREE.CanvasTexture;
  bezelColor: THREE.CanvasTexture;
  bezelBump: THREE.CanvasTexture;
  casebackColor: THREE.CanvasTexture;
  casebackBump: THREE.CanvasTexture;
  genevaColor: THREE.CanvasTexture;
  genevaBump: THREE.CanvasTexture;
  genevaRoughness: THREE.CanvasTexture;
  barrelBridgeColor: THREE.CanvasTexture;
  chronoBridgeColor: THREE.CanvasTexture;
  perlageColor: THREE.CanvasTexture;
  perlageBump: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  sunburstBump: THREE.CanvasTexture;
  leatherColor: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy = 8,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates ultra-crisp 2048x2048 Omega Speedmaster Professional (3861) Step Dial textures:
 * - Matte grainy black dial with authentic 1/3-second track (21,600 vph)
 * - Luminous baton indices + twin 12h dots
 * - Three recessed concentric azurage subdials (9h running sec, 3h 30-min, 6h 12-hr)
 * - Exact OMEGA / Speedmaster / PROFESSIONAL / SWISS MADE typography
 * - Matching Super-LumiNova emissive map & snailed subdial bump map
 */
function createDialTextures(anisotropy: number): {
  dialColor: THREE.CanvasTexture;
  dialLume: THREE.CanvasTexture;
  dialBump: THREE.CanvasTexture;
} {
  const S = 2048;
  const C = S / 2;
  const R = S * 0.495; // maps to dial physical radius 16.20 mm

  const [colorCanvas, ctx] = makeCanvas(S, S);
  const [lumeCanvas, lctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);

  // Base matte black galvanic dial
  ctx.fillStyle = '#0d0e11';
  ctx.fillRect(0, 0, S, S);

  lctx.fillStyle = '#000000';
  lctx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Fine anti-glare matte grain across dial (fast 128x128 tiled pattern)
  const [grainTile, gtCtx] = makeCanvas(128, 128);
  const grainData = gtCtx.createImageData(128, 128);
  const gPix = grainData.data;
  let seed = 3861;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < gPix.length; i += 4) {
    const v = Math.floor(11 + rand() * 8);
    gPix[i] = v;
    gPix[i + 1] = v + 1;
    gPix[i + 2] = v + 3;
    gPix[i + 3] = 255;
  }
  gtCtx.putImageData(grainData, 0, 0);
  const grainPat = ctx.createPattern(grainTile, 'repeat');
  if (grainPat) {
    ctx.fillStyle = grainPat;
    ctx.fillRect(0, 0, S, S);
  }

  // Subtle step-dial radial shading drop at r = 13.05 / 16.20 = 0.805 R
  const stepR = R * 0.805;
  const stepGrad = ctx.createRadialGradient(C, C, stepR - 18, C, C, stepR + 18);
  stepGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
  stepGrad.addColorStop(0.45, 'rgba(0,0,0,0.48)');
  stepGrad.addColorStop(0.55, 'rgba(255,255,255,0.06)');
  stepGrad.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = stepGrad;
  ctx.beginPath();
  ctx.arc(C, C, stepR + 20, 0, Math.PI * 2);
  ctx.fill();

  // Step lip in bump map
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 10;
  bctx.beginPath();
  bctx.arc(C, C, stepR, 0, Math.PI * 2);
  bctx.stroke();

  // Outer 1/3-second chronograph track (180 divisions = 60 seconds × 3 ticks/sec for 3 Hz Cal. 3861)
  const trackOuter = R * 0.968;
  const trackInnerSub = R * 0.922;
  const trackInnerSec = R * 0.892;
  const trackInnerFive = R * 0.870;

  ctx.save();
  ctx.translate(C, C);
  ctx.strokeStyle = '#eceef0';
  ctx.lineCap = 'butt';

  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * Math.PI * 2 - Math.PI / 2;
    const isFive = i % 15 === 0;
    const isSec = i % 3 === 0;

    // Leave tiny breathing gap around SWISS MADE at bottom (seconds 28.5 to 31.5 -> i=86..94)
    if (i >= 87 && i <= 93 && i !== 90) continue;

    ctx.beginPath();
    ctx.lineWidth = isFive ? 6.5 : isSec ? 4.2 : 2.2;
    const r0 = isFive ? trackInnerFive : isSec ? trackInnerSec : trackInnerSub;
    ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
    ctx.lineTo(Math.cos(angle) * trackOuter, Math.sin(angle) * trackOuter);
    ctx.stroke();
  }
  ctx.restore();

  // Hour Baton Indices + Super-LumiNova core + iconic twin 12 o'clock dots
  for (let h = 0; h < 12; h++) {
    const angle = (h / 12) * Math.PI * 2 - Math.PI / 2;

    // Subdials at 3, 6, 9 shorten the adjacent hour markers authentically
    const isSubdialHour = h === 3 || h === 6 || h === 9;
    const isTwelve = h === 0;

    const rOuter = R * 0.858;
    const rInner = isSubdialHour ? R * 0.772 : isTwelve ? R * 0.715 : R * 0.692;
    const width = isTwelve ? 17 : 22;

    const drawMarker = (
      target: CanvasRenderingContext2D,
      fill: string,
      inset: number,
      extraWidth = 0
    ) => {
      target.save();
      target.translate(C, C);
      target.rotate(angle);
      target.fillStyle = fill;
      if (isTwelve) {
        // Twin parallel batons at 12 flanked by the iconic two luminous dots
        const halfW = width * 0.5 + extraWidth;
        const len = rOuter - rInner - inset * 2;
        target.fillRect(rInner + inset, -halfW, len, halfW * 2);
      } else {
        const halfW = width * 0.5 + extraWidth;
        const len = rOuter - rInner - inset * 2;
        target.fillRect(rInner + inset, -halfW, len, halfW * 2);
      }
      target.restore();
    };

    // Crisp white painted base + slight pale-greenish Super-LumiNova center bar
    drawMarker(ctx, '#f2f4f2', 0, 1.5);
    drawMarker(ctx, '#dfe8dc', 4, -2.5);

    // Lume emissive map
    drawMarker(lctx, '#6dffb3', 3, -1.5);

    // Raised paint bump
    drawMarker(bctx, '#b8b8b8', 0, 1);

    // Iconic Twin Dots at 12 o'clock
    if (isTwelve) {
      const dotR = R * 0.842;
      const dotOffset = 31;
      for (const sgn of [-1, 1]) {
        const dx = C + sgn * dotOffset;
        const dy = C - dotR;
        ctx.fillStyle = '#e7efe4';
        ctx.beginPath();
        ctx.arc(dx, dy, 12.5, 0, Math.PI * 2);
        ctx.fill();

        lctx.fillStyle = '#75ffb8';
        lctx.beginPath();
        lctx.arc(dx, dy, 11.5, 0, Math.PI * 2);
        lctx.fill();

        bctx.fillStyle = '#cccccc';
        bctx.beginPath();
        bctx.arc(dx, dy, 12.5, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  // Three Recessed Concentric Azurage Subdials (9h running sec, 3h 30-min, 6h 12-hr)
  // Physical centers: r = 6.95 / 16.20 = 0.429 R; subdial radius = 3.85 / 16.20 = 0.2377 R
  const subDist = R * 0.429;
  const subRad = R * 0.236;

  interface SubdialSpec {
    cx: number;
    cy: number;
    ticks: number;
    majorEvery: number;
    boldEvery?: number;
    labels: { index: number; text: string }[];
  }

  const subdials: SubdialSpec[] = [
    // 9 o'clock: Running Seconds (60, 20, 40)
    {
      cx: C - subDist,
      cy: C,
      ticks: 60,
      majorEvery: 5,
      boldEvery: 10,
      labels: [
        { index: 0, text: '60' },
        { index: 20, text: '20' },
        { index: 40, text: '40' },
      ],
    },
    // 3 o'clock: 30-Minute Recorder (30, 10, 20) with authentic 3-min bold marks
    {
      cx: C + subDist,
      cy: C,
      ticks: 30,
      majorEvery: 3,
      boldEvery: 5,
      labels: [
        { index: 0, text: '30' },
        { index: 10, text: '10' },
        { index: 20, text: '20' },
      ],
    },
    // 6 o'clock: 12-Hour Counter (12, 3, 6, 9)
    {
      cx: C,
      cy: C + subDist,
      ticks: 24,
      majorEvery: 2,
      boldEvery: 6,
      labels: [
        { index: 0, text: '12' },
        { index: 6, text: '3' },
        { index: 12, text: '6' },
        { index: 18, text: '9' },
      ],
    },
  ];

  for (const sd of subdials) {
    // Concave recess shadow + snailed grooves
    const bgGrad = ctx.createRadialGradient(
      sd.cx - subRad * 0.14,
      sd.cy - subRad * 0.14,
      subRad * 0.05,
      sd.cx,
      sd.cy,
      subRad
    );
    bgGrad.addColorStop(0, '#0a0b0e');
    bgGrad.addColorStop(0.84, '#0d0e12');
    bgGrad.addColorStop(0.95, '#07080a');
    bgGrad.addColorStop(1, '#1a1c22');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(sd.cx, sd.cy, subRad, 0, Math.PI * 2);
    ctx.fill();

    // Concentric azurage (snailing) rings on both color & bump
    for (let r = 14; r < subRad - 4; r += 4.5) {
      ctx.strokeStyle = r % 9 < 4.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sd.cx, sd.cy, r, 0, Math.PI * 2);
      ctx.stroke();

      bctx.strokeStyle = r % 9 < 4.5 ? '#9f9f9f' : '#585858';
      bctx.lineWidth = 2.0;
      bctx.beginPath();
      bctx.arc(sd.cx, sd.cy, r, 0, Math.PI * 2);
      bctx.stroke();
    }

    // Subdial ticks
    ctx.save();
    ctx.translate(sd.cx, sd.cy);
    ctx.strokeStyle = '#eceef0';
    for (let i = 0; i < sd.ticks; i++) {
      const a = (i / sd.ticks) * Math.PI * 2 - Math.PI / 2;
      const isBold = sd.boldEvery ? i % sd.boldEvery === 0 : false;
      const isMajor = i % sd.majorEvery === 0;
      const outer = subRad * 0.93;
      const inner = isBold ? subRad * 0.72 : isMajor ? subRad * 0.77 : subRad * 0.84;
      ctx.lineWidth = isBold ? 4.2 : isMajor ? 3.0 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Subdial numerals (clean, slightly refined modern 3861 weight)
    ctx.fillStyle = '#eff1f4';
    ctx.font = '500 44px "Inter", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelRad = subRad * 0.52;
    for (const lbl of sd.labels) {
      const a = (lbl.index / sd.ticks) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(lbl.text, Math.cos(a) * labelRad, Math.sin(a) * labelRad + 1);
    }
    ctx.restore();
  }

  // Authentic Upper Dial Typography (below the 3D applied rhodium Ω emblem!)
  ctx.fillStyle = '#f2f4f6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // OMEGA (tracked)
  const drawTrackedText = (
    text: string,
    x: number,
    y: number,
    font: string,
    tracking: number
  ) => {
    ctx.font = font;
    const chars = text.split('');
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
    let cursor = x - totalW / 2;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursor + widths[i] / 2, y);
      cursor += widths[i] + tracking;
    }
  };

  drawTrackedText('OMEGA', C, C - R * 0.455, '600 56px "Inter", Arial, sans-serif', 16);

  // Speedmaster (iconic classic italic-leaning cursive-serif look)
  ctx.font = 'italic 500 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Speedmaster', C, C - R * 0.365);

  // PROFESSIONAL
  drawTrackedText('PROFESSIONAL', C, C - R * 0.285, '500 32px "Inter", Arial, sans-serif', 8);

  // SWISS MADE curving gently along the bottom perimeter
  ctx.save();
  ctx.fillStyle = '#e4e7ea';
  ctx.font = '500 22px "Inter", Arial, sans-serif';
  const swissR = R * 0.935;
  const drawArcLabel = (text: string, startAngleDeg: number, stepDeg: number) => {
    for (let i = 0; i < text.length; i++) {
      const deg = startAngleDeg + i * stepDeg;
      const rad = (deg * Math.PI) / 180;
      ctx.save();
      ctx.translate(C + Math.cos(rad) * swissR, C + Math.sin(rad) * swissR);
      ctx.rotate(rad - Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
  };
  drawArcLabel('SWISS', 98.5, -1.65);
  drawArcLabel('MADE', 86.2, -1.65);
  ctx.restore();

  return {
    dialColor: finalizeTexture(colorCanvas, true, anisotropy),
    dialLume: finalizeTexture(lumeCanvas, true, anisotropy),
    dialBump: finalizeTexture(bumpCanvas, false, anisotropy),
  };
}

/**
 * Generates ultra-sharp 2048x2048 Black Anodized Aluminum Tachymeter Base-500 Bezel Insert:
 * - Authentic French "TACHYMÈTRE"
 * - Exact logarithmic Speedmaster 3861 scale (500, 400, 350, 300, 275, 250, 225, 200, 190, 180, 170, 160, 150, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65, 60)
 * - Iconic DOT OVER 90 (DON) and DOT DIAGONAL TO 70!
 */
function createBezelTextures(anisotropy: number): {
  bezelColor: THREE.CanvasTexture;
  bezelBump: THREE.CanvasTexture;
} {
  const S = 2048;
  const C = S / 2;
  const ROuter = S * 0.496; // maps to bezel insert outer R = 19.45 mm
  const RInner = S * 0.425; // maps to bezel insert inner R = 16.65 mm
  const RMid = (ROuter + RInner) * 0.5;
  const ringW = ROuter - RInner;

  const [colorCanvas, ctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);

  // Satin matte black anodized aluminum base
  ctx.fillStyle = '#111216';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, S, S);

  // Subtle concentric lathe brushing on anodized aluminum
  for (let r = RInner - 10; r <= ROuter + 10; r += 2) {
    const shade = (Math.sin(r * 0.85) + 1) * 0.5;
    ctx.strokeStyle = `rgba(255,255,255,${0.008 + shade * 0.015})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(C, C, r, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = shade > 0.5 ? '#888888' : '#747474';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.arc(C, C, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  // Helper: tachymeter value V -> angle in radians (0 = 12 o'clock / -PI/2 in canvas coords)
  const valToCanvasAngle = (v: number) => {
    const seconds = 3600 / v;
    const degCW = seconds * 6; // 60s -> 360 deg
    return ((degCW - 90) * Math.PI) / 180;
  };

  // Draw crisp silver-white "TACHYMÈTRE" curved from ~5.5 deg to ~36 deg clockwise from 12h
  const label = 'TACHYMÈTRE';
  ctx.save();
  ctx.fillStyle = '#e7eaee';
  ctx.font = '600 40px "Inter", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bctx.fillStyle = '#a8a8a8';
  bctx.font = '600 40px "Inter", Arial, sans-serif';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';

  for (let i = 0; i < label.length; i++) {
    const degCW = 6.5 + i * 3.1;
    const rad = ((degCW - 90) * Math.PI) / 180;
    const x = C + Math.cos(rad) * (RMid - 2);
    const y = C + Math.sin(rad) * (RMid - 2);
    for (const target of [ctx, bctx]) {
      target.save();
      target.translate(x, y);
      target.rotate(rad + Math.PI / 2);
      target.fillText(label[i], 0, 0);
      target.restore();
    }
  }
  ctx.restore();

  // Authentic Speedmaster Cal. 3861 BASE 500 tachymeter values
  const majorValues = [
    500, 400, 350, 300, 275, 250, 225, 200, 190, 180, 170, 160, 150, 140, 130, 120, 110, 100,
    90, 85, 80, 75, 70, 65, 60,
  ];
  const minorTickValues = [
    450, 325, 260, 240, 210, 195, 185, 175, 165, 155, 145, 135, 125, 115, 105, 95, 88, 82, 78,
    72, 68, 62,
  ];

  const drawTickOrDot = (rad: number, type: 'line' | 'dot-over' | 'dot-diag' | 'dot-side' | 'small-tick') => {
    const drawOn = (target: CanvasRenderingContext2D, color: string) => {
      target.save();
      target.fillStyle = color;
      target.strokeStyle = color;
      if (type === 'line') {
        const r0 = RInner + ringW * 0.08;
        const r1 = RInner + ringW * 0.30;
        target.lineWidth = 4.2;
        target.beginPath();
        target.moveTo(C + Math.cos(rad) * r0, C + Math.sin(rad) * r0);
        target.lineTo(C + Math.cos(rad) * r1, C + Math.sin(rad) * r1);
        target.stroke();
      } else if (type === 'small-tick') {
        const r0 = RInner + ringW * 0.08;
        const r1 = RInner + ringW * 0.22;
        target.lineWidth = 2.6;
        target.beginPath();
        target.moveTo(C + Math.cos(rad) * r0, C + Math.sin(rad) * r0);
        target.lineTo(C + Math.cos(rad) * r1, C + Math.sin(rad) * r1);
        target.stroke();
      } else if (type === 'dot-over') {
        // Iconic DOT OVER 90 (DON): dot sits radially OUTSIDE (above) the 90!
        const rDot = ROuter - ringW * 0.14;
        target.beginPath();
        target.arc(C + Math.cos(rad) * rDot, C + Math.sin(rad) * rDot, 8.2, 0, Math.PI * 2);
        target.fill();
      } else if (type === 'dot-diag') {
        // Iconic DOT DIAGONAL TO 70: dot sits radially outer & slightly CCW
        const rDot = ROuter - ringW * 0.16;
        const diagRad = rad - 0.036;
        target.beginPath();
        target.arc(C + Math.cos(diagRad) * rDot, C + Math.sin(diagRad) * rDot, 8.0, 0, Math.PI * 2);
        target.fill();
      } else if (type === 'dot-side') {
        const rDot = RInner + ringW * 0.19;
        target.beginPath();
        target.arc(C + Math.cos(rad) * rDot, C + Math.sin(rad) * rDot, 6.8, 0, Math.PI * 2);
        target.fill();
      }
      target.restore();
    };
    drawOn(ctx, '#e9edf2');
    drawOn(bctx, '#b0b0b0');
  };

  for (const v of minorTickValues) {
    drawTickOrDot(valToCanvasAngle(v), 'small-tick');
  }

  for (const v of majorValues) {
    const rad = valToCanvasAngle(v);
    if (v === 90) {
      drawTickOrDot(rad, 'dot-over');
    } else if (v === 70) {
      drawTickOrDot(rad, 'dot-diag');
    } else if (v <= 85 && v >= 65) {
      drawTickOrDot(rad, 'dot-side');
    } else {
      drawTickOrDot(rad, 'line');
    }

    // Numeral placement
    const textRad = v === 90 ? RMid - ringW * 0.06 : v <= 85 && v >= 65 ? RMid + ringW * 0.06 : RMid + ringW * 0.10;
    const x = C + Math.cos(rad) * textRad;
    const y = C + Math.sin(rad) * textRad;
    const fontSize = v >= 100 ? 41 : 45;

    for (const [target, col] of [
      [ctx, '#eff2f6'],
      [bctx, '#b5b5b5'],
    ] as const) {
      target.save();
      target.translate(x, y);
      // Tangential alignment readable from outside/center
      let rot = rad + Math.PI / 2;
      if (v >= 110 && v <= 160) {
        rot += Math.PI; // flip bottom numerals upright for natural readability
      }
      target.rotate(rot);
      target.fillStyle = col;
      target.font = `600 ${fontSize}px "Inter", Arial, sans-serif`;
      target.textAlign = 'center';
      target.textBaseline = 'middle';
      target.fillText(String(v), 0, 0);
      target.restore();
    }
  }

  return {
    bezelColor: finalizeTexture(colorCanvas, true, anisotropy),
    bezelBump: finalizeTexture(bumpCanvas, false, anisotropy),
  };
}

/**
 * Generates Double-Step Exhibition Sapphire Caseback Engraving textures:
 * - Brushed stainless perimeter ring
 * - Deep recessed black engravings:
 *   "THE FIRST WATCH WORN ON THE MOON"
 *   "CO-AXIAL MASTER CHRONOMETER"
 *   "PROFESSIONAL MOONWATCH"
 */
function createCasebackTextures(anisotropy: number): {
  casebackColor: THREE.CanvasTexture;
  casebackBump: THREE.CanvasTexture;
} {
  const S = 2048;
  const C = S / 2;
  const [colorCanvas, ctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);

  // Radial brushed steel tone
  ctx.fillStyle = '#c4c8ce';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, S, S);

  // Fine circular brushed sheen
  for (let r = 640; r < 1015; r += 2.2) {
    const v = 0.02 + Math.abs(Math.sin(r * 0.55)) * 0.04;
    ctx.strokeStyle = `rgba(255,255,255,${v})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(C, C, r, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = Math.sin(r * 0.55) > 0 ? '#9c9c9c' : '#848484';
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.arc(C, C, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  const drawCurvedEngraving = (
    text: string,
    radius: number,
    centerAngleDeg: number,
    stepDeg: number,
    fontSize: number,
    bottomFlip = false
  ) => {
    const startDeg = centerAngleDeg - ((text.length - 1) * stepDeg) / 2;
    for (let i = 0; i < text.length; i++) {
      const deg = startDeg + i * stepDeg;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x = C + Math.cos(rad) * radius;
      const y = C + Math.sin(rad) * radius;
      for (const [target, col] of [
        [ctx, '#17191d'],
        [bctx, '#202020'],
      ] as const) {
        target.save();
        target.translate(x, y);
        target.rotate(rad + Math.PI / 2 + (bottomFlip ? Math.PI : 0));
        target.fillStyle = col;
        target.font = `600 ${fontSize}px "Inter", Arial, sans-serif`;
        target.textAlign = 'center';
        target.textBaseline = 'middle';
        target.fillText(text[i], 0, 0);
        target.restore();
      }
    }
  };

  // Outer step ring radius (~16.5 / 19.65 * 1024 ≈ 855)
  drawCurvedEngraving('THE FIRST WATCH WORN ON THE MOON', 855, 0, 4.15, 42, false);
  drawCurvedEngraving('CO-AXIAL MASTER CHRONOMETER', 855, 180, -4.3, 40, true);

  // Decorative separation stars/dots at 9h and 3h
  for (const deg of [90, 270]) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const x = C + Math.cos(rad) * 855;
    const y = C + Math.sin(rad) * 855;
    ctx.fillStyle = '#181a1f';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = '#202020';
    bctx.beginPath();
    bctx.arc(x, y, 10, 0, Math.PI * 2);
    bctx.fill();
  }

  // Inner step bevel engraving
  drawCurvedEngraving('PROFESSIONAL MOONWATCH', 748, 0, 4.2, 26, false);
  drawCurvedEngraving('50M / 167FT  ·  CALIBRE 3861', 748, 180, -4.1, 24, true);

  return {
    casebackColor: finalizeTexture(colorCanvas, true, anisotropy),
    casebackBump: finalizeTexture(bumpCanvas, false, anisotropy),
  };
}

/**
 * Generates straight Côtes de Genève (Geneva Waves) textures for Calibre 3861 rhodium bridges,
 * plus dedicated engraved bridge maps for the Barrel/Train Bridge and Y-Shaped Chronograph Bridge.
 */
function createGenevaTextures(anisotropy: number): {
  genevaColor: THREE.CanvasTexture;
  genevaBump: THREE.CanvasTexture;
  genevaRoughness: THREE.CanvasTexture;
  barrelBridgeColor: THREE.CanvasTexture;
  chronoBridgeColor: THREE.CanvasTexture;
} {
  const S = 1024;
  const [colCanvas, ctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);
  const [roughCanvas, rctx] = makeCanvas(S, S);

  const stripes = 11;
  const stripeW = S / stripes;

  for (let i = 0; i < stripes; i++) {
    const x0 = i * stripeW;

    // High-contrast rhodium straight Côtes de Genève wave shading
    const grad = ctx.createLinearGradient(x0, 0, x0 + stripeW, 0);
    grad.addColorStop(0.0, '#8d94a0');
    grad.addColorStop(0.14, '#f0f4f8');
    grad.addColorStop(0.46, '#cfd6df');
    grad.addColorStop(0.80, '#a6aebc');
    grad.addColorStop(0.95, '#7c8491');
    grad.addColorStop(1.0, '#8d94a0');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, stripeW + 1, S);

    // Bump rib profile
    const bGrad = bctx.createLinearGradient(x0, 0, x0 + stripeW, 0);
    bGrad.addColorStop(0.0, '#3a3a3a');
    bGrad.addColorStop(0.24, '#e0e0e0');
    bGrad.addColorStop(0.75, '#7c7c7c');
    bGrad.addColorStop(1.0, '#343434');
    bctx.fillStyle = bGrad;
    bctx.fillRect(x0, 0, stripeW + 1, S);

    // Roughness modulation across stripes (gives anisotropic shimmer!)
    const rGrad = rctx.createLinearGradient(x0, 0, x0 + stripeW, 0);
    rGrad.addColorStop(0.0, '#525252');
    rGrad.addColorStop(0.2, '#2a2a2a');
    rGrad.addColorStop(0.6, '#404040');
    rGrad.addColorStop(0.95, '#606060');
    rctx.fillStyle = rGrad;
    rctx.fillRect(x0, 0, stripeW + 1, S);

    // Fine abrasive micro-arcs inside each Geneva stripe
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, stripeW, S);
    ctx.clip();
    bctx.save();
    bctx.beginPath();
    bctx.rect(x0, 0, stripeW, S);
    bctx.clip();

    for (let y = -stripeW; y < S + stripeW; y += 7) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x0 + stripeW * 0.9, y, stripeW * 1.05, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();

      bctx.strokeStyle = 'rgba(220,220,220,0.22)';
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.arc(x0 + stripeW * 0.9, y, stripeW * 1.05, Math.PI * 0.72, Math.PI * 1.28);
      bctx.stroke();
    }
    ctx.restore();
    bctx.restore();
  }

  // Barrel & Train Bridge dedicated engraved plate (1024x1024 mapped over [-13.5..+13.5] mm, caseback view)
  // Place engraving on the wide open upper-right caseback wing (watch x ≈ -6.0, y ≈ +5.5 -> u ≈ 0.72, canvasY ≈ 0.29)
  const [barrelCanvas, bbCtx] = makeCanvas(S, S);
  bbCtx.drawImage(colCanvas, 0, 0);
  bbCtx.fillStyle = '#1b1e25';
  bbCtx.textAlign = 'center';
  bbCtx.textBaseline = 'middle';

  bbCtx.save();
  bbCtx.translate(S * 0.72, S * 0.28);
  bbCtx.rotate(0.26);
  bbCtx.font = '700 38px "Helvetica Neue", Arial, sans-serif';
  bbCtx.fillText('Ω  OMEGA', 0, -28);
  bbCtx.font = '600 19px "Helvetica Neue", Arial, sans-serif';
  bbCtx.fillText('CO-AXIAL MASTER CHRONOMETER', 0, 8);
  bbCtx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
  bbCtx.fillText('TWENTY-SIX (26) JEWELS · SWISS', 0, 36);
  bbCtx.restore();

  // Chronograph Bridge dedicated engraved plate along upper Y-stem (watch x ≈ -1.6, y ≈ +5.2 -> u ≈ 0.56, canvasY ≈ 0.31)
  const [chronoCanvas, cbCtx] = makeCanvas(S, S);
  cbCtx.drawImage(colCanvas, 0, 0);
  cbCtx.fillStyle = '#191c22';
  cbCtx.textAlign = 'center';
  cbCtx.textBaseline = 'middle';
  cbCtx.save();
  cbCtx.translate(S * 0.565, S * 0.305);
  cbCtx.rotate(1.18);
  cbCtx.font = '700 30px "Helvetica Neue", Arial, sans-serif';
  cbCtx.fillText('OMEGA  3861', 0, 0);
  cbCtx.restore();

  return {
    genevaColor: finalizeTexture(colCanvas, true, anisotropy, true),
    genevaBump: finalizeTexture(bumpCanvas, false, anisotropy, true),
    genevaRoughness: finalizeTexture(roughCanvas, false, anisotropy, true),
    barrelBridgeColor: finalizeTexture(barrelCanvas, true, anisotropy, false),
    chronoBridgeColor: finalizeTexture(chronoCanvas, true, anisotropy, false),
  };
}

/**
 * Generates circular overlapping Perlage (engine-turned mainplate graining)
 */
function createPerlageTextures(anisotropy: number): {
  perlageColor: THREE.CanvasTexture;
  perlageBump: THREE.CanvasTexture;
} {
  const S = 1024;
  const [colCanvas, ctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);

  ctx.fillStyle = '#c5cad2';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#7e7e7e';
  bctx.fillRect(0, 0, S, S);

  const spacing = 46;
  const rad = 32;
  for (let row = -1; row <= S / spacing + 1; row++) {
    for (let col = -1; col <= S / spacing + 1; col++) {
      const cx = col * spacing + (row % 2 === 0 ? 0 : spacing * 0.5);
      const cy = row * spacing;

      for (let r = rad; r >= 4; r -= 5.5) {
        const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        g.addColorStop(0, 'rgba(255,255,255,0.28)');
        g.addColorStop(0.5, 'rgba(130,136,146,0.16)');
        g.addColorStop(1, 'rgba(255,255,255,0.22)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        bctx.strokeStyle = r % 11 < 5.5 ? '#b4b4b4' : '#585858';
        bctx.lineWidth = 2.4;
        bctx.beginPath();
        bctx.arc(cx, cy, r, 0, Math.PI * 2);
        bctx.stroke();
      }
    }
  }

  return {
    perlageColor: finalizeTexture(colCanvas, true, anisotropy, true),
    perlageBump: finalizeTexture(bumpCanvas, false, anisotropy, true),
  };
}

/**
 * Generates fine linear brushed stainless steel & sunburst winding-wheel bump maps
 */
function createMetalBrushTextures(anisotropy: number): {
  brushedBump: THREE.CanvasTexture;
  sunburstBump: THREE.CanvasTexture;
} {
  const S = 512;
  const [brCanvas, bctx] = makeCanvas(S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  let seed = 105012;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < S; y++) {
    const shade = Math.floor(110 + rand() * 38);
    bctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bctx.fillRect(0, y, S, 1);
  }
  // Subtle micro-scratches
  for (let i = 0; i < 650; i++) {
    const y = rand() * S;
    const x = rand() * S;
    const len = 40 + rand() * 180;
    const bright = rand() > 0.5 ? 172 : 84;
    bctx.strokeStyle = `rgba(${bright},${bright},${bright},0.35)`;
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + len, y);
    bctx.stroke();
  }

  // Sunburst radial wheel brushing (for ratchet & crown wheels)
  const [sbCanvas, sctx] = makeCanvas(S, S);
  const C = S / 2;
  sctx.fillStyle = '#808080';
  sctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const spiralOffset = 0.35;
    const shade = Math.floor(105 + rand() * 48);
    sctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    sctx.moveTo(C + Math.cos(a) * 18, C + Math.sin(a) * 18);
    sctx.lineTo(C + Math.cos(a + spiralOffset) * C, C + Math.sin(a + spiralOffset) * C);
    sctx.stroke();
  }

  return {
    brushedBump: finalizeTexture(brCanvas, false, anisotropy, true),
    sunburstBump: finalizeTexture(sbCanvas, false, anisotropy, false),
  };
}

/**
 * Generates alligator-grain black leather texture & bump map for Ref. 310.33 strap toggle
 */
function createLeatherTextures(anisotropy: number): {
  leatherColor: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
} {
  const S = 1024;
  const [colCanvas, ctx] = makeCanvas(S, S);
  const [bumpCanvas, bctx] = makeCanvas(S, S);

  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, S, S);

  // Alligator rectangular-organic belly scales
  const rows = 14;
  const cols = 6;
  const cellH = S / rows;
  const cellW = S / cols;

  let seed = 31033;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const jitterX = (rand() - 0.5) * 10;
      const jitterY = (rand() - 0.5) * 6;
      const x = c * cellW + 7 + jitterX;
      const y = r * cellH + 6 + jitterY;
      const w = cellW - 14;
      const h = cellH - 12;

      const rad = 16;
      const drawScale = (target: CanvasRenderingContext2D, fill: string | CanvasGradient) => {
        target.fillStyle = fill;
        target.beginPath();
        target.roundRect(x, y, w, h, rad);
        target.fill();
      };

      const cg = ctx.createRadialGradient(x + w * 0.45, y + h * 0.45, 4, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.65);
      cg.addColorStop(0, '#22242a');
      cg.addColorStop(0.75, '#17181d');
      cg.addColorStop(1, '#0b0c0f');
      drawScale(ctx, cg);

      const bg = bctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 4, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.65);
      bg.addColorStop(0, '#dedede');
      bg.addColorStop(0.78, '#a6a6a6');
      bg.addColorStop(1, '#262626');
      drawScale(bctx, bg);
    }
  }

  return {
    leatherColor: finalizeTexture(colCanvas, true, anisotropy, true),
    leatherBump: finalizeTexture(bumpCanvas, false, anisotropy, true),
  };
}

export function createWatchTextures(maxAnisotropy: number): WatchTextures {
  const aniso = Math.min(maxAnisotropy, 16);
  const dial = createDialTextures(aniso);
  const bezel = createBezelTextures(aniso);
  const caseback = createCasebackTextures(aniso);
  const geneva = createGenevaTextures(aniso);
  const perlage = createPerlageTextures(aniso);
  const metal = createMetalBrushTextures(aniso);
  const leather = createLeatherTextures(aniso);

  return {
    ...dial,
    ...bezel,
    ...caseback,
    ...geneva,
    ...perlage,
    ...metal,
    ...leather,
  };
}
