import * as THREE from 'three';

export type VisualPreset = 'studio' | 'lume' | 'blueprint';

export interface EnvironmentRig {
  studioEnv: THREE.Texture;
  lumeEnv: THREE.Texture;
  blueprintEnv: THREE.Texture;
  dispose: () => void;
}

/**
 * Synthesizes photographic watch-studio HDRI environments using PMREMGenerator.
 * Crisp softboxes and controlled dark negative-fill bands give brushed & polished 316L steel,
 * sapphire crystal chamfers, and rhodium Geneva stripes authentic luxury macro reflections.
 */
function buildStudioScene(preset: VisualPreset): THREE.Scene {
  const envScene = new THREE.Scene();

  const makePanel = (
    color: number,
    intensity: number,
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0]
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  if (preset === 'studio') {
    envScene.background = new THREE.Color('#090a0d');
    // Tall overhead watchmaker strip softbox (creates sweeping specular highlight across dome & lugs)
    makePanel(0xffffff, 5.2, 26, 9, [0, 22, 12]);
    // Crisp cool-white key softbox front-left
    makePanel(0xe9f1ff, 4.2, 18, 22, [-24, 10, 18]);
    // Warm champagne fill strip front-right (brings warmth to brass gears & steel chamfers)
    makePanel(0xffe6c7, 3.0, 14, 20, [25, -4, 15]);
    // Rear exhibition-caseback softbox (illuminates Calibre 3861 bridges & ruby jewels from behind)
    makePanel(0xf4f7ff, 4.4, 22, 16, [0, 12, -26]);
    // Lower rim highlight strip for caseback & bracelet underside
    makePanel(0xdbe5f7, 2.4, 24, 8, [0, -24, -14]);
    // Crisp thin accent strips for metallic edge definition
    makePanel(0xffffff, 6.5, 3, 28, [16, 16, -18]);
    makePanel(0xfff1dc, 5.0, 2.5, 24, [-18, -14, 16]);
  } else if (preset === 'lume') {
    envScene.background = new THREE.Color('#030508');
    // Subtle deep twilight moonlit edges so steel silhouette remains readable while lume glows
    makePanel(0x4b74a8, 1.35, 20, 8, [-18, 20, 14]);
    makePanel(0x3a6478, 1.0, 14, 14, [20, -10, 10]);
    makePanel(0x2c4b6e, 0.9, 18, 12, [0, 10, -22]);
  } else {
    // Technical Blueprint environment: clean high-contrast cool white CAD illumination
    envScene.background = new THREE.Color('#0a2342');
    makePanel(0xd9f2ff, 4.2, 28, 14, [0, 24, 16]);
    makePanel(0x88d4ff, 3.2, 20, 20, [-24, 8, 18]);
    makePanel(0xffffff, 3.6, 18, 20, [24, -6, 14]);
    makePanel(0xa9e0ff, 3.8, 24, 18, [0, 10, -24]);
  }

  return envScene;
}

export function createEnvironmentRig(renderer: THREE.WebGLRenderer): EnvironmentRig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const sRT = pmrem.fromScene(buildStudioScene('studio'), 0.035);
  const lRT = pmrem.fromScene(buildStudioScene('lume'), 0.04);
  const bRT = pmrem.fromScene(buildStudioScene('blueprint'), 0.04);

  pmrem.dispose();

  return {
    studioEnv: sRT.texture,
    lumeEnv: lRT.texture,
    blueprintEnv: bRT.texture,
    dispose: () => {
      sRT.dispose();
      lRT.dispose();
      bRT.dispose();
    },
  };
}
