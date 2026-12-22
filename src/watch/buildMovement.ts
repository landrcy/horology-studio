import * as THREE from 'three';
import type { WatchMaterials } from '../engine/materials';
import {
  createCoAxialEscapeWheelMesh,
  createHeartCamGeometry,
  createRubyJewelMesh,
  createSlottedScrewMesh,
  createSpiralRibbonGeometry,
  createSpurGearGeometry,
} from '../engine/geometryHelpers';

export interface MovementBuildResult {
  groups: Record<string, THREE.Group>;
  mainspringDrum: THREE.Object3D;
  mainspringSpiral: THREE.Object3D;
  ratchetWheel: THREE.Object3D;
  crownWheel: THREE.Object3D;
  centerWheel: THREE.Object3D;
  thirdWheel: THREE.Object3D;
  fourthWheel: THREE.Object3D;
  chronoDrivingWheel: THREE.Object3D;
  coAxialWheel: THREE.Object3D;
  palletFork: THREE.Object3D;
  balanceWheel: THREE.Object3D;
  si14Hairspring: THREE.Object3D;
  chronoRunnerWheel: THREE.Object3D;
  couplingYoke: THREE.Object3D;
  couplingWheel: THREE.Object3D;
  switchingCam: THREE.Object3D;
  operatingLever: THREE.Object3D;
  brakeLever: THREE.Object3D;
  resetHammer: THREE.Object3D;
  minuteCounterWheel: THREE.Object3D;
  hourCounterWheel: THREE.Object3D;
}

/**
 * Helper to apply clean planar XY UV mapping over [-halfSpan..+halfSpan] (flipped X for caseback view)
 */
