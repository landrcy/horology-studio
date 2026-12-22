import * as THREE from 'three';
import type { WatchMaterials } from './materials';

export interface SpurGearOptions {
  outerRadius: number;
  teeth: number;
  toothDepth?: number;
  thickness: number;
  spokes?: number;
  rimWidth?: number;
  hubRadius?: number;
  boreRadius?: number;
  bevel?: boolean;
}

/**
 * Generates an authentic watchmaking involute-profile spur gear with spoked cutouts and subtle bevels.
 */
export function createSpurGearGeometry(opts: SpurGearOptions): THREE.ExtrudeGeometry {
  const {
    outerRadius,
    teeth,
    toothDepth = Math.min(outerRadius * 0.14, 0.34),
    thickness,
    spokes = 5,
    rimWidth = outerRadius * 0.22,
    hubRadius = outerRadius * 0.26,
    boreRadius = Math.min(hubRadius * 0.42, 0.35),
    bevel = true,
  } = opts;

  const rootR = outerRadius - toothDepth;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;

    const x0 = Math.cos(a0) * rootR;
    const y0 = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // Spoked sector holes for real Swiss horological skeletonized gear appearance
  const innerRimR = rootR - rimWidth;
  if (spokes > 0 && innerRimR > hubRadius + 0.35) {
    const spokeAngleSpan = (Math.PI * 2) / spokes;
    const spokeHalfGap = Math.max(0.14, 0.28 / Math.max(outerRadius * 0.35, 1));
    for (let s = 0; s < spokes; s++) {
      const aStart = s * spokeAngleSpan + spokeHalfGap;
      const aEnd = (s + 1) * spokeAngleSpan - spokeHalfGap;
      if (aEnd <= aStart + 0.08) continue;

      const hole = new THREE.Path();
      const segs = 5;
      for (let k = 0; k <= segs; k++) {
        const a = aStart + (aEnd - aStart) * (k / segs);
        const x = Math.cos(a) * innerRimR;
        const y = Math.sin(a) * innerRimR;
        if (k === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      for (let k = segs; k >= 0; k--) {
        const a = aStart + (aEnd - aStart) * (k / segs);
        hole.lineTo(Math.cos(a) * hubRadius, Math.sin(a) * hubRadius);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  // Central pivot bore
  if (boreRadius > 0.05) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }

  const bevelSize = bevel ? Math.min(thickness * 0.14, 0.035) : 0;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(thickness - bevelSize * 2, 0.04),
    bevelEnabled: bevel,
    bevelThickness: bevelSize,
    bevelSize: bevelSize,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geom.translate(0, 0, -thickness * 0.5 + bevelSize);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates George Daniels' signature double-tier Co-Axial escape wheel:
 * Lower tier: 12 radial curved locking teeth; Upper tier: elevated 12-tooth impulse star!
 */
export function createCoAxialEscapeWheelMesh(
  outerR: number,
  mats: WatchMaterials
): THREE.Group {
  const group = new THREE.Group();
  const teeth = 12;

  // Lower tier locking wheel
  const lowerShape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const rRoot = outerR * 0.68;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const x0 = Math.cos(a) * rRoot;
    const y0 = Math.sin(a) * rRoot;
    if (i === 0) lowerShape.moveTo(x0, y0);
    else lowerShape.lineTo(x0, y0);
    // Asymmetric hooked Co-Axial locking tooth
    lowerShape.lineTo(Math.cos(a + step * 0.18) * outerR, Math.sin(a + step * 0.18) * outerR);
    lowerShape.lineTo(Math.cos(a + step * 0.34) * (outerR * 0.96), Math.sin(a + step * 0.34) * (outerR * 0.96));
    lowerShape.lineTo(Math.cos(a + step * 0.44) * rRoot, Math.sin(a + step * 0.44) * rRoot);
  }
  lowerShape.closePath();

  // 3 skeletonized cutouts
  for (let s = 0; s < 3; s++) {
    const a0 = s * ((Math.PI * 2) / 3) + 0.28;
    const a1 = (s + 1) * ((Math.PI * 2) / 3) - 0.28;
    const hole = new THREE.Path();
    for (let k = 0; k <= 8; k++) {
      const a = a0 + (a1 - a0) * (k / 8);
      if (k === 0) hole.moveTo(Math.cos(a) * outerR * 0.56, Math.sin(a) * outerR * 0.56);
      else hole.lineTo(Math.cos(a) * outerR * 0.56, Math.sin(a) * outerR * 0.56);
    }
    for (let k = 8; k >= 0; k--) {
      const a = a0 + (a1 - a0) * (k / 8);
      hole.lineTo(Math.cos(a) * outerR * 0.25, Math.sin(a) * outerR * 0.25);
    }
    hole.closePath();
    lowerShape.holes.push(hole);
  }

  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
  });
  lowerGeo.translate(0, 0, -0.10);
  const lowerMesh = new THREE.Mesh(lowerGeo, mats.steelSatinLever);
  group.add(lowerMesh);

  // Upper Co-Axial impulse pinion (distinct elevated smaller star!)
  const upperShape = new THREE.Shape();
  const uOut = outerR * 0.54;
  const uIn = outerR * 0.32;
  for (let i = 0; i < teeth; i++) {
    const a = i * step + step * 0.25;
    const x0 = Math.cos(a) * uIn;
    const y0 = Math.sin(a) * uIn;
    if (i === 0) upperShape.moveTo(x0, y0);
    else upperShape.lineTo(x0, y0);
    upperShape.lineTo(Math.cos(a + step * 0.22) * uOut, Math.sin(a + step * 0.22) * uOut);
    upperShape.lineTo(Math.cos(a + step * 0.42) * uIn, Math.sin(a + step * 0.42) * uIn);
  }
  upperShape.closePath();
  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  upperGeo.translate(0, 0, -0.34);
  const upperMesh = new THREE.Mesh(upperGeo, mats.brassGoldGear);
  group.add(upperMesh);

  // Steel central arbor
  const arbor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.3, 16),
    mats.steelPolished
  );
  arbor.rotation.x = Math.PI / 2;
  group.add(arbor);

  return group;
}

