import {
  calculateEventDurationBeats,
  ComposicionMusical,
  DinamicaMusical,
  getBeatsPerMeasure,
  getMeasureCapacityBeats,
  midiToPitchInfo,
  NotaEventoPartitura,
  TimbreInstrumento,
} from './musicTheoryEngine';

/**
 * =============================================================================
 * MARCHCORE · MOTOR DE AUDIO DE PARTITURAS (Motor Sintético de Banda)
 * -----------------------------------------------------------------------------
 * Síntesis acústica sin dependencias externas ni archivos remotos (100% offline
 * y compatible con `file://`), inspirada en la arquitectura de capas de velocidad,
 * posición espacial estéreo y reloj de precisión Web Audio de programas de
 * notación profesionales:
 *
 *  - Planificador look-ahead anclado a `AudioContext.currentTime` (~25 ms / 140 ms
 *    de antelación) para reproducción sin cortes, desfases ni omisiones en compases
 *    rápidos o cambios de compás.
 *  - Tablas armónicas `PeriodicWave` precalculadas por familia instrumental
 *    (trompetas/bronces brillantes, metales graves cálidos, cañas, flautas, órgano).
 *  - Filtro dinámico acoplado a la intensidad de la nota (las dinámicas fuertes
 *    abren el brillo y los armónicos superiores; `pp`/`p` suenan cálidos).
 *  - Espacialización estéreo (`StereoPannerNode`) por sección de banda de marcha
 *    y reverberación de sala estéreo por convolución.
 *  - Percusión modal con parciales metálicos inarmónicos para platillos y triángulo,
 *    parches afinados en multi-toms (`tenor_drum`) y bordones definidos en caja.
 * =============================================================================
 */

const DYNAMIC_GAIN: Record<DinamicaMusical, number> = {
  pp: 0.06,
  p: 0.09,
  mp: 0.135,
  mf: 0.185,
  f: 0.25,
  ff: 0.32,
  fff: 0.38,
  sfz: 0.36,
};

/** Nivel de envío a reverb por timbre (0 = seco, 1 = muy reverberado). */
const REVERB_SEND: Record<TimbreInstrumento, number> = {
  brass_high: 0.32,
  brass_low: 0.28,
  woodwind_reed: 0.28,
  woodwind_flute: 0.34,
  mallet: 0.35,
  snare: 0.17,
  bass_drum: 0.12,
  cymbals: 0.28,
  piano: 0.3,
  plucked: 0.25,
  panpipe: 0.36,
  strings: 0.38,
  organ: 0.32,
  timpani: 0.22,
  triangle: 0.32,
  tenor_drum: 0.16,
};

/** Posición estéreo por defecto de cada familia (-1 izq, 0 centro, +1 der). */
const SECTION_PAN: Record<TimbreInstrumento, number> = {
  woodwind_flute: -0.32,
  woodwind_reed: -0.18,
  brass_high: -0.08,
  brass_low: 0.18,
  mallet: 0.26,
  snare: -0.22,
  tenor_drum: 0.14,
  bass_drum: 0.0,
  cymbals: 0.3,
  timpani: -0.12,
  triangle: 0.36,
  piano: 0.06,
  plucked: -0.2,
  panpipe: 0.22,
  strings: -0.14,
  organ: 0.0,
};

interface PeriodicWaveBank {
  brassHigh: PeriodicWave;
  brassLow: PeriodicWave;
  reed: PeriodicWave;
  flute: PeriodicWave;
  strings: PeriodicWave;
  organ: PeriodicWave;
}

class ScoreMultiInstrumentPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private convolver: ConvolverNode | null = null;
  private waves: PeriodicWaveBank | null = null;

  private activeSources = new Set<AudioScheduledSourceNode>();
  private isPlaying = false;
  private isPaused = false;
  private currentBeatGlobal = 0;

  private schedulerTimer: number | null = null;
  private rafId: number | null = null;
  private scheduledKeys = new Set<string>();
  private masterVolume = 0.85;

  // Ancla temporal en el reloj de audio para sincronía exacta de partitura + audio
  private anchorAudioTime = 0;
  private anchorBeat = 0;
  private lastKnownBpm = 120;

  // ---------------------------------------------------------------------------
  // Contexto, bancos armónicos y cadena maestra
  // ---------------------------------------------------------------------------
  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      const ctx = this.ctx;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 22;
      this.compressor.ratio.value = 3.0;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.2;

      this.dryBus = ctx.createGain();
      this.dryBus.gain.value = 0.84;

      this.wetBus = ctx.createGain();
      this.wetBus.gain.value = 0.26;

      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this.buildImpulseResponse(ctx, 1.85, 2.8);

      this.dryBus.connect(this.compressor);
      this.wetBus.connect(this.convolver);
      this.convolver.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.waves = this.buildPeriodicWaves(ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Construye formas de onda armónicas realistas por familia (sin alias agresivo). */
  private buildPeriodicWaves(ctx: AudioContext): PeriodicWaveBank {
    const mkWave = (harmonics: number[]) => {
      const real = new Float32Array(harmonics.length + 1);
      const imag = new Float32Array(harmonics.length + 1);
      harmonics.forEach((amp, idx) => {
        imag[idx + 1] = amp;
      });
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    return {
      // Trompeta / corneta: armónicos 1..10 cálidos y brillantes en 2..5
      brassHigh: mkWave([1.0, 0.86, 0.72, 0.54, 0.41, 0.29, 0.2, 0.13, 0.08, 0.05]),
      // Tuba / bombardino / trombón: fundamental pesada + 2..7 redondos
      brassLow: mkWave([1.0, 0.78, 0.56, 0.39, 0.24, 0.15, 0.09, 0.05]),
      // Clarinete / saxo: predominio de impares (tubo cilíndrico/cónico)
      reed: mkWave([1.0, 0.26, 0.68, 0.19, 0.44, 0.13, 0.26, 0.08, 0.14]),
      // Flauta: fundamental dominante + 2º/3º suaves
      flute: mkWave([1.0, 0.28, 0.09, 0.03]),
      // Cuerda frotada: espectro rico y uniforme
      strings: mkWave([1.0, 0.72, 0.54, 0.4, 0.3, 0.22, 0.16, 0.11, 0.07]),
      // Órgano de tubos
      organ: mkWave([1.0, 0.48, 0.28, 0.18, 0.08, 0.12]),
    };
  }

  /** Impulso estéreo de sala de conciertos / estadio abierto (caída exponencial filtrada). */
  private buildImpulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const preDelay = i < rate * 0.014 ? 0 : 1;
        const white = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * preDelay;
        // Suavizado pasa-bajos progresivo para calidez de sala natural
        lp = lp * 0.65 + white * 0.35;
        data[i] = lp * 0.7;
      }
    }
    return buffer;
  }

  private outputFor(timbre: TimbreInstrumento, panOffset = 0): { dry: GainNode; send: GainNode } {
    const ctx = this.ensureContext();
    const pan = ctx.createStereoPanner();
    const basePan = SECTION_PAN[timbre] ?? 0;
    pan.pan.value = Math.max(-0.85, Math.min(0.85, basePan + panOffset));

    const dry = ctx.createGain();
    dry.connect(pan);
    pan.connect(this.dryBus!);

    const send = ctx.createGain();
    send.gain.value = REVERB_SEND[timbre] ?? 0.25;
    pan.connect(send);
    send.connect(this.wetBus!);

    return { dry, send };
  }

  private track(node: AudioScheduledSourceNode) {
    this.activeSources.add(node);
    node.onended = () => {
      this.activeSources.delete(node);
    };
    if (this.activeSources.size > 260) {
      const oldest = this.activeSources.values().next().value;
      if (oldest) {
        this.activeSources.delete(oldest);
      }
    }
  }

  private noiseBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBufferSourceNode {
    const len = Math.max(64, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * decay));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    return src;
  }

  /** Ruido sostenido (aire de flautas, bordones de caja). */
  private breathBuffer(ctx: AudioContext, seconds: number): AudioBufferSourceNode {
    const len = Math.max(64, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  }

  public setMasterVolume(vol0to1: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol0to1));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  /** Detiene todas las voces activas (reinicio / pausa / cambio de vista). */
  public stopAllVoices() {
    this.activeSources.forEach((node) => {
      try {
        node.stop();
      } catch {
        /* ya detenido */
      }
    });
    this.activeSources.clear();
  }

  // ---------------------------------------------------------------------------
  // Voces afinadas (síntesis multicapa con PeriodicWave + dinámica espectral)
  // ---------------------------------------------------------------------------
  private playBrass(
    freq: number,
    now: number,
    dur: number,
    gain: number,
    opts: { isLow: boolean; bright: number; formant: number; attackNoise: number }
  ) {
    const ctx = this.ctx!;
    const out = this.outputFor(opts.isLow ? 'brass_low' : 'brass_high');

    // La apertura del filtro escala con la intensidad (f/ff suenan más cobrizos)
    const velocityFactor = Math.max(0.75, Math.min(1.55, 0.8 + gain * 2.1));

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + (opts.isLow ? 0.036 : 0.024));
    bus.gain.linearRampToValueAtTime(gain * 0.88, now + 0.095);
    bus.gain.setValueAtTime(gain * 0.86, now + Math.max(0.04, dur * 0.74));
    bus.gain.exponentialRampToValueAtTime(0.0007, now + dur + 0.065);
    bus.connect(out.dry);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.05;
    const peakCutoff = Math.min(9500, freq * opts.bright * velocityFactor);
    filter.frequency.setValueAtTime(Math.max(280, freq * 1.35), now);
    filter.frequency.linearRampToValueAtTime(peakCutoff, now + 0.045);
    filter.frequency.linearRampToValueAtTime(peakCutoff * 0.8, now + Math.max(0.18, dur));
    filter.connect(bus);

    // Formante característico de campana metálica
    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.value = opts.formant;
    formant.Q.value = 1.25;
    formant.gain.value = 5.5;
    formant.connect(filter);

    const vib = ctx.createOscillator();
    vib.frequency.value = opts.isLow ? 4.4 : 5.2;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0035, now + Math.min(0.36, dur * 0.65));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.12);

    const wave = opts.isLow ? this.waves!.brassLow : this.waves!.brassHigh;
    const detunes = [0, 3.5, -5.5];
    detunes.forEach((cents, i) => {
      const osc = ctx.createOscillator();
      if (i < 2) {
        osc.setPeriodicWave(wave);
      } else {
        osc.type = 'triangle';
      }
      // Leve ataque de labio ("lip scoop" realista sin exageración)
      osc.frequency.setValueAtTime(freq * 0.992, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.055);
      osc.detune.value = cents;
      vibGain.connect(osc.frequency);

      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.54 : i === 1 ? 0.34 : 0.24;
      osc.connect(g);
      g.connect(formant);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.13);
    });

    // Golpe de lengua / boquilla
    if (opts.attackNoise > 0) {
      const n = this.noiseBuffer(ctx, 0.055, 0.011);
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = opts.formant * 1.9;
      nf.Q.value = 0.9;
      const ng = ctx.createGain();
      ng.gain.value = gain * opts.attackNoise * 0.85;
      n.connect(nf);
      nf.connect(ng);
      ng.connect(out.dry);
      this.track(n);
      n.start(now);
    }
  }

  private playReed(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('woodwind_reed');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + 0.028);
    bus.gain.setValueAtTime(gain * 0.9, now + Math.max(0.05, dur * 0.76));
    bus.gain.exponentialRampToValueAtTime(0.0007, now + dur + 0.07);
    bus.connect(out.dry);

    // Resonancia de lengüeta cálida + apertura sutil en brillo
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5800, freq * 5.2), now);
    lp.Q.value = 0.85;
    lp.connect(bus);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'peaking';
    f1.frequency.value = Math.min(2400, freq * 3.0);
    f1.Q.value = 1.5;
    f1.gain.value = 4.5;
    f1.connect(lp);

    const vib = ctx.createOscillator();
    vib.frequency.value = 4.8;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0032, now + Math.min(0.32, dur * 0.55));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.11);

    [0, -5].forEach((cents, i) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waves!.reed);
      osc.frequency.value = freq;
      osc.detune.value = cents;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.62 : 0.28;
      osc.connect(g);
      g.connect(f1);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.12);
    });

    const air = this.breathBuffer(ctx, 0.2);
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.value = 2400;
    af.Q.value = 0.8;
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(gain * 0.12, now);
    ag.gain.exponentialRampToValueAtTime(0.0004, now + dur);
    air.connect(af);
    af.connect(ag);
    ag.connect(out.dry);
    this.track(air);
    air.start(now);
    air.stop(now + dur + 0.05);
  }

  private playFlute(freq: number, now: number, dur: number, gain: number, chiff = 1) {
    const ctx = this.ctx!;
    const out = this.outputFor('woodwind_flute');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + 0.042);
    bus.gain.setValueAtTime(gain * 0.86, now + Math.max(0.05, dur * 0.72));
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.09);
    bus.connect(out.dry);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.3;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0042, now + Math.min(0.38, dur * 0.68));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.12);

    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.waves!.flute);
    osc.frequency.value = freq;
    vibGain.connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.78;
    osc.connect(g);
    g.connect(bus);
    this.track(osc);
    osc.start(now);
    osc.stop(now + dur + 0.12);

    // Chiff de embocadura al inicio
    const chiffNoise = this.noiseBuffer(ctx, 0.085, 0.019);
    const cf = ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.setValueAtTime(freq * 2.3, now);
    cf.frequency.exponentialRampToValueAtTime(freq * 4.8, now + 0.045);
    cf.Q.value = 1.4;
    const cg = ctx.createGain();
    cg.gain.value = gain * 0.42 * chiff;
    chiffNoise.connect(cf);
    cf.connect(cg);
    cg.connect(out.dry);
    this.track(chiffNoise);
    chiffNoise.start(now);

    const air = this.breathBuffer(ctx, 0.28);
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.value = freq * 2.1;
    af.Q.value = 0.7;
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(gain * 0.14, now);
    ag.gain.exponentialRampToValueAtTime(0.0004, now + dur);
    air.connect(af);
    af.connect(ag);
    ag.connect(out.dry);
    this.track(air);
    air.start(now);
    air.stop(now + dur + 0.05);
  }

  private playPanpipe(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('panpipe');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + 0.028);
    bus.gain.setValueAtTime(gain * 0.84, now + Math.max(0.05, dur * 0.65));
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.07);
    bus.connect(out.dry);

    [1, 3, 5].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      osc.detune.value = i * 2.5;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.72 : i === 1 ? 0.17 : 0.06;
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });

    const air = this.noiseBuffer(ctx, 0.11, 0.028);
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.value = freq * 3.2;
    af.Q.value = 1.1;
    const ag = ctx.createGain();
    ag.gain.value = gain * 0.36;
    air.connect(af);
    af.connect(ag);
    ag.connect(out.dry);
    this.track(air);
    air.start(now);
  }

  private playStrings(freq: number, now: number, dur: number, gain: number, low = false) {
    const ctx = this.ctx!;
    const out = this.outputFor('strings');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain * 0.9, now + 0.08);
    bus.gain.linearRampToValueAtTime(gain, now + 0.2);
    bus.gain.setValueAtTime(gain * 0.92, now + Math.max(0.06, dur * 0.8));
    bus.gain.exponentialRampToValueAtTime(0.0007, now + dur + 0.18);
    bus.connect(out.dry);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(low ? 1500 : 3400, now);
    filter.Q.value = 0.8;
    filter.connect(bus);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.5;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0045, now + 0.26);
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.22);

    [-7, 0, 6].forEach((cents, i) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.waves!.strings);
      osc.frequency.value = freq;
      osc.detune.value = cents;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 1 ? 0.44 : 0.28;
      osc.connect(g);
      g.connect(filter);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.22);
    });
  }

  private playPiano(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('piano');
    // Registro grave decae más lento; agudo más corto (acústica real)
    const registerScale = Math.max(0.55, Math.min(1.65, 260 / Math.max(55, freq)));
    const tail = Math.max(0.45, dur + 0.45 * registerScale);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(gain, now);
    bus.gain.exponentialRampToValueAtTime(gain * 0.34, now + 0.45 * registerScale);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + tail);
    bus.connect(out.dry);

    const partials = [1, 2.001, 3.004, 4.011, 5.028, 6.055];
    partials.forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      const amp = gain * (0.44 / (i + 1));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.003 + i * 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0003, now + tail / (1 + i * 0.38));
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + tail + 0.08);
    });

    const hammer = this.noiseBuffer(ctx, 0.026, 0.005);
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = Math.min(5200, freq * 5.2);
    const hg = ctx.createGain();
    hg.gain.value = gain * 0.26;
    hammer.connect(hf);
    hf.connect(hg);
    hg.connect(out.dry);
    this.track(hammer);
    hammer.start(now);
  }

  private playPlucked(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('plucked');
    const noise = this.noiseBuffer(ctx, 0.35, 0.018);
    const delay = ctx.createDelay(0.05);
    delay.delayTime.value = Math.max(0.0005, Math.min(0.049, 1 / freq));

    const fb = ctx.createGain();
    fb.gain.setValueAtTime(0.84, now);
    fb.gain.setTargetAtTime(0, now + Math.max(0.22, dur + 0.18), 0.045);

    const fbFilter = ctx.createBiquadFilter();
    fbFilter.type = 'lowpass';
    fbFilter.frequency.value = Math.min(5200, freq * 7.5);

    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 215;
    body.Q.value = 1.4;
    body.gain.value = 5;

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain * 1.12, now);
    amp.gain.exponentialRampToValueAtTime(0.0007, now + Math.max(0.38, dur + 0.26));

    noise.connect(fbFilter);
    fbFilter.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(body);
    body.connect(amp);
    amp.connect(out.dry);

    this.track(noise);
    noise.start(now);
    noise.stop(now + 0.055);
  }

  private playOrgan(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('organ');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain * 0.9, now + 0.018);
    bus.gain.setValueAtTime(gain * 0.88, now + Math.max(0.04, dur - 0.03));
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.09);
    bus.connect(out.dry);

    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.waves!.organ);
    osc.frequency.value = freq;
    osc.connect(bus);
    this.track(osc);
    osc.start(now);
    osc.stop(now + dur + 0.11);
  }

  private playMallet(freq: number, now: number, gain: number, ring = 1) {
    const ctx = this.ctx!;
    const out = this.outputFor('mallet');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(gain, now);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + 0.95 * ring);
    bus.connect(out.dry);

    [1, 3.01, 6.2, 9.8].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain * (0.5 / (i + 1)), now + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.0003, now + (0.9 * ring) / (1 + i * 0.8));
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + 0.98 * ring);
    });

    const click = this.noiseBuffer(ctx, 0.018, 0.0035);
    const cf = ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.value = Math.min(8500, freq * 4);
    const cg = ctx.createGain();
    cg.gain.value = gain * 0.28;
    click.connect(cf);
    cf.connect(cg);
    cg.connect(out.dry);
    this.track(click);
    click.start(now);
  }

  // ---------------------------------------------------------------------------
  // Voces de percusión (parches afinados + parciales metálicos inarmónicos)
  // ---------------------------------------------------------------------------
  private playPercussion(timbre: TimbreInstrumento, midi: number, now: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor(timbre);

    if (timbre === 'snare' || timbre === 'tenor_drum') {
      const isTenor = timbre === 'tenor_drum';
      const isRim = midi >= 64;

      // Bordones en tarola / ataque definido en quads (tenor_drum afinado según MIDI)
      const noise = this.noiseBuffer(ctx, 0.34, isTenor ? 0.042 : 0.034);
      const hp = ctx.createBiquadFilter();
      hp.type = isTenor ? 'bandpass' : 'highpass';
      hp.frequency.value = isTenor ? 820 : 1250;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gain * (isRim ? 1.45 : isTenor ? 0.72 : 1.32), now);
      ng.gain.exponentialRampToValueAtTime(0.0006, now + (isTenor ? 0.16 : 0.17));
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(out.dry);
      this.track(noise);
      noise.start(now);

      // Cuerpo membranoso: multi-tom responde al MIDI escrito
      const midiPitch = isTenor ? Math.max(115, Math.min(340, midiToPitchInfo(midi).frequencyHz * 0.85)) : 295;
      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(midiPitch * 1.18, now);
      body.frequency.exponentialRampToValueAtTime(midiPitch * 0.74, now + (isTenor ? 0.15 : 0.095));
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(gain * (isTenor ? 1.15 : 0.88), now);
      bg.gain.exponentialRampToValueAtTime(0.0005, now + (isTenor ? 0.22 : 0.12));
      body.connect(bg);
      bg.connect(out.dry);
      this.track(body);
      body.start(now);
      body.stop(now + (isTenor ? 0.24 : 0.14));

      if (isRim) {
        const rimPing = ctx.createOscillator();
        rimPing.type = 'square';
        rimPing.frequency.setValueAtTime(1650, now);
        const rf = ctx.createBiquadFilter();
        rf.type = 'bandpass';
        rf.frequency.value = 1850;
        rf.Q.value = 3.2;
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(gain * 0.65, now);
        rg.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
        rimPing.connect(rf);
        rf.connect(rg);
        rg.connect(out.dry);
        this.track(rimPing);
        rimPing.start(now);
        rimPing.stop(now + 0.055);
      }
      return;
    }

    if (timbre === 'bass_drum' || timbre === 'timpani') {
      const isTimp = timbre === 'timpani';
      const base = isTimp ? Math.max(52, midiToPitchInfo(midi).frequencyHz) : 82;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (isTimp ? 1.03 : 1.58), now);
      osc.frequency.exponentialRampToValueAtTime(base * (isTimp ? 0.98 : 0.58), now + (isTimp ? 0.34 : 0.24));

      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 1.55, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (isTimp ? 0.95 : 0.34));
      osc.connect(g);
      g.connect(out.dry);
      this.track(osc);
      osc.start(now);
      osc.stop(now + (isTimp ? 1.02 : 0.38));

      const slap = this.noiseBuffer(ctx, 0.045, 0.008);
      const sf = ctx.createBiquadFilter();
      sf.type = 'lowpass';
      sf.frequency.value = isTimp ? 820 : 400;
      const sg = ctx.createGain();
      sg.gain.value = gain * 0.68;
      slap.connect(sf);
      sf.connect(sg);
      sg.connect(out.dry);
      this.track(slap);
      slap.start(now);
      return;
    }

    if (timbre === 'cymbals' || timbre === 'triangle') {
      const isTri = timbre === 'triangle';
      // Parciales metálicos inarmónicos (bronce de platillo / acero de triángulo)
      const base = isTri ? 1480 : 395;
      const ratios = isTri ? [1, 2.13, 3.41, 4.92] : [1, 1.48, 2.09, 2.71, 3.38, 4.17];
      const decaySec = isTri ? 1.05 : 0.62;

      const metalFilter = ctx.createBiquadFilter();
      metalFilter.type = 'highpass';
      metalFilter.frequency.value = isTri ? 2400 : 1800;

      const metalGain = ctx.createGain();
      metalGain.gain.setValueAtTime(gain * (isTri ? 0.42 : 0.34), now);
      metalGain.gain.exponentialRampToValueAtTime(0.0004, now + decaySec);
      metalFilter.connect(metalGain);
      metalGain.connect(out.dry);

      ratios.forEach((r, idx) => {
        const osc = ctx.createOscillator();
        osc.type = isTri ? 'sine' : 'square';
        osc.frequency.value = base * r;
        const pGain = ctx.createGain();
        pGain.gain.value = 0.25 / (1 + idx * 0.35);
        osc.connect(pGain);
        pGain.connect(metalFilter);
        this.track(osc);
        osc.start(now);
        osc.stop(now + decaySec + 0.06);
      });

      // Brillo aéreo complementario
      const noise = this.noiseBuffer(ctx, isTri ? 0.55 : 0.72, isTri ? 0.14 : 0.18);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isTri ? 7400 : 5400;
      bp.Q.value = isTri ? 2.2 : 0.9;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gain * (isTri ? 0.22 : 0.58), now);
      ng.gain.exponentialRampToValueAtTime(0.0004, now + decaySec);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(out.dry);
      this.track(noise);
      noise.start(now);
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // API pública: una nota (acepta `scheduledTime` opcional para look-ahead)
  // ---------------------------------------------------------------------------
  public triggerInstrumentNote(
    midiConcierto: number,
    timbre: TimbreInstrumento,
    durationSec = 0.45,
    gainLevel = 0.18,
    scheduledTime?: number
  ) {
    try {
      const ctx = this.ensureContext();
      const baseTime = scheduledTime !== undefined ? Math.max(ctx.currentTime, scheduledTime) : ctx.currentTime;
      // Micro-humanización sutil (2.5 ms max) para ensamble orgánico sin perder pulso
      const now = baseTime + Math.random() * 0.0025;
      const humanized = gainLevel * (0.95 + Math.random() * 0.1);
      const gain = Math.max(0.012, humanized * this.masterVolume);
      const dur = Math.max(0.07, durationSec);
      const freq = midiToPitchInfo(midiConcierto).frequencyHz;

      if (
        timbre === 'snare' ||
        timbre === 'bass_drum' ||
        timbre === 'cymbals' ||
        timbre === 'timpani' ||
        timbre === 'triangle' ||
        timbre === 'tenor_drum'
      ) {
        this.playPercussion(timbre, midiConcierto, now, gain);
        return;
      }
      switch (timbre) {
        case 'brass_high':
          this.playBrass(freq, now, dur, gain, {
            isLow: false,
            bright: 4.5,
            formant: 1220,
            attackNoise: 0.32,
          });
          break;
        case 'brass_low':
          this.playBrass(freq, now, dur, gain, {
            isLow: true,
            bright: 3.1,
            formant: 580,
            attackNoise: 0.24,
          });
          break;
        case 'woodwind_reed':
          this.playReed(freq, now, dur, gain);
          break;
        case 'woodwind_flute':
          this.playFlute(freq, now, dur, gain, 1);
          break;
        case 'panpipe':
          this.playPanpipe(freq, now, dur, gain);
          break;
        case 'strings':
          this.playStrings(freq, now, dur, gain, freq < 180);
          break;
        case 'piano':
          this.playPiano(freq, now, dur, gain);
          break;
        case 'plucked':
          this.playPlucked(freq, now, dur, gain);
          break;
        case 'organ':
          this.playOrgan(freq, now, dur, gain);
          break;
        case 'mallet':
        default:
          this.playMallet(freq, now, gain, 1);
          break;
      }
    } catch {
      // Ignorar si el contexto de audio está bloqueado por el navegador
    }
  }

  // ---------------------------------------------------------------------------
  // Planificador Look-Ahead de alta precisión (anclado a AudioContext.currentTime)
  // ---------------------------------------------------------------------------
  public playComposition(
    comp: ComposicionMusical,
    options: {
      onlyStaffId?: string | null;
      bpmOverride?: number;
      startFromMeasure?: number;
      onProgress: (measureNumber: number, beatInMeasure: number, globalBeat: number) => void;
      onEnded: () => void;
    }
  ) {
    const ctx = this.ensureContext();
    this.clearTimers();

    const beatsPerMeasure = getBeatsPerMeasure(comp.indicacionCompas);
    const totalBeats = comp.compases.length * beatsPerMeasure;

    if (!this.isPaused) {
      const startMeasureIdx = Math.max(0, (options.startFromMeasure || 1) - 1);
      const firstMeasureCapacity = getMeasureCapacityBeats(comp, 1);
      const anacrusaOffset = Math.max(0, beatsPerMeasure - firstMeasureCapacity);
      this.currentBeatGlobal = startMeasureIdx === 0 ? anacrusaOffset : startMeasureIdx * beatsPerMeasure;
      this.scheduledKeys.clear();
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.lastKnownBpm = Math.max(40, options.bpmOverride || comp.bpm || 120);
    this.anchorAudioTime = ctx.currentTime + 0.025;
    this.anchorBeat = this.currentBeatGlobal;

    const hasSolo = comp.pentagramas.some((s) => s.solo);
    const lookAheadSec = 0.14;

    const scheduleNotesInRange = () => {
      if (!this.isPlaying || !this.ctx) return;
      const nowAudio = this.ctx.currentTime;
      const activeBpm = Math.max(40, options.bpmOverride || comp.bpm || this.lastKnownBpm);
      const beatsPerSec = activeBpm / 60;

      // Si cambió el BPM en caliente, reanclar sin salto audible
      if (activeBpm !== this.lastKnownBpm) {
        const oldBps = this.lastKnownBpm / 60;
        const currentBeatAtNow =
          this.anchorBeat + Math.max(0, nowAudio - this.anchorAudioTime) * oldBps;
        this.anchorAudioTime = nowAudio;
        this.anchorBeat = currentBeatAtNow;
        this.lastKnownBpm = activeBpm;
      }

      const horizonAudio = nowAudio + lookAheadSec;
      const currentBeat = this.anchorBeat + (nowAudio - this.anchorAudioTime) * beatsPerSec;
      const horizonBeat = this.anchorBeat + (horizonAudio - this.anchorAudioTime) * beatsPerSec;
      this.currentBeatGlobal = currentBeat;

      const minMeasureIdx = Math.max(0, Math.floor(Math.max(0, currentBeat - 0.15) / beatsPerMeasure));
      const maxMeasureIdx = Math.min(comp.compases.length - 1, Math.floor(horizonBeat / beatsPerMeasure));

      for (let mIdx = minMeasureIdx; mIdx <= maxMeasureIdx; mIdx++) {
        const measureNum = mIdx + 1;
        comp.pentagramas.forEach((staff) => {
          if (options.onlyStaffId && staff.id !== options.onlyStaffId) return;
          if (!options.onlyStaffId) {
            if (staff.mute) return;
            if (hasSolo && !staff.solo) return;
          }

          const measureNotes: NotaEventoPartitura[] = staff.notasPorCompas[measureNum] || [];
          measureNotes.forEach((ev) => {
            if (ev.esSilencio) return;
            const noteGlobalBeat = mIdx * beatsPerMeasure + ev.pulsoInicio;
            const key = `${staff.id}-${measureNum}-${ev.id}`;

            if (
              noteGlobalBeat >= currentBeat - 0.05 &&
              noteGlobalBeat <= horizonBeat &&
              !this.scheduledKeys.has(key)
            ) {
              this.scheduledKeys.add(key);

              let durBeats = calculateEventDurationBeats(ev);
              if (ev.ligadura) {
                const nextNote = measureNotes
                  .filter((n) => n.pulsoInicio > ev.pulsoInicio + 0.01 && !n.esSilencio)
                  .sort((a, b) => a.pulsoInicio - b.pulsoInicio)[0];
                if (nextNote && Math.abs(nextNote.pulsoInicio - (ev.pulsoInicio + durBeats)) < 0.06) {
                  durBeats += calculateEventDurationBeats(nextNote);
                }
              }
              if (ev.articulacion === 'staccato') durBeats *= 0.45;
              if (ev.articulacion === 'calderon') durBeats *= 1.6;

              const durSec = (durBeats / activeBpm) * 60;
              let baseGain = ev.dinamica ? DYNAMIC_GAIN[ev.dinamica] : 0.185;
              if (ev.articulacion === 'acento' || ev.articulacion === 'marcato') baseGain *= 1.28;
              if (ev.articulacion === 'tenuto') baseGain *= 1.06;

              const staffVolFactor = (staff.volumen ?? 90) / 100;
              const scheduledAudioTime =
                this.anchorAudioTime + (noteGlobalBeat - this.anchorBeat) / beatsPerSec;

              this.triggerInstrumentNote(
                ev.midiConcierto,
                staff.timbre,
                durSec,
                baseGain * staffVolFactor,
                scheduledAudioTime
              );
            }
          });
        });
      }

      if (currentBeat >= totalBeats) {
        this.stop();
        options.onEnded();
      }
    };

    const updateVisualPlayhead = () => {
      if (!this.isPlaying || !this.ctx) return;
      const beatsPerSec = this.lastKnownBpm / 60;
      const liveBeat = Math.max(
        0,
        this.anchorBeat + (this.ctx.currentTime - this.anchorAudioTime) * beatsPerSec
      );
      this.currentBeatGlobal = liveBeat;

      const currentMeasureIdx = Math.floor(liveBeat / beatsPerMeasure);
      const currentMeasureNum = Math.min(comp.compases.length, currentMeasureIdx + 1);
      const beatInMeasure = Math.max(0, liveBeat - currentMeasureIdx * beatsPerMeasure);

      options.onProgress(currentMeasureNum, Number(beatInMeasure.toFixed(2)), liveBeat);

      if (liveBeat >= totalBeats) {
        this.stop();
        options.onEnded();
        return;
      }
      this.rafId = requestAnimationFrame(updateVisualPlayhead);
    };

    scheduleNotesInRange();
    this.schedulerTimer = window.setInterval(scheduleNotesInRange, 25);
    this.rafId = requestAnimationFrame(updateVisualPlayhead);
  }

  private clearTimers() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public pause() {
    if (this.ctx && this.isPlaying) {
      const bps = this.lastKnownBpm / 60;
      this.currentBeatGlobal = Math.max(
        0,
        this.anchorBeat + (this.ctx.currentTime - this.anchorAudioTime) * bps
      );
    }
    this.isPlaying = false;
    this.isPaused = true;
    this.stopAllVoices();
    this.clearTimers();
  }

  public stop() {
    this.isPlaying = false;
    this.isPaused = false;
    this.currentBeatGlobal = 0;
    this.anchorBeat = 0;
    this.scheduledKeys.clear();
    this.stopAllVoices();
    this.clearTimers();
  }
}

export const scoreAudioPlayer = new ScoreMultiInstrumentPlayer();
