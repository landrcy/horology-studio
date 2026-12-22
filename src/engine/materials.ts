import * as THREE from 'three';
import type { WatchTextures } from './textures';
import type { VisualPreset } from './environment';

export interface WatchMaterials {
  steelPolished: THREE.MeshPhysicalMaterial;
  steelBrushed: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  bezelInsert: THREE.MeshStandardMaterial;
  casebackRing: THREE.MeshStandardMaterial;
  sapphireFront: THREE.MeshPhysicalMaterial;
  sapphireBack: THREE.MeshPhysicalMaterial;
  gasketWhite: THREE.MeshStandardMaterial;
  gasketBlack: THREE.MeshStandardMaterial;
  dialFace: THREE.MeshStandardMaterial;
  dialSubtleMetal: THREE.MeshStandardMaterial;
  handWhite: THREE.MeshStandardMaterial;
  handLume: THREE.MeshStandardMaterial;
  handHubBlack: THREE.MeshStandardMaterial;
  rhodiumGeneva: THREE.MeshStandardMaterial;
  rhodiumBarrelBridge: THREE.MeshStandardMaterial;
  rhodiumChronoBridge: THREE.MeshStandardMaterial;
  rhodiumPerlage: THREE.MeshStandardMaterial;
  steelSatinLever: THREE.MeshStandardMaterial;
  steelSunburst: THREE.MeshStandardMaterial;
  brassGoldGear: THREE.MeshStandardMaterial;
  brassDarkBarrel: THREE.MeshStandardMaterial;
  mainspringRibbon: THREE.MeshStandardMaterial;
  rubyJewel: THREE.MeshPhysicalMaterial;
  siliconSi14: THREE.MeshPhysicalMaterial;
  balanceBlack: THREE.MeshStandardMaterial;
  goldMicroScrew: THREE.MeshStandardMaterial;
  screwSilver: THREE.MeshStandardMaterial;
  copperNivachoc: THREE.MeshStandardMaterial;
  leatherAlligator: THREE.MeshStandardMaterial;
  leatherStitch: THREE.MeshStandardMaterial;
  blueprintEdgeMat: THREE.LineBasicMaterial;
  applyVisualPreset: (preset: VisualPreset) => void;
  setXRayMode: (enabled: boolean, xrayMeshes: THREE.Mesh[]) => void;
}

