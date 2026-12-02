// Real Web Audio API Marching Band Synthesizer & Metronome Engine
class MarchingBandAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private timerId: number | null = null;
  private currentPreset: string | null = null;
  private stepIndex = 0;
  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }
  public playMetronomeClick(isDownbeat = false, volume = 0.25) {
    try {
      const ctx = this.ensureContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isDownbeat ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isDownbeat ? 1180 : 780, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // Ignore if browser blocked audio prior to gesture
    }
  }
  private playBrassNote(freq: number, durationSec: number, volume = 0.14) {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 3.5, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + durationSec + 0.02);
      osc2.stop(now + durationSec + 0.02);
    } catch {
      // Ignore
    }
  }
  private playSnareHit(volume = 0.12) {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const bufferSize = ctx.sampleRate * 0.09;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(650, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // Ignore
    }
  }
  public startPresetArrangement(
    preset: string,
    bpm = 120,
    onProgress?: (beat: number) => void,
    onEnded?: () => void
  ) {
    this.stop();
    this.isPlaying = true;
    this.currentPreset = preset;
    this.stepIndex = 0;
    // Frequencies in Hz (Bb Major / F Major / C Minor marching band voicings)
    const melodies: Record<string, Array<{ freqs: number[]; snare: boolean; downbeat?: boolean }>> = {
      imperial_fanfare: [
        { freqs: [233.08, 466.16], snare: true, downbeat: true }, // Bb3, Bb4
        { freqs: [233.08, 466.16], snare: false },
        { freqs: [349.23, 587.33], snare: true }, // F4, D5
        { freqs: [349.23, 698.46], snare: true }, // F4, F5
        { freqs: [311.13, 622.25], snare: true, downbeat: true }, // Eb4, Eb5
        { freqs: [293.66, 587.33], snare: false }, // D4, D5
        { freqs: [261.63, 523.25], snare: true }, // C4, C5
        { freqs: [349.23, 698.46], snare: true }, // F4, F5
        { freqs: [233.08, 587.33, 783.99], snare: true, downbeat: true },
        { freqs: [233.08, 466.16], snare: true },
        { freqs: [293.66, 587.33], snare: true },
        { freqs: [349.23, 698.46], snare: true },
        { freqs: [466.16, 932.33], snare: true, downbeat: true },
        { freqs: [466.16, 698.46], snare: false },
        { freqs: [466.16, 932.33], snare: true },
        { freqs: [], snare: true },
      ],
      andean_march: [
        { freqs: [220.0, 440.0], snare: true, downbeat: true }, // A
        { freqs: [261.63, 523.25], snare: false }, // C
        { freqs: [329.63, 659.25], snare: true }, // E
        { freqs: [329.63, 659.25], snare: true },
        { freqs: [392.0, 783.99], snare: true, downbeat: true }, // G
        { freqs: [349.23, 698.46], snare: false }, // F
        { freqs: [329.63, 659.25], snare: true }, // E
        { freqs: [293.66, 587.33], snare: true }, // D
        { freqs: [261.63, 523.25], snare: true, downbeat: true }, // C
        { freqs: [293.66, 587.33], snare: true }, // D
        { freqs: [329.63, 659.25], snare: true }, // E
        { freqs: [261.63, 523.25], snare: false },
        { freqs: [220.0, 440.0, 659.25], snare: true, downbeat: true },
        { freqs: [220.0, 440.0], snare: true },
        { freqs: [220.0, 440.0, 880.0], snare: true },
        { freqs: [], snare: true },
      ],
      cadence_percussion: [
        { freqs: [116.54], snare: true, downbeat: true },
        { freqs: [], snare: true },
        { freqs: [146.83], snare: true },
        { freqs: [], snare: true },
        { freqs: [116.54], snare: true, downbeat: true },
        { freqs: [116.54], snare: true },
        { freqs: [174.61], snare: true },
        { freqs: [], snare: true },
      ],
      lyrical_brass: [
        { freqs: [261.63, 392.0, 523.25], snare: false, downbeat: true },
        { freqs: [261.63, 392.0, 587.33], snare: false },
        { freqs: [311.13, 466.16, 622.25], snare: false },
        { freqs: [293.66, 440.0, 587.33], snare: false },
        { freqs: [233.08, 349.23, 466.16], snare: false, downbeat: true },
        { freqs: [261.63, 392.0, 523.25], snare: false },
        { freqs: [293.66, 466.16, 587.33], snare: false },
        { freqs: [349.23, 523.25, 698.46], snare: false },
      ],
    };
    const sequence = melodies[preset] || melodies.imperial_fanfare;
    const stepMs = (60 / Math.max(60, bpm)) * 1000 * 0.5; // eighth-note pulse
    const tick = () => {
      if (!this.isPlaying) return;
      const item = sequence[this.stepIndex % sequence.length];
      if (item.freqs.length > 0) {
        item.freqs.forEach((f) => this.playBrassNote(f, (stepMs / 1000) * 0.9, 0.1));
      }
      if (item.snare) {
        this.playSnareHit(0.11);
      }
      if (item.downbeat) {
        this.playMetronomeClick(true, 0.14);
      }
      this.stepIndex++;
      onProgress?.(this.stepIndex);
      if (this.stepIndex >= 64) {
        this.stop();
        onEnded?.();
        return;
      }
      this.timerId = window.setTimeout(tick, stepMs);
    };
    tick();
  }
  public playSingleNote(noteName: string) {
    const map: Record<string, number> = {
      C4: 261.63,
      D4: 293.66,
      Eb4: 311.13,
      E4: 329.63,
      F4: 349.23,
      G4: 392.0,
      A4: 440.0,
      Bb4: 466.16,
      B4: 493.88,
      C5: 523.25,
      D5: 587.33,
      Eb5: 622.25,
      F5: 698.46,
      G5: 783.99,
      A5: 880.0,
      Bb5: 932.33,
    };
    const freq = map[noteName] || 466.16;
    this.playBrassNote(freq, 0.45, 0.18);
  }
  public stop() {
    this.isPlaying = false;
    this.currentPreset = null;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
  public getActivePreset() {
    return this.isPlaying ? this.currentPreset : null;
  }
}
export const audioEngine = new MarchingBandAudioEngine();
