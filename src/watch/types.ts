import * as THREE from 'three';
import type { AssemblySpec } from '../data/assemblies';

export type ExplodeMode = 'axial' | 'full';
export type StrapVariant = 'steel' | 'leather';
export type ChronoMode = 'reset' | 'running' | 'stopped';

export interface AssemblyNode {
  spec: AssemblySpec;
  group: THREE.Group;
  basePosition: THREE.Vector3;
  blueprintLines: THREE.LineSegments[];
  xrayMeshes: THREE.Mesh[];
  visible: boolean;
}

export interface LiveMechanismRefs {
  // Hands
  hourHand: THREE.Object3D;
  minuteHand: THREE.Object3D;
  chronoSecHand: THREE.Object3D;
  subRunningSecHand: THREE.Object3D;
  sub30MinHand: THREE.Object3D;
  sub12HrHand: THREE.Object3D;

  // External Controls
  crownAssembly: THREE.Object3D;
  crownKnob: THREE.Object3D;
  pusherStartCap: THREE.Object3D;
  pusherResetCap: THREE.Object3D;

  // Going Train & Winding
  mainspringDrum: THREE.Object3D;
  mainspringSpiral: THREE.Object3D;
  ratchetWheel: THREE.Object3D;
  crownWheel: THREE.Object3D;
  centerWheel: THREE.Object3D;
  thirdWheel: THREE.Object3D;
  fourthWheel: THREE.Object3D;
  chronoDrivingWheel: THREE.Object3D;

  // Co-Axial Escapement & Balance
  coAxialWheel: THREE.Object3D;
  palletFork: THREE.Object3D;
  balanceWheel: THREE.Object3D;
  si14Hairspring: THREE.Object3D;

  // Chronograph Mechanism
  chronoRunnerWheel: THREE.Object3D;
  couplingYoke: THREE.Object3D;
  couplingWheel: THREE.Object3D;
  switchingCam: THREE.Object3D;
  operatingLever: THREE.Object3D;
  brakeLever: THREE.Object3D;
  resetHammer: THREE.Object3D;
  minuteCounterWheel: THREE.Object3D;
  hourCounterWheel: THREE.Object3D;

  // Bracelet / Strap toggle & symmetric explode groups
  steelBraceletGroup: THREE.Object3D;
  leatherStrapGroup: THREE.Object3D;
  steelEndlinksGroup: THREE.Object3D;
  strapTopHalf: THREE.Object3D;
  strapBottomHalf: THREE.Object3D;
  endlinkTopHalf: THREE.Object3D;
  endlinkBottomHalf: THREE.Object3D;
}

export interface SimulationState {
  /** Time acceleration multiplier (0.1, 1, 10, 60) */
  timeScale: number;
  /** Simulated local clock time in seconds since midnight */
  clockSeconds: number;
  /** 0..1 power reserve (50 hours max) */
  powerReserve: number;
  /** Crown position: 0 = wound/running, 1 = pulled out (hacking seconds + time-set) */
  crownPosition: 0 | 1;
  /** Live chronograph state */
  chronoMode: ChronoMode;
  /** Elapsed chronograph time in seconds */
  chronoElapsed: number;
  /** Smooth mechanical animation targets (0..1) */
  pusherStartPress: number;
  pusherResetPress: number;
  clutchEngaged: number;
  brakeEngaged: number;
  hammerDrop: number;
  camAngle: number;
  crownPullProgress: number;
  crownSpinAngle: number;
  /** Cumulative balance oscillation phase */
  balancePhase: number;
  /** Running beat counter for audio tick detection */
  lastBeatIndex: number;
}