export function createWatchMaterials(tex: WatchTextures): WatchMaterials {
  tex.brushedBump.repeat.set(3, 3);
  tex.perlageColor.repeat.set(1.6, 1.6);
  tex.perlageBump.repeat.set(1.6, 1.6);
  tex.genevaColor.repeat.set(1.3, 1.3);
  tex.genevaBump.repeat.set(1.3, 1.3);
  tex.genevaRoughness.repeat.set(1.3, 1.3);
  tex.leatherColor.repeat.set(1, 2.2);
  tex.leatherBump.repeat.set(1, 2.2);

  const steelPolished = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dfe4ec'),
    metalness: 0.98,
    roughness: 0.085,
    clearcoat: 0.25,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });

  const steelBrushed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cdd3dc'),
    metalness: 0.94,
    roughness: 0.27,
    bumpMap: tex.brushedBump,
    bumpScale: 0.035,
    envMapIntensity: 1.25,
  });

  const steelDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#343942'),
    metalness: 0.88,
    roughness: 0.36,
    envMapIntensity: 1.0,
  });

  const bezelInsert = new THREE.MeshStandardMaterial({
    map: tex.bezelColor,
    bumpMap: tex.bezelBump,
    bumpScale: 0.025,
    metalness: 0.42,
    roughness: 0.42,
    envMapIntensity: 0.95,
  });

  const casebackRing = new THREE.MeshStandardMaterial({
    map: tex.casebackColor,
    bumpMap: tex.casebackBump,
    bumpScale: 0.06,
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 1.32,
  });

  const sapphireFront = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#eef6ff'),
    metalness: 0.04,
    roughness: 0.025,
    transparent: true,
    opacity: 0.16,
    ior: 1.77,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    sheen: 0.35,
    sheenColor: new THREE.Color('#8cbcff'),
    sheenRoughness: 0.2,
    envMapIntensity: 2.5,
    depthWrite: false,
  });

  const sapphireBack = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4f9ff'),
    metalness: 0.03,
    roughness: 0.02,
    transparent: true,
    opacity: 0.13,
    ior: 1.77,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    sheen: 0.25,
    sheenColor: new THREE.Color('#9ac5ff'),
    envMapIntensity: 2.2,
    depthWrite: false,
  });

  const gasketWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e8ec'),
    metalness: 0.0,
    roughness: 0.62,
  });

  const gasketBlack = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141518'),
    metalness: 0.05,
    roughness: 0.58,
  });

  const dialFace = new THREE.MeshStandardMaterial({
    map: tex.dialColor,
    emissive: new THREE.Color('#64ffb0'),
    emissiveMap: tex.dialLume,
    emissiveIntensity: 0.03,
    bumpMap: tex.dialBump,
    bumpScale: 0.055,
    metalness: 0.14,
    roughness: 0.72,
    envMapIntensity: 0.7,
  });

  const dialSubtleMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#111216'),
    metalness: 0.35,
    roughness: 0.65,
  });

  const handWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f4f5f6'),
    metalness: 0.08,
    roughness: 0.34,
  });

  const handLume = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2ede0'),
    emissive: new THREE.Color('#6effb8'),
    emissiveIntensity: 0.04,
    metalness: 0.05,
    roughness: 0.42,
  });

  const handHubBlack = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#121317'),
    metalness: 0.55,
    roughness: 0.32,
  });

  const rhodiumGeneva = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfe4ec'),
    map: tex.genevaColor,
    bumpMap: tex.genevaBump,
    bumpScale: 0.13,
    roughnessMap: tex.genevaRoughness,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.08,
  });

  const rhodiumBarrelBridge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e1e6ee'),
    map: tex.barrelBridgeColor,
    bumpMap: tex.genevaBump,
    bumpScale: 0.12,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.08,
  });

  const rhodiumChronoBridge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e3e8f0'),
    map: tex.chronoBridgeColor,
    bumpMap: tex.genevaBump,
    bumpScale: 0.12,
    metalness: 0.89,
    roughness: 0.26,
    envMapIntensity: 1.12,
  });

  const rhodiumPerlage = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2d7e0'),
    map: tex.perlageColor,
    bumpMap: tex.perlageBump,
    bumpScale: 0.065,
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });

  const steelSatinLever = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8dde6'),
    metalness: 0.95,
    roughness: 0.20,
    bumpMap: tex.brushedBump,
    bumpScale: 0.025,
    envMapIntensity: 1.4,
  });

  const steelSunburst = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfe4ec'),
    metalness: 0.96,
    roughness: 0.20,
    bumpMap: tex.sunburstBump,
    bumpScale: 0.055,
    envMapIntensity: 1.5,
  });

  const brassGoldGear = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#deb35c'),
    metalness: 0.95,
    roughness: 0.22,
    bumpMap: tex.sunburstBump,
    bumpScale: 0.025,
    envMapIntensity: 1.45,
  });

  const brassDarkBarrel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8a256'),
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.2,
  });

  const mainspringRibbon = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b4658'),
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const rubyJewel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d10b4c'),
    emissive: new THREE.Color('#5a041d'),
    emissiveIntensity: 0.45,
    metalness: 0.14,
    roughness: 0.04,
    ior: 1.77,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });

  const siliconSi14 = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#273350'),
    metalness: 0.82,
    roughness: 0.14,
    iridescence: 0.9,
    iridescenceIOR: 2.1,
    envMapIntensity: 1.7,
  });

  const balanceBlack = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23262e'),
    metalness: 0.92,
    roughness: 0.20,
    envMapIntensity: 1.45,
  });

  const goldMicroScrew = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f2cb6e'),
    metalness: 0.98,
    roughness: 0.12,
    envMapIntensity: 1.6,
  });

  const screwSilver = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#edf1f7'),
    metalness: 0.98,
    roughness: 0.08,
    envMapIntensity: 1.65,
  });

  const copperNivachoc = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e3a764'),
    metalness: 0.96,
    roughness: 0.16,
    envMapIntensity: 1.5,
  });

  const leatherAlligator = new THREE.MeshStandardMaterial({
    map: tex.leatherColor,
    bumpMap: tex.leatherBump,
    bumpScale: 0.18,
    metalness: 0.04,
    roughness: 0.62,
    envMapIntensity: 0.75,
  });

  const leatherStitch = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#34363d'),
    metalness: 0.0,
    roughness: 0.85,
  });

  const blueprintEdgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#9adfff'),
    transparent: true,
    opacity: 0.62,
  });

  // Track original material states for clean preset switching (Studio <-> Lume <-> Blueprint)
  const blueprintTintables: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color; baseMetal: number; baseRough: number; blueprintColor: THREE.Color }[] = [
    { mat: steelPolished, baseColor: steelPolished.color.clone(), baseMetal: 0.98, baseRough: 0.085, blueprintColor: new THREE.Color('#92ccf2') },
    { mat: steelBrushed, baseColor: steelBrushed.color.clone(), baseMetal: 0.95, baseRough: 0.26, blueprintColor: new THREE.Color('#6caedb') },
    { mat: rhodiumGeneva, baseColor: rhodiumGeneva.color.clone(), baseMetal: 0.94, baseRough: 0.24, blueprintColor: new THREE.Color('#8ac4eb') },
    { mat: rhodiumBarrelBridge, baseColor: rhodiumBarrelBridge.color.clone(), baseMetal: 0.93, baseRough: 0.23, blueprintColor: new THREE.Color('#8ac4eb') },
    { mat: rhodiumChronoBridge, baseColor: rhodiumChronoBridge.color.clone(), baseMetal: 0.94, baseRough: 0.21, blueprintColor: new THREE.Color('#9bd2f5') },
    { mat: rhodiumPerlage, baseColor: rhodiumPerlage.color.clone(), baseMetal: 0.92, baseRough: 0.28, blueprintColor: new THREE.Color('#5a98c7') },
    { mat: steelSatinLever, baseColor: steelSatinLever.color.clone(), baseMetal: 0.96, baseRough: 0.19, blueprintColor: new THREE.Color('#a4d7f7') },
    { mat: casebackRing, baseColor: casebackRing.color.clone(), baseMetal: 0.92, baseRough: 0.24, blueprintColor: new THREE.Color('#77b8e3') },
  ];

  const applyVisualPreset = (preset: VisualPreset) => {
    const isLume = preset === 'lume';
    const isBlueprint = preset === 'blueprint';

    dialFace.emissiveIntensity = isLume ? 2.45 : 0.03;
    handLume.emissiveIntensity = isLume ? 2.65 : 0.04;
    rubyJewel.emissiveIntensity = isLume ? 0.18 : isBlueprint ? 0.65 : 0.45;

    for (const item of blueprintTintables) {
      if (isBlueprint) {
        item.mat.color.copy(item.blueprintColor);
        item.mat.metalness = 0.55;
        item.mat.roughness = 0.35;
      } else {
        item.mat.color.copy(item.baseColor);
        item.mat.metalness = item.baseMetal;
        item.mat.roughness = item.baseRough;
      }
    }

    sapphireFront.opacity = isBlueprint ? 0.26 : isLume ? 0.08 : 0.16;
    sapphireBack.opacity = isBlueprint ? 0.24 : isLume ? 0.08 : 0.13;
  };

  // X-Ray Ghosting Material for translucent case & bridge viewing while assembled
  const xrayMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#a5c9e8'),
    metalness: 0.15,
    roughness: 0.18,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.FrontSide,
    envMapIntensity: 1.2,
  });

  const savedMeshMaterials = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();

  const setXRayMode = (enabled: boolean, xrayMeshes: THREE.Mesh[]) => {
    for (const mesh of xrayMeshes) {
      if (enabled) {
        if (!savedMeshMaterials.has(mesh)) {
          savedMeshMaterials.set(mesh, mesh.material);
        }
        mesh.material = xrayMat;
      } else {
        const orig = savedMeshMaterials.get(mesh);
        if (orig) {
          mesh.material = orig;
        }
      }
    }
  };

  return {
    steelPolished,
    steelBrushed,
    steelDark,
    bezelInsert,
    casebackRing,
    sapphireFront,
    sapphireBack,
    gasketWhite,
    gasketBlack,
    dialFace,
    dialSubtleMetal,
    handWhite,
    handLume,
    handHubBlack,
    rhodiumGeneva,
    rhodiumBarrelBridge,
    rhodiumChronoBridge,
    rhodiumPerlage,
    steelSatinLever,
    steelSunburst,
    brassGoldGear,
    brassDarkBarrel,
    mainspringRibbon,
    rubyJewel,
    siliconSi14,
    balanceBlack,
    goldMicroScrew,
    screwSilver,
    copperNivachoc,
    leatherAlligator,
    leatherStitch,
    blueprintEdgeMat,
    applyVisualPreset,
    setXRayMode,
  };
}