function applyMovementBridgeUVs(geom: THREE.BufferGeometry, halfSpan = 13.5): void {
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Caseback faces -Z: viewing from -Z puts +X on the left and -X on the right!
    uvs[i * 2] = 0.5 - x / (halfSpan * 2);
    uvs[i * 2 + 1] = 0.5 + y / (halfSpan * 2);
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export function buildMovementAssemblies(mats: WatchMaterials): MovementBuildResult {
  const groups: Record<string, THREE.Group> = {};

  // ── 21. JEWELLED MAINPLATE & DIAL-SIDE KEYLESS WORKS ─────────────────
  const mainplateGroup = new THREE.Group();
  mainplateGroup.name = 'mainplate';
  {
    const plateShape = new THREE.Shape();
    plateShape.absarc(0, 0, 13.50, 0, Math.PI * 2, false);

    // Machined lightening/balance recess cutout around balance wheel area (+4.4, -6.2)
    const balHole = new THREE.Path();
    balHole.absarc(4.4, -6.2, 3.85, 0, Math.PI * 2, true);
    plateShape.holes.push(balHole);

    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelSize: 0.10,
      bevelThickness: 0.10,
      bevelSegments: 2,
      curveSegments: 64,
    });
    plateGeo.translate(0, 0, 0.35);
    applyMovementBridgeUVs(plateGeo, 13.5);
    const plateMesh = new THREE.Mesh(plateGeo, mats.rhodiumPerlage);
    plateMesh.castShadow = true;
    plateMesh.receiveShadow = true;
    mainplateGroup.add(plateMesh);

    // Lower balance bridge floor backing under the balance recess (gives depth + lower ruby jewel!)
    const balFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.32, 32),
      mats.rhodiumPerlage
    );
    balFloor.rotation.x = Math.PI / 2;
    balFloor.position.set(4.4, -6.2, 1.15);
    mainplateGroup.add(balFloor);

    // Lower ruby bearing jewels embedded across the mainplate
    const plateJewels: [number, number, number][] = [
      [0, 0, 0.72],
      [-4.2, 3.3, 0.55],
      [-6.95, 0, 0.62],
      [-2.6, -6.3, 0.50],
      [0.5, -6.5, 0.44],
      [4.4, -6.2, 0.78],
      [6.95, 0, 0.58],
    ];
    for (const [jx, jy, jr] of plateJewels) {
      const jewel = createRubyJewelMesh(jr, mats);
      jewel.position.set(jx, jy, 0.36);
      mainplateGroup.add(jewel);
    }

    // Dial-Side Keyless Works & Motion Works (visible when dial separates!)
    // Center Brass Hour Wheel + Steel Minute Wheel
    const hourWheel = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 3.15, teeth: 48, thickness: 0.35, spokes: 4 }),
      mats.brassGoldGear
    );
    hourWheel.position.set(0, 0, 1.48);
    mainplateGroup.add(hourWheel);

    const minuteWheel = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.35, teeth: 36, thickness: 0.35, spokes: 4 }),
      mats.steelSatinLever
    );
    minuteWheel.position.set(4.6, 2.2, 1.48);
    mainplateGroup.add(minuteWheel);

    // Winding pinion + sliding clutch aligned along 3h stem axis (y=0, x=8.2..11.2)
    const windingPinion = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 1.55, teeth: 18, thickness: 1.1, spokes: 0 }),
      mats.steelDark
    );
    windingPinion.rotation.y = Math.PI / 2;
    windingPinion.position.set(10.5, 0, 0.55);
    mainplateGroup.add(windingPinion);

    const slidingClutch = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 1.45, teeth: 16, thickness: 1.0, spokes: 0 }),
      mats.steelSatinLever
    );
    slidingClutch.rotation.y = Math.PI / 2;
    slidingClutch.position.set(8.9, 0, 0.55);
    mainplateGroup.add(slidingClutch);

    // Setting Lever & Yoke Spring on dial-side 3h sector
    const settingLever = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.05, 0.28),
      mats.steelSatinLever
    );
    settingLever.position.set(9.2, -2.5, 1.48);
    settingLever.rotation.z = 0.36;
    mainplateGroup.add(settingLever);

    // Perimeter movement rim ring & mounting pillar posts
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 1.8, 14),
        mats.steelPolished
      );
      post.rotation.x = Math.PI / 2;
      post.position.set(Math.cos(a) * 12.1, Math.sin(a) * 12.1, -0.45);
      mainplateGroup.add(post);
    }
  }
  groups['mainplate'] = mainplateGroup;

  // ── 22. MAINSPRING BARREL & COILED ALLOY MAINSPRING ──────────────────
  const barrelGroup = new THREE.Group();
  barrelGroup.name = 'mainspring_barrel';
  const mainspringDrum = new THREE.Group();
  const mainspringSpiral = new THREE.Group();
  {
    const bx = 3.2;
    const by = 5.6;
    mainspringDrum.position.set(bx, by, -0.35);

    // Toothed brass mainspring barrel wheel (Ø 10.6 mm, 76 fine teeth)
    const barrelGear = new THREE.Mesh(
      createSpurGearGeometry({
        outerRadius: 5.32,
        teeth: 76,
        toothDepth: 0.28,
        thickness: 0.45,
        spokes: 0,
        boreRadius: 1.05,
      }),
      mats.brassGoldGear
    );
    barrelGear.position.z = 0.55;
    mainspringDrum.add(barrelGear);

    // Hollow cylindrical barrel wall rim (allows seeing coiled mainspring inside!)
    const wallPts = [
      new THREE.Vector2(4.65, -0.78),
      new THREE.Vector2(5.05, -0.78),
      new THREE.Vector2(5.05, 0.72),
      new THREE.Vector2(4.65, 0.72),
      new THREE.Vector2(4.65, -0.78),
    ];
    const wallGeo = new THREE.LatheGeometry(wallPts, 64);
    wallGeo.rotateX(Math.PI / 2);
    mainspringDrum.add(new THREE.Mesh(wallGeo, mats.brassDarkBarrel));

    // Recessed bottom floor & partially-open cutaway cover lip so mainspring ribbon shines!
    const barrelFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.85, 4.85, 0.22, 48),
      mats.brassDarkBarrel
    );
    barrelFloor.rotation.x = Math.PI / 2;
    barrelFloor.position.z = 0.62;
    mainspringDrum.add(barrelFloor);

    const coverLip = new THREE.Mesh(
      new THREE.RingGeometry(3.85, 5.02, 56),
      mats.brassGoldGear
    );
    coverLip.position.z = -0.79;
    coverLip.rotation.y = Math.PI;
    mainspringDrum.add(coverLip);

    // Coiled 10.5-turn Nivaflex Antimagnetic Alloy Mainspring Ribbon inside drum!
    const springGeo = createSpiralRibbonGeometry({
      innerRadius: 1.35,
      outerRadius: 4.52,
      turns: 10.5,
      ribbonThickness: 0.13,
      ribbonHeight: 1.08,
      segmentsPerTurn: 44,
    });
    const springMesh = new THREE.Mesh(springGeo, mats.mainspringRibbon);
    mainspringSpiral.add(springMesh);

    // Central hardened steel barrel arbor
    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 2.25, 24),
      mats.steelPolished
    );
    arbor.rotation.x = Math.PI / 2;
    mainspringSpiral.add(arbor);

    mainspringDrum.add(mainspringSpiral);
    barrelGroup.add(mainspringDrum);
  }
  groups['mainspring_barrel'] = barrelGroup;

  // ── 23. BARREL & TRAIN BRIDGE W/ RATCHET & CROWN WHEELS ──────────────
  const barrelBridgeGroup = new THREE.Group();
  barrelBridgeGroup.name = 'barrel_bridge';
  const ratchetWheel = new THREE.Group();
  const crownWheel = new THREE.Group();
  {
    // Authentic sweeping Calibre 3861 Barrel & Train Bridge shape covering upper & left sectors
    // Leaves bottom-right (+4.4, -6.2) wide open for the exposed free-sprung balance wheel!
    const bShape = new THREE.Shape();
    bShape.moveTo(-12.6, 2.2);
    bShape.absarc(0, 0, 12.85, Math.PI * 0.94, Math.PI * 0.04, true); // sweeps top 10h -> 12h -> 3h
    bShape.lineTo(12.2, -1.8);
    bShape.quadraticCurveTo(9.2, -1.2, 6.2, -0.6);
    bShape.quadraticCurveTo(2.4, -0.4, -1.2, -2.6);
    bShape.quadraticCurveTo(-5.8, -4.6, -10.8, -3.5);
    bShape.quadraticCurveTo(-12.9, -1.0, -12.6, 2.2);

    // Window cutout around central chronograph runner so center gears shine through
    const centerWin = new THREE.Path();
    centerWin.absarc(0, 0, 1.85, 0, Math.PI * 2, true);
    bShape.holes.push(centerWin);

    const bridgeGeo = new THREE.ExtrudeGeometry(bShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.12,
      bevelSegments: 3,
      curveSegments: 48,
    });
    bridgeGeo.translate(0, 0, -1.78);
    applyMovementBridgeUVs(bridgeGeo, 13.5);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, mats.rhodiumBarrelBridge);
    bridgeMesh.castShadow = true;
    bridgeMesh.receiveShadow = true;
    barrelBridgeGroup.add(bridgeMesh);

    // Sunburst-finished Steel Ratchet Wheel atop barrel arbor (+3.2, +5.6)
    ratchetWheel.position.set(3.2, 5.6, -1.98);
    const rGear = new THREE.Mesh(
      createSpurGearGeometry({
        outerRadius: 4.25,
        teeth: 54,
        toothDepth: 0.24,
        thickness: 0.42,
        spokes: 0,
        boreRadius: 0.85,
      }),
      mats.steelSunburst
    );
    ratchetWheel.add(rGear);
    const ratchetScrew = createSlottedScrewMesh(1.15, 0.36, mats, 0.65);
    ratchetScrew.position.z = -0.22;
    ratchetWheel.add(ratchetScrew);
    barrelBridgeGroup.add(ratchetWheel);

    // Ratchet Click & Click Spring nestled right beside ratchet wheel
    const clickPawl = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.95, 0.34),
      mats.steelPolished
    );
    clickPawl.position.set(-1.35, 8.35, -1.96);
    clickPawl.rotation.z = 0.62;
    barrelBridgeGroup.add(clickPawl);
    const clickScrew = createSlottedScrewMesh(0.62, 0.34, mats, 1.1);
    clickScrew.position.set(-2.3, 7.6, -2.02);
    barrelBridgeGroup.add(clickScrew);

    // Sunburst Steel Crown Wheel (+8.65, +2.65) meshing directly with Ratchet Wheel!
    crownWheel.position.set(8.65, 2.65, -1.98);
    const cGear = new THREE.Mesh(
      createSpurGearGeometry({
        outerRadius: 2.78,
        teeth: 38,
        toothDepth: 0.22,
        thickness: 0.40,
        spokes: 0,
        boreRadius: 1.25,
      }),
      mats.steelSunburst
    );
    crownWheel.add(cGear);
    barrelBridgeGroup.add(crownWheel);

    // Stationary Crown Wheel Core & twin silver mounting screws
    const crownCore = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.44, 24),
      mats.steelPolished
    );
    crownCore.rotation.x = Math.PI / 2;
    crownCore.position.set(8.65, 2.65, -2.02);
    barrelBridgeGroup.add(crownCore);
    for (const dy of [-0.55, 0.55]) {
      const s = createSlottedScrewMesh(0.38, 0.24, mats, 0.2);
      s.position.set(8.65, 2.65 + dy, -2.22);
      barrelBridgeGroup.add(s);
    }

    // Pressed ruby jewels & authentic silver-tone slotted screws across barrel/train bridge
    const trainBridgeJewels: [number, number, number][] = [
      [-4.2, 3.3, 0.62],
      [-6.95, 0, 0.68],
      [-8.5, 4.2, 0.52],
    ];
    for (const [jx, jy, jr] of trainBridgeJewels) {
      const j = createRubyJewelMesh(jr, mats);
      j.position.set(jx, jy, -1.82);
      barrelBridgeGroup.add(j);
    }

    const bridgeScrews: [number, number, number][] = [
      [-10.6, 5.2, 0.72],
      [-4.8, 10.6, 0.72],
      [9.4, 7.6, 0.68],
      [11.0, -0.4, 0.65],
      [-10.8, -1.9, 0.68],
    ];
    for (const [sx, sy, sr] of bridgeScrews) {
      const sc = createSlottedScrewMesh(sr, 0.34, mats, sx * 0.4);
      sc.position.set(sx, sy, -1.88);
      barrelBridgeGroup.add(sc);
    }
  }
  groups['barrel_bridge'] = barrelBridgeGroup;

  // ── 24. GOING GEAR TRAIN (Center, 3rd, 4th & Driving Wheels) ─────────
  const trainGroup = new THREE.Group();
  trainGroup.name = 'going_train';

  // Center Wheel (0, 0) — 1 rev/hr
  const centerWheel = new THREE.Group();
  centerWheel.position.set(0, 0, -0.35);
  {
    const gear = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 3.65, teeth: 64, thickness: 0.36, spokes: 5 }),
      mats.brassGoldGear
    );
    centerWheel.add(gear);
    const pinion = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 1.05, teeth: 12, thickness: 0.85, spokes: 0 }),
      mats.steelPolished
    );
    pinion.position.z = -0.35;
    centerWheel.add(pinion);
  }
  trainGroup.add(centerWheel);

  // Third Wheel (-4.2, +3.3)
  const thirdWheel = new THREE.Group();
  thirdWheel.position.set(-4.2, 3.3, -0.72);
  {
    const gear = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 3.05, teeth: 56, thickness: 0.32, spokes: 5 }),
      mats.brassGoldGear
    );
    thirdWheel.add(gear);
    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.9, 14),
      mats.steelPolished
    );
    arbor.rotation.x = Math.PI / 2;
    thirdWheel.add(arbor);
  }
  trainGroup.add(thirdWheel);

  // Fourth Wheel (-6.95, 0) — aligned with 9h running seconds subdial! 1 rev/min!
  const fourthWheel = new THREE.Group();
  fourthWheel.position.set(-6.95, 0, -0.38);
  {
    const gear = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.95, teeth: 54, thickness: 0.32, spokes: 5 }),
      mats.brassGoldGear
    );
    fourthWheel.add(gear);
    // Extended fourth-wheel steel arbor stretching to dial 9h hand (+Z) AND chrono driving wheel (-Z)
    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 4.4, 14),
      mats.steelPolished
    );
    arbor.rotation.x = Math.PI / 2;
    arbor.position.z = -0.25;
    fourthWheel.add(arbor);
  }
  trainGroup.add(fourthWheel);

  // Chronograph Driving Wheel (-6.95, 0, z = -2.42) mounted atop fourth-wheel pivot!
  const chronoDrivingWheel = new THREE.Group();
  chronoDrivingWheel.position.set(-6.95, 0, -2.42);
  {
    const drv = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.65, teeth: 60, toothDepth: 0.20, thickness: 0.32, spokes: 5 }),
      mats.brassGoldGear
    );
    chronoDrivingWheel.add(drv);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.44, 16),
      mats.steelPolished
    );
    cap.rotation.x = Math.PI / 2;
    chronoDrivingWheel.add(cap);
  }
  trainGroup.add(chronoDrivingWheel);
  groups['going_train'] = trainGroup;

  // ── 25. CO-AXIAL ESCAPEMENT WHEEL & 3-JEWEL PALLET FORK ──────────────
  const escapementGroup = new THREE.Group();
  escapementGroup.name = 'coaxial_escapement';

  const coAxialWheel = createCoAxialEscapeWheelMesh(2.35, mats);
  coAxialWheel.position.set(-2.6, -6.3, -0.95);
  escapementGroup.add(coAxialWheel);

  // Co-Axial 3-Jewel Pallet Fork pivoting between Co-Axial Escape Wheel & Balance Roller
  const palletFork = new THREE.Group();
  palletFork.position.set(0.55, -6.5, -1.05);
  {
    const leverShape = new THREE.Shape();
    leverShape.moveTo(-2.1, -0.35);
    leverShape.lineTo(-0.4, -0.95);
    leverShape.lineTo(0.4, -0.25);
    leverShape.lineTo(2.45, -0.18);
    leverShape.lineTo(2.75, -0.52);
    leverShape.lineTo(2.85, -0.38);
    leverShape.lineTo(2.45, 0.0);
    leverShape.lineTo(2.85, 0.38);
    leverShape.lineTo(2.75, 0.52);
    leverShape.lineTo(2.45, 0.18);
    leverShape.lineTo(0.4, 0.25);
    leverShape.lineTo(-0.4, 0.95);
    leverShape.lineTo(-2.1, 0.35);
    leverShape.lineTo(-1.3, 0.0);
    leverShape.closePath();

    const leverGeo = new THREE.ExtrudeGeometry(leverShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 1,
    });
    leverGeo.translate(0, 0, -0.11);
    palletFork.add(new THREE.Mesh(leverGeo, mats.steelPolished));

    // Three signature synthetic ruby pallet stones (2 locking stones + 1 Co-Axial impulse stone!)
    for (const [px, py, rot] of [
      [-1.75, 0.52, 0.45],
      [-1.75, -0.52, -0.45],
      [-0.85, 0.0, 0.0],
    ]) {
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.24, 0.34),
        mats.rubyJewel
      );
      stone.position.set(px, py, 0);
      stone.rotation.z = rot;
      palletFork.add(stone);
    }
  }
  escapementGroup.add(palletFork);

  // Dedicated Rhodium Escapement Bridge spanning the Co-Axial wheel & pallet pivot
  {
    const ebShape = new THREE.Shape();
    ebShape.moveTo(-5.8, -5.2);
    ebShape.quadraticCurveTo(-3.2, -4.4, 1.4, -5.4);
    ebShape.quadraticCurveTo(2.4, -6.5, 1.2, -7.6);
    ebShape.quadraticCurveTo(-2.6, -8.3, -6.2, -7.4);
    ebShape.quadraticCurveTo(-7.2, -6.3, -5.8, -5.2);
    const ebGeo = new THREE.ExtrudeGeometry(ebShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
    });
    ebGeo.translate(0, 0, -1.68);
    applyMovementBridgeUVs(ebGeo, 13.5);
    escapementGroup.add(new THREE.Mesh(ebGeo, mats.rhodiumGeneva));

    const j1 = createRubyJewelMesh(0.55, mats);
    j1.position.set(-2.6, -6.3, -1.72);
    escapementGroup.add(j1);

    const j2 = createRubyJewelMesh(0.46, mats);
    j2.position.set(0.55, -6.5, -1.72);
    escapementGroup.add(j2);

    const ebScrew = createSlottedScrewMesh(0.58, 0.30, mats, 0.8);
    ebScrew.position.set(-5.4, -6.3, -1.76);
    escapementGroup.add(ebScrew);
  }
  groups['coaxial_escapement'] = escapementGroup;

  // ── 26. FREE-SPRUNG BALANCE, Si14 SILICON HAIRSPRING & COCK ──────────
  const balanceGroup = new THREE.Group();
  balanceGroup.name = 'balance_assembly';
  const balX = 4.4;
  const balY = -6.2;

  // Blackened Free-Sprung Balance Wheel (Ø 10.0 mm) w/ 4 Gold Micro-Regulation Screws!
  const balanceWheel = new THREE.Group();
  balanceWheel.position.set(balX, balY, -1.55);
  {
    // Heavy blackened titanium-alloy inertial rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(4.65, 0.44, 16, 64),
      mats.balanceBlack
    );
    rim.scale.set(1, 1, 0.72);
    balanceWheel.add(rim);

    // 3 sculpted radial spokes
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(4.45, 0.42, 0.24),
        mats.balanceBlack
      );
      spoke.position.set(Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0);
      spoke.rotation.z = a;
      balanceWheel.add(spoke);
    }

    // 4 signature Calibre 3861 Gold Micro-Timing Regulation Screws recessed into rim!
    for (let g = 0; g < 4; g++) {
      const a = (g / 4) * Math.PI * 2 + Math.PI / 4;
      const weight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.56, 16),
        mats.goldMicroScrew
      );
      weight.rotation.x = Math.PI / 2;
      weight.position.set(Math.cos(a) * 4.55, Math.sin(a) * 4.55, -0.08);
      balanceWheel.add(weight);
    }

    // Central steel balance staff & impulse roller jewel
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 2.35, 16),
      mats.steelPolished
    );
    staff.rotation.x = Math.PI / 2;
    balanceWheel.add(staff);

    const roller = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.32, 24),
      mats.steelPolished
    );
    roller.rotation.x = Math.PI / 2;
    roller.position.z = 0.52;
    balanceWheel.add(roller);
  }
  balanceGroup.add(balanceWheel);

  // Iridescent Dark-Blue/Slate Si14 Silicon Hairspring breathing coaxially above balance!
  const si14Hairspring = new THREE.Group();
  si14Hairspring.position.set(balX, balY, -2.02);
  {
    const hsGeo = createSpiralRibbonGeometry({
      innerRadius: 0.72,
      outerRadius: 3.15,
      turns: 9.5,
      ribbonThickness: 0.065,
      ribbonHeight: 0.22,
      segmentsPerTurn: 44,
    });
    si14Hairspring.add(new THREE.Mesh(hsGeo, mats.siliconSi14));

    // Silicon collet collar
    const collet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.30, 18),
      mats.steelPolished
    );
    collet.rotation.x = Math.PI / 2;
    si14Hairspring.add(collet);
  }
  balanceGroup.add(si14Hairspring);

  // Sculpted Rhodium Balance Bridge (Cock) + Nivachoc Brass Shock Absorber!
  {
    const cockShape = new THREE.Shape();
    // Anchored at outer bottom-right rim (~+9.8, -5.2) sweeping cleanly over (+4.4, -6.2)
    cockShape.moveTo(11.6, -4.4);
    cockShape.quadraticCurveTo(10.6, -8.2, 8.2, -9.2);
    cockShape.quadraticCurveTo(6.6, -7.8, 4.4, -7.75);
    cockShape.absarc(4.4, -6.2, 1.55, -Math.PI / 2, Math.PI / 2, true);
    cockShape.quadraticCurveTo(7.4, -4.6, 10.6, -3.4);
    cockShape.quadraticCurveTo(11.9, -3.6, 11.6, -4.4);

    const cockGeo = new THREE.ExtrudeGeometry(cockShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelSize: 0.11,
      bevelThickness: 0.10,
      bevelSegments: 2,
      curveSegments: 28,
    });
    cockGeo.translate(0, 0, -2.68);
    applyMovementBridgeUVs(cockGeo, 13.5);
    const cockMesh = new THREE.Mesh(cockGeo, mats.rhodiumGeneva);
    cockMesh.castShadow = true;
    balanceGroup.add(cockMesh);

    // Nivachoc twin-arm brass shock absorber holding the crimson balance cap jewel!
    const shockBase = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.22, 12, 28),
      mats.copperNivachoc
    );
    shockBase.position.set(balX, balY, -2.72);
    balanceGroup.add(shockBase);

    const shockRuby = createRubyJewelMesh(0.84, mats);
    shockRuby.position.set(balX, balY, -2.75);
    balanceGroup.add(shockRuby);

    // Signature twin-T Nivachoc lyre spring arms
    const lyreArm = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.22, 0.14),
      mats.copperNivachoc
    );
    lyreArm.position.set(balX, balY, -2.86);
    lyreArm.rotation.z = 0.45;
    balanceGroup.add(lyreArm);

    // Silver Balance Cock Anchor Screw
    const cockScrew = createSlottedScrewMesh(0.76, 0.36, mats, 0.3);
    cockScrew.position.set(9.8, -5.8, -2.78);
    balanceGroup.add(cockScrew);
  }
  groups['balance_assembly'] = balanceGroup;

  // ── 16. CENTRAL CHRONOGRAPH RUNNER & HEART CAM ───────────────────────
  const chronoRunnerGroup = new THREE.Group();
  chronoRunnerGroup.name = 'chrono_runner';
  const chronoRunnerWheel = new THREE.Group();
  chronoRunnerWheel.position.set(0, 0, -2.55);
  {
    const cWheel = new THREE.Mesh(
      createSpurGearGeometry({
        outerRadius: 3.55,
        teeth: 76,
        toothDepth: 0.18,
        thickness: 0.28,
        spokes: 5,
        rimWidth: 0.55,
      }),
      mats.steelSatinLever
    );
    chronoRunnerWheel.add(cWheel);

    // Polished Steel Zero-Reset Heart Cam coaxially mounted on chrono runner!
    const heart = new THREE.Mesh(
      createHeartCamGeometry(1.18, 0.38),
      mats.steelPolished
    );
    heart.position.z = -0.34;
    chronoRunnerWheel.add(heart);

    // Underside minute-recording impulse finger (advances 30-min wheel every 60s)
    const finger = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 2.2, 0.16),
      mats.steelPolished
    );
    finger.position.set(0, 2.1, 0.22);
    chronoRunnerWheel.add(finger);

    // Long central steel chronograph seconds arbor passing up through center wheel to dial!
    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 6.2, 16),
      mats.steelPolished
    );
    arbor.rotation.x = Math.PI / 2;
    arbor.position.z = 2.6;
    chronoRunnerWheel.add(arbor);
  }
  chronoRunnerGroup.add(chronoRunnerWheel);
  groups['chrono_runner'] = chronoRunnerGroup;

  // ── 17. LATERAL COUPLING YOKE & CLUTCH WHEEL ─────────────────────────
  const couplingGroup = new THREE.Group();
  couplingGroup.name = 'coupling_clutch';

  // Pivots cleanly around (-5.2, +5.4) so pressing Start swings coupling wheel laterally into chrono runner!
  const couplingYoke = new THREE.Group();
  couplingYoke.position.set(-5.2, 5.4, -2.55);

  const couplingWheel = new THREE.Group();
  // Local offset putting coupling wheel at world (-3.85, -0.35) — directly bridging Driving Wheel (-6.95,0) & Chrono Runner (0,0)!
  couplingWheel.position.set(1.35, -5.75, 0.08);
  {
    const yokeShape = new THREE.Shape();
    yokeShape.moveTo(-0.9, 0.6);
    yokeShape.quadraticCurveTo(0.8, 1.1, 1.2, -0.5);
    yokeShape.lineTo(2.45, -5.5);
    yokeShape.quadraticCurveTo(2.6, -7.2, 0.65, -7.0);
    yokeShape.lineTo(-0.2, -5.4);
    yokeShape.lineTo(-0.9, -0.6);
    yokeShape.closePath();

    const yokeGeo = new THREE.ExtrudeGeometry(yokeShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    yokeGeo.translate(0, 0, -0.42);
    couplingYoke.add(new THREE.Mesh(yokeGeo, mats.steelSatinLever));

    // Yoke tail finger resting against switching cam
    const camTail = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.68, 0.28),
      mats.steelSatinLever
    );
    camTail.position.set(2.9, 0.55, -0.25);
    camTail.rotation.z = 0.22;
    couplingYoke.add(camTail);

    // Yoke pivot screw
    const pivotScrew = createSlottedScrewMesh(0.75, 0.42, mats, 0.5);
    pivotScrew.position.set(0, 0, -0.48);
    couplingYoke.add(pivotScrew);

    // Gold-plated brass Lateral Coupling Wheel (56 teeth) + iconic 18th Ruby Jewel!
    const cwMesh = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.52, teeth: 56, toothDepth: 0.19, thickness: 0.30, spokes: 5 }),
      mats.brassGoldGear
    );
    couplingWheel.add(cwMesh);

    const jewel18 = createRubyJewelMesh(0.56, mats);
    jewel18.position.z = -0.52;
    couplingWheel.add(jewel18);

    couplingYoke.add(couplingWheel);
  }
  couplingGroup.add(couplingYoke);

  // Two signature flat-flanked Eccentric Engagement Adjustment Screws (real Speedmaster watchmaker touch!)
  for (const [ex, ey] of [
    [-7.1, -3.5],
    [-2.4, 3.2],
  ]) {
    const ecc = createSlottedScrewMesh(0.72, 0.36, mats, 1.2);
    ecc.position.set(ex, ey, -2.62);
    couplingGroup.add(ecc);
  }
  groups['coupling_clutch'] = couplingGroup;

  // ── 18. TWO-LEVEL SWITCHING CAM (NAVETTE) & OPERATING LEVER ──────────
  const camGroup = new THREE.Group();
  camGroup.name = 'cam_shuttle';

  const switchingCam = new THREE.Group();
  switchingCam.position.set(5.4, 6.4, -2.65);
  {
    // Stepped 2-tier Lemania 1873 / Cal. 3861 steel switching cam (navette)
    const camShape = new THREE.Shape();
    camShape.moveTo(-2.6, -0.8);
    camShape.lineTo(0.4, -2.4);
    camShape.lineTo(2.7, -0.9);
    camShape.lineTo(1.8, 1.9);
    camShape.lineTo(-1.4, 2.3);
    camShape.lineTo(-2.8, 0.6);
    camShape.closePath();

    const lowerCam = new THREE.Mesh(
      new THREE.ExtrudeGeometry(camShape, {
        depth: 0.36,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
      mats.steelSatinLever
    );
    lowerCam.position.z = -0.18;
    switchingCam.add(lowerCam);

    // Upper stepped cam lobe (smaller rotated cam tier controlling reset hammer!)
    const upperCam = new THREE.Mesh(
      new THREE.ExtrudeGeometry(camShape, {
        depth: 0.32,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
      mats.steelPolished
    );
    upperCam.scale.set(0.68, 0.68, 1);
    upperCam.rotation.z = 0.52;
    upperCam.position.z = -0.52;
    switchingCam.add(upperCam);

    const camScrew = createSlottedScrewMesh(0.88, 0.36, mats, 0.15);
    camScrew.position.z = -0.68;
    switchingCam.add(camScrew);
  }
  camGroup.add(switchingCam);

  // Operating Lever reaching out toward the 2 o'clock Start/Stop pusher rod!
  const operatingLever = new THREE.Group();
  operatingLever.position.set(10.8, 4.2, -2.65);
  {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.15, 0.34),
      mats.steelSatinLever
    );
    arm.position.set(-2.2, 1.4, 0);
    arm.rotation.z = -0.45;
    operatingLever.add(arm);

    const pivot = createSlottedScrewMesh(0.68, 0.34, mats, 0.9);
    pivot.position.z = -0.22;
    operatingLever.add(pivot);
  }
  camGroup.add(operatingLever);
  groups['cam_shuttle'] = camGroup;

  // ── 19. STEEL BRAKE LEVER & DUAL-FACE RESET HAMMER ───────────────────
  const brakeHammerGroup = new THREE.Group();
  brakeHammerGroup.name = 'brake_hammer';

  // Upgraded Calibre 3861 Full-Metal Austenitic Steel Blocking (Brake) Lever
  const brakeLever = new THREE.Group();
  brakeLever.position.set(-6.4, -4.4, -2.85);
  {
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.7, -0.7);
    bShape.lineTo(5.6, 0.9);
    bShape.lineTo(6.1, 1.6);
    bShape.lineTo(5.4, 2.1);
    bShape.lineTo(0.2, 0.6);
    bShape.lineTo(-0.9, 0.2);
    bShape.closePath();

    const bGeo = new THREE.ExtrudeGeometry(bShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 2,
    });
    bGeo.translate(0, 0, -0.16);
    brakeLever.add(new THREE.Mesh(bGeo, mats.steelSatinLever));

    const bScrew = createSlottedScrewMesh(0.65, 0.34, mats, 0.4);
    bScrew.position.z = -0.22;
    brakeLever.add(bScrew);
  }
  brakeHammerGroup.add(brakeLever);

  // Dual-Face Zero-Reset Hammer (strikes BOTH central seconds & 30-minute heart cams!)
  const resetHammer = new THREE.Group();
  resetHammer.position.set(1.6, -4.2, -3.02);
  {
    const hShape = new THREE.Shape();
    hShape.moveTo(-1.0, -0.6);
    // Left arm reaching central heart cam (0, 0) -> local (-1.6, +4.2)
    hShape.lineTo(-2.4, 2.9);
    hShape.lineTo(-0.9, 3.2);
    hShape.lineTo(0.1, 0.6);
    // Right arm reaching 30-min heart cam (+6.95, 0) -> local (+5.35, +4.2)
    hShape.lineTo(4.6, 3.1);
    hShape.lineTo(5.9, 2.5);
    hShape.lineTo(1.8, -0.9);
    // Lower trigger tail linking to 4h Reset pusher!
    hShape.lineTo(8.2, -2.6);
    hShape.lineTo(7.8, -3.4);
    hShape.lineTo(0.6, -1.5);
    hShape.closePath();

    const hGeo = new THREE.ExtrudeGeometry(hShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    hGeo.translate(0, 0, -0.19);
    resetHammer.add(new THREE.Mesh(hGeo, mats.steelPolished));

    const hPivot = createSlottedScrewMesh(0.74, 0.38, mats, 1.3);
    hPivot.position.z = -0.24;
    resetHammer.add(hPivot);
  }
  brakeHammerGroup.add(resetHammer);
  groups['brake_hammer'] = brakeHammerGroup;

  // ── 20. 30-MINUTE RECORDER & 12-HOUR COUNTER TRAIN ───────────────────
  const countersGroup = new THREE.Group();
  countersGroup.name = 'minute_hour_counters';

  // 30-Minute Recorder Runner (+6.95, 0, z = -2.48) — movement-side!
  const minuteCounterWheel = new THREE.Group();
  minuteCounterWheel.position.set(6.95, 0, -2.48);
  {
    const mGear = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.75, teeth: 30, toothDepth: 0.24, thickness: 0.34, spokes: 4 }),
      mats.brassGoldGear
    );
    minuteCounterWheel.add(mGear);

    // 30-Minute Zero-Reset Heart Cam
    const mHeart = new THREE.Mesh(
      createHeartCamGeometry(0.95, 0.36),
      mats.steelPolished
    );
    mHeart.position.z = -0.34;
    minuteCounterWheel.add(mHeart);

    // Arbor extending to 3h dial subdial hand
    const mArbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 5.2, 14),
      mats.steelPolished
    );
    mArbor.rotation.x = Math.PI / 2;
    mArbor.position.z = 2.4;
    minuteCounterWheel.add(mArbor);
  }
  countersGroup.add(minuteCounterWheel);

  // Intermediate Minute Recording Wheel + Tensioned Jumper Spring
  const interMin = new THREE.Mesh(
    createSpurGearGeometry({ outerRadius: 1.55, teeth: 24, thickness: 0.28, spokes: 3 }),
    mats.steelSatinLever
  );
  interMin.position.set(3.6, 1.2, -2.28);
  countersGroup.add(interMin);

  const jumperSpring = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.36, 0.22),
    mats.steelPolished
  );
  jumperSpring.position.set(9.4, -2.3, -2.48);
  jumperSpring.rotation.z = -0.68;
  countersGroup.add(jumperSpring);

  // Dial-Side 12-Hour Counter Runner (0, -6.95, z = +1.48) driven off barrel!
  const hourCounterWheel = new THREE.Group();
  hourCounterWheel.position.set(0, -6.95, 1.48);
  {
    const hGear = new THREE.Mesh(
      createSpurGearGeometry({ outerRadius: 2.95, teeth: 48, thickness: 0.32, spokes: 4 }),
      mats.brassGoldGear
    );
    hourCounterWheel.add(hGear);
    const hHeart = new THREE.Mesh(
      createHeartCamGeometry(0.92, 0.32),
      mats.steelPolished
    );
    hHeart.position.z = 0.25;
    hourCounterWheel.add(hHeart);
  }
  countersGroup.add(hourCounterWheel);
  groups['minute_hour_counters'] = countersGroup;

  // ── 15. ICONIC Y-SHAPED RHODIUM CHRONOGRAPH BRIDGE ───────────────────
  const chronoBridgeGroup = new THREE.Group();
  chronoBridgeGroup.name = 'chrono_bridge';
  {
    // Unmistakable sculpted Speedmaster Y-shaped bridge anchoring center (0,0), 3h (+6.95,0), and 11h foot (-3.2, +9.8)
    const yShape = new THREE.Shape();
    yShape.moveTo(-4.8, 10.2);
    yShape.quadraticCurveTo(-2.5, 11.4, -1.2, 9.6);
    // Descend cleanly along right edge toward center & branch to 3h (+6.95, 0)
    yShape.quadraticCurveTo(0.8, 5.2, 2.2, 2.6);
    yShape.quadraticCurveTo(5.6, 2.0, 8.2, 1.4);
    yShape.quadraticCurveTo(9.4, 0.2, 8.2, -1.4);
    yShape.quadraticCurveTo(4.6, -1.8, 1.8, -1.4);
    // Curve gracefully around center chronograph runner jewel (0, 0)
    yShape.quadraticCurveTo(0.2, -2.5, -1.6, -1.6);
    yShape.quadraticCurveTo(-2.5, -0.2, -1.6, 1.6);
    // Ascend left flank back to 11h anchor foot
    yShape.quadraticCurveTo(-2.8, 5.6, -4.8, 10.2);

    const cbGeo = new THREE.ExtrudeGeometry(yShape, {
      depth: 0.68,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.12,
      bevelSegments: 3,
      curveSegments: 32,
    });
    cbGeo.translate(0, 0, -3.72);
    applyMovementBridgeUVs(cbGeo, 13.5);
    const cbMesh = new THREE.Mesh(cbGeo, mats.rhodiumChronoBridge);
    cbMesh.castShadow = true;
    cbMesh.receiveShadow = true;
    chronoBridgeGroup.add(cbMesh);

    // Center Chronograph Runner Synthetic Ruby Cap Jewel (0, 0)
    const centerRuby = createRubyJewelMesh(0.82, mats);
    centerRuby.position.set(0, 0, -3.76);
    chronoBridgeGroup.add(centerRuby);

    // 30-Minute Recorder Synthetic Ruby Bearing Jewel (+6.95, 0)
    const minRuby = createRubyJewelMesh(0.68, mats);
    minRuby.position.set(6.95, 0, -3.76);
    chronoBridgeGroup.add(minRuby);

    // Authentic silver-tone slotted Chronograph Bridge mounting screws
    for (const [sx, sy, sr] of [
      [-3.1, 9.4, 0.78],
      [8.2, 0.0, 0.66],
      [-1.0, 3.8, 0.62],
    ]) {
      const sc = createSlottedScrewMesh(sr, 0.38, mats, sx * 0.5);
      sc.position.set(sx, sy, -3.82);
      chronoBridgeGroup.add(sc);
    }
  }
  groups['chrono_bridge'] = chronoBridgeGroup;

  return {
    groups,
    mainspringDrum,
    mainspringSpiral,
    ratchetWheel,
    crownWheel,
    centerWheel,
    thirdWheel,
    fourthWheel,
    chronoDrivingWheel,
    coAxialWheel,
    palletFork,
    balanceWheel,
    si14Hairspring,
    chronoRunnerWheel,
    couplingYoke,
    couplingWheel,
    switchingCam,
    operatingLever,
    brakeLever,
    resetHammer,
    minuteCounterWheel,
    hourCounterWheel,
  };
}
