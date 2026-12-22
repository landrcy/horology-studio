import * as THREE from 'three';
import type { WatchMaterials } from '../engine/materials';
import { createOmegaSymbolMesh } from '../engine/geometryHelpers';

export interface BraceletBuildResult {
  groups: Record<string, THREE.Group>;
  steelBraceletGroup: THREE.Object3D;
  leatherStrapGroup: THREE.Object3D;
  steelEndlinksGroup: THREE.Object3D;
  strapTopHalf: THREE.Object3D;
  strapBottomHalf: THREE.Object3D;
  endlinkTopHalf: THREE.Object3D;
  endlinkBottomHalf: THREE.Object3D;
}

/**
 * Evaluates a natural ergonomic wrist-loop curve starting from the lugs (t=0)
 * sweeping around to the folding clasp at z = -58 mm (leaving wide unobstructed exhibition caseback clearance!).
 */
function evalWristCurve(t: number, ySign: number): { pos: THREE.Vector3; tangent: THREE.Vector3 } {
  const p0 = new THREE.Vector3(0, 21.6 * ySign, -2.1);
  const p1 = new THREE.Vector3(0, 38.5 * ySign, -7.8);
  const p2 = new THREE.Vector3(0, 38.8 * ySign, -51.5);
  const p3 = new THREE.Vector3(0, 14.5 * ySign, -58.2);

  const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  return {
    pos: curve.getPoint(t),
    tangent: curve.getTangent(t).normalize(),
  };
}

/**
 * Builds one authentic 5-arched-links-per-row Moonwatch Sapphire Sandwich bracelet link:
 * [Brushed Outer] [Polished Thin Interlink] [Brushed Center] [Polished Thin Interlink] [Brushed Outer]
 */
function createFiveLinkRow(
  totalWidth: number,
  linkLen: number,
  thickness: number,
  mats: WatchMaterials
): THREE.Group {
  const row = new THREE.Group();

  // Authentic Ref. 310.30.42.50.01.002 Sapphire Sandwich width proportions:
  // Outer links: 27% each, Polished interlinks: 8% each, Center link: 30%
  const wOuter = totalWidth * 0.265;
  const wInter = totalWidth * 0.08;
  const wCenter = totalWidth * 0.29;
  const gap = 0.14;

  // Rounded arched link cross-section (extruded along X)
  const makeLinkBlock = (w: number, lenScale: number, thickScale: number, mat: THREE.Material) => {
    const L = linkLen * lenScale;
    const T = thickness * thickScale;
    const s = new THREE.Shape();
    const r = Math.min(T * 0.45, L * 0.35);
    s.moveTo(-L * 0.5 + r, -T * 0.5);
    s.lineTo(L * 0.5 - r, -T * 0.5);
    s.quadraticCurveTo(L * 0.5, -T * 0.5, L * 0.5, 0);
    s.quadraticCurveTo(L * 0.5, T * 0.5, L * 0.5 - r, T * 0.5);
    s.lineTo(-L * 0.5 + r, T * 0.5);
    s.quadraticCurveTo(-L * 0.5, T * 0.5, -L * 0.5, 0);
    s.quadraticCurveTo(-L * 0.5, -T * 0.5, -L * 0.5 + r, -T * 0.5);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(w - gap, 0.3),
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.12,
      bevelSegments: 1,
      curveSegments: 4,
    });
    // Rotate so length is along Y, thickness along Z, width along X
    geo.rotateY(Math.PI / 2);
    geo.translate(-(w - gap) * 0.5, 0, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Center brushed link (slightly proud & arched)
  const center = makeLinkBlock(wCenter, 0.94, 1.06, mats.steelBrushed);
  row.add(center);

  // Twin narrow mirror-polished intermediate links (Sapphire Sandwich signature!)
  const interOffset = wCenter * 0.5 + wInter * 0.5;
  for (const sgn of [-1, 1]) {
    const inter = makeLinkBlock(wInter, 0.88, 1.02, mats.steelPolished);
    inter.position.x = sgn * interOffset;
    row.add(inter);
  }

  // Wide brushed outer links
  const outerOffset = wCenter * 0.5 + wInter + wOuter * 0.5;
  for (const sgn of [-1, 1]) {
    const outer = makeLinkBlock(wOuter, 0.92, 0.98, mats.steelBrushed);
    outer.position.x = sgn * outerOffset;
    row.add(outer);

    // Subtle polished link screw-pin cap on side flank
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.16, 12),
      mats.steelPolished
    );
    pin.rotation.z = Math.PI / 2;
    pin.position.x = sgn * (totalWidth * 0.5 + 0.04);
    row.add(pin);
  }

  return row;
}

/**
 * Builds the contoured stitched black alligator leather strap (Ref. 310.33.42.50.01.002)
 * following the exact same wrist curve so users can toggle seamlessly between steel and leather.
 */
