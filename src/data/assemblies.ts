export type AssemblyGroupId =
  | 'case'
  | 'controls'
  | 'dial'
  | 'chronograph'
  | 'movement'
  | 'bracelet';

export interface AssemblyGroupMeta {
  id: AssemblyGroupId;
  label: string;
  subtitle: string;
}

export interface AssemblySpec {
  id: string;
  index: number;
  name: string;
  shortName: string;
  group: AssemblyGroupId;
  material: string;
  dimensions: string;
  finish: string;
  description: string;
  role: string;
  /** Straight-line Z-axis offset (mm) for Axial Stack mode (homage to blueprint) */
  explodeAxial: [number, number, number];
  /** Multi-axis horological offset (mm) for Full Mechanical Explode mode */
  explodeFull: [number, number, number];
  /** Local anchor position (mm) for 3D callout pin in assembled coordinates */
  pinAnchor: [number, number, number];
  /** Ideal camera offset relative to part world center when focused */
  focusOffset: [number, number, number];
  /** Whether this assembly becomes translucent when X-Ray mode is enabled */
  xrayTranslucent?: boolean;
}

export const ASSEMBLY_GROUPS: AssemblyGroupMeta[] = [
  { id: 'case', label: 'Case & Crystals', subtitle: '42 mm Asymmetric 316L & Sapphire Sandwich' },
  { id: 'controls', label: 'Bezel & Controls', subtitle: 'DON Tachymeter, Crown & Pushers' },
  { id: 'dial', label: 'Step Dial & Hands', subtitle: 'Tri-Compax 1/3s Track & Super-LumiNova' },
  { id: 'chronograph', label: 'Chronograph Layer', subtitle: 'Cam-Actuated Lateral Clutch Architecture' },
  { id: 'movement', label: 'Going Train & Co-Axial', subtitle: 'Calibre 3861 — 26 Jewels, 21,600 vph' },
  { id: 'bracelet', label: 'Bracelet / Strap', subtitle: '5-Link Tapered Steel & Leather Toggle' },
];

