export interface TourStage {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  explodeMode: 'axial' | 'full';
  explodeAmount: number;
  xray: boolean;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  highlightIds: string[];
  chronoAction?: 'start' | 'stop' | 'reset';
}

export const TEARDOWN_TOUR: TourStage[] = [
  {
    id: 'overview',
    stepNumber: 1,
    title: 'The Sapphire Sandwich Architecture',
    subtitle: 'Ref. 310.30.42.50.01.002 · 42.00 mm × 13.18 mm',
    description:
      'Begin with the fully assembled Moonwatch: 316L asymmetric steel midcase, twisted lyre lugs, Dot-Over-90 anodized tachymeter bezel, matte black step dial with applied rhodium Ω logo, and box-domed sapphire crystal.',
    explodeMode: 'full',
    explodeAmount: 0,
    xray: false,
    cameraPos: [30, -24, 62],
    cameraTarget: [0, 0, 0],
    highlightIds: ['midcase', 'bezel', 'front_crystal'],
  },
  {
    id: 'crystal_dial',
    stepNumber: 2,
    title: 'Crystal, Tachymeter & Step Dial',
    subtitle: 'Dial-Side Separation · 1/3-Second Track',
    description:
      'Lifting off the box-domed sapphire crystal, compression gasket, and Base-500 bezel reveals the stepped perimeter dial, three concave azurage subdials, and curved-tip baton hands calibrated to Calibre 3861’s 3 Hz beat.',
    explodeMode: 'full',
    explodeAmount: 0.48,
    xray: false,
    cameraPos: [38, 18, 66],
    cameraTarget: [0, 2, 16],
    highlightIds: ['front_crystal', 'bezel', 'step_dial', 'hands_main', 'hand_chrono_sec'],
  },
  {
    id: 'caseback_reveal',
    stepNumber: 3,
    title: 'Double-Step Exhibition Caseback',
    subtitle: 'Sapphire Window into Calibre 3861',
    description:
      'Rotating to the reverse uncovers the engraved screw-down display back and Viton O-ring gasket, opening a panoramic vista onto the rhodium-plated, straight Côtes de Genève chronograph movement.',
    explodeMode: 'full',
    explodeAmount: 0.36,
    xray: false,
    cameraPos: [-16, 12, -74],
    cameraTarget: [0, 0, -14],
    highlightIds: ['caseback', 'caseback_gasket', 'chrono_bridge'],
  },
  {
    id: 'chronograph_layer',
    stepNumber: 4,
    title: 'Cam & Lateral-Clutch Chronograph',
    subtitle: 'Live Pushers · Switching Shuttle & Heart Cams',
    description:
      'Separating the Y-shaped chronograph bridge exposes the mechanical choreography: the 2h pusher turns the stepped steel cam, swinging the lateral coupling clutch into the central chronograph runner while lifting the steel brake lever.',
    explodeMode: 'full',
    explodeAmount: 0.68,
    xray: false,
    cameraPos: [-28, 22, -58],
    cameraTarget: [0, 0, -22],
    highlightIds: ['chrono_bridge', 'chrono_runner', 'coupling_clutch', 'cam_shuttle', 'brake_hammer'],
    chronoAction: 'start',
  },
  {
    id: 'going_train_power',
    stepNumber: 5,
    title: 'Mainspring Barrel & Going Gear Train',
    subtitle: '50-Hour Reserve · Manual Crown Winding',
    description:
      'Deeper inside the 27 mm chassis sit the toothed mainspring barrel, coiled Nivaflex ribbon, sunburst ratchet and crown winding wheels, and the four-wheel brass going train transmitting torque down to the escapement.',
    explodeMode: 'full',
    explodeAmount: 0.82,
    xray: false,
    cameraPos: [36, 26, -54],
    cameraTarget: [0, 2, -8],
    highlightIds: ['mainspring_barrel', 'barrel_bridge', 'going_train', 'mainplate'],
  },
  {
    id: 'coaxial_heart',
    stepNumber: 6,
    title: 'Co-Axial Escapement & Si14 Balance',
    subtitle: '21,600 vph (3 Hz) · >15,000 Gauss Antimagnetic',
    description:
      'Zoom into the regulating organ: George Daniels’ double-tier Co-Axial escape wheel and 3-ruby pallet fork impulse the blackened free-sprung balance wheel, governed by an iridescent silicon hairspring under the Nivachoc bridge.',
    explodeMode: 'full',
    explodeAmount: 0.55,
    xray: false,
    cameraPos: [18, -32, -46],
    cameraTarget: [2, -6, -15],
    highlightIds: ['coaxial_escapement', 'balance_assembly'],
  },
  {
    id: 'full_axial_stack',
    stepNumber: 7,
    title: 'Complete Axial Horological Stack',
    subtitle: 'All 29 Assemblies Exploded Along the Optical Axis',
    description:
      'Every mechanical layer aligned cleanly along the center axis — from box sapphire crystal to ribbed folding clasp — with live running gears, escapement oscillation, and interactive part isolation.',
    explodeMode: 'axial',
    explodeAmount: 1.0,
    xray: false,
    cameraPos: [84, 34, 62],
    cameraTarget: [0, -2, -4],
    highlightIds: [],
  },
];
