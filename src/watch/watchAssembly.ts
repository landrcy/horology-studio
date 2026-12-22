import * as THREE from 'three';
import { ASSEMBLIES } from '../data/assemblies';
import type { WatchMaterials } from '../engine/materials';
import type { HorologyAudio } from '../engine/audio';
import { buildExteriorAssemblies } from './buildExterior';
import { buildDialAndHandsAssemblies } from './buildDialHands';
import { buildMovementAssemblies } from './buildMovement';
import { buildBraceletAssemblies } from './buildBracelet';
import type {
  AssemblyNode,
  ExplodeMode,
  LiveMechanismRefs,
  SimulationState,
  StrapVariant,
} from './types';

export class WatchAssembly {
  public readonly root: THREE.Group;
  public readonly nodes: Map<string, AssemblyNode> = new Map();
  public readonly orderedNodes: AssemblyNode[] = [];
  public readonly mech: LiveMechanismRefs;
  public readonly sim: SimulationState;

  private readonly mats: WatchMaterials;
  private readonly audio: HorologyAudio;
  private readonly allXrayMeshes: THREE.Mesh[] = [];
  private readonly allBlueprintLines: THREE.LineSegments[] = [];

  private explodeMode: ExplodeMode = 'full';
  private targetExplode = 0;
  private currentExplode = 0;
  private selectedId: string | null = null;
  private isolatedId: string | null = null;
  private highlightedIds: Set<string> = new Set();
  private strapVariant: StrapVariant = 'steel';
  private blueprintActive = false;
  private blueprintBuilt = false;
  private xrayActive = false;

  // Axial guide centerline (subtle technical axis shown in Axial Stack & Blueprint modes)
  private readonly axisGuideLine: THREE.Line;

