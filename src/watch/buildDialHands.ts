import * as THREE from 'three';
import type { WatchMaterials } from '../engine/materials';
import { createOmegaSymbolMesh } from '../engine/geometryHelpers';

export interface DialHandsBuildResult {
  groups: Record<string, THREE.Group>;
  hourHand: THREE.Object3D;
  minuteHand: THREE.Object3D;
  chronoSecHand: THREE.Object3D;
  subRunningSecHand: THREE.Object3D;
  sub30MinHand: THREE.Object3D;
  sub12HrHand: THREE.Object3D;
}

/**
 * Generates real 3D stepped Moonwatch dial geometry:
 * - Central main dial plane at z = +2.25 mm (r <= 13.05 mm)
 * - Crisp 0.30 mm physical drop step down to outer minute-track shelf at z = +1.95 mm (r = 13.05..16.20 mm)
 * - Three physically recessed concave azurage subdial bowls at 9h (-6.95,0), 3h (+6.95,0), 6h (0,-6.95)!
 * - Exact planar UV mapping matching our 2048px dial texture!
 */
function createSteppedDialGeometry(): THREE.BufferGeometry {
  const maxR = 16.2;
  const radialSegs = 36;
  const angularSegs = 72;

  const subCenters: [number, number][] = [
    [-6.95, 0],
    [6.95, 0],
    [0, -6.95],
  ];
  const subR = 3.85;

  const evalZ = (x: number, y: number): number => {
    const r = Math.hypot(x, y);
    // Authentic step drop at r = 13.05 mm (smooth 0.32 mm beveled transition)
    let z = 2.25;
    if (r > 12.88) {
      const t = Math.min(1, (r - 12.88) / 0.36);
      z = 2.25 - t * 0.30;
    }
    // Recessed concave subdial bowls (0.24 mm depth with beveled rim)
    for (const [sx, sy] of subCenters) {
      const d = Math.hypot(x - sx, y - sy);
      if (d < subR) {
        const edgeT = Math.min(1, (subR - d) / 0.42);
        const bowl = 0.19 * edgeT + 0.06 * (1 - (d / subR) * (d / subR));
        z -= bowl;
      }
    }
    return z;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center vertex
  positions.push(0, 0, evalZ(0, 0));
  uvs.push(0.5, 0.5);

  for (let ir = 1; ir <= radialSegs; ir++) {
    // Non-linear radial distribution packing extra resolution right around the step at r=13.05!
    const frac = ir / radialSegs;
    const r = frac * maxR;
    for (let ia = 0; ia <= angularSegs; ia++) {
      const a = (ia / angularSegs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      const z = evalZ(x, y);
      positions.push(x, y, z);
      // Map physical dial radius 16.2 -> 0.495 UV radius (matching textures.ts R = S * 0.495)
      uvs.push(0.5 + (x / maxR) * 0.495, 0.5 + (y / maxR) * 0.495);
    }
  }

  const ringStride = angularSegs + 1;
  // Center fan
  for (let ia = 0; ia < angularSegs; ia++) {
    indices.push(0, 1 + ia, 1 + ia + 1);
  }
  // Concentric quads
  for (let ir = 1; ir < radialSegs; ir++) {
    const rowA = 1 + (ir - 1) * ringStride;
    const rowB = 1 + ir * ringStride;
    for (let ia = 0; ia < angularSegs; ia++) {
      indices.push(rowA + ia, rowB + ia, rowB + ia + 1);
      indices.push(rowA + ia, rowB + ia + 1, rowA + ia + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an authentic Speedmaster baton hand (white lacquered blade + luminous green-white core + black center hub)
 */
function createBatonHand(
  length: number,
  width: number,
  tailLen: number,
  curvedTip: boolean,
  mats: WatchMaterials
): THREE.Group {
  const g = new THREE.Group();

  // Matte black hub sleeve
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.15, 0.34, 24),
    mats.handHubBlack
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  // Tapered baton blade pointing along +Y (12 o'clock = angle 0)
  const bladeShape = new THREE.Shape();
  const hw = width * 0.5;
  bladeShape.moveTo(-hw * 0.9, -tailLen);
  bladeShape.lineTo(hw * 0.9, -tailLen);
  bladeShape.lineTo(hw, length * 0.80);
  bladeShape.lineTo(0, length);
  bladeShape.lineTo(-hw, length * 0.80);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
  });
  bladeGeo.translate(0, 0, -0.07);

  // Subtle authentic Speedmaster downward curve on the minute hand tip hugging the step dial!
  if (curvedTip) {
    const pos = bladeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      if (py > length * 0.72) {
        const t = (py - length * 0.72) / (length * 0.28);
        pos.setZ(i, pos.getZ(i) - t * t * 0.36);
      }
    }
    bladeGeo.computeVertexNormals();
  }

  const bladeMesh = new THREE.Mesh(bladeGeo, mats.handWhite);
  bladeMesh.castShadow = true;
  g.add(bladeMesh);

  // Luminous Super-LumiNova center strip recessed slightly proud on top of blade
  const lumeLen = length * 0.62;
  const lumeW = width * 0.52;
  const lumeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lumeW, lumeLen, 0.09),
    mats.handLume
  );
  lumeMesh.position.set(0, length * 0.44, 0.075);
  g.add(lumeMesh);

  return g;
}

