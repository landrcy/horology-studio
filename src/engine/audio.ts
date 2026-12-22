/**
 * Procedural Web Audio API Horological Soundscape for Omega Calibre 3861:
 * - Authentic 21,600 vph (6 beats/sec) Co-Axial escapement tick-tock with spatial proximity gain
 * - Tactile metallic chronograph Start/Stop & dual-hammer Zero-Reset pusher clicks
 * - Winding crown ratchet click-pawl ticks & push/pull detent snap
 */
export class HorologyAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private masterGain: GainNode | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(on ? 0.85 : 0.0001, this.ctx.currentTime, 0.04);
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  private ensureContext(): boolean {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0.0001;
      this.masterGain.connect(this.ctx.destination);

      // Short crisp white-noise burst buffer for mechanical metallic transients
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.008));
      }
      this.noiseBuffer = buf;
    }
    return this.ctx !== null && this.masterGain !== null;
  }

  /**
   * Plays a single Co-Axial escapement beat (alternating subtle tick vs. tock timbre).
   * proximityGain: 0.15 (far) to 1.0 (macro close-up / caseback view)
   */
  public playEscapementBeat(isEvenBeat: boolean, proximityGain: number): void {
    if (!this.enabled || !this.ensureContext() || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const gainScale = Math.max(0.05, Math.min(1.0, proximityGain));

    // Co-Axial double-impulse signature: primary ruby locking click + micro radial impulse ping 4ms later
    const playImpulse = (offsetSec: number, freq: number, amp: number, q: number) => {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now + offsetSec);
      filter.Q.setValueAtTime(q, now + offsetSec);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + offsetSec);
      env.gain.exponentialRampToValueAtTime(amp * gainScale, now + offsetSec + 0.0008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + offsetSec + 0.016);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);
      src.start(now + offsetSec);
      src.stop(now + offsetSec + 0.025);
    };

    const baseFreq = isEvenBeat ? 5600 : 6350;
    playImpulse(0, baseFreq, 0.24, 5.5);
    playImpulse(0.0036, baseFreq * 1.32, 0.15, 7.2);
  }

  /**
   * Plays crisp mechanical chronograph pusher click (cam engagement or reset hammer snap).
   */
  public playPusherClick(type: 'start' | 'stop' | 'reset'): void {
    if (!this.enabled || !this.ensureContext() || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // Sharp metallic detent transient
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(type === 'reset' ? 3100 : type === 'start' ? 3800 : 3400, now);
    bp.Q.setValueAtTime(3.2, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(type === 'reset' ? 0.58 : 0.45, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.05);

    // Steel case body resonant mechanical thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const startHz = type === 'reset' ? 1480 : 1850;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);

    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.001, now);
    og.gain.exponentialRampToValueAtTime(type === 'reset' ? 0.26 : 0.18, now + 0.0015);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /**
   * Plays tactile crown winding ratchet tooth click or crown pull/push detent click.
   */
  public playCrownClick(kind: 'wind' | 'detent'): void {
    if (!this.enabled || !this.ensureContext() || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'wind' ? 4900 : 2600, now);
    filter.Q.setValueAtTime(kind === 'wind' ? 6.0 : 2.8, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(kind === 'wind' ? 0.22 : 0.36, now + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'wind' ? 0.015 : 0.032));

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.04);
  }
}