  constructor(mats: WatchMaterials, audio: HorologyAudio) {
    this.mats = mats;
    this.audio = audio;
    this.root = new THREE.Group();
    this.root.name = 'Omega_Speedmaster_Moonwatch_3861';

    // Build all 4 geometric subsystems
    const ext = buildExteriorAssemblies(mats);
    const dial = buildDialAndHandsAssemblies(mats);
    const mov = buildMovementAssemblies(mats);
    const brac = buildBraceletAssemblies(mats);

    const groupMap: Record<string, THREE.Group> = {
      ...ext.groups,
      ...dial.groups,
      ...mov.groups,
      ...brac.groups,
    };

    this.mech = {
      hourHand: dial.hourHand,
      minuteHand: dial.minuteHand,
      chronoSecHand: dial.chronoSecHand,
      subRunningSecHand: dial.subRunningSecHand,
      sub30MinHand: dial.sub30MinHand,
      sub12HrHand: dial.sub12HrHand,
      crownAssembly: ext.crownAssembly,
      crownKnob: ext.crownKnob,
      pusherStartCap: ext.pusherStartCap,
      pusherResetCap: ext.pusherResetCap,
      mainspringDrum: mov.mainspringDrum,
      mainspringSpiral: mov.mainspringSpiral,
      ratchetWheel: mov.ratchetWheel,
      crownWheel: mov.crownWheel,
      centerWheel: mov.centerWheel,
      thirdWheel: mov.thirdWheel,
      fourthWheel: mov.fourthWheel,
      chronoDrivingWheel: mov.chronoDrivingWheel,
      coAxialWheel: mov.coAxialWheel,
      palletFork: mov.palletFork,
      balanceWheel: mov.balanceWheel,
      si14Hairspring: mov.si14Hairspring,
      chronoRunnerWheel: mov.chronoRunnerWheel,
      couplingYoke: mov.couplingYoke,
      couplingWheel: mov.couplingWheel,
      switchingCam: mov.switchingCam,
      operatingLever: mov.operatingLever,
      brakeLever: mov.brakeLever,
      resetHammer: mov.resetHammer,
      minuteCounterWheel: mov.minuteCounterWheel,
      hourCounterWheel: mov.hourCounterWheel,
      steelBraceletGroup: brac.steelBraceletGroup,
      leatherStrapGroup: brac.leatherStrapGroup,
      steelEndlinksGroup: brac.steelEndlinksGroup,
      strapTopHalf: brac.strapTopHalf,
      strapBottomHalf: brac.strapBottomHalf,
      endlinkTopHalf: brac.endlinkTopHalf,
      endlinkBottomHalf: brac.endlinkBottomHalf,
    };

    // Register every assembly node with raycast tags and X-Ray lists (Blueprint edges built lazily!)
    for (const spec of ASSEMBLIES) {
      const grp = groupMap[spec.id];
      if (!grp) continue;

      const xrayMeshes: THREE.Mesh[] = [];
      const blueprintLines: THREE.LineSegments[] = [];

      grp.traverse((child) => {
        child.userData.assemblyId = spec.id;
        if (child instanceof THREE.Mesh && spec.xrayTranslucent) {
          xrayMeshes.push(child);
          this.allXrayMeshes.push(child);
        }
      });

      const node: AssemblyNode = {
        spec,
        group: grp,
        basePosition: grp.position.clone(),
        blueprintLines,
        xrayMeshes,
        visible: true,
      };
      this.nodes.set(spec.id, node);
      this.orderedNodes.push(node);
      this.root.add(grp);
    }

    // Center optical axis dashed line (direct homage to IMG_1652.jpeg blueprint axis!)
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -90),
      new THREE.Vector3(0, 0, 74),
    ]);
    const axisMat = new THREE.LineDashedMaterial({
      color: 0x7fd4ff,
      dashSize: 2.2,
      gapSize: 1.8,
      transparent: true,
      opacity: 0.48,
    });
    this.axisGuideLine = new THREE.Line(axisGeo, axisMat);
    this.axisGuideLine.computeLineDistances();
    this.axisGuideLine.visible = false;
    this.axisGuideLine.raycast = () => {};
    this.root.add(this.axisGuideLine);

    // Initialize simulation synced to user's real local clock
    const now = new Date();
    const secsToday =
      now.getHours() * 3600 +
      now.getMinutes() * 60 +
      now.getSeconds() +
      now.getMilliseconds() / 1000;

    this.sim = {
      timeScale: 1,
      clockSeconds: secsToday,
      powerReserve: 0.78, // ~39 hours remaining on initial wind
      crownPosition: 0,
      chronoMode: 'reset',
      chronoElapsed: 0,
      pusherStartPress: 0,
      pusherResetPress: 0,
      clutchEngaged: 0,
      brakeEngaged: 0,
      hammerDrop: 1, // resting against heart cams in reset state
      camAngle: 0,
      crownPullProgress: 0,
      crownSpinAngle: 0,
      balancePhase: 0,
      lastBeatIndex: 0,
    };

    // Snap initial visual hand angles cleanly
    this.applyMechanismTransforms(0);
  }

  // ── EXPLOSION & VISIBILITY CONTROLS ──────────────────────────────────

  private applySymmetricStrapSplit(explode: number): void {
    this.mech.endlinkTopHalf.position.y = explode * 9.5;
    this.mech.endlinkBottomHalf.position.y = -explode * 9.5;
    this.mech.strapTopHalf.position.y = explode * 18.5;
    this.mech.strapBottomHalf.position.y = -explode * 18.5;
  }

  public setExplodeAmount(amount: number, immediate = false): void {
    this.targetExplode = Math.max(0, Math.min(1, amount));
    if (immediate) {
      this.currentExplode = this.targetExplode;
      this.updateAxisGuideVisibility();
      this.applySymmetricStrapSplit(this.currentExplode);
      for (const node of this.orderedNodes) {
        const vec =
          this.explodeMode === 'axial' ? node.spec.explodeAxial : node.spec.explodeFull;
        node.group.position.set(
          node.basePosition.x + vec[0] * this.currentExplode,
          node.basePosition.y + vec[1] * this.currentExplode,
          node.basePosition.z + vec[2] * this.currentExplode
        );
      }
    }
  }

  public getExplodeAmount(): number {
    return this.targetExplode;
  }

  public setExplodeMode(mode: ExplodeMode): void {
    this.explodeMode = mode;
  }

  public getExplodeMode(): ExplodeMode {
    return this.explodeMode;
  }

  public setStrapVariant(variant: StrapVariant): void {
    this.strapVariant = variant;
    const isSteel = variant === 'steel';
    const setLinked = (proxy: THREE.Object3D, visible: boolean) => {
      const list = proxy.userData.linkedObjects as THREE.Object3D[] | undefined;
      if (list) {
        for (const obj of list) obj.visible = visible;
      } else {
        proxy.visible = visible;
      }
    };
    setLinked(this.mech.steelBraceletGroup, isSteel);
    setLinked(this.mech.steelEndlinksGroup, isSteel);
    setLinked(this.mech.leatherStrapGroup, !isSteel);
  }

  public getStrapVariant(): StrapVariant {
    return this.strapVariant;
  }

  public setBlueprintMode(active: boolean): void {
    this.blueprintActive = active;
    if (active && !this.blueprintBuilt) {
      this.blueprintBuilt = true;
      for (const node of this.orderedNodes) {
        const meshes: THREE.Mesh[] = [];
        node.group.traverse((child) => {
          if (child instanceof THREE.Mesh && child.geometry?.attributes?.position) {
            const count = child.geometry.attributes.position.count;
            // Skip tiny micro-pins and ultra-dense spirals so Blueprint mode stays crisp & fast
            if (count >= 48 && count < 14000) {
              meshes.push(child);
            }
          }
        });
        for (const mesh of meshes) {
          const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 28);
          const lines = new THREE.LineSegments(edgesGeo, this.mats.blueprintEdgeMat);
          lines.raycast = () => {};
          mesh.add(lines);
          node.blueprintLines.push(lines);
          this.allBlueprintLines.push(lines);
        }
      }
    }
    for (const line of this.allBlueprintLines) {
      line.visible = active;
    }
    this.updateAxisGuideVisibility();
  }

  public setXRayMode(enabled: boolean): void {
    this.xrayActive = enabled;
    this.mats.setXRayMode(enabled, this.allXrayMeshes);
  }

  public isXRayMode(): boolean {
    return this.xrayActive;
  }

  public setPartVisible(id: string, visible: boolean): void {
    const node = this.nodes.get(id);
    if (!node) return;
    node.visible = visible;
    this.refreshVisibility();
  }

  public showAllParts(): void {
    this.isolatedId = null;
    for (const node of this.orderedNodes) {
      node.visible = true;
    }
    this.refreshVisibility();
  }

  public setSelectedPart(id: string | null): void {
    this.selectedId = id;
    if (!id && this.isolatedId) {
      this.isolatedId = null;
      this.refreshVisibility();
    }
  }

  public getSelectedPart(): string | null {
    return this.selectedId;
  }

  public setIsolatedPart(id: string | null): void {
    this.isolatedId = id;
    this.refreshVisibility();
  }

  public getIsolatedPart(): string | null {
    return this.isolatedId;
  }

  public setHighlightedParts(ids: string[]): void {
    this.highlightedIds = new Set(ids);
  }

  private refreshVisibility(): void {
    for (const node of this.orderedNodes) {
      if (this.isolatedId) {
        node.group.visible = node.spec.id === this.isolatedId;
      } else {
        node.group.visible = node.visible;
      }
    }
  }

  private updateAxisGuideVisibility(): void {
    this.axisGuideLine.visible =
      (this.blueprintActive || this.explodeMode === 'axial') && this.currentExplode > 0.08;
  }

  /**
   * Computes current world anchor of an assembly's 3D callout pin
   */
  public getPartWorldPin(id: string, out: THREE.Vector3): boolean {
    const node = this.nodes.get(id);
    if (!node || !node.group.visible) return false;
    const [ax, ay, az] = node.spec.pinAnchor;
    out.set(ax, ay, az);
    node.group.localToWorld(out);
    return true;
  }

  /**
   * Computes current world center of an assembly (for smooth camera focusing)
   */
  public getPartWorldCenter(id: string, out: THREE.Vector3): boolean {
    const node = this.nodes.get(id);
    if (!node) return false;
    const [ax, ay, az] = node.spec.pinAnchor;
    out.set(ax * 0.55, ay * 0.55, az);
    node.group.localToWorld(out);
    return true;
  }

  // ── LIVE HOROLOGICAL ACTIONS (PUSHERS & CROWN) ───────────────────────

  public pressChronoStartStop(): void {
    this.sim.pusherStartPress = 1.0;
    if (this.sim.chronoMode === 'running') {
      this.sim.chronoMode = 'stopped';
      this.audio.playPusherClick('stop');
    } else {
      this.sim.chronoMode = 'running';
      this.audio.playPusherClick('start');
    }
  }

  public pressChronoReset(): boolean {
    this.sim.pusherResetPress = 1.0;
    // Authentic Moonwatch interlock: reset is blocked while chronograph is running!
    if (this.sim.chronoMode === 'running') {
      this.audio.playPusherClick('stop');
      return false;
    }
    this.sim.chronoMode = 'reset';
    this.sim.chronoElapsed = 0;
    this.audio.playPusherClick('reset');
    return true;
  }

  public toggleCrownPull(): 0 | 1 {
    this.sim.crownPosition = this.sim.crownPosition === 0 ? 1 : 0;
    this.audio.playCrownClick('detent');
    return this.sim.crownPosition;
  }

  public windCrown(turns = 1): void {
    if (this.sim.crownPosition !== 0) return;
    this.sim.powerReserve = Math.min(1.0, this.sim.powerReserve + 0.08 * turns);
    this.sim.crownSpinAngle += Math.PI * 0.85 * turns;
    this.audio.playCrownClick('wind');
  }

  public adjustTimeMinutes(minutes: number): void {
    this.sim.clockSeconds = (this.sim.clockSeconds + minutes * 60 + 86400) % 86400;
    this.sim.crownSpinAngle += (minutes / 60) * Math.PI * 2;
    this.audio.playCrownClick('wind');
  }

  public syncClockToNow(): void {
    const now = new Date();
    this.sim.clockSeconds =
      now.getHours() * 3600 +
      now.getMinutes() * 60 +
      now.getSeconds() +
      now.getMilliseconds() / 1000;
  }

  public setTimeScale(scale: number): void {
    this.sim.timeScale = scale;
  }

  // ── PER-FRAME SIMULATION & DISASSEMBLY INTERPOLATION ─────────────────

  public update(dt: number, cameraDistance: number, cameraZSign: number): void {
    const clampedDt = Math.min(dt, 0.05);

    // 1. Smoothly interpolate explosion factor & update assembly offsets
    const expLerp = 1 - Math.exp(-8.5 * clampedDt);
    this.currentExplode += (this.targetExplode - this.currentExplode) * expLerp;
    this.updateAxisGuideVisibility();
    this.applySymmetricStrapSplit(this.currentExplode);

    for (const node of this.orderedNodes) {
      const vec =
        this.explodeMode === 'axial' ? node.spec.explodeAxial : node.spec.explodeFull;
      // Subtle highlight pop when a part is selected or highlighted during guided tour
      const isHighlighted =
        node.spec.id === this.selectedId || this.highlightedIds.has(node.spec.id);
      const highlightBoost = isHighlighted && this.currentExplode > 0.05 ? 1.04 : 1.0;

      const tx = node.basePosition.x + vec[0] * this.currentExplode * highlightBoost;
      const ty = node.basePosition.y + vec[1] * this.currentExplode * highlightBoost;
      const tz = node.basePosition.z + vec[2] * this.currentExplode * highlightBoost;

      node.group.position.x += (tx - node.group.position.x) * expLerp;
      node.group.position.y += (ty - node.group.position.y) * expLerp;
      node.group.position.z += (tz - node.group.position.z) * expLerp;
    }

    // 2. Advance live Calibre 3861 mechanical timekeeping (halted if hacked, paused, or unwound)
    const isRunning =
      this.sim.timeScale > 0 &&
      this.sim.crownPosition === 0 &&
      this.sim.powerReserve > 0.001;
    const simDt = clampedDt * this.sim.timeScale;

    if (isRunning) {
      this.sim.clockSeconds = (this.sim.clockSeconds + simDt) % 86400;
      // Drain 50-hour mainspring reserve (180,000 seconds full wind)
      this.sim.powerReserve = Math.max(0, this.sim.powerReserve - simDt / 180000);

      // Advance live chronograph if engaged
      if (this.sim.chronoMode === 'running') {
        this.sim.chronoElapsed += simDt;
      }

      // 3 Hz (21,600 vph = 6 beats/sec) Co-Axial Balance Oscillation
      // Cap audio visual strobe at high fast-forward speeds while keeping silky balance motion
      const effectiveFreq = 3.0 * Math.min(this.sim.timeScale, 4.0);
      this.sim.balancePhase += clampedDt * effectiveFreq * Math.PI * 2;

      // Trigger authentic 6-beat-per-second escapement ticks (at 0.1x and 1x speeds)
      if (this.sim.timeScale <= 2.0) {
        const beatIndex = Math.floor(this.sim.balancePhase / Math.PI);
        if (beatIndex !== this.sim.lastBeatIndex) {
          this.sim.lastBeatIndex = beatIndex;
          // Louder when zoomed close and slightly clearer from the sapphire caseback (-Z)!
          const distFactor = THREE.MathUtils.clamp((110 - cameraDistance) / 80, 0.14, 1.0);
          const backBoost = cameraZSign < 0 ? 1.15 : 0.85;
          this.audio.playEscapementBeat(beatIndex % 2 === 0, distFactor * backBoost);
        }
      }
    }

    // 3. Spring-damper mechanical lever & pusher animations
    const mechLerp = 1 - Math.exp(-16 * clampedDt);
    this.sim.pusherStartPress *= Math.exp(-11 * clampedDt);
    this.sim.pusherResetPress *= Math.exp(-10 * clampedDt);

    const targetClutch = this.sim.chronoMode === 'running' ? 1 : 0;
    const targetBrake = this.sim.chronoMode === 'stopped' ? 1 : 0;
    const targetHammer = this.sim.chronoMode === 'reset' ? 1 : 0;
    const targetCam = this.sim.chronoMode === 'running' ? 0.58 : this.sim.chronoMode === 'stopped' ? 0.28 : 0.0;
    const targetPull = this.sim.crownPosition === 1 ? 1 : 0;

    this.sim.clutchEngaged += (targetClutch - this.sim.clutchEngaged) * mechLerp;
    this.sim.brakeEngaged += (targetBrake - this.sim.brakeEngaged) * mechLerp;
    this.sim.hammerDrop += (targetHammer - this.sim.hammerDrop) * mechLerp;
    this.sim.camAngle += (targetCam - this.sim.camAngle) * mechLerp;
    this.sim.crownPullProgress += (targetPull - this.sim.crownPullProgress) * mechLerp;

    this.applyMechanismTransforms(isRunning ? 1 : 0);
  }

  private applyMechanismTransforms(runningAmplitude: number): void {
    const s = this.sim;

    // ── DIAL HANDS (clockwise around +Z means negative rotation.z!) ──
    const totalSec = s.clockSeconds;
    const hours = (totalSec / 3600) % 12;
    const minutes = (totalSec / 60) % 60;
    // Quantize running seconds subtly to 1/6-second ticks at slow speeds for authentic 21,600 vph sweep!
    const seconds =
      s.timeScale <= 1.0 ? Math.floor((totalSec % 60) * 6) / 6 : totalSec % 60;

    this.mech.hourHand.rotation.z = -(hours / 12) * Math.PI * 2;
    this.mech.minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
    this.mech.subRunningSecHand.rotation.z = -(seconds / 60) * Math.PI * 2;

    // Chronograph hands (1/6s sweep for central seconds, crisp semi-instant jump for 30-min, smooth for 12-hr!)
    const cElapsed = s.chronoElapsed;
    const cSec =
      s.timeScale <= 1.0 && s.chronoMode === 'running'
        ? Math.floor((cElapsed % 60) * 6) / 6
        : cElapsed % 60;
    const cMinFloor = Math.floor(cElapsed / 60) % 30;
    const cMinFrac = cElapsed % 60 > 59.3 ? (cElapsed % 60 - 59.3) / 0.7 : 0;
    const cMinDisplay = (cMinFloor + cMinFrac) % 30;
    const cHr = (cElapsed / 3600) % 12;

    this.mech.chronoSecHand.rotation.z = -(cSec / 60) * Math.PI * 2;
    this.mech.sub30MinHand.rotation.z = -(cMinDisplay / 30) * Math.PI * 2;
    this.mech.sub12HrHand.rotation.z = -(cHr / 12) * Math.PI * 2;

    // ── EXTERNAL CONTROLS (CROWN & PUSHERS) ─────────────────────────
    this.mech.crownAssembly.position.x = s.crownPullProgress * 1.95;
    this.mech.crownKnob.rotation.x = s.crownSpinAngle;
    this.mech.pusherStartCap.position.x = -s.pusherStartPress * 1.35;
    this.mech.pusherResetCap.position.x = -s.pusherResetPress * 1.35;

    // ── WINDING & MAINSPRING BARREL ─────────────────────────────────
    this.mech.crownWheel.rotation.z = -s.crownSpinAngle * 0.75;
    this.mech.ratchetWheel.rotation.z = s.crownSpinAngle * 0.52;
    // Barrel drum rotates slowly as energy unwinds; coiled spiral tightens visibly as reserve fills!
    this.mech.mainspringDrum.rotation.z = (totalSec / 28800) * Math.PI * 2;
    const coilScale = 1.0 - s.powerReserve * 0.13;
    this.mech.mainspringSpiral.scale.set(coilScale, coilScale, 1);
    this.mech.mainspringSpiral.rotation.z = s.crownSpinAngle * 0.52;

    // ── GOING GEAR TRAIN (meshing directions alternate cleanly!) ────
    this.mech.centerWheel.rotation.z = -(minutes / 60) * Math.PI * 2;
    this.mech.thirdWheel.rotation.z = (totalSec / 450) * Math.PI * 2;
    const fourthAngle = -(seconds / 60) * Math.PI * 2;
    this.mech.fourthWheel.rotation.z = fourthAngle;
    this.mech.chronoDrivingWheel.rotation.z = fourthAngle;

    // ── CO-AXIAL ESCAPEMENT & FREE-SPRUNG BALANCE WHEEL ─────────────
    const balSwing = Math.sin(s.balancePhase) * 2.35 * runningAmplitude; // vivid ±135° visible swing
    this.mech.balanceWheel.rotation.z = balSwing;

    // Iridescent Si14 silicon hairspring visibly breathes in & out radially with balance swing!
    const breath = 1.0 + Math.sin(s.balancePhase) * 0.055 * runningAmplitude;
    this.mech.si14Hairspring.scale.set(breath, breath, 1);
    this.mech.si14Hairspring.rotation.z = balSwing * 0.18;

    // Co-Axial pallet fork snaps between impulse stops cleanly at 6 Hz
    const palletDir = Math.tanh(Math.sin(s.balancePhase) * 6.0) * 0.22 * runningAmplitude;
    this.mech.palletFork.rotation.z = palletDir;

    // Co-Axial escape wheel advances crisply on each impulse
    const escapeSteps = Math.floor(s.balancePhase / Math.PI) + Math.pow((s.balancePhase / Math.PI) % 1, 5);
    this.mech.coAxialWheel.rotation.z = -(escapeSteps / 24) * Math.PI * 2;

    // ── CAM-ACTUATED LATERAL CLUTCH CHRONOGRAPH MECHANICS ───────────
    // Coupling wheel meshes with driving wheel (spins continuously!) and swings inward on Start!
    this.mech.couplingWheel.rotation.z = -fourthAngle * (60 / 56);
    // Swinging yoke inward by -0.14 rad visibly meshes coupling wheel teeth into central chrono runner!
    this.mech.couplingYoke.rotation.z = (1 - s.clutchEngaged) * -0.18;

    // Central chrono runner & counters rotate with live chronograph elapsed time
    this.mech.chronoRunnerWheel.rotation.z = -(cSec / 60) * Math.PI * 2;
    this.mech.minuteCounterWheel.rotation.z = -(cMinDisplay / 30) * Math.PI * 2;
    this.mech.hourCounterWheel.rotation.z = -(cHr / 12) * Math.PI * 2;

    // Switching cam, operating lever, steel brake lever, and dual-face reset hammer
    this.mech.switchingCam.rotation.z = s.camAngle;
    this.mech.operatingLever.rotation.z = s.pusherStartPress * 0.22;
    this.mech.brakeLever.rotation.z = s.brakeEngaged * -0.16;
    this.mech.resetHammer.rotation.z = s.hammerDrop * -0.14;
  }
}