/**
 * Builds the iconic Speedmaster central chronograph seconds lance hand with diamond luminous arrow & teardrop counterweight
 */
function createChronoSecondsHand(mats: WatchMaterials): THREE.Group {
  const g = new THREE.Group();

  // Center black hub + polished steel pivot cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.96, 0.36, 24),
    mats.handHubBlack
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.52, 0.22, 20),
    mats.steelPolished
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.20;
  g.add(cap);

  // Slender lance shaft + teardrop counterweight
  const shape = new THREE.Shape();
  // Teardrop tail around y = -4.2 to -1.2
  shape.moveTo(0, -4.6);
  shape.bezierCurveTo(0.82, -4.4, 0.78, -2.5, 0.26, -1.1);
  // Shaft tapering toward diamond arrow
  shape.lineTo(0.22, 9.8);
  // Iconic diamond spearhead (y = 9.8..12.6)
  shape.lineTo(0.88, 11.1);
  shape.lineTo(0.16, 12.7);
  // Needle tip reaching 15.2 mm
  shape.lineTo(0.06, 15.3);
  shape.lineTo(-0.06, 15.3);
  shape.lineTo(-0.16, 12.7);
  shape.lineTo(-0.88, 11.1);
  shape.lineTo(-0.22, 9.8);
  shape.lineTo(-0.26, -1.1);
  shape.bezierCurveTo(-0.78, -2.5, -0.82, -4.4, 0, -4.6);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.055);

  // Gentle downward bend at the tip to match Speedmaster sapphire/step dial ergonomics
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    if (py > 12.0) {
      const t = (py - 12.0) / 3.3;
      pos.setZ(i, pos.getZ(i) - t * t * 0.42);
    }
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mats.handWhite);
  mesh.castShadow = true;
  g.add(mesh);

  // Luminous diamond inlay inside the spearhead
  const dShape = new THREE.Shape();
  dShape.moveTo(0, 10.15);
  dShape.lineTo(0.56, 11.1);
  dShape.lineTo(0, 12.35);
  dShape.lineTo(-0.56, 11.1);
  dShape.closePath();
  const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.06, bevelEnabled: false });
  const dMesh = new THREE.Mesh(dGeo, mats.handLume);
  dMesh.position.z = 0.04;
  g.add(dMesh);

  return g;
}

function createSubdialHand(mats: WatchMaterials): THREE.Group {
  const g = new THREE.Group();

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.50, 0.24, 18),
    mats.steelPolished
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const shape = new THREE.Shape();
  shape.moveTo(-0.22, -0.95);
  shape.lineTo(0.22, -0.95);
  shape.lineTo(0.28, 2.25);
  shape.lineTo(0, 3.35);
  shape.lineTo(-0.28, 2.25);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  geo.translate(0, 0, -0.04);
  const mesh = new THREE.Mesh(geo, mats.handWhite);
  mesh.castShadow = true;
  g.add(mesh);

  return g;
}