export const ASSEMBLIES: AssemblySpec[] = [
  // ─── 1. CASE & CRYSTALS ─────────────────────────────────────────────
  {
    id: 'front_crystal',
    index: 1,
    name: 'Box-Domed Front Sapphire Crystal',
    shortName: 'Front Sapphire',
    group: 'case',
    material: 'Synthetic Corundum (Al₂O₃), Mohs 9',
    dimensions: 'Ø 32.90 mm × 3.40 mm box-dome height',
    finish: 'Optical polish w/ inner anti-reflective coating',
    role: 'Protects the dial and hands while replicating the iconic vintage Hesalite box-profile with scratch-proof clarity.',
    description:
      'Machined from a single boule of synthetic sapphire with an elevated vertical flank and gently curved dome. Internal anti-reflective coating suppresses glare over the matte black step dial while leaving the signature crisp milky chamfer halo at extreme angles.',
    explodeAxial: [0, 0, 48],
    explodeFull: [0, 0, 45],
    pinAnchor: [0, 12.5, 6.9],
    focusOffset: [16, 10, 32],
    xrayTranslucent: true,
  },
  {
    id: 'front_gasket',
    index: 2,
    name: 'Crystal Compression Gasket',
    shortName: 'Crystal Gasket',
    group: 'case',
    material: 'High-Density PTFE (Hytrel Polymer)',
    dimensions: 'Ø 33.40 mm × 0.85 mm wall',
    finish: 'Precision molded low-friction white ring',
    role: 'Creates a pressure-tight 50 m (5 bar) hermetic seal between the sapphire crystal and case flange.',
    description:
      'Seated inside the stepped bezel seat of the midcase, this precision compression ring absorbs thermal expansion differences between stainless steel and sapphire while sealing out dust and moisture.',
    explodeAxial: [0, 0, 48],
    explodeFull: [0, 0, 42],
    pinAnchor: [-11.5, 11.5, 4.1],
    focusOffset: [-20, 12, 26],
  },
  {
    id: 'midcase',
    index: 3,
    name: 'Asymmetric 316L Midcase & Lyre Lugs',
    shortName: 'Steel Midcase',
    group: 'case',
    material: '316L Surgical-Grade Stainless Steel',
    dimensions: '42.00 mm Ø · 47.50 mm lug-to-lug · 20 mm lugs',
    finish: 'Horizontal satin-brushed flanks, mirror-polished twisted lug bevels',
    role: 'Houses the Calibre 3861 movement and shields the crown and chronograph pushers with its asymmetric right-side guard.',
    description:
      'Inspired directly by the 4th-generation ST 105.012 worn during Apollo 11. The right flank expands smoothly to form protective guards around the winding crown and twin mushroom pushers, while the signature twisted lyre lugs curve ergonomically down toward the wrist.',
    explodeAxial: [0, 0, -4],
    explodeFull: [0, 0, 0],
    pinAnchor: [-18.5, 11.0, 1.0],
    focusOffset: [-34, 18, 34],
    xrayTranslucent: true,
  },
  {
    id: 'spacer_ring',
    index: 4,
    name: 'Movement Casing Spacer Ring',
    shortName: 'Spacer Ring',
    group: 'case',
    material: 'Machined Austenitic Steel',
    dimensions: 'Ø 32.80 mm OD / Ø 27.10 mm ID',
    finish: 'Fine lathe-turned satin metal',
    role: 'Centers and locks the 27 mm Calibre 3861 movement rigidly inside the 42 mm outer case.',
    description:
      'Bridges the radial clearance between the compact 12-ligne chronograph calibre and the broad Speedmaster caseband, with precision milled slots allowing the winding stem and chronograph pusher rods to pass freely.',
    explodeAxial: [0, 0, -14],
    explodeFull: [0, 0, -13],
    pinAnchor: [-15.0, -4.0, -1.0],
    focusOffset: [-24, -10, -32],
    xrayTranslucent: true,
  },
  {
    id: 'caseback_gasket',
    index: 5,
    name: 'Caseback Viton O-Ring Gasket',
    shortName: 'Caseback O-Ring',
    group: 'case',
    material: 'Fluoroelastomer (FKM / Viton)',
    dimensions: 'Ø 35.00 mm × 0.80 mm cross-section',
    finish: 'Matte black chemically inert elastomer',
    role: 'Seals the threaded display caseback against 5 bar water pressure and vacuum differentials.',
    description:
      'Compressed within the machined annular channel beneath the caseback threads to maintain the Moonwatch’s 50-meter water resistance and prevent moisture ingress into the rhodium-plated movement.',
    explodeAxial: [0, 0, -48],
    explodeFull: [0, 0, -44],
    pinAnchor: [14.0, -10.5, -3.7],
    focusOffset: [22, -12, -30],
  },
  {
    id: 'caseback',
    index: 6,
    name: 'Double-Step Exhibition Sapphire Caseback',
    shortName: 'Sapphire Caseback',
    group: 'case',
    material: '316L Stainless Steel & Flat Sapphire Crystal',
    dimensions: 'Ø 39.30 mm outer · Ø 27.60 mm viewing aperture',
    finish: 'Brushed inner bevel, polished outer step, black laser engravings',
    role: 'Provides an unobstructed panoramic view of the Co-Axial Calibre 3861 while honoring the 105.012 double-bevel profile.',
    description:
      'Screw-in caseback featuring six watchmaker wrench notches and recessed black-filled engravings reading “THE FIRST WATCH WORN ON THE MOON”, “CO-AXIAL MASTER CHRONOMETER”, and “PROFESSIONAL MOONWATCH” framing the sapphire exhibition window.',
    explodeAxial: [0, 0, -58],
    explodeFull: [0, 0, -56],
    pinAnchor: [0, -15.2, -5.1],
    focusOffset: [10, -16, -42],
    xrayTranslucent: true,
  },

  // ─── 2. BEZEL & EXTERNAL CONTROLS ───────────────────────────────────
  {
    id: 'bezel',
    index: 7,
    name: 'Tachymètre Base-500 Bezel (Dot Over 90)',
    shortName: 'Tachymeter Bezel',
    group: 'controls',
    material: '316L Steel Ring & Black Anodized Aluminum Insert',
    dimensions: 'Ø 39.70 mm OD / Ø 33.30 mm ID',
    finish: 'Polished steel lip, satin-matte anodized black insert w/ silver scale',
    role: 'Converts elapsed chronograph seconds over a measured kilometer or mile directly into speed (60–500 units/hour).',
    description:
      'Restores the beloved vintage pre-1970 Speedmaster typography: crisp French “TACHYMÈTRE” accent, Base-500 graduations (including 350, 275, 225, 190, 160), the celebrated “Dot Over 90” (DON), and “Dot Diagonal to 70”.',
    explodeAxial: [0, 0, 41],
    explodeFull: [0, 0, 35],
    pinAnchor: [13.2, 13.2, 4.1],
    focusOffset: [22, 18, 32],
  },
  {
    id: 'crown_stem',
    index: 8,
    name: 'Signed Winding Crown & Steel Stem',
    shortName: 'Crown & Stem',
    group: 'controls',
    material: '316L Stainless Steel & Hardened Carbon Steel Stem',
    dimensions: 'Ø 6.60 mm knurled crown · Ø 1.00 mm stem',
    finish: '24 crisp radial flutes, mirror-polished embossed Ω crest',
    role: 'Winds the mainspring in Position 0 and pulls out to Position 1 to engage the hacking lever and set the hands.',
    description:
      'Non-screw-down push-pull crown protected by asymmetric guards. Clicking or scrolling while in Position 0 winds the mainspring barrel via the crown and ratchet wheels; pulling it out arrests the balance wheel for precision synchronization.',
    explodeAxial: [11, 0, -4],
    explodeFull: [22, 0, 0],
    pinAnchor: [23.8, 0, -0.35],
    focusOffset: [34, 6, 18],
  },
  {
    id: 'pusher_start',
    index: 9,
    name: 'Chronograph Start / Stop Pusher (2h)',
    shortName: 'Start/Stop Pusher',
    group: 'controls',
    material: '316L Stainless Steel & Coiled Return Spring',
    dimensions: 'Ø 4.60 mm flat mushroom cap · 1.20 mm travel',
    finish: 'Mirror-polished flat cap and brushed cylindrical barrel',
    role: 'Actuates the internal operating lever and switching shuttle to engage or disengage the lateral chronograph clutch.',
    description:
      'Positioned at 2 o’clock along the asymmetric crown guard. Depressing this pusher compresses its internal spring and drives the switching cam to engage or brake the chronograph seconds runner.',
    explodeAxial: [9, 5.5, -4],
    explodeFull: [19, 11.5, 0],
    pinAnchor: [20.5, 11.8, -0.35],
    focusOffset: [32, 18, 20],
  },
  {
    id: 'pusher_reset',
    index: 10,
    name: 'Chronograph Zero-Reset Pusher (4h)',
    shortName: 'Reset Pusher',
    group: 'controls',
    material: '316L Stainless Steel & Coiled Return Spring',
    dimensions: 'Ø 4.60 mm flat mushroom cap · 1.20 mm travel',
    finish: 'Mirror-polished flat cap and brushed cylindrical barrel',
    role: 'Drives the dual-face reset hammer onto the chronograph heart cams to fly all elapsed counters instantaneously back to zero.',
    description:
      'Positioned at 4 o’clock and mechanically locked while the chronograph is running. Once stopped, depressing the reset pusher releases the hammer onto the seconds, 30-minute, and 12-hour heart cams.',
    explodeAxial: [9, -5.5, -4],
    explodeFull: [19, -11.5, 0],
    pinAnchor: [20.5, -11.8, -0.35],
    focusOffset: [32, -18, 20],
  },

  // ─── 3. STEP DIAL & HANDS ───────────────────────────────────────────
  {
    id: 'step_dial',
    index: 11,
    name: 'Matte Black Step Dial & Applied Ω Logo',
    shortName: 'Step Dial',
    group: 'dial',
    material: 'Brass Dial Plate, Galvanic Matte Black Lacquer, Rhodium Ω',
    dimensions: 'Ø 32.40 mm · 0.30 mm outer step · 3 recessed azurage registers',
    finish: 'Fine-grain anti-glare matte black, concentric snailed subdials, Super-LumiNova',
    role: 'Delivers Apollo-grade instant legibility with 1/3-second chronograph subdivisions calibrated to the 3 Hz Calibre 3861.',
    description:
      'Features the authentic stepped perimeter shelf where the 1/3-second track sits lower than the main dial plane, three concave azurage-grooved subdials (9h running seconds, 3h 30-min, 6h 12-hr), luminous baton indices with twin 12-o’clock dots, and the Sapphire Sandwich’s raised polished rhodium Ω emblem.',
    explodeAxial: [0, 0, 18],
    explodeFull: [0, 0, 16],
    pinAnchor: [0, 8.8, 2.3],
    focusOffset: [0, 4, 34],
  },
  {
    id: 'hands_main',
    index: 12,
    name: 'Baton Hour & Minute Hands',
    shortName: 'Hour & Minute Hands',
    group: 'dial',
    material: 'Lacquered Brass w/ Green-Emission Super-LumiNova',
    dimensions: 'Hour 9.8 mm · Minute 14.5 mm (curved tip)',
    finish: 'Matte high-contrast white lacquer over black center hubs',
    role: 'Indicates local hours and minutes with zero-parallax readability across the stepped outer minute track.',
    description:
      'Classic Speedmaster baton hands with pointed tips and long luminous channels. The minute hand is delicately arched downward at its extremity to hug the lower shelf of the step dial, eliminating parallax reading error.',
    explodeAxial: [0, 0, 29],
    explodeFull: [0, 0, 25],
    pinAnchor: [-6.0, 5.5, 3.1],
    focusOffset: [-10, 8, 28],
  },
  {
    id: 'hand_chrono_sec',
    index: 13,
    name: 'Central Chronograph Seconds Hand',
    shortName: 'Chrono Seconds Hand',
    group: 'dial',
    material: 'White-Lacquered Steel w/ Super-LumiNova Diamond',
    dimensions: '15.2 mm sweep radius · teardrop counterweight',
    finish: 'Matte white paint w/ luminous diamond arrow & black hub cap',
    role: 'Measures elapsed seconds to 1/6-second precision and points directly to the bezel tachymeter scale.',
    description:
      'Iconic spear-tipped lance hand mounted directly onto the central chronograph runner’s steel arbor. Balanced by its unmistakable teardrop counterweight so high-velocity zero-reset snaps remain stress-free.',
    explodeAxial: [0, 0, 34],
    explodeFull: [0, 0, 30],
    pinAnchor: [0, 13.0, 3.65],
    focusOffset: [8, 12, 26],
  },
  {
    id: 'hands_subdials',
    index: 14,
    name: 'Tri-Compax Subdial Hands (9h / 3h / 6h)',
    shortName: 'Subdial Hands',
    group: 'dial',
    material: 'White-Lacquered Brass',
    dimensions: '3.25 mm sweep radius × 3 registers',
    finish: 'Matte white lacquer w/ tapered leaf tips',
    role: 'Displays continuous running seconds (9h), 30-minute chronograph register (3h), and 12-hour chronograph totalizer (6h).',
    description:
      'Three precision-balanced miniature baton hands seated inside the recessed snailed subdials: the 9h hand ticks smoothly at 6 steps/sec directly from the fourth wheel, while the 3h and 6h hands accumulate elapsed mission durations.',
    explodeAxial: [0, 0, 24],
    explodeFull: [0, 0, 21],
    pinAnchor: [-6.95, 0, 2.45],
    focusOffset: [-12, -4, 24],
  },

  // ─── 4. CHRONOGRAPH MECHANISM (UPPER CAL. 3861 LAYER) ───────────────
  {
    id: 'chrono_bridge',
    index: 15,
    name: 'Y-Shaped Rhodium Chronograph Bridge',
    shortName: 'Chronograph Bridge',
    group: 'chronograph',
    material: 'Rhodium-Plated Brass w/ Synthetic Ruby Bearing',
    dimensions: '21.4 mm span × 1.15 mm thickness',
    finish: 'Straight Côtes de Genève, diamond-cut anglage bevels, OMEGA 3861 engraving',
    role: 'Supports the upper jewel pivots of the central chronograph runner and 30-minute counter wheel.',
    description:
      'The architectural centerpiece visible through the sapphire caseback. Finished with crisp straight Geneva stripes and silver-tone slotted screws, it spans the chronograph plane while keeping the cam, hammers, and lateral clutch dramatically exposed.',
    explodeAxial: [0, 0, -40],
    explodeFull: [0, 1.5, -36],
    pinAnchor: [2.2, 3.8, -3.5],
    focusOffset: [8, 10, -28],
    xrayTranslucent: true,
  },
  {
    id: 'chrono_runner',
    index: 16,
    name: 'Central Chronograph Runner & Heart Cam',
    shortName: 'Chrono Runner',
    group: 'chronograph',
    material: 'Hardened Steel Wheel & Polished Steel Heart Cam',
    dimensions: 'Ø 7.10 mm fine-pitch toothed wheel',
    finish: 'Circular brushed wheel, mirror-polished heart-shaped zero-reset cam',
    role: 'Drives the central chronograph seconds hand and instantaneously returns it to 12 o’clock via the heart cam.',
    description:
      'Mounted coaxially through the movement center with ultra-fine teeth that minimize stutter upon lateral clutch engagement. Its underside impulse finger advances the 30-minute counter by one crisp step every 60 seconds.',
    explodeAxial: [0, 0, -35],
    explodeFull: [0, 0, -30],
    pinAnchor: [0, 0, -2.7],
    focusOffset: [-8, 6, -24],
  },
  {
    id: 'coupling_clutch',
    index: 17,
    name: 'Lateral Coupling Yoke & Clutch Wheel',
    shortName: 'Lateral Clutch',
    group: 'chronograph',
    material: 'Satin-Grained Steel Yoke, Gold-Plated Brass Wheel, Eccentric Screws',
    dimensions: 'Ø 5.00 mm coupling wheel · 18th ruby jewel pivot',
    finish: 'Straight-grained steel arm w/ beveled edges & slotted adjustment eccentrics',
    role: 'Pivots horizontally into engagement to transfer torque from the continuously turning driving wheel to the central chronograph runner.',
    description:
      'A classic horological spectacle: the brass driving wheel on the fourth-wheel arbor spins constantly, and pressing Start swings this jewelled yoke inward so the coupling wheel meshes cleanly to launch the chronograph.',
    explodeAxial: [0, 0, -31],
    explodeFull: [-6.5, 0.5, -26],
    pinAnchor: [-4.0, -0.3, -2.55],
    focusOffset: [-14, 4, -22],
  },
  {
    id: 'cam_shuttle',
    index: 18,
    name: 'Two-Level Switching Cam & Operating Lever',
    shortName: 'Switching Cam',
    group: 'chronograph',
    material: 'Hardened Tool Steel (Cam / Navette & Jumper Spring)',
    dimensions: '6.8 mm stepped cam profile',
    finish: 'Straight-grained top face, polished functional cam lobes',
    role: 'Translates linear Start/Stop pusher strokes into precise rotary states that command the clutch, brake, and hammers.',
    description:
      'Evolution of the NASA-proven Lemania 1873 architecture. Instead of a fragile column wheel, Calibre 3861 uses a rugged two-tier steel switching cam indexed by a jumper spring to survive extreme launch G-forces and shocks.',
    explodeAxial: [0, 0, -28],
    explodeFull: [5.5, 6.0, -27],
    pinAnchor: [6.0, 6.2, -2.6],
    focusOffset: [14, 12, -22],
  },
  {
    id: 'brake_hammer',
    index: 19,
    name: 'Steel Brake Lever & Dual-Face Reset Hammer',
    shortName: 'Brake & Hammer',
    group: 'chronograph',
    material: 'Non-Magnetic Austenitic Steel (Upgraded from Delrin)',
    dimensions: '14.2 mm dual-face hammer · 9.4 mm blocking lever',
    finish: 'Straight satin graining w/ mirror-polished bevels and hammer faces',
    role: 'Freezes the chronograph runner cleanly upon Stop and strikes both heart cams simultaneously upon Reset.',
    description:
      'On Calibre 3861, Omega restored a full-metal blocking lever for crisp tactile actuation and long-term durability. When stopped, the brake locks the chronograph wheel; when reset is pressed, the dual-face hammer drops firmly onto the seconds and minutes heart cams.',
    explodeAxial: [0, 0, -33],
    explodeFull: [-3.5, -6.5, -31],
    pinAnchor: [-2.0, -4.0, -2.85],
    focusOffset: [-10, -12, -24],
  },
  {
    id: 'minute_hour_counters',
    index: 20,
    name: '30-Minute Recorder & 12-Hour Counter Train',
    shortName: 'Min & Hour Counters',
    group: 'chronograph',
    material: 'Brass Toothed Runners, Steel Heart Cams & Jumper Spring',
    dimensions: 'Ø 5.40 mm 30-min runner (3h) · Ø 5.80 mm 12-hr wheel (6h)',
    finish: 'Circular brushed brass gears, polished steel jumper & heart cams',
    role: 'Counts elapsed chronograph minutes in crisp semi-instant jumps at 3 o’clock and continuous elapsed hours at 6 o’clock.',
    description:
      'Combines the movement-side 30-minute counter wheel (indexed once per revolution by the central runner finger and steadied by a tensioned jumper spring) with the dial-side 12-hour totalizer driven off the mainspring barrel.',
    explodeAxial: [0, 0, -25],
    explodeFull: [6.8, -3.5, -22],
    pinAnchor: [6.95, 0, -2.4],
    focusOffset: [16, -4, -22],
  },

  // ─── 5. GOING TRAIN & CO-AXIAL ESCAPEMENT ───────────────────────────
  {
    id: 'mainplate',
    index: 21,
    name: 'Jewelled Mainplate & Dial-Side Keyless Works',
    shortName: 'Mainplate & Keyless',
    group: 'movement',
    material: 'Rhodium-Plated Brass Plate & Hardened Steel Keyless Gears',
    dimensions: 'Ø 27.00 mm (12 lignes) × 1.35 mm structural chassis',
    finish: 'Circular overlapping perlage graining, recessed jewel pockets',
    role: 'Serves as the precision structural foundation anchoring every bridge, pivot, dial foot, and stem winding/setting mechanism.',
    description:
      'CNC-milled with over 40 stepped recesses and decorated with fine circular perlage. Its dial side houses the keyless works — winding pinion, sliding clutch, setting lever, yoke, and motion works that turn the hour and minute hands.',
    explodeAxial: [0, 0, 8],
    explodeFull: [0, 0, 6],
    pinAnchor: [-9.0, 8.2, 0.9],
    focusOffset: [-18, 14, 24],
    xrayTranslucent: true,
  },
  {
    id: 'mainspring_barrel',
    index: 22,
    name: 'Mainspring Barrel & Coiled Alloy Mainspring',
    shortName: 'Mainspring Barrel',
    group: 'movement',
    material: 'Brass Toothed Drum & Antimagnetic Nivaflex Mainspring Ribbon',
    dimensions: 'Ø 10.60 mm barrel · 50-hour energy reserve',
    finish: 'Circular brushed brass drum, tempered dark-steel spiral spring',
    role: 'Stores mechanical energy wound via the crown and releases constant torque through the going train for 50 hours.',
    description:
      'Inside the toothed barrel drum sits a tightly wound spiral mainspring ribbon. Winding the crown in Position 0 rotates the barrel arbor to coil the spring tighter, visibly expanding the power reserve gauge up to 50 hours.',
    explodeAxial: [0, 0, -11],
    explodeFull: [3.2, 5.2, -14],
    pinAnchor: [3.2, 5.6, -0.3],
    focusOffset: [14, 16, -24],
  },
  {
    id: 'barrel_bridge',
    index: 23,
    name: 'Barrel & Train Bridge w/ Ratchet & Crown Wheels',
    shortName: 'Barrel Bridge & Winding',
    group: 'movement',
    material: 'Rhodium-Plated Brass Bridge & Sunburst-Grained Steel Winding Wheels',
    dimensions: '24.8 mm main bridge · Ø 8.6 mm ratchet · Ø 5.8 mm crown wheel',
    finish: 'Straight Côtes de Genève, silver screws, sunburst steel ratchet',
    role: 'Locks the barrel and going train pivots in place while transmitting manual crown torque into the mainspring arbor.',
    description:
      'Engraved with “OMEGA”, “TWENTY-SIX (26) JEWELS”, “SWISS”, and “CO-AXIAL MASTER CHRONOMETER”. Topped by the exposed sunburst-finished ratchet wheel, click spring, and crown wheel that rotate visibly whenever you wind the watch.',
    explodeAxial: [0, 0, -21],
    explodeFull: [3.0, 3.8, -19],
    pinAnchor: [5.6, 5.8, -1.6],
    focusOffset: [16, 14, -26],
    xrayTranslucent: true,
  },
  {
    id: 'going_train',
    index: 24,
    name: 'Going Gear Train (Center, 3rd, 4th & Driving Wheels)',
    shortName: 'Going Gear Train',
    group: 'movement',
    material: 'Gold-Plated Brass Spoked Wheels & Hardened Steel Pinions',
    dimensions: '4-wheel stepped reduction train · 26-jewel movement architecture',
    finish: 'Circular brushed brass rims, chamfered spokes, polished steel arbors',
    role: 'Steps up mainspring torque into exact angular velocities: 1 rev/hr (center), 1 rev/min (fourth/seconds), and 3 Hz escape drive.',
    description:
      'Every gear in the going train meshes at horological ratios: barrel drives the center wheel (minutes), third wheel, fourth wheel (aligned to the 9h running seconds subdial and carrying the brass chronograph driving wheel), and into the Co-Axial escapement.',
    explodeAxial: [0, 0, -15],
    explodeFull: [-5.5, 2.0, -15],
    pinAnchor: [-6.5, 1.5, -0.4],
    focusOffset: [-18, 6, -24],
  },
  {
    id: 'coaxial_escapement',
    index: 25,
    name: 'Co-Axial Escapement Wheel & 3-Jewel Pallet Fork',
    shortName: 'Co-Axial Escapement',
    group: 'movement',
    material: 'Antimagnetic NiP-Alloy Double-Tier Wheel & Synthetic Ruby Pallets',
    dimensions: 'Ø 4.40 mm dual-level escape wheel · 3 ruby impulse/locking stones',
    finish: 'Micro-electroformed satin alloy & crimson synthetic ruby stones',
    role: 'Delivers radial, near-frictionless impulses to the balance wheel without needing traditional pallet lubrication.',
    description:
      'George Daniels’ revolutionary escapement engineered into the Moonwatch for Calibre 3861. Its stacked double-tier Co-Axial wheel and three-stone pallet fork replace sliding friction with radial impulse, enabling METAS 0/+5 sec/day precision.',
    explodeAxial: [0, 0, -18],
    explodeFull: [-4.5, -6.5, -17],
    pinAnchor: [-2.6, -6.3, -0.9],
    focusOffset: [-12, -16, -20],
  },
  {
    id: 'balance_assembly',
    index: 26,
    name: 'Free-Sprung Balance, Si14 Silicon Hairspring & Cock',
    shortName: 'Balance & Si14 Spring',
    group: 'movement',
    material: 'Blackened Titanium-Alloy Balance, Gold Micro-Screws, Si14 Silicon, Nivachoc',
    dimensions: 'Ø 10.00 mm balance · 21,600 vph (3 Hz) · >15,000 Gauss',
    finish: 'Dark anodized balance rim, iridescent blue-slate silicon spiral, Geneva-striped cock',
    role: 'Regulates timekeeping with an antimagnetic silicon hairspring breathing at 6 beats per second and hacking stop-seconds.',
    description:
      'The beating heart of Calibre 3861: a blackened free-sprung balance wheel regulated by four recessed gold inertia weights, paired with a non-magnetic Si14 silicon hairspring and a rhodium balance bridge crowned by Omega’s twin-arm Nivachoc shock absorber.',
    explodeAxial: [0, 0, -25],
    explodeFull: [5.5, -7.2, -23],
    pinAnchor: [4.4, -6.2, -2.3],
    focusOffset: [14, -14, -22],
  },

  // ─── 6. BRACELET / STRAP & CLASP ────────────────────────────────────
  {
    id: 'endlinks_bars',
    index: 27,
    name: 'Solid End-Links & Stainless Spring Bars',
    shortName: 'End-Links & Bars',
    group: 'bracelet',
    material: '316L Stainless Steel & Double-Flanged Spring Bars',
    dimensions: '20.00 mm lug span · Ø 1.80 mm telescopic spring bars',
    finish: 'Brushed 5-link sculpted profile matching the twisted case curvature',
    role: 'Anchors the bracelet or leather strap seamlessly into the Speedmaster’s 20 mm lyre lugs.',
    description:
      'Precision-milled solid end-links contour tightly against the circular midcase wall and drop sharply downward from the lug tips, giving the 3861 Moonwatch its famously compact, ergonomic drape.',
    explodeAxial: [0, 0, -4],
    explodeFull: [0, 0, -4],
    pinAnchor: [0, 22.8, -1.6],
    focusOffset: [16, 26, 22],
  },
  {
    id: 'bracelet_strap',
    index: 28,
    name: '5-Link Tapered Steel Bracelet / Stitched Leather',
    shortName: 'Bracelet / Strap',
    group: 'bracelet',
    material: '316L Steel (20→15 mm Taper) or Alligator-Grain Black Leather',
    dimensions: '20.0 mm → 15.0 mm dramatic vintage taper · articulated links',
    finish: 'Brushed outer/center links w/ polished thin intermediate links (or matte stitched leather)',
    role: 'Articulates smoothly around the wrist; switchable in-app between Ref. 310.30 (steel) and Ref. 310.33 (leather).',
    description:
      'Signature Sapphire Sandwich five-arched-links-per-row bracelet featuring mirror-polished intermediate highlight links framing brushed outer and center links — plus a live toggle to inspect the stitched black leather strap variant.',
    explodeAxial: [0, 0, -14],
    explodeFull: [0, 0, -14],
    pinAnchor: [0, -37.5, -18.0],
    focusOffset: [28, -28, 16],
  },
  {
    id: 'clasp',
    index: 29,
    name: 'Ribbed Push-Button Folding Clasp',
    shortName: 'Folding Clasp',
    group: 'bracelet',
    material: '316L Stainless Steel w/ Twin Release Pushers & Ω Crest',
    dimensions: '17.2 mm width × 31.0 mm vintage grooved cover',
    finish: 'Brushed horizontal-ribbed lid, polished bevels & raised Ω logo',
    role: 'Secures the bracelet with twin safety pushers and an articulated brushed deployant blade mechanism.',
    description:
      'Narrow, tapering vintage-inspired clasp stamped with longitudinal grooves and crowned by a crisp polished Ω emblem on its cover, opening via twin machined side buttons.',
    explodeAxial: [0, 0, -24],
    explodeFull: [0, 0, -22],
    pinAnchor: [0, 0, -58.5],
    focusOffset: [26, -12, -56],
  },
];
