import * as THREE from 'three';
import type { WatchMaterials } from '../engine/materials';
import { createOmegaSymbolMesh, createSlottedScrewMesh } from '../engine/geometryHelpers';

export interface ExteriorBuildResult {
  groups: Record<string, THREE.Group>;
  crownAssembly: THREE.Object3D;
  crownKnob: THREE.Object3D;
  pusherStartCap: THREE.Object3D;
  pusherResetCap: THREE.Object3D;
}

/**
 * Helper to apply clean planar XY UV mapping over [-maxR, +maxR] to ring/lathe geometry
 */
function applyPlanarXYUVs(geom: THREE.BufferGeometry, maxR: number, flipX = false): void {
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = 0.5 + ((flipX ? -x : x) / (maxR * 2));
    const v = 0.5 + (y / (maxR * 2));
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

/**
 * Builds an authentic Speedmaster twisted lyre lug curving from the circular midcase
 * smoothly down toward the wrist with both brushed upper surface and mirror-polished
 * inward-twisting lyre bevel.
 */
function createLyreLug(
  xSign: number,
  ySign: number,
  mats: WatchMaterials
): THREE.Group {
  const g = new THREE.Group();

  // Sculpted lug body via multi-section lofted buffer geometry
  // x runs from inner lug wall (10.0) to outer case edge (14.4 -> tapering to 12.7 at tip)
  // y runs from 16.2 (merged into midcase) out to 23.75 (exact 47.50 mm lug-to-lug!)
  const steps = 16;
  const profilePts = 8; // closed octagon cross-section with crisp chamfer bevels!

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = case root inside midcase, 1 = lug tip
    const y = (14.2 + t * 9.55) * ySign;
    // Lug gracefully arches downward toward -Z
    const dropZ = -Math.pow(t, 1.65) * 4.10;
    // Height tapers smoothly toward lug tip
    const zTop = 2.38 - t * 1.12 + dropZ;
    const zBot = -2.85 + t * 0.98 + dropZ * 0.72;
    const zMid = (zTop + zBot) * 0.5;

    // Inner face sits flush at x = 10.0 (exact 20 mm lug width); outer stays strictly inside circular midcase contour (sqrt(19.6^2 - 14.2^2) ≈ 13.52)
    const xIn = 10.02;
    const xOut = 13.48 - Math.pow(t, 1.1) * 1.05;
    // Signature Omega twisted lyre facet: inner-top chamfer widens cleanly toward the tip
    const lyreTwist = 0.48 + t * 1.05;
    const outerBevel = 0.42 + (1 - t) * 0.28;

    // 8 cross-section points around perimeter (CCW)
    const ring: [number, number][] = [
      [xIn + lyreTwist, zTop],
      [xOut - outerBevel, zTop],
      [xOut, zTop - outerBevel * 0.85],
      [xOut, zBot + 0.52],
      [xOut - 0.48, zBot],
      [xIn + 0.42, zBot],
      [xIn, zBot + 0.48],
      [xIn, zMid + (zTop - zMid) * 0.35],
    ];

    for (const [rx, rz] of ring) {
      positions.push(rx * xSign, y, rz);
    }

    if (i < steps) {
      const a = i * profilePts;
      const b = (i + 1) * profilePts;
      for (let p = 0; p < profilePts; p++) {
        const pNext = (p + 1) % profilePts;
        if (xSign * ySign > 0) {
          indices.push(a + p, b + p, b + pNext);
          indices.push(a + p, b + pNext, a + pNext);
        } else {
          indices.push(a + p, b + pNext, b + p);
          indices.push(a + p, a + pNext, b + pNext);
        }
      }
    }
  }

  // Cap the lug tip cleanly
  const tipBase = steps * profilePts;
  const tipCenterIdx = positions.length / 3;
  let cx = 0, cy = 0, cz = 0;
  for (let p = 0; p < profilePts; p++) {
    cx += positions[(tipBase + p) * 3];
    cy += positions[(tipBase + p) * 3 + 1];
    cz += positions[(tipBase + p) * 3 + 2];
  }
  positions.push(cx / profilePts, cy / profilePts + 0.14 * ySign, cz / profilePts);
  for (let p = 0; p < profilePts; p++) {
    const pNext = (p + 1) % profilePts;
    if (xSign * ySign > 0) {
      indices.push(tipBase + p, tipCenterIdx, tipBase + pNext);
    } else {
      indices.push(tipBase + p, tipBase + pNext, tipCenterIdx);
    }
  }

  const lugGeo = new THREE.BufferGeometry();
  lugGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  lugGeo.setIndex(indices);
  lugGeo.computeVertexNormals();
  const lugMesh = new THREE.Mesh(lugGeo, mats.steelBrushed);
  lugMesh.castShadow = true;
  lugMesh.receiveShadow = true;
  g.add(lugMesh);

  // Mirror-polished signature Speedmaster twisted lyre chamfer strip running along the inner-top ridge
  const chamferPos: number[] = [];
  const chamferIdx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (14.4 + t * 9.35) * ySign;
    const dropZ = -Math.pow(t, 1.65) * 4.10;
    const zTop = 2.40 - t * 1.12 + dropZ;
    const zBot = -2.85 + t * 0.98 + dropZ * 0.72;
    const zMid = (zTop + zBot) * 0.5;
    const xIn = 10.0;
    const lyreTwist = 0.50 + t * 1.08;

    chamferPos.push(
      (xIn + lyreTwist) * xSign, y, zTop + 0.03,
      xIn * xSign, y, zMid + (zTop - zMid) * 0.36
    );
    if (i < steps) {
      const a = i * 2;
      const b = (i + 1) * 2;
      if (xSign * ySign > 0) {
        chamferIdx.push(a, a + 1, b + 1, a, b + 1, b);
      } else {
        chamferIdx.push(a, b + 1, a + 1, a, b, b + 1);
      }
    }
  }
  const chGeo = new THREE.BufferGeometry();
  chGeo.setAttribute('position', new THREE.Float32BufferAttribute(chamferPos, 3));
  chGeo.setIndex(chamferIdx);
  chGeo.computeVertexNormals();
  const chMesh = new THREE.Mesh(chGeo, mats.steelPolished);
  g.add(chMesh);

  return g;
}