function buildLeatherStrapHalf(ySign: number, mats: WatchMaterials): THREE.Group {
  const g = new THREE.Group();
  const segs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringPts = 10;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const { pos, tangent } = evalWristCurve(t, ySign);
    // Outward normal in YZ plane
    const normal = new THREE.Vector3(0, -tangent.z * ySign, tangent.y * ySign).normalize();
    const width = 19.6 - t * 3.8; // tapers 19.6 mm -> 15.8 mm
    const thick = 3.8 - t * 1.1;  // padded thick near lugs, slim near clasp
    const hw = width * 0.5;
    const ht = thick * 0.5;

    // Padded convex leather profile (rounded top cushion, flat underside)
    const cross: [number, number][] = [
      [-hw, -ht * 0.4],
      [-hw * 0.92, ht * 0.45],
      [-hw * 0.45, ht * 1.05],
      [0, ht * 1.18],
      [hw * 0.45, ht * 1.05],
      [hw * 0.92, ht * 0.45],
      [hw, -ht * 0.4],
      [hw * 0.85, -ht * 0.85],
      [0, -ht * 0.9],
      [-hw * 0.85, -ht * 0.85],
    ];

    for (let k = 0; k < ringPts; k++) {
      const [lx, ln] = cross[k];
      const v = pos.clone().addScaledVector(normal, ln);
      positions.push(lx, v.y, v.z);
      uvs.push((lx + hw) / width, t * 2.2);
    }

    if (i < segs) {
      const a = i * ringPts;
      const b = (i + 1) * ringPts;
      for (let k = 0; k < ringPts; k++) {
        const kNext = (k + 1) % ringPts;
        if (ySign > 0) {
          indices.push(a + k, b + k, b + kNext, a + k, b + kNext, a + kNext);
        } else {
          indices.push(a + k, b + kNext, b + k, a + k, a + kNext, b + kNext);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const strapMesh = new THREE.Mesh(geo, mats.leatherAlligator);
  strapMesh.castShadow = true;
  strapMesh.receiveShadow = true;
  g.add(strapMesh);

  // Fine perimeter saddle stitching beads along both leather edges
  const stitchGeo = new THREE.CapsuleGeometry(0.14, 0.95, 4, 8);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const { pos, tangent } = evalWristCurve(t, ySign);
    const normal = new THREE.Vector3(0, -tangent.z * ySign, tangent.y * ySign).normalize();
    const width = 19.6 - t * 3.8;
    const thick = 3.8 - t * 1.1;

    for (const sgn of [-1, 1]) {
      const stitch = new THREE.Mesh(stitchGeo, mats.leatherStitch);
      const p = pos.clone().addScaledVector(normal, thick * 0.48);
      stitch.position.set(sgn * (width * 0.5 - 1.5), p.y, p.z);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      stitch.quaternion.copy(q);
      g.add(stitch);
    }
  }

  // Leather keeper loops near the 12h side
  if (ySign > 0) {
    for (const tk of [0.68, 0.80]) {
      const { pos, tangent } = evalWristCurve(tk, ySign);
      const w = 19.6 - tk * 3.8 + 1.4;
      const keeper = new THREE.Mesh(
        new THREE.BoxGeometry(w, 4.4, 5.2),
        mats.leatherAlligator
      );
      keeper.position.copy(pos);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      keeper.quaternion.copy(q);
      g.add(keeper);
    }
  }

  return g;
}

export function buildBraceletAssemblies(mats: WatchMaterials): BraceletBuildResult {
  const groups: Record<string, THREE.Group> = {};

  // ── 27. SOLID END-LINKS & TELESCOPIC SPRING BARS ─────────────────────
  const endlinksRoot = new THREE.Group();
  endlinksRoot.name = 'endlinks_bars';
  const endlinkTopHalf = new THREE.Group();
  const endlinkBottomHalf = new THREE.Group();
  const steelEndlinksGroup = new THREE.Group(); // proxy tracker toggled via userData

  const endlinkSteelMeshes: THREE.Object3D[] = [];

  for (const ySign of [-1, 1]) {
    const half = ySign > 0 ? endlinkTopHalf : endlinkBottomHalf;

    // Double-flanged stainless spring bar sitting squarely across 20 mm lugs
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 20.6, 16),
      mats.steelPolished
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 21.1 * ySign, -1.75);
    half.add(bar);

    for (const fx of [-8.8, 8.8]) {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(1.18, 1.18, 0.35, 12),
        mats.steelPolished
      );
      flange.rotation.z = Math.PI / 2;
      flange.position.set(fx, 21.1 * ySign, -1.75);
      half.add(flange);
    }

    // Solid sculpted 5-link steel end-link hugging the circular caseband
    const sel = createFiveLinkRow(19.8, 4.4, 3.6, mats);
    sel.position.set(0, 20.4 * ySign, -1.55);
    sel.rotation.x = ySign * 0.26;
    half.add(sel);
    endlinkSteelMeshes.push(sel);
  }
  endlinksRoot.add(endlinkTopHalf, endlinkBottomHalf);
  steelEndlinksGroup.userData.linkedObjects = endlinkSteelMeshes;
  groups['endlinks_bars'] = endlinksRoot;

  // ── 28. ARTICULATED 5-LINK STEEL BRACELET / LEATHER STRAP TOGGLE ─────
  const strapRoot = new THREE.Group();
  strapRoot.name = 'bracelet_strap';

  const strapTopHalf = new THREE.Group();
  const strapBottomHalf = new THREE.Group();
  const steelBraceletGroup = new THREE.Group();
  const leatherStrapGroup = new THREE.Group();

  const steelHalves: THREE.Object3D[] = [];
  const leatherHalves: THREE.Object3D[] = [];

  const rowsPerSide = 13;
  for (const ySign of [-1, 1]) {
    const parentHalf = ySign > 0 ? strapTopHalf : strapBottomHalf;
    const steelHalf = new THREE.Group();

    for (let i = 0; i < rowsPerSide; i++) {
      const t = (i + 0.45) / rowsPerSide;
      const { pos, tangent } = evalWristCurve(t, ySign);
      const width = 19.6 - t * 4.6;
      const row = createFiveLinkRow(width, 4.55, 3.25 - t * 0.35, mats);
      row.position.copy(pos);

      const normal = new THREE.Vector3(0, -tangent.z * ySign, tangent.y * ySign).normalize();
      const xAxis = new THREE.Vector3(1, 0, 0);
      const yAxis = tangent.clone().multiplyScalar(ySign);
      const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
      if (zAxis.dot(normal) < 0) zAxis.negate();
      const rotMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
      row.quaternion.setFromRotationMatrix(rotMat);

      steelHalf.add(row);
    }
    parentHalf.add(steelHalf);
    steelHalves.push(steelHalf);

    const leatherHalf = buildLeatherStrapHalf(ySign, mats);
    leatherHalf.visible = false;
    parentHalf.add(leatherHalf);
    leatherHalves.push(leatherHalf);
  }

  strapRoot.add(strapTopHalf, strapBottomHalf);
  steelBraceletGroup.userData.linkedObjects = steelHalves;
  leatherStrapGroup.userData.linkedObjects = leatherHalves;
  groups['bracelet_strap'] = strapRoot;

  // ── 29. RIBBED PUSH-BUTTON FOLDING CLASP ─────────────────────────────
  const claspGroup = new THREE.Group();
  claspGroup.name = 'clasp';
  {
    const claspZ = -58.5;
    const claspW = 16.8;
    const claspL = 30.5;

    // Outer vintage ribbed brushed steel clasp cover
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(claspW, claspL, 2.2),
      mats.steelBrushed
    );
    cover.position.set(0, 0, claspZ - 0.8);
    cover.castShadow = true;
    cover.receiveShadow = true;
    claspGroup.add(cover);

    // Signature Moonwatch 3861 parallel longitudinal machined ribs across cover
    for (let r = -3; r <= 3; r++) {
      if (Math.abs(r) <= 1) continue;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, claspL - 3.0, 0.38),
        mats.steelPolished
      );
      rib.position.set(r * 2.15, 0, claspZ - 1.98);
      claspGroup.add(rib);
    }

    // Polished side bevel rails
    for (const sgn of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, claspL + 0.4, 3.6),
        mats.steelPolished
      );
      rail.position.set(sgn * (claspW * 0.5 - 0.3), 0, claspZ + 0.2);
      claspGroup.add(rail);

      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 5.2, 2.0),
        mats.steelPolished
      );
      btn.position.set(sgn * (claspW * 0.5 + 0.55), 8.2, claspZ + 0.2);
      claspGroup.add(btn);
    }

    // Raised polished 3D Ω emblem on the clasp outer lid
    const claspOmega = createOmegaSymbolMesh(4.6, 0.42, mats.steelPolished);
    claspOmega.rotation.x = Math.PI;
    claspOmega.position.set(0, 0, claspZ - 2.08);
    claspGroup.add(claspOmega);

    // Internal articulated brushed deployant scissor blades
    const innerBlade = new THREE.Mesh(
      new THREE.BoxGeometry(claspW - 2.6, claspL - 2.2, 1.05),
      mats.steelBrushed
    );
    innerBlade.position.set(0, 0, claspZ + 1.45);
    claspGroup.add(innerBlade);
  }
  groups['clasp'] = claspGroup;

  return {
    groups,
    steelBraceletGroup,
    leatherStrapGroup,
    steelEndlinksGroup,
    strapTopHalf,
    strapBottomHalf,
    endlinkTopHalf,
    endlinkBottomHalf,
  };
}