export function buildDialAndHandsAssemblies(mats: WatchMaterials): DialHandsBuildResult {
  const groups: Record<string, THREE.Group> = {};

  // ── 11. MATTE BLACK STEP DIAL & APPLIED Ω LOGO ───────────────────────
  const dialGroup = new THREE.Group();
  dialGroup.name = 'step_dial';
  {
    // Stepped 3D top dial face
    const dialGeo = createSteppedDialGeometry();
    const dialFaceMesh = new THREE.Mesh(dialGeo, mats.dialFace);
    dialFaceMesh.receiveShadow = true;
    dialGroup.add(dialFaceMesh);

    // Solid metallic brass backing plate & rim thickness (cleanly cleared beneath concave subdial bowls)
    const backing = new THREE.Mesh(
      new THREE.CylinderGeometry(16.22, 16.22, 0.42, 72),
      mats.dialSubtleMetal
    );
    backing.rotation.x = Math.PI / 2;
    backing.position.z = 1.54;
    dialGroup.add(backing);

    // Two authentic brass dial feet pins on underside plugging into mainplate
    for (const [fx, fy] of [
      [-11.2, 6.4],
      [11.2, -6.4],
    ]) {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.35, 12),
        mats.brassDarkBarrel
      );
      foot.rotation.x = Math.PI / 2;
      foot.position.set(fx, fy, 0.92);
      dialGroup.add(foot);
    }

    // Raised 3D Applied Polished Rhodium Omega (Ω) Logo (Sapphire Sandwich signature!)
    const appliedOmega = createOmegaSymbolMesh(2.05, 0.24, mats.steelPolished);
    appliedOmega.position.set(0, 9.25, 2.34);
    dialGroup.add(appliedOmega);

    // Subtle raised dimensional 3D luminous hour batons catching grazing macro light
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2; // 0 = 12h (+Y)
      const isSub = h === 3 || h === 6 || h === 9;
      const is12 = h === 0;
      const rOuter = 13.72;
      const rInner = isSub ? 12.50 : is12 ? 11.55 : 11.22;
      const len = rOuter - rInner;
      const midR = (rOuter + rInner) * 0.5;

      const baton = new THREE.Mesh(
        new THREE.BoxGeometry(is12 ? 0.34 : 0.44, len, 0.08),
        mats.handLume
      );
      baton.position.set(Math.sin(a) * midR, Math.cos(a) * midR, 2.26);
      baton.rotation.z = -a;
      dialGroup.add(baton);
    }
  }
  groups['step_dial'] = dialGroup;

  // ── 12. CENTRAL BATON HOUR & MINUTE HANDS ────────────────────────────
  const mainHandsGroup = new THREE.Group();
  mainHandsGroup.name = 'hands_main';
  const hourHand = createBatonHand(9.9, 1.28, 2.4, false, mats);
  hourHand.position.set(0, 0, 2.84);
  mainHandsGroup.add(hourHand);

  const minuteHand = createBatonHand(14.55, 1.06, 2.8, true, mats);
  minuteHand.position.set(0, 0, 3.24);
  mainHandsGroup.add(minuteHand);
  groups['hands_main'] = mainHandsGroup;

  // ── 13. CENTRAL CHRONOGRAPH SECONDS HAND ─────────────────────────────
  const chronoHandGroup = new THREE.Group();
  chronoHandGroup.name = 'hand_chrono_sec';
  const chronoSecHand = createChronoSecondsHand(mats);
  chronoSecHand.position.set(0, 0, 3.68);
  chronoHandGroup.add(chronoSecHand);
  groups['hand_chrono_sec'] = chronoHandGroup;

  // ── 14. TRI-COMPAX SUBDIAL HANDS (9h / 3h / 6h) ──────────────────────
  const subHandsGroup = new THREE.Group();
  subHandsGroup.name = 'hands_subdials';

  const subRunningSecHand = createSubdialHand(mats);
  subRunningSecHand.position.set(-6.95, 0, 2.38);
  subHandsGroup.add(subRunningSecHand);

  const sub30MinHand = createSubdialHand(mats);
  sub30MinHand.position.set(6.95, 0, 2.38);
  subHandsGroup.add(sub30MinHand);

  const sub12HrHand = createSubdialHand(mats);
  sub12HrHand.position.set(0, -6.95, 2.38);
  subHandsGroup.add(sub12HrHand);

  groups['hands_subdials'] = subHandsGroup;

  return {
    groups,
    hourHand,
    minuteHand,
    chronoSecHand,
    subRunningSecHand,
    sub30MinHand,
    sub12HrHand,
  };
}
