import { ASSEMBLIES, ASSEMBLY_GROUPS, type AssemblySpec } from '../data/assemblies';
import { TEARDOWN_TOUR, type TourStage } from '../data/tour';
import type { VisualPreset } from '../engine/environment';
import type { ExplodeMode, StrapVariant } from '../watch/types';

export interface HudCallbacks {
  onVisualPreset: (preset: VisualPreset) => void;
  onStrapVariant: (variant: StrapVariant) => void;
  onToggleXRay: () => void;
  onTogglePins: () => void;
  onToggleAudio: () => void;
  onExplodeMode: (mode: ExplodeMode) => void;
  onExplodeChange: (amount: number) => void;
  onStartTour: () => void;
  onTourStep: (index: number) => void;
  onExitTour: () => void;
  onChronoStartStop: () => void;
  onChronoReset: () => void;
  onWindCrown: () => void;
  onToggleCrownPull: () => void;
  onAdjustTime: (minutes: number) => void;
  onSyncClock: () => void;
  onTimeScale: (scale: number) => void;
  onCameraPreset: (preset: string) => void;
  onSelectPart: (id: string | null, focusCamera: boolean) => void;
  onTogglePartVisible: (id: string) => void;
  onIsolatePart: (id: string | null) => void;
  onShowAllParts: () => void;
}

export interface HudStateView {
  preset: VisualPreset;
  strap: StrapVariant;
  xray: boolean;
  pinsVisible: boolean;
  audioEnabled: boolean;
  explodeMode: ExplodeMode;
  explodeAmount: number;
  tourActive: boolean;
  tourIndex: number;
  chronoMode: 'reset' | 'running' | 'stopped';
  chronoElapsed: number;
  powerReserve: number;
  crownPosition: 0 | 1;
  timeScale: number;
  selectedPartId: string | null;
  isolatedPartId: string | null;
  hiddenPartIds: Set<string>;
  activeCameraPreset: string | null;
}

