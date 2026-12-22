import './styles/index.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { ASSEMBLIES } from './data/assemblies';
import { TEARDOWN_TOUR } from './data/tour';
import { createWatchTextures } from './engine/textures';
import { createEnvironmentRig, type VisualPreset } from './engine/environment';
import { createWatchMaterials } from './engine/materials';
import { HorologyAudio } from './engine/audio';
import { WatchAssembly } from './watch/watchAssembly';
import type { ExplodeMode, StrapVariant } from './watch/types';
import { HorologyHUD, type HudStateView } from './ui/hud';

// ─── CAMERA MACRO PRESETS ─────────────────────────────────────────────
const CAMERA_PRESETS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [40, -26, 90], target: [0, -1, -4] },
  dial: { pos: [0, -2.5, 82], target: [0, -2.5, 2] },
  // Cleanly inside the z=-58.5mm bracelet loop with full margin around caseback engravings!
  caseback: { pos: [-6, 3.5, -51], target: [0, -1, -4] },
  escapement: { pos: [10, -15, -28], target: [2, -5.5, -3] },
  crown: { pos: [66, 10, 28], target: [12, 0, 0] },
  exploded: { pos: [130, 34, 108], target: [0, -2, -12] },
};

function bootstrap(): void {
  const canvasContainer = document.getElementById('canvas-container')!;
  const calloutLayer = document.getElementById('callout-layer')!;
  const hudRoot = document.getElementById('hud-root')!;

  const isMobile = window.innerWidth < 820;

  // ─── RENDERER (ACES Filmic PBR w/ Adaptive DPR & Software Fallback) ───
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });

  // Detect software WebGL (e.g., headless SwiftShader/llvmpipe) to keep UI & capture silky responsive
  const gl = renderer.getContext();
  const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
  const unmaskedRenderer = dbgExt ? String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL)) : '';
  const basicRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
  const rendererInfo = `${unmaskedRenderer} ${basicRenderer}`;
  const isSoftwareGL =
    /swiftshader|llvmpipe|software|mesa|basic render/i.test(rendererInfo) ||
    Boolean(navigator.webdriver);

  if (isSoftwareGL) {
    document.body.classList.add('software-gl');
  }

  renderer.setPixelRatio(isSoftwareGL ? 0.65 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = !isSoftwareGL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvasContainer.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    36,
    window.innerWidth / window.innerHeight,
    0.5,
    560
  );
  camera.position.set(40, -26, 90);

  // ─── POST-PROCESSING (Hardware GPU selective UnrealBloom; direct fast render on Software GL) ─
  const useComposer = !isSoftwareGL;
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.22,
    0.55,
    0.92
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // ─── PROCEDURAL STUDIO HDRI & LIGHTING RIG ───────────────────────────
  const envRig = createEnvironmentRig(renderer);
  scene.environment = envRig.studioEnv;

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.3);
  keyLight.position.set(32, 46, 54);
  keyLight.castShadow = !isSoftwareGL;
  keyLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  keyLight.shadow.camera.near = 5;
  keyLight.shadow.camera.far = 200;
  const sCam = 48;
  keyLight.shadow.camera.left = -sCam;
  keyLight.shadow.camera.right = sCam;
  keyLight.shadow.camera.top = sCam;
  keyLight.shadow.camera.bottom = -sCam;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9e8ff, 1.75);
  rimLight.position.set(-42, 22, -48);
  scene.add(rimLight);

  const warmFillLight = new THREE.DirectionalLight(0xffdec0, 1.0);
  warmFillLight.position.set(44, -26, -34);
  scene.add(warmFillLight);

  const ambientLight = new THREE.AmbientLight(0xdbe3f0, 0.28);
  scene.add(ambientLight);

  // ─── BUILD OMEGA SPEEDMASTER CALIBRE 3861 ────────────────────────────
  const textures = createWatchTextures(isSoftwareGL ? 1 : renderer.capabilities.getMaxAnisotropy());
  const materials = createWatchMaterials(textures);
  const audio = new HorologyAudio();
  const watch = new WatchAssembly(materials, audio);

  // Present watch gently tilted for an iconic editorial 3/4 stance
  watch.root.rotation.set(-0.14, 0.08, 0);
  scene.add(watch.root);

  // ─── ORBIT CONTROLS & SMOOTH CAMERA FLY-TO ───────────────────────────
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGL;
  controls.dampingFactor = 0.065;
  controls.minDistance = 18;
  controls.maxDistance = 240;
  controls.target.set(0, -1, -4);
  controls.update();

  let flyActive = false;
  const flyTargetPos = new THREE.Vector3();
  const flyTargetLook = new THREE.Vector3();
  let activeCameraPreset: string | null = 'hero';

  // Forward-declared render trigger for immediate software-GL redraws on interaction
  let triggerRender = () => {};

  const flyTo = (pos: [number, number, number], target: [number, number, number]) => {
    flyTargetPos.set(pos[0], pos[1], pos[2]);
    flyTargetLook.set(target[0], target[1], target[2]);
    if (isSoftwareGL) {
      camera.position.copy(flyTargetPos);
      controls.target.copy(flyTargetLook);
      controls.update();
      flyActive = false;
      triggerRender();
    } else {
      flyActive = true;
    }
  };

  controls.addEventListener('start', () => {
    flyActive = false;
    activeCameraPreset = null;
  });
  controls.addEventListener('change', () => {
    if (isSoftwareGL) triggerRender();
  });

  // ─── APP STATE ───────────────────────────────────────────────────────
  let currentPreset: VisualPreset = 'studio';
  let pinsVisible = false;
  let tourActive = false;
  let tourIndex = 0;
  const hiddenPartIds = new Set<string>();

  const buildHudState = (): HudStateView => ({
    preset: currentPreset,
    strap: watch.getStrapVariant(),
    xray: watch.isXRayMode(),
    pinsVisible,
    audioEnabled: audio.isEnabled(),
    explodeMode: watch.getExplodeMode(),
    explodeAmount: watch.getExplodeAmount(),
    tourActive,
    tourIndex,
    chronoMode: watch.sim.chronoMode,
    chronoElapsed: watch.sim.chronoElapsed,
    powerReserve: watch.sim.powerReserve,
    crownPosition: watch.sim.crownPosition,
    timeScale: watch.sim.timeScale,
    selectedPartId: watch.getSelectedPart(),
    isolatedPartId: watch.getIsolatedPart(),
    hiddenPartIds,
    activeCameraPreset,
  });

  const applyVisualPreset = (preset: VisualPreset) => {
    const wasBlueprint = currentPreset === 'blueprint';
    currentPreset = preset;
    materials.applyVisualPreset(preset);

    if (wasBlueprint && preset !== 'blueprint') {
      pinsVisible = false;
    }

    if (preset === 'studio') {
      scene.environment = envRig.studioEnv;
      watch.setBlueprintMode(false);
      keyLight.intensity = 2.3;
      rimLight.intensity = 1.75;
      warmFillLight.intensity = 1.0;
      ambientLight.intensity = 0.28;
      renderer.toneMappingExposure = 1.16;
      bloomPass.strength = 0.22;
      bloomPass.threshold = 0.92;
    } else if (preset === 'lume') {
      scene.environment = envRig.lumeEnv;
      watch.setBlueprintMode(false);
      keyLight.intensity = 0.22;
      rimLight.intensity = 0.55;
      warmFillLight.intensity = 0.14;
      ambientLight.intensity = 0.08;
      renderer.toneMappingExposure = 1.08;
      bloomPass.strength = 0.72;
      bloomPass.threshold = 0.42;
    } else {
      // Technical Blueprint homage to IMG_1652.jpeg!
      scene.environment = envRig.blueprintEnv;
      watch.setBlueprintMode(true);
      keyLight.intensity = 1.75;
      rimLight.intensity = 1.5;
      warmFillLight.intensity = 0.45;
      ambientLight.intensity = 0.42;
      renderer.toneMappingExposure = 1.12;
      bloomPass.strength = 0.18;
      bloomPass.threshold = 0.94;
      pinsVisible = true;
      watch.setExplodeMode('axial');
      if (watch.getExplodeAmount() < 0.15) {
        watch.setExplodeAmount(0.90, isSoftwareGL);
        activeCameraPreset = 'exploded';
        flyTo(CAMERA_PRESETS.exploded.pos, CAMERA_PRESETS.exploded.target);
      } else if (isSoftwareGL) {
        watch.setExplodeAmount(watch.getExplodeAmount(), true);
      }
    }
    hud.renderState(buildHudState());
    triggerRender();
  };

  const applyTourStage = (idx: number) => {
    tourActive = true;
    tourIndex = Math.max(0, Math.min(TEARDOWN_TOUR.length - 1, idx));
    const stage = TEARDOWN_TOUR[tourIndex];
    watch.setIsolatedPart(null);
    watch.setSelectedPart(null);
    watch.setExplodeMode(stage.explodeMode);
    watch.setExplodeAmount(stage.explodeAmount, isSoftwareGL);
    watch.setXRayMode(stage.xray);
    watch.setHighlightedParts(stage.highlightIds);
    activeCameraPreset = null;
    flyTo(stage.cameraPos, stage.cameraTarget);

    if (stage.chronoAction === 'start' && watch.sim.chronoMode !== 'running') {
      watch.pressChronoStartStop();
    }
    hud.renderState(buildHudState());
    triggerRender();
  };

  const focusAssembly = (id: string) => {
    const spec = ASSEMBLIES.find((a) => a.id === id);
    if (!spec) return;
    const worldCenter = new THREE.Vector3();
    if (!watch.getPartWorldCenter(id, worldCenter)) return;
    const [ox, oy, oz] = spec.focusOffset;
    flyTo(
      [worldCenter.x + ox, worldCenter.y + oy, worldCenter.z + oz],
      [worldCenter.x, worldCenter.y, worldCenter.z]
    );
  };

  // ─── MOUNT HUD ───────────────────────────────────────────────────────
  const hud = new HorologyHUD(hudRoot, calloutLayer, {
    onVisualPreset: (preset) => applyVisualPreset(preset),
    onStrapVariant: (variant: StrapVariant) => {
      watch.setStrapVariant(variant);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onToggleXRay: () => {
      watch.setXRayMode(!watch.isXRayMode());
      hud.renderState(buildHudState());
      triggerRender();
    },
    onTogglePins: () => {
      pinsVisible = !pinsVisible;
      hud.renderState(buildHudState());
      triggerRender();
    },
    onToggleAudio: () => {
      audio.toggle();
      hud.renderState(buildHudState());
    },
    onExplodeMode: (mode: ExplodeMode) => {
      tourActive = false;
      watch.setHighlightedParts([]);
      watch.setExplodeMode(mode);
      if (watch.getExplodeAmount() < 0.08) {
        watch.setExplodeAmount(0.85, isSoftwareGL);
        activeCameraPreset = 'exploded';
        flyTo(CAMERA_PRESETS.exploded.pos, CAMERA_PRESETS.exploded.target);
      } else if (isSoftwareGL) {
        watch.setExplodeAmount(watch.getExplodeAmount(), true);
      }
      hud.renderState(buildHudState());
      triggerRender();
    },
    onExplodeChange: (amount: number) => {
      if (tourActive) {
        tourActive = false;
        watch.setHighlightedParts([]);
      }
      watch.setExplodeAmount(amount, isSoftwareGL);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onStartTour: () => applyTourStage(0),
    onTourStep: (idx: number) => applyTourStage(idx),
    onExitTour: () => {
      tourActive = false;
      watch.setHighlightedParts([]);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onChronoStartStop: () => {
      watch.pressChronoStartStop();
      hud.renderState(buildHudState());
      triggerRender();
    },
    onChronoReset: () => {
      watch.pressChronoReset();
      hud.renderState(buildHudState());
      triggerRender();
    },
    onWindCrown: () => {
      if (watch.sim.crownPosition === 1) {
        watch.toggleCrownPull();
      }
      watch.windCrown(1.5);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onToggleCrownPull: () => {
      watch.toggleCrownPull();
      hud.renderState(buildHudState());
      triggerRender();
    },
    onAdjustTime: (mins: number) => {
      watch.adjustTimeMinutes(mins);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onSyncClock: () => {
      watch.syncClockToNow();
      hud.renderState(buildHudState());
      triggerRender();
    },
    onTimeScale: (scale: number) => {
      watch.setTimeScale(scale);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onCameraPreset: (presetKey: string) => {
      const p = CAMERA_PRESETS[presetKey];
      if (!p) return;
      activeCameraPreset = presetKey;
      if (presetKey === 'exploded' && watch.getExplodeAmount() < 0.25) {
        watch.setExplodeAmount(0.88, isSoftwareGL);
      }
      flyTo(p.pos, p.target);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onSelectPart: (id: string | null, shouldFocus: boolean) => {
      tourActive = false;
      watch.setHighlightedParts([]);
      watch.setSelectedPart(id);
      if (id && shouldFocus) {
        activeCameraPreset = null;
        focusAssembly(id);
      }
      hud.renderState(buildHudState());
      triggerRender();
    },
    onTogglePartVisible: (id: string) => {
      if (hiddenPartIds.has(id)) {
        hiddenPartIds.delete(id);
        watch.setPartVisible(id, true);
      } else {
        hiddenPartIds.add(id);
        watch.setPartVisible(id, false);
      }
      hud.renderState(buildHudState());
      triggerRender();
    },
    onIsolatePart: (id: string | null) => {
      watch.setIsolatedPart(id);
      if (id) focusAssembly(id);
      hud.renderState(buildHudState());
      triggerRender();
    },
    onShowAllParts: () => {
      hiddenPartIds.clear();
      watch.showAllParts();
      hud.renderState(buildHudState());
      triggerRender();
    },
  });

  hud.renderState(buildHudState());

  // ─── DIRECT 3D RAYCAST INTERACTION (PUSHERS, CROWN & PART PICKING) ──
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  const findRaycastHit = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(watch.root.children, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      let curr: THREE.Object3D | null = hit.object;
      let action: string | undefined;
      let assemblyId: string | undefined;
      while (curr && curr !== watch.root) {
        if (!action && curr.userData.interactiveAction) {
          action = curr.userData.interactiveAction as string;
        }
        if (!assemblyId && curr.userData.assemblyId) {
          assemblyId = curr.userData.assemblyId as string;
        }
        curr = curr.parent;
      }
      if (action || assemblyId) {
        return { action, assemblyId };
      }
    }
    return null;
  };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (isSoftwareGL || e.buttons !== 0) {
      hud.setHoverTooltip(0, 0, null);
      return;
    }
    const hit = findRaycastHit(e.clientX, e.clientY);
    if (!hit) {
      canvasContainer.classList.remove('pointer-hover');
      hud.setHoverTooltip(0, 0, null);
      return;
    }
    canvasContainer.classList.add('pointer-hover');
    if (hit.action === 'start_stop') {
      hud.setHoverTooltip(
        e.clientX,
        e.clientY,
        '2h Chronograph Pusher',
        watch.sim.chronoMode === 'running' ? 'Click to Stop Chronograph' : 'Click to Start Chronograph'
      );
    } else if (hit.action === 'reset') {
      hud.setHoverTooltip(
        e.clientX,
        e.clientY,
        '4h Reset Pusher',
        watch.sim.chronoMode === 'running' ? 'Locked while running (Stop first)' : 'Click to Zero-Reset Counters'
      );
    } else if (hit.action === 'crown') {
      hud.setHoverTooltip(
        e.clientX,
        e.clientY,
        'Signed Winding Crown',
        watch.sim.crownPosition === 0 ? 'Click to Wind Mainspring' : 'Crown Pulled (Hacking Mode)'
      );
    } else if (hit.assemblyId) {
      const spec = ASSEMBLIES.find((a) => a.id === hit.assemblyId);
      if (spec) {
        hud.setHoverTooltip(
          e.clientX,
          e.clientY,
          `${String(spec.index).padStart(2, '0')} · ${spec.shortName}`,
          'Click to inspect & focus'
        );
      }
    }
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved > 5) return;

    const hit = findRaycastHit(e.clientX, e.clientY);
    if (!hit) return;

    if (hit.action === 'start_stop') {
      watch.pressChronoStartStop();
      hud.renderState(buildHudState());
      triggerRender();
      return;
    }
    if (hit.action === 'reset') {
      watch.pressChronoReset();
      hud.renderState(buildHudState());
      triggerRender();
      return;
    }
    if (hit.action === 'crown') {
      if (watch.sim.crownPosition === 0) {
        watch.windCrown(1.2);
      } else {
        watch.adjustTimeMinutes(15);
      }
      hud.renderState(buildHudState());
      triggerRender();
      return;
    }
    if (hit.assemblyId) {
      tourActive = false;
      watch.setHighlightedParts([]);
      watch.setSelectedPart(hit.assemblyId);
      activeCameraPreset = null;
      focusAssembly(hit.assemblyId);
      hud.renderState(buildHudState());
      triggerRender();
    }
  });

  // ─── 3D CALLOUT PINS PROJECTION ──────────────────────────────────────
  const tmpVec = new THREE.Vector3();
  const updateCalloutPins = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const show = pinsVisible;

    for (const spec of ASSEMBLIES) {
      const el = hud.getCalloutElement(spec.id);
      if (!el) continue;
      if (!show || !watch.getPartWorldPin(spec.id, tmpVec)) {
        el.style.display = 'none';
        continue;
      }
      tmpVec.project(camera);
      if (tmpVec.z > 1) {
        el.style.display = 'none';
        continue;
      }
      const sx = (tmpVec.x * 0.5 + 0.5) * width;
      const sy = (-tmpVec.y * 0.5 + 0.5) * height;
      if (sx < 16 || sx > width - 16 || sy < 56 || sy > height - 110) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'inline-flex';
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
    }
  };

  // ─── MAIN RENDER LOOP (60fps Hardware GPU / True On-Demand Software GL) ─
  let lastTime = performance.now();
  let hudTickAccum = 0;
  let softwareRenderQueued = false;

  const renderSingleFrame = (dtSec: number) => {
    if (flyActive) {
      const k = 1 - Math.exp(-5.5 * Math.min(dtSec, 0.05));
      camera.position.lerp(flyTargetPos, k);
      controls.target.lerp(flyTargetLook, k);
      if (
        camera.position.distanceTo(flyTargetPos) < 0.14 &&
        controls.target.distanceTo(flyTargetLook) < 0.14
      ) {
        camera.position.copy(flyTargetPos);
        controls.target.copy(flyTargetLook);
        flyActive = false;
      }
    }

    controls.update();
    const camDist = camera.position.distanceTo(controls.target);
    watch.update(dtSec, camDist, camera.position.z);
    updateCalloutPins();

    if (useComposer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  if (isSoftwareGL) {
    // True render-on-demand for software WebGL: renders immediately on any interaction,
    // updates telemetry cleanly when chronograph runs, and leaves compositor 100% idle between frames!
    triggerRender = () => {
      if (softwareRenderQueued) return;
      softwareRenderQueued = true;
      requestAnimationFrame(() => {
        softwareRenderQueued = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.5);
        lastTime = now;
        renderSingleFrame(dt);
        hud.updateLiveTelemetry(
          watch.sim.chronoMode,
          watch.sim.chronoElapsed,
          watch.sim.powerReserve
        );
      });
    };

    // Initial crisp hero render
    triggerRender();

    // Gentle 1 Hz clock/chrono tick on software GL (0 GPU work when paused!)
    window.setInterval(() => {
      if (watch.sim.timeScale > 0 && watch.sim.crownPosition === 0 && watch.sim.chronoMode === 'running') {
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 1.0);
        lastTime = now;
        watch.update(dt, camera.position.distanceTo(controls.target), camera.position.z);
        hud.updateLiveTelemetry(
          watch.sim.chronoMode,
          watch.sim.chronoElapsed,
          watch.sim.powerReserve
        );
      }
    }, 250);
  } else {
    const animate = (now: number) => {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderSingleFrame(dt);

      hudTickAccum += dt;
      if (hudTickAccum > 0.065) {
        hudTickAccum = 0;
        hud.updateLiveTelemetry(
          watch.sim.chronoMode,
          watch.sim.chronoElapsed,
          watch.sim.powerReserve
        );
      }
    };
    requestAnimationFrame(animate);
  }

  // ─── RESIZE HANDLER ──────────────────────────────────────────────────
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (useComposer) {
      composer.setSize(w, h);
    }
    triggerRender();
  });
}

bootstrap();