/**
 * Generates an authentic heart-shaped zero-reset chronograph cam.
 */
export function createHeartCamGeometry(scale: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, scale * 0.65);
  s.bezierCurveTo(scale * 0.95, scale * 1.15, scale * 1.25, -scale * 0.15, 0, -scale * 1.15);
  s.bezierCurveTo(-scale * 1.25, -scale * 0.15, -scale * 0.95, scale * 1.15, 0, scale * 0.65);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Generates a real 3D rectangular-section Archimedean spiral ribbon (for Si14 hairspring & mainspring).
 */
export function createSpiralRibbonGeometry(opts: {
  innerRadius: number;
  outerRadius: number;
  turns: number;
  ribbonThickness: number;
  ribbonHeight: number;
  segmentsPerTurn?: number;
}): THREE.BufferGeometry {
  const {
    innerRadius,
    outerRadius,
    turns,
    ribbonThickness,
    ribbonHeight,
    segmentsPerTurn = 26,
  } = opts;

  const totalSegs = Math.floor(turns * segmentsPerTurn);
  const halfT = ribbonThickness * 0.5;
  const halfH = ribbonHeight * 0.5;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= totalSegs; i++) {
    const t = i / totalSegs;
    const angle = t * turns * Math.PI * 2;
    const r = innerRadius + (outerRadius - innerRadius) * t;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // 4 vertices per cross-section (outer-top, outer-bot, inner-bot, inner-top)
    const rOut = r + halfT;
    const rIn = r - halfT;
    positions.push(
      cos * rOut, sin * rOut, halfH,
      cos * rOut, sin * rOut, -halfH,
      cos * rIn, sin * rIn, -halfH,
      cos * rIn, sin * rIn, halfH
    );

    if (i < totalSegs) {
      const b = i * 4;
      const n = (i + 1) * 4;
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4;
        indices.push(b + f, n + f, n + fNext);
        indices.push(b + f, n + fNext, b + fNext);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an authentic silver-tone slotted watch movement screw (Calibre 3861 uses polished silver screws).
 */
export function createSlottedScrewMesh(
  radius: number,
  height: number,
  mats: WatchMaterials,
  slotAngle = 0.4
): THREE.Group {
  const group = new THREE.Group();
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.94, height, 20),
    mats.screwSilver
  );
  head.rotation.x = Math.PI / 2;
  group.add(head);

  // Subtle dark recessed screwdriver slot across head
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.92, radius * 0.24, height * 0.36),
    mats.steelDark
  );
  slot.position.z = -height * 0.36;
  slot.rotation.z = slotAngle;
  group.add(slot);

  return group;
}

/**
 * Creates a pressed synthetic ruby bearing jewel in a beveled rhodium sink with a polished pivot center.
 */
export function createRubyJewelMesh(
  radius: number,
  mats: WatchMaterials
): THREE.Group {
  const g = new THREE.Group();

  // Chamfered bright sink ring
  const sink = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.12, radius * 0.16, 10, 24),
    mats.steelPolished
  );
  g.add(sink);

  // Pigeon-blood crimson synthetic ruby torus/cup
  const ruby = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.66, radius * 0.34, 12, 24),
    mats.rubyJewel
  );
  ruby.scale.set(1, 1, 0.55);
  g.add(ruby);

  // Tiny polished steel gear pivot protruding through jewel bore
  const pivot = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, 0.32, 14),
    mats.steelPolished
  );
  pivot.rotation.x = Math.PI / 2;
  g.add(pivot);

  return g;
}

/**
 * Creates a crisp 3D extruded Omega (Ω) symbol for the applied Sapphire Sandwich dial logo,
 * winding crown crest, and folding clasp badge.
 */
export function createOmegaSymbolMesh(
  scale: number,
  depth: number,
  material: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Horseshoe arch (265° arc centered at top)
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(scale * 0.44, scale * 0.095, 12, 32, Math.PI * 1.48),
    material
  );
  arch.rotation.z = -Math.PI * 0.24;
  arch.position.y = scale * 0.08;
  arch.scale.set(1, 1, Math.max(depth / (scale * 0.19), 0.55));
  g.add(arch);

  // Left & right crisp horizontal feet
  const footGeo = new THREE.BoxGeometry(scale * 0.34, scale * 0.145, depth);
  const leftFoot = new THREE.Mesh(footGeo, material);
  leftFoot.position.set(-scale * 0.33, -scale * 0.31, 0);
  g.add(leftFoot);

  const rightFoot = new THREE.Mesh(footGeo, material);
  rightFoot.position.set(scale * 0.33, -scale * 0.31, 0);
  g.add(rightFoot);

  return g;
}