const ICONS = {
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9.9 4.2A10.7 10.7 0 0 1 12 4c6.5 0 10 8 10 8a17.5 17.5 0 0 1-3.3 4.4"/><path d="M6.6 6.6C3.9 8.4 2 12 2 12s3.5 8 10 8a9.8 9.8 0 0 0 4.8-1.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8Z"/></svg>`,
  xray: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="21"/></svg>`,
};

function formatChrono(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds * 10) % 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}

export class HorologyHUD {
  private readonly root: HTMLElement;
  private readonly calloutLayer: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private drawerOpen = false;
  private calloutEls: Map<string, HTMLButtonElement> = new Map();
  private tooltipEl: HTMLDivElement;

  // Dynamic UI refs updated at 60Hz without rebuilding DOM
  private chronoReadoutEl!: HTMLSpanElement;
  private startStopBtnEl!: HTMLButtonElement;
  private resetBtnEl!: HTMLButtonElement;
  private reserveFillEl!: HTMLDivElement;
  private reserveTextEl!: HTMLSpanElement;
  private explodeSliderEl!: HTMLInputElement;
  private explodePctEl!: HTMLSpanElement;
  private crownPullBtnEl!: HTMLButtonElement;
  private crownTimeBtnsEl!: HTMLDivElement;
  private drawerEl!: HTMLElement;
  private drawerToggleBtnEl!: HTMLButtonElement;
  private rightColumnEl!: HTMLDivElement;

  constructor(root: HTMLElement, calloutLayer: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.calloutLayer = calloutLayer;
    this.callbacks = callbacks;

    this.tooltipEl = document.createElement('div');
    this.tooltipEl.className = 'hover-tooltip';
    document.body.appendChild(this.tooltipEl);

    this.buildShell();
    this.buildCalloutPins();
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <header class="hud-top">
        <div class="brand-block">
          <div class="brand-title-row">
            <a href="https://landrcy.github.io/3d-studio/" style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:6px;border:1px solid rgba(255,255,255,0.16);background:rgba(15,17,22,0.75);color:#f4efe6;text-decoration:none;font-size:11px;font-weight:600;letter-spacing:0.04em;margin-right:8px;" title="Back to 3D Studio Showcase Hub">← All Models</a>
            <h1 class="brand-title">OMEGA SPEEDMASTER</h1>
            <span class="brand-ref">REF. 310.30.42.50.01.002</span>
          </div>
          <div class="brand-subtitle">Moonwatch Professional · Sapphire Sandwich · Co-Axial Calibre 3861</div>
        </div>

        <div class="top-actions">
          <div class="glass-bar" role="group" aria-label="Assemblies panel">
            <button id="btn-drawer" class="btn" title="Toggle 29-assembly horological breakdown">
              ${ICONS.layers}<span>Assemblies (29)</span>
            </button>
          </div>

          <div class="glass-bar" role="group" aria-label="Visual studio preset">
            <button id="preset-studio" class="btn active" data-preset-btn="studio">Studio</button>
            <button id="preset-lume" class="btn" data-preset-btn="lume">Night Lume</button>
            <button id="preset-blueprint" class="btn" data-preset-btn="blueprint">Blueprint</button>
          </div>

          <div class="glass-bar" role="group" aria-label="Bracelet or strap">
            <button id="strap-steel" class="btn active" data-strap-btn="steel">5-Link Steel</button>
            <button id="strap-leather" class="btn" data-strap-btn="leather">Leather</button>
          </div>

          <div class="glass-bar" role="group" aria-label="Inspection tools">
            <button id="btn-xray" class="btn" title="Make case & bridges translucent to watch live internal gears">${ICONS.xray}<span>X-Ray</span></button>
            <button id="btn-pins" class="btn" title="Toggle numbered 3D horological callout pins">${ICONS.pin}<span>Pins</span></button>
            <button id="btn-audio" class="btn" title="Toggle procedural 21,600 vph Co-Axial ticking & mechanical clicks">${ICONS.soundOff}<span>Sound</span></button>
          </div>
        </div>
      </header>

      <main class="hud-middle">
        <aside id="assemblies-drawer" class="drawer-shell collapsed" aria-label="Watch assemblies hierarchy">
          <div class="drawer-header">
            <span class="drawer-title">Calibre 3861 Breakdown</span>
            <button id="btn-show-all" class="btn" style="padding:3px 8px;font-size:0.66rem;">Show All</button>
          </div>
          <div id="drawer-tree" class="drawer-scroll"></div>
        </aside>

        <div id="right-column" class="right-column"></div>
      </main>

      <footer class="hud-bottom">
        <div class="camera-strip" role="group" aria-label="Camera macro views">
          <button class="btn" data-cam="hero">Hero 3/4</button>
          <button class="btn" data-cam="dial">Dial Macro</button>
          <button class="btn" data-cam="caseback">Caseback 3861</button>
          <button class="btn" data-cam="escapement">Co-Axial Heart</button>
          <button class="btn" data-cam="crown">Crown & Pushers</button>
          <button class="btn" data-cam="exploded">Exploded Iso</button>
        </div>

        <div class="control-dock">
          <div class="dock-section">
            <span class="dock-label">Separate</span>
            <button id="mode-full" class="btn active" data-explode-mode="full">Full</button>
            <button id="mode-axial" class="btn" data-explode-mode="axial">Axial</button>
            <button id="mode-tour" class="btn">Tour</button>
            <div class="explode-slider-wrap">
              <input id="explode-slider" class="explode-slider" type="range" min="0" max="100" value="0" aria-label="Exploded disassembly percentage" />
              <span id="explode-pct" class="mono-readout">0%</span>
            </div>
          </div>

          <div class="dock-divider"></div>

          <div class="dock-section">
            <span class="dock-label">Chrono</span>
            <span id="chrono-readout" class="chrono-readout">00:00.0</span>
            <button id="btn-chrono-start" class="btn outline-active" title="Actuate 2h Start/Stop pusher">Start</button>
            <button id="btn-chrono-reset" class="btn" title="Actuate 4h Reset pusher (when stopped)">Reset</button>
          </div>

          <div class="dock-divider"></div>

          <div class="dock-section">
            <span class="dock-label">Crown</span>
            <button id="btn-wind" class="btn" title="Wind mainspring barrel & ratchet wheels">Wind +</button>
            <div class="reserve-meter" title="50-Hour Mainspring Power Reserve">
              <div class="reserve-track"><div id="reserve-fill" class="reserve-fill" style="width:78%"></div></div>
              <span id="reserve-text" class="reserve-text">39h / 50h</span>
            </div>
            <button id="btn-crown-pull" class="btn" title="Pull crown to Position 1 to hack balance wheel & set time">Pull / Hack</button>
            <div id="crown-time-btns" style="display:none;gap:3px;align-items:center;">
              <button id="btn-time-minus" class="btn" style="padding:5px 7px;">-15m</button>
              <button id="btn-time-plus" class="btn" style="padding:5px 7px;">+15m</button>
              <button id="btn-time-now" class="btn" style="padding:5px 7px;">Now</button>
            </div>
          </div>

          <div class="dock-divider"></div>

          <div class="dock-section" role="group" aria-label="Simulation time speed">
            <span class="dock-label">Rate</span>
            <button class="btn" data-speed="0" title="Freeze movement for inspection">Pause</button>
            <button class="btn" data-speed="0.1">0.1×</button>
            <button class="btn active" data-speed="1">1×</button>
            <button class="btn" data-speed="10">10×</button>
            <button class="btn" data-speed="60">60×</button>
          </div>
        </div>
      </footer>

      <div class="blueprint-stamp" aria-hidden="true">
        <div class="blueprint-cell"><span>Drawing</span>Exploded assembly · Cal. 3861</div>
        <div class="blueprint-cell"><span>Scale</span>1 : 1 mm (Ø 42.00 mm)</div>
      </div>
    `;

    // Cache element references
    this.chronoReadoutEl = this.root.querySelector('#chrono-readout')!;
    this.startStopBtnEl = this.root.querySelector('#btn-chrono-start')!;
    this.resetBtnEl = this.root.querySelector('#btn-chrono-reset')!;
    this.reserveFillEl = this.root.querySelector('#reserve-fill')!;
    this.reserveTextEl = this.root.querySelector('#reserve-text')!;
    this.explodeSliderEl = this.root.querySelector('#explode-slider')!;
    this.explodePctEl = this.root.querySelector('#explode-pct')!;
    this.crownPullBtnEl = this.root.querySelector('#btn-crown-pull')!;
    this.crownTimeBtnsEl = this.root.querySelector('#crown-time-btns')!;
    this.drawerEl = this.root.querySelector('#assemblies-drawer')!;
    this.drawerToggleBtnEl = this.root.querySelector('#btn-drawer')!;
    this.rightColumnEl = this.root.querySelector('#right-column')!;

    // Wire events
    this.drawerToggleBtnEl.addEventListener('click', () => {
      this.drawerOpen = !this.drawerOpen;
      this.drawerEl.classList.toggle('collapsed', !this.drawerOpen);
      this.drawerToggleBtnEl.classList.toggle('outline-active', this.drawerOpen);
    });

    this.root.querySelector('#btn-show-all')!.addEventListener('click', () => {
      this.callbacks.onShowAllParts();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-preset-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onVisualPreset(btn.dataset.presetBtn as VisualPreset);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-strap-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onStrapVariant(btn.dataset.strapBtn as StrapVariant);
      });
    });

    this.root.querySelector('#btn-xray')!.addEventListener('click', () => this.callbacks.onToggleXRay());
    this.root.querySelector('#btn-pins')!.addEventListener('click', () => this.callbacks.onTogglePins());
    this.root.querySelector('#btn-audio')!.addEventListener('click', () => this.callbacks.onToggleAudio());

    this.root.querySelectorAll<HTMLButtonElement>('[data-explode-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onExplodeMode(btn.dataset.explodeMode as ExplodeMode);
      });
    });

    this.root.querySelector('#mode-tour')!.addEventListener('click', () => this.callbacks.onStartTour());

    this.explodeSliderEl.addEventListener('input', () => {
      const val = Number(this.explodeSliderEl.value) / 100;
      this.callbacks.onExplodeChange(val);
    });

    this.startStopBtnEl.addEventListener('click', () => this.callbacks.onChronoStartStop());
    this.resetBtnEl.addEventListener('click', () => this.callbacks.onChronoReset());
    this.root.querySelector('#btn-wind')!.addEventListener('click', () => this.callbacks.onWindCrown());
    this.crownPullBtnEl.addEventListener('click', () => this.callbacks.onToggleCrownPull());
    this.root.querySelector('#btn-time-minus')!.addEventListener('click', () => this.callbacks.onAdjustTime(-15));
    this.root.querySelector('#btn-time-plus')!.addEventListener('click', () => this.callbacks.onAdjustTime(15));
    this.root.querySelector('#btn-time-now')!.addEventListener('click', () => this.callbacks.onSyncClock());

    this.root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onTimeScale(Number(btn.dataset.speed));
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onCameraPreset(btn.dataset.cam!);
      });
    });
  }

  private buildCalloutPins(): void {
    this.calloutLayer.innerHTML = '';
    for (const spec of ASSEMBLIES) {
      const pin = document.createElement('button');
      pin.className = 'callout-pin';
      pin.style.display = 'none';
      pin.innerHTML = `<span class="callout-num">${String(spec.index).padStart(2, '0')}</span><span>${spec.shortName}</span>`;
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onSelectPart(spec.id, true);
      });
      this.calloutLayer.appendChild(pin);
      this.calloutEls.set(spec.id, pin);
    }
  }

  public getCalloutElement(id: string): HTMLButtonElement | undefined {
    return this.calloutEls.get(id);
  }

  public setHoverTooltip(x: number, y: number, title: string | null, hint?: string): void {
    if (!title) {
      this.tooltipEl.classList.remove('visible');
      return;
    }
    this.tooltipEl.innerHTML = `${title}${hint ? `<small>${hint}</small>` : ''}`;
    this.tooltipEl.style.left = `${x + 14}px`;
    this.tooltipEl.style.top = `${y - 12}px`;
    this.tooltipEl.classList.add('visible');
  }

  public renderState(state: HudStateView): void {
    document.body.dataset.preset = state.preset;

    // Presets
    this.root.querySelectorAll<HTMLButtonElement>('[data-preset-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.presetBtn === state.preset);
    });

    // Strap toggle
    this.root.querySelectorAll<HTMLButtonElement>('[data-strap-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.strapBtn === state.strap);
    });

    // Tool buttons
    this.root.querySelector('#btn-xray')!.classList.toggle('outline-active', state.xray);
    this.root.querySelector('#btn-pins')!.classList.toggle('outline-active', state.pinsVisible);

    const audioBtn = this.root.querySelector<HTMLButtonElement>('#btn-audio')!;
    audioBtn.classList.toggle('outline-active', state.audioEnabled);
    audioBtn.innerHTML = `${state.audioEnabled ? ICONS.soundOn : ICONS.soundOff}<span>${state.audioEnabled ? '21.6k vph' : 'Sound'}</span>`;

    // Explode controls
    this.root.querySelector('#mode-full')!.classList.toggle('active', !state.tourActive && state.explodeMode === 'full');
    this.root.querySelector('#mode-axial')!.classList.toggle('active', !state.tourActive && state.explodeMode === 'axial');
    this.root.querySelector('#mode-tour')!.classList.toggle('active', state.tourActive);

    const pct = Math.round(state.explodeAmount * 100);
    this.explodeSliderEl.value = String(pct);
    this.explodePctEl.textContent = `${pct}%`;

    // Rate buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.speed) === state.timeScale);
    });

    // Active camera preset highlight
    this.root.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === state.activeCameraPreset);
    });

    // Crown state
    const isHacked = state.crownPosition === 1;
    this.crownPullBtnEl.classList.toggle('outline-active', isHacked);
    this.crownPullBtnEl.textContent = isHacked ? 'Push (Run)' : 'Pull / Hack';
    this.crownTimeBtnsEl.style.display = isHacked ? 'inline-flex' : 'none';

    // Parts tree
    this.renderAssembliesTree(state);

    // Right inspector or Guided Tour card
    if (state.tourActive) {
      this.renderTourCard(TEARDOWN_TOUR[state.tourIndex], state.tourIndex);
    } else if (state.selectedPartId) {
      const spec = ASSEMBLIES.find((a) => a.id === state.selectedPartId);
      if (spec) {
        this.renderInspectorCard(spec, state);
      }
    } else {
      this.rightColumnEl.innerHTML = '';
    }

    // Highlight selected pin
    for (const [id, el] of this.calloutEls) {
      el.classList.toggle('selected', id === state.selectedPartId);
    }

    this.updateLiveTelemetry(state.chronoMode, state.chronoElapsed, state.powerReserve);
  }

  public updateLiveTelemetry(
    chronoMode: 'reset' | 'running' | 'stopped',
    chronoElapsed: number,
    powerReserve: number
  ): void {
    this.chronoReadoutEl.textContent = formatChrono(chronoElapsed);
    this.startStopBtnEl.textContent = chronoMode === 'running' ? 'Stop' : 'Start';
    this.startStopBtnEl.classList.toggle('active', chronoMode === 'running');
    this.startStopBtnEl.classList.toggle('outline-active', chronoMode !== 'running');
    this.resetBtnEl.disabled = chronoMode === 'running';
    this.resetBtnEl.style.opacity = chronoMode === 'running' ? '0.42' : '1';

    const pct = Math.round(powerReserve * 100);
    const hrs = Math.round(powerReserve * 50);
    this.reserveFillEl.style.width = `${pct}%`;
    this.reserveTextEl.textContent = `${hrs}h / 50h`;
  }

  private renderAssembliesTree(state: HudStateView): void {
    const container = this.root.querySelector<HTMLDivElement>('#drawer-tree')!;
    container.innerHTML = '';

    for (const group of ASSEMBLY_GROUPS) {
      const block = document.createElement('div');
      block.className = 'group-block';

      const heading = document.createElement('div');
      heading.className = 'group-heading';
      heading.innerHTML = `<span>${group.label}</span>`;
      block.appendChild(heading);

      const items = ASSEMBLIES.filter((a) => a.group === group.id);
      for (const spec of items) {
        const isHidden =
          state.hiddenPartIds.has(spec.id) ||
          (state.isolatedPartId !== null && state.isolatedPartId !== spec.id);
        const row = document.createElement('div');
        row.className = `part-row${state.selectedPartId === spec.id ? ' selected' : ''}${isHidden ? ' hidden-part' : ''}`;

        row.innerHTML = `
          <div class="part-row-main">
            <span class="part-num">${String(spec.index).padStart(2, '0')}</span>
            <span class="part-label">${spec.shortName}</span>
          </div>
          <button class="eye-btn" title="${isHidden ? 'Show part' : 'Hide part'}">
            ${isHidden ? ICONS.eyeOff : ICONS.eye}
          </button>
        `;

        row.querySelector('.part-row-main')!.addEventListener('click', () => {
          this.callbacks.onSelectPart(spec.id, true);
        });
        row.querySelector('.eye-btn')!.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onTogglePartVisible(spec.id);
        });

        block.appendChild(row);
      }

      container.appendChild(block);
    }
  }

  private renderInspectorCard(spec: AssemblySpec, state: HudStateView): void {
    const isIsolated = state.isolatedPartId === spec.id;
    const isHidden = state.hiddenPartIds.has(spec.id);
    const groupMeta = ASSEMBLY_GROUPS.find((g) => g.id === spec.group);

    this.rightColumnEl.innerHTML = `
      <section class="inspector-card" aria-label="Selected watch component specification">
        <div class="inspector-top">
          <div>
            <div class="inspector-eyebrow">Part ${String(spec.index).padStart(2, '0')} · ${groupMeta?.label ?? spec.group}</div>
            <h2 class="inspector-name">${spec.name}</h2>
          </div>
          <button id="insp-close" class="icon-close" aria-label="Close inspector">×</button>
        </div>

        <div class="spec-grid">
          <div class="spec-k">Material</div>
          <div class="spec-v">${spec.material}</div>
          <div class="spec-k">Spec</div>
          <div class="spec-v">${spec.dimensions}</div>
          <div class="spec-k">Finish</div>
          <div class="spec-v">${spec.finish}</div>
          <div class="spec-k">Function</div>
          <div class="spec-v">${spec.role}</div>
        </div>

        <p class="inspector-desc">${spec.description}</p>

        <div class="inspector-actions">
          <button id="insp-isolate" class="btn ${isIsolated ? 'active' : 'outline-active'}">
            ${isIsolated ? 'Show Full Watch' : 'Isolate Part'}
          </button>
          <button id="insp-hide" class="btn">${isHidden ? 'Unhide' : 'Hide Layer'}</button>
          <button id="insp-focus" class="btn">Refocus</button>
        </div>
      </section>
    `;

    this.rightColumnEl.querySelector('#insp-close')!.addEventListener('click', () => {
      this.callbacks.onSelectPart(null, false);
    });
    this.rightColumnEl.querySelector('#insp-isolate')!.addEventListener('click', () => {
      this.callbacks.onIsolatePart(isIsolated ? null : spec.id);
    });
    this.rightColumnEl.querySelector('#insp-hide')!.addEventListener('click', () => {
      this.callbacks.onTogglePartVisible(spec.id);
    });
    this.rightColumnEl.querySelector('#insp-focus')!.addEventListener('click', () => {
      this.callbacks.onSelectPart(spec.id, true);
    });
  }

  private renderTourCard(stage: TourStage, index: number): void {
    const pct = ((index + 1) / TEARDOWN_TOUR.length) * 100;
    this.rightColumnEl.innerHTML = `
      <section class="tour-card" aria-label="Guided watchmaker teardown tour">
        <div class="inspector-top">
          <div>
            <div class="inspector-eyebrow">Guided Teardown · Stage ${stage.stepNumber} / ${TEARDOWN_TOUR.length}</div>
            <h2 class="inspector-name">${stage.title}</h2>
          </div>
          <button id="tour-exit" class="icon-close" aria-label="Exit guided tour">×</button>
        </div>
        <div class="tour-progress-track">
          <div class="tour-progress-fill" style="width:${pct}%"></div>
        </div>
        <div style="font-family:var(--font-mono);font-size:0.66rem;color:var(--accent);">${stage.subtitle}</div>
        <p class="inspector-desc">${stage.description}</p>
        <div class="tour-nav">
          <button id="tour-prev" class="btn" ${index === 0 ? 'disabled style="opacity:0.35"' : ''}>← Previous</button>
          <button id="tour-next" class="btn active">
            ${index === TEARDOWN_TOUR.length - 1 ? 'Finish Tour' : 'Next Stage →'}
          </button>
        </div>
      </section>
    `;

    this.rightColumnEl.querySelector('#tour-exit')!.addEventListener('click', () => {
      this.callbacks.onExitTour();
    });
    this.rightColumnEl.querySelector('#tour-prev')!.addEventListener('click', () => {
      if (index > 0) this.callbacks.onTourStep(index - 1);
    });
    this.rightColumnEl.querySelector('#tour-next')!.addEventListener('click', () => {
      if (index < TEARDOWN_TOUR.length - 1) {
        this.callbacks.onTourStep(index + 1);
      } else {
        this.callbacks.onExitTour();
      }
    });
  }
}
