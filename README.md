# Horology Studio — Omega Speedmaster Moonwatch Professional (Calibre 3861)

Interactive, true-to-scale (`1 unit = 1 mm`) 3D mechanical watch explorer faithfully modeling the **Omega Speedmaster Professional Moonwatch "Sapphire Sandwich"** (`Ref. 310.30.42.50.01.002`) and its **Co-Axial Master Chronometer Calibre 3861**.

**Live Demo:** https://landrcy.github.io/horology-studio/

## Highlights

- **Authentic Exterior Geometry & Markings (`42.00 × 47.50 × 13.18 mm`)**
  - Asymmetric 316L stainless steel case with sculpted twisted lyre lugs, crown guards, box-domed front sapphire crystal, and double-step engraved exhibition sapphire caseback (`THE FIRST WATCH WORN ON THE MOON`, `CO-AXIAL MASTER CHRONOMETER`, `PROFESSIONAL MOONWATCH`).
  - Fixed black anodized aluminum **BASE 500** `TACHYMÈTRE` bezel featuring the vintage **Dot Over 90 (DON)** and **Dot Diagonal to 70** scale.
  - Physically stepped matte black dial with recessed concentric-grooved (azurage) 9h/3h/6h subdials, `1/3`-second track calibrated to Calibre 3861's 3 Hz beat, applied 3D rhodium **Ω** emblem, and Super-LumiNova hands and markers.
  - Articulated 5-arched-link-per-row tapered stainless steel bracelet (`20 mm → 15 mm`) with ribbed push-button Ω folding clasp, plus an instant in-app toggle to swap to the stitched black alligator leather strap (`Ref. 310.33.42.50.01.002`).
- **Live Working Co-Axial Master Chronometer Calibre 3861**
  - 29 individually selectable, inspectable, hideable, and isolatable horological assemblies across 6 sub-assemblies.
  - Live `21,600 vph (3 Hz)` oscillating blackened free-sprung balance wheel with 4 gold inertia weights, breathing iridescent **Si14** silicon hairspring, Nivachoc shock absorber, double-tier George Daniels Co-Axial escape wheel & 3-ruby pallet fork, straight Côtes de Genève rhodium bridges, circular perlage mainplate, and meshing brass going train.
  - Working **2h Start/Stop** and **4h Reset** chronograph pushers (clickable directly on the 3D case or HUD) driving the stepped steel switching cam, swinging lateral coupling clutch, steel blocking lever, dual-face reset hammer, and heart cams.
  - Interactive **winding crown**: wind the mainspring barrel & sunburst ratchet/crown wheels in Position 0 (50-hour power reserve), or pull to Position 1 to hack the balance wheel and set the hands.
  - **Time-scale controls** (`Pause`, `0.1×`, `1×`, `10×`, `60×`) and **procedural Web Audio API horological soundscape** (6-beat/sec Co-Axial ticking with spatial proximity scaling, mechanical pusher clicks, and crown ratchet clicks).
- **Disassembly & Visual Studio Presets**
  - **Full Mechanical Explode**, **Axial Stack**, and a **7-Stage Guided Watchmaker Teardown Tour**.
  - **Studio Macro**, **Night Lume**, and **Technical Blueprint** presets, plus a live **X-Ray Transparency Toggle** and numbered 3D callout pins.

## Development

```bash
npm install
npm run dev
npm run build
```