export function buildExteriorAssemblies(mats: WatchMaterials): ExteriorBuildResult {
  const groups: Record<string, THREE.Group> = {};

  // ── 1. BOX-DOMED FRONT SAPPHIRE CRYSTAL ──────────────────────────────
  const frontCrystalGroup = new THREE.Group();
  frontCrystalGroup.name = 'front_crystal';
  {
    // Authentic box-section Speedmaster Sapphire profile (Lathe rotates around Y -> rotate X by +PI/2 so axis is Z)
    const pts: THREE.Vector2[] = [];
    // Inner underside starting near center (leaving thick optical sapphire shell)
    const domeSteps = 22;
    for (let i = 0; i <= domeSteps; i++) {
      const t = i / domeSteps;
      const r = t * 15.35;
      const z = 6.28 - Math.pow(t, 2.15) * 1.25;
      pts.push(new THREE.Vector2(r, z));
    }
    // Inner vertical box wall descending into gasket seat
    pts.push(new THREE.Vector2(15.65, 4.90));
    pts.push(new THREE.Vector2(15.65, 4.08));
    // Seat foot bottom
    pts.push(new THREE.Vector2(16.48, 4.08));
    // Iconic vertical box-sapphire exterior flank rising above bezel!
    pts.push(new THREE.Vector2(16.48, 5.55));
    // Crisp chamfer shoulder (gives the signature Moonwatch sapphire halo!)
    pts.push(new THREE.Vector2(16.22, 5.95));
    pts.push(new THREE.Vector2(15.65, 6.22));
    // Outer gently curved sapphire dome rising to apex z = 7.50 mm
    for (let i = domeSteps; i >= 0; i--) {
      const t = i / domeSteps;
      const r = t * 15.65;
      const z = 7.50 - Math.pow(t, 2.05) * 1.28;
      pts.push(new THREE.Vector2(r, z));
    }

    const crystalGeo = new THREE.LatheGeometry(pts, 96);
    crystalGeo.rotateX(Math.PI / 2);
    const crystalMesh = new THREE.Mesh(crystalGeo, mats.sapphireFront);
    crystalMesh.renderOrder = 6;
    frontCrystalGroup.add(crystalMesh);

    // Subtle crisp optical halo ring right along the beveled sapphire shoulder
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(16.12, 0.14, 12, 96),
      new THREE.MeshPhysicalMaterial({
        color: '#e5f0ff',
        roughness: 0.18,
        metalness: 0.05,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    haloRing.position.z = 5.88;
    frontCrystalGroup.add(haloRing);
  }
  groups['front_crystal'] = frontCrystalGroup;

  // ── 2. FRONT CRYSTAL COMPRESSION GASKET ──────────────────────────────
  const frontGasketGroup = new THREE.Group();
  frontGasketGroup.name = 'front_gasket';
  {
    const gPts = [
      new THREE.Vector2(16.32, 3.85),
      new THREE.Vector2(16.82, 3.85),
      new THREE.Vector2(16.82, 4.78),
      new THREE.Vector2(16.48, 4.78),
      new THREE.Vector2(16.48, 4.10),
      new THREE.Vector2(16.32, 4.10),
      new THREE.Vector2(16.32, 3.85),
    ];
    const gGeo = new THREE.LatheGeometry(gPts, 72);
    gGeo.rotateX(Math.PI / 2);
    frontGasketGroup.add(new THREE.Mesh(gGeo, mats.gasketWhite));
  }
  groups['front_gasket'] = frontGasketGroup;

  // ── 7. FIXED TACHYMÈTRE BASE-500 BEZEL (DON) ─────────────────────────
  const bezelGroup = new THREE.Group();
  bezelGroup.name = 'bezel';
  {
    // Machined 316L steel retaining bezel frame with recessed step seat for black anodized insert
    const framePts = [
      new THREE.Vector2(16.58, 2.90),
      new THREE.Vector2(19.88, 2.90),
      new THREE.Vector2(19.94, 3.55),
      new THREE.Vector2(19.76, 4.24),
      new THREE.Vector2(19.48, 4.26),
      new THREE.Vector2(19.44, 3.92),
      new THREE.Vector2(16.64, 4.28),
      new THREE.Vector2(16.58, 4.28),
      new THREE.Vector2(16.58, 2.90),
    ];
    const frameGeo = new THREE.LatheGeometry(framePts, 72);
    frameGeo.rotateX(Math.PI / 2);
    const frameMesh = new THREE.Mesh(frameGeo, mats.steelPolished);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    bezelGroup.add(frameMesh);

    // Anodized matte black aluminum angled tachymeter insert!
    // IMPORTANT: Lathe top face goes OUTER -> INNER (19.46 -> 16.65) so normals face +Z cleanly!
    const insertPts = [
      new THREE.Vector2(16.65, 4.30),
      new THREE.Vector2(19.46, 3.96),
      new THREE.Vector2(19.46, 4.22),
      new THREE.Vector2(16.65, 4.58),
      new THREE.Vector2(16.65, 4.30),
    ];
    const insertGeo = new THREE.LatheGeometry(insertPts, 72);
    insertGeo.rotateX(Math.PI / 2);
    applyPlanarXYUVs(insertGeo, 19.62, false);
    const insertMesh = new THREE.Mesh(insertGeo, mats.bezelInsert);
    insertMesh.castShadow = true;
    insertMesh.receiveShadow = true;
    bezelGroup.add(insertMesh);
  }
  groups['bezel'] = bezelGroup;

  // ── 3. ASYMMETRIC 316L MIDCASE & TWISTED LYRE LUGS ──────────────────
  const midcaseGroup = new THREE.Group();
  midcaseGroup.name = 'midcase';
  {
    // Asymmetric Speedmaster caseband contour:
    // Left half (-X): pure circular R = 19.62 mm
    // Right half (+X): iconic asymmetric bulge flaring smoothly to R = 21.6 mm around 2h–4h to guard pushers & crown!
    const outerShape = new THREE.Shape();
    const segs = 72;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2; // 0 = +X (3 o'clock crown)
      const cosA = Math.cos(a);
      const bulge =
        cosA > 0
          ? Math.pow(cosA, 2.2) * 1.98 * (1 - 0.14 * Math.exp(-Math.pow(a > Math.PI ? a - Math.PI * 2 : a, 2) / 0.04))
          : 0;
      const r = 19.62 + bulge;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) outerShape.moveTo(x, y);
      else outerShape.lineTo(x, y);
    }
    outerShape.closePath();

    // Central movement & dial circular bore (R = 16.36 mm)
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 16.36, 0, Math.PI * 2, true);
    outerShape.holes.push(innerHole);

    const caseGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 5.55,
      bevelEnabled: true,
      bevelThickness: 0.48,
      bevelSize: 0.42,
      bevelSegments: 2,
      curveSegments: 24,
    });
    caseGeo.translate(0, 0, -3.15);
    const caseMesh = new THREE.Mesh(caseGeo, mats.steelBrushed);
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    midcaseGroup.add(caseMesh);

    // Polished top case shoulder bevel ring
    const topShoulderPts = [
      new THREE.Vector2(16.36, 2.55),
      new THREE.Vector2(19.55, 2.55),
      new THREE.Vector2(19.72, 2.88),
      new THREE.Vector2(16.60, 2.95),
      new THREE.Vector2(16.36, 2.95),
    ];
    const shoulderGeo = new THREE.LatheGeometry(topShoulderPts, 72);
    shoulderGeo.rotateX(Math.PI / 2);
    const shoulderMesh = new THREE.Mesh(shoulderGeo, mats.steelPolished);
    midcaseGroup.add(shoulderMesh);

    // Internal steel case tubes for crown (3h) and pushers (2h, 4h)
    const tubeGeo = new THREE.CylinderGeometry(1.45, 1.45, 3.8, 20);
    tubeGeo.rotateZ(Math.PI / 2);
    const crownTube = new THREE.Mesh(tubeGeo, mats.steelPolished);
    crownTube.position.set(19.4, 0, -0.35);
    midcaseGroup.add(crownTube);

    for (const deg of [31, -31]) {
      const rad = (deg * Math.PI) / 180;
      const pTube = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.55, 3.2, 20),
        mats.steelPolished
      );
      pTube.rotation.z = rad - Math.PI / 2;
      pTube.position.set(Math.cos(rad) * 19.5, Math.sin(rad) * 19.5, -0.35);
      midcaseGroup.add(pTube);
    }

    // Four authentic twisted lyre lugs (12h-L, 12h-R, 6h-L, 6h-R)
    midcaseGroup.add(createLyreLug(-1, 1, mats));
    midcaseGroup.add(createLyreLug(1, 1, mats));
    midcaseGroup.add(createLyreLug(-1, -1, mats));
    midcaseGroup.add(createLyreLug(1, -1, mats));
  }
  groups['midcase'] = midcaseGroup;

  // ── 4. MOVEMENT CASING SPACER RING ───────────────────────────────────
  const spacerGroup = new THREE.Group();
  spacerGroup.name = 'spacer_ring';
  {
    const sPts = [
      new THREE.Vector2(13.55, -2.55),
      new THREE.Vector2(16.28, -2.55),
      new THREE.Vector2(16.28, 1.35),
      new THREE.Vector2(14.35, 1.35),
      new THREE.Vector2(14.35, 0.55),
      new THREE.Vector2(13.55, 0.55),
      new THREE.Vector2(13.55, -2.55),
    ];
    const sGeo = new THREE.LatheGeometry(sPts, 64);
    sGeo.rotateX(Math.PI / 2);
    spacerGroup.add(new THREE.Mesh(sGeo, mats.steelBrushed));

    // Twin casing clamp tabs + screws at 11h and 5h
    for (const aDeg of [125, -55]) {
      const rad = (aDeg * Math.PI) / 180;
      const tab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.45), mats.steelSatinLever);
      tab.position.set(Math.cos(rad) * 14.3, Math.sin(rad) * 14.3, -2.65);
      tab.rotation.z = rad;
      spacerGroup.add(tab);

      const screw = createSlottedScrewMesh(0.55, 0.35, mats, rad);
      screw.position.set(Math.cos(rad) * 14.8, Math.sin(rad) * 14.8, -2.85);
      spacerGroup.add(screw);
    }
  }
  groups['spacer_ring'] = spacerGroup;

  // ── 5. CASEBACK VITON O-RING GASKET ──────────────────────────────────
  const cbGasketGroup = new THREE.Group();
  cbGasketGroup.name = 'caseback_gasket';
  {
    const oRing = new THREE.Mesh(
      new THREE.TorusGeometry(17.55, 0.42, 14, 64),
      mats.gasketBlack
    );
    oRing.position.z = -3.65;
    cbGasketGroup.add(oRing);
  }
  groups['caseback_gasket'] = cbGasketGroup;

  // ── 6. DOUBLE-STEP EXHIBITION SAPPHIRE CASEBACK ──────────────────────
  const casebackGroup = new THREE.Group();
  casebackGroup.name = 'caseback';
  {
    // Double-bevel stainless steel threaded screw-in ring
    const cbPts = [
      new THREE.Vector2(13.65, -3.55),
      new THREE.Vector2(18.55, -3.55),
      new THREE.Vector2(18.55, -3.95),
      new THREE.Vector2(19.62, -3.95),
      new THREE.Vector2(19.62, -4.45),
      new THREE.Vector2(18.45, -5.05),
      new THREE.Vector2(15.65, -5.22),
      new THREE.Vector2(14.05, -5.58),
      new THREE.Vector2(13.65, -5.58),
      new THREE.Vector2(13.65, -3.55),
    ];
    const cbGeo = new THREE.LatheGeometry(cbPts, 72);
    cbGeo.rotateX(Math.PI / 2);
    applyPlanarXYUVs(cbGeo, 19.65, true);
    const cbMesh = new THREE.Mesh(cbGeo, mats.casebackRing);
    cbMesh.castShadow = true;
    cbMesh.receiveShadow = true;
    casebackGroup.add(cbMesh);

    // 6 authentic watchmaker caseback wrench notches cleanly recessed inside the outer step (never protruding!)
    for (let i = 0; i < 6; i++) {
      const rad = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const notch = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.85, 0.22),
        mats.steelDark
      );
      notch.position.set(Math.cos(rad) * 18.05, Math.sin(rad) * 18.05, -4.96);
      notch.rotation.z = rad;
      casebackGroup.add(notch);
    }

    // Flat Sapphire Exhibition Crystal Window (Ø 27.6 mm)
    const backSapphire = new THREE.Mesh(
      new THREE.CylinderGeometry(13.85, 13.85, 1.05, 64),
      mats.sapphireBack
    );
    backSapphire.rotation.x = Math.PI / 2;
    backSapphire.position.z = -5.02;
    backSapphire.renderOrder = 5;
    casebackGroup.add(backSapphire);
  }
  groups['caseback'] = casebackGroup;

  // ── 8. SIGNED WINDING CROWN & STEEL STEM ─────────────────────────────
  const crownGroup = new THREE.Group();
  crownGroup.name = 'crown_stem';
  const crownAssembly = new THREE.Group();
  const crownKnob = new THREE.Group();
  {
    crownAssembly.position.set(0, 0, -0.35);

    // Hardened carbon steel winding stem (ø 1.00 mm) entering from x=21 down to x=8.2
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 12.8, 16),
      mats.steelPolished
    );
    stem.rotation.z = Math.PI / 2;
    stem.position.x = 14.6;
    crownKnob.add(stem);

    // Square sliding-clutch section of stem
    const squareStem = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.72, 0.72),
      mats.steelDark
    );
    squareStem.position.x = 11.4;
    crownKnob.add(squareStem);

    // Knurled 316L Crown Body (Ø 6.6 mm, 24 radial flutes!)
    const crownRadius = 3.30;
    const crownDepth = 3.35;
    const crownX = 22.8;

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(crownRadius - 0.18, crownRadius - 0.14, crownDepth, 48),
      mats.steelPolished
    );
    core.rotation.z = Math.PI / 2;
    core.position.x = crownX;
    core.userData.interactiveAction = 'crown';
    crownKnob.add(core);

    // Domed outer cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(crownRadius - 0.35, crownRadius - 0.08, 0.55, 48),
      mats.steelPolished
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.x = crownX + crownDepth * 0.5 + 0.12;
    cap.userData.interactiveAction = 'crown';
    crownKnob.add(cap);

    // 24 crisp radial knurled flutes around crown perimeter
    const fluteGeo = new THREE.CylinderGeometry(0.22, 0.22, crownDepth - 0.35, 8);
    fluteGeo.rotateZ(Math.PI / 2);
    for (let f = 0; f < 24; f++) {
      const a = (f / 24) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, mats.steelBrushed);
      flute.position.set(
        crownX,
        Math.cos(a) * (crownRadius - 0.05),
        Math.sin(a) * (crownRadius - 0.05)
      );
      flute.userData.interactiveAction = 'crown';
      crownKnob.add(flute);
    }

    // Raised 3D polished Omega (Ω) crest on crown outer face
    const crownOmega = createOmegaSymbolMesh(2.5, 0.28, mats.steelPolished);
    crownOmega.rotation.y = Math.PI / 2;
    crownOmega.position.set(crownX + crownDepth * 0.5 + 0.42, 0, 0);
    crownOmega.userData.interactiveAction = 'crown';
    crownKnob.add(crownOmega);

    crownAssembly.add(crownKnob);
    crownGroup.add(crownAssembly);
  }
  groups['crown_stem'] = crownGroup;

  // ── 9 & 10. CHRONOGRAPH PUSHERS (2h Start/Stop & 4h Reset) ──────────
  const buildPusher = (
    name: string,
    angleDeg: number,
    action: 'start_stop' | 'reset'
  ): { root: THREE.Group; capGroup: THREE.Group } => {
    const root = new THREE.Group();
    root.name = name;
    const rad = (angleDeg * Math.PI) / 180;

    const orient = new THREE.Group();
    orient.position.set(0, 0, -0.35);
    orient.rotation.z = rad;

    // Stationary inner steel sleeve & coiled return spring
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 2.8, 24),
      mats.steelBrushed
    );
    sleeve.rotation.z = Math.PI / 2;
    sleeve.position.x = 18.8;
    orient.add(sleeve);

    // Coiled return spring coils around internal rod
    for (let c = 0; c < 6; c++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.14, 8, 20),
        mats.steelDark
      );
      coil.rotation.y = Math.PI / 2;
      coil.position.x = 16.5 + c * 0.52;
      orient.add(coil);
    }

    // Moving plunger cap + inner actuation rod (depresses inward along -X in local frame!)
    const capGroup = new THREE.Group();

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 7.2, 16),
      mats.steelPolished
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.x = 16.6;
    capGroup.add(rod);

    // Brushed cylindrical pusher neck
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.65, 2.0, 32),
      mats.steelBrushed
    );
    neck.rotation.z = Math.PI / 2;
    neck.position.x = 21.3;
    neck.userData.interactiveAction = action;
    capGroup.add(neck);

    // Signature flat-capped mirror-polished Moonwatch mushroom pusher head (Ø 4.6 mm)
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(2.30, 2.26, 2.15, 40),
      mats.steelPolished
    );
    head.rotation.z = Math.PI / 2;
    head.position.x = 22.85;
    head.castShadow = true;
    head.userData.interactiveAction = action;
    capGroup.add(head);

    // Beveled outer flat face
    const capBevel = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.30, 0.32, 40),
      mats.steelPolished
    );
    capBevel.rotation.z = Math.PI / 2;
    capBevel.position.x = 24.06;
    capBevel.userData.interactiveAction = action;
    capGroup.add(capBevel);

    orient.add(capGroup);
    root.add(orient);
    return { root, capGroup };
  };

  const pStart = buildPusher('pusher_start', 31, 'start_stop');
  const pReset = buildPusher('pusher_reset', -31, 'reset');
  groups['pusher_start'] = pStart.root;
  groups['pusher_reset'] = pReset.root;

  return {
    groups,
    crownAssembly,
    crownKnob,
    pusherStartCap: pStart.capGroup,
    pusherResetCap: pReset.capGroup,
  };
}
