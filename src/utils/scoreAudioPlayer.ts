import {
  calculateEventDurationBeats,
  ComposicionMusical,
  DinamicaMusical,
  getBeatsPerMeasure,
  getMeasureCapacityBeats,
  InstrumentoCatalogo,
  midiToPitchInfo,
  NotaEventoPartitura,
  TimbreInstrumento,
} from './musicTheoryEngine';

/**
 * =============================================================================
 * MARCHCORE · MOTOR DE AUDIO DE PARTITURAS
 * -----------------------------------------------------------------------------
 * Síntesis aditiva/sustractiva por familia instrumental, sin librerías externas
 * ni muestras: cada timbre se construye con su propia arquitectura de ataque,
 * formantes, ruido de aire, transitorios y decaimiento, más una cadena maestra
 * con reverb por convolución, compresor y humanización leve.
 *
 *  - Metales: 3 osciladores desafinados + barrido de filtro ("blat") + formante
 *    de campana + vibrato retardado y ruido de sello en el ataque.
 *  - Maderas de caña: onda cuadrada/diente + formantes de lengüeta + aire.
 *  - Flautas / quena / zampoña: seno + armónicos suaves + ruido de aire (chiff).
 *  - Piano: 6 parciales con inharmonicidad, apagado exponencial y ruido de martillo.
 *  - Pulsadas (guitarra, charango, bajo): excitación de ruido + cuerpo resonante.
 *  - Cuerdas frotadas: 3 sierras desafinadas, ataque lento y vibrato.
 *  - Percusión: modelos de membrana (timbal, bombo), caja con bordones,
 *    platillos metálicos multicapa y triángulo.
 * =============================================================================
 */

const DYNAMIC_GAIN: Record<DinamicaMusical, number> = {
  pp: 0.055,
  p: 0.085,
  mp: 0.125,
  mf: 0.17,
  f: 0.23,
  ff: 0.3,
  fff: 0.36,
  sfz: 0.34,
};

/** Nivel de envío a reverb por timbre (0 = seco, 1 = muy reverberado). */
const REVERB_SEND: Record<TimbreInstrumento, number> = {
  brass_high: 0.3,
  brass_low: 0.28,
  woodwind_reed: 0.26,
  woodwind_flute: 0.32,
  mallet: 0.34,
  snare: 0.16,
  bass_drum: 0.1,
  cymbals: 0.26,
  piano: 0.3,
  plucked: 0.24,
  panpipe: 0.34,
  strings: 0.36,
  organ: 0.3,
  timpani: 0.2,
  triangle: 0.3,
  tenor_drum: 0.14,
};

class ScoreMultiInstrumentPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private convolver: ConvolverNode | null = null;
  private activeSources: Array<{ stop: (when?: number) => void; node: AudioScheduledSourceNode }> = [];
  private isPlaying = false;
  private isPaused = false;
  private currentBeatGlobal = 0;
  private rafId: number | null = null;
  private scheduledKeys = new Set<string>();
  private masterVolume = 0.85;

  // ---------------------------------------------------------------------------
  // Contexto y cadena maestra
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
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 3.2;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.22;
      this.dryBus = ctx.createGain();
      this.dryBus.gain.value = 0.82;
      this.wetBus = ctx.createGain();
      this.wetBus.gain.value = 0.28;
      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this.buildImpulseResponse(ctx, 1.9, 2.6);
      this.dryBus.connect(this.compressor);
      this.wetBus.connect(this.convolver);
      this.convolver.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Impulso sintético de sala para la reverb (ruido con caída exponencial). */
  private buildImpulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Pre-delay corto + caída exponencial + ligero filtrado de agudos
        const preDelay = i < rate * 0.012 ? 0 : 1;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * preDelay * 0.6;
      }
    }
    return buffer;
  }

  private outputFor(timbre: TimbreInstrumento): { dry: GainNode; send: GainNode } {
    const ctx = this.ensureContext();
    const dry = ctx.createGain();
    dry.connect(this.dryBus!);
    const send = ctx.createGain();
    send.gain.value = REVERB_SEND[timbre] ?? 0.25;
    send.connect(this.wetBus!);
    // El nodo dry también alimenta el envío
    dry.connect(send);
    return { dry, send };
  }

  private track(node: AudioScheduledSourceNode) {
    this.activeSources.push({ node, stop: (when?: number) => node.stop(when) });
    if (this.activeSources.length > 220) this.activeSources.shift();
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

  /** Detiene todas las voces activas (reinicio / cambio de vista). */
  public stopAllVoices() {
    this.activeSources.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* ya detenido */
      }
    });
    this.activeSources = [];
  }

  // ---------------------------------------------------------------------------
  // Voces afinadas
  // ---------------------------------------------------------------------------
  private playBrass(
    freq: number,
    now: number,
    dur: number,
    gain: number,
    opts: { bright: number; formant: number; attackNoise: number }
  ) {
    const ctx = this.ctx!;
    const out = this.outputFor('brass_high');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + 0.028);
    bus.gain.linearRampToValueAtTime(gain * 0.86, now + 0.09);
    bus.gain.setValueAtTime(gain * 0.86, now + dur * 0.72);
    bus.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.05);
    bus.connect(out.dry);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(freq * 1.6, now);
    filter.frequency.linearRampToValueAtTime(freq * opts.bright, now + 0.055);
    filter.frequency.linearRampToValueAtTime(freq * opts.bright * 0.82, now + Math.max(0.18, dur));
    filter.connect(bus);

    // Formante de campana (da el carácter "metálico" del instrumento)
    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.value = opts.formant;
    formant.Q.value = 1.2;
    formant.gain.value = 7;
    formant.connect(filter);

    // Vibrato retardado (entra después del ataque, como un músico real)
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.004, now + Math.min(0.35, dur * 0.6));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.1);

    const detunes = [0, 4, -6];
    const types: OscillatorType[] = ['sawtooth', 'sawtooth', 'triangle'];
    detunes.forEach((cents, i) => {
      const osc = ctx.createOscillator();
      osc.type = types[i];
      osc.frequency.setValueAtTime(freq, now);
      // Pequeña caída de afinación en el ataque (lip bend)
      osc.frequency.linearRampToValueAtTime(freq * 0.994, now + 0.03);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.11);
      osc.detune.value = cents;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.35 : 0.5;
      osc.connect(g);
      g.connect(formant);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.12);
    });

    // Ruido de sello/lengua en el ataque
    if (opts.attackNoise > 0) {
      const n = this.noiseBuffer(ctx, 0.06, 0.012);
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = opts.formant * 2.2;
      nf.Q.value = 0.9;
      const ng = ctx.createGain();
      ng.gain.value = gain * opts.attackNoise;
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
    bus.gain.linearRampToValueAtTime(gain, now + 0.032);
    bus.gain.setValueAtTime(gain * 0.9, now + dur * 0.75);
    bus.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.06);
    bus.connect(out.dry);

    // Dos formantes de lengüeta (como saxo/clarinete)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = Math.min(2600, freq * 3.1);
    f1.Q.value = 1.6;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'peaking';
    f2.frequency.value = Math.min(4200, freq * 6);
    f2.Q.value = 2.1;
    f2.gain.value = 6;
    f1.connect(f2);
    f2.connect(bus);

    const vib = ctx.createOscillator();
    vib.frequency.value = 4.6;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0035, now + Math.min(0.3, dur * 0.5));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.1);

    (['square', 'sawtooth'] as OscillatorType[]).forEach((type, i) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = i === 0 ? 0 : -7;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.32;
      osc.connect(g);
      g.connect(f1);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.12);
    });

    // Aire de la lengüeta
    const air = this.breathBuffer(ctx, 0.2);
    const af = ctx.createBiquadFilter();
    af.type = 'highpass';
    af.frequency.value = 2200;
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(gain * 0.18, now);
    ag.gain.exponentialRampToValueAtTime(0.0005, now + dur);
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
    bus.gain.linearRampToValueAtTime(gain, now + 0.045);
    bus.gain.setValueAtTime(gain * 0.85, now + dur * 0.7);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.08);
    bus.connect(out.dry);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.4;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0045, now + Math.min(0.4, dur * 0.7));
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.1);

    [1, 2, 3].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq * mult;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.62 : i === 1 ? 0.2 : 0.08;
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.12);
    });

    // Chiff: soplo de ataque característico de flautas y zampoñas
    const chiffNoise = this.noiseBuffer(ctx, 0.09, 0.02);
    const cf = ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.setValueAtTime(freq * 2.4, now);
    cf.frequency.exponentialRampToValueAtTime(freq * 5.2, now + 0.05);
    cf.Q.value = 1.4;
    const cg = ctx.createGain();
    cg.gain.value = gain * 0.5 * chiff;
    chiffNoise.connect(cf);
    cf.connect(cg);
    cg.connect(out.dry);
    this.track(chiffNoise);
    chiffNoise.start(now);

    // Aire sostenido
    const air = this.breathBuffer(ctx, 0.3);
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.value = freq * 2.2;
    af.Q.value = 0.6;
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(gain * 0.16, now);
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
    bus.gain.linearRampToValueAtTime(gain, now + 0.03);
    bus.gain.setValueAtTime(gain * 0.82, now + dur * 0.65);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.06);
    bus.connect(out.dry);

    // Tubo cerrado: fundamental fuerte + armónicos impares (color de siku)
    [1, 3, 5].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      osc.detune.value = i * 3;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.7 : i === 1 ? 0.18 : 0.07;
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });

    const air = this.noiseBuffer(ctx, 0.12, 0.03);
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.value = freq * 3.4;
    af.Q.value = 1.1;
    const ag = ctx.createGain();
    ag.gain.value = gain * 0.42;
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
    bus.gain.linearRampToValueAtTime(gain * 0.9, now + 0.09);
    bus.gain.linearRampToValueAtTime(gain, now + 0.22);
    bus.gain.setValueAtTime(gain * 0.92, now + dur * 0.8);
    bus.gain.exponentialRampToValueAtTime(0.0007, now + dur + 0.16);
    bus.connect(out.dry);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(low ? 1400 : 3200, now);
    filter.Q.value = 0.9;
    filter.connect(bus);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.6;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.005, now + 0.28);
    vib.connect(vibGain);
    this.track(vib);
    vib.start(now);
    vib.stop(now + dur + 0.2);

    [-8, 0, 7].forEach((cents, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = cents;
      vibGain.connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = i === 1 ? 0.45 : 0.3;
      osc.connect(g);
      g.connect(filter);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.2);
    });
  }

  private playPiano(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('piano');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(gain, now);
    bus.gain.exponentialRampToValueAtTime(gain * 0.35, now + 0.5);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + Math.max(0.6, dur + 0.5));
    bus.connect(out.dry);

    // Parciales con inharmonicidad (cuerdas reales no son perfectamente armónicas)
    const partials = [1, 2.001, 3.004, 4.012, 5.03, 6.06];
    partials.forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      const amp = gain * (0.42 / (i + 1));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.004 + i * 0.002);
      g.gain.exponentialRampToValueAtTime(0.0003, now + Math.max(0.35, dur + 0.4) / (1 + i * 0.35));
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + Math.max(0.7, dur + 0.6));
    });

    // Ruido de martillo
    const hammer = this.noiseBuffer(ctx, 0.03, 0.006);
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = Math.min(6000, freq * 6);
    const hg = ctx.createGain();
    hg.gain.value = gain * 0.32;
    hammer.connect(hf);
    hf.connect(hg);
    hg.connect(out.dry);
    this.track(hammer);
    hammer.start(now);
  }

  private playPlucked(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('plucked');
    // Excitación de ruido filtrado + resonancia del cuerpo (Karplus-Strong simplificado)
    const noise = this.noiseBuffer(ctx, 0.5, 0.02);
    const delay = ctx.createDelay(0.05);
    delay.delayTime.value = 1 / freq;
    const fb = ctx.createGain();
    fb.gain.value = 0.82;
    const fbFilter = ctx.createBiquadFilter();
    fbFilter.type = 'lowpass';
    fbFilter.frequency.value = Math.min(5200, freq * 8);
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 220;
    body.Q.value = 1.4;
    body.gain.value = 5;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain * 1.1, now);
    amp.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.4, dur + 0.25));

    noise.connect(fbFilter);
    fbFilter.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(body);
    body.connect(amp);
    amp.connect(out.dry);
    this.track(noise);
    noise.start(now);
    noise.stop(now + 0.06);
    // Cierre del lazo
    setTimeout(() => {
      try {
        fb.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      } catch {
        /* contexto cerrado */
      }
    }, Math.max(200, (dur + 0.3) * 1000));
  }

  private playOrgan(freq: number, now: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor('organ');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(gain, now + 0.02);
    bus.gain.setValueAtTime(gain, now + Math.max(0.05, dur - 0.03));
    bus.gain.exponentialRampToValueAtTime(0.0006, now + dur + 0.08);
    bus.connect(out.dry);
    [1, 2, 3, 4].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.value = [0.5, 0.24, 0.14, 0.08][i];
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  private playMallet(freq: number, now: number, gain: number, ring = 1) {
    const ctx = this.ctx!;
    const out = this.outputFor('mallet');
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(gain, now);
    bus.gain.exponentialRampToValueAtTime(0.0006, now + 0.9 * ring);
    bus.connect(out.dry);
    [1, 3.01, 6.2, 9.8].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain * (0.5 / (i + 1)), now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0003, now + (0.9 * ring) / (1 + i * 0.8));
      osc.connect(g);
      g.connect(bus);
      this.track(osc);
      osc.start(now);
      osc.stop(now + 0.95 * ring);
    });
    const click = this.noiseBuffer(ctx, 0.02, 0.004);
    const cf = ctx.createBiquadFilter();
    cf.type = 'bandpass';
    cf.frequency.value = freq * 4;
    const cg = ctx.createGain();
    cg.gain.value = gain * 0.3;
    click.connect(cf);
    cf.connect(cg);
    cg.connect(out.dry);
    this.track(click);
    click.start(now);
  }

  // ---------------------------------------------------------------------------
  // Voces de percusión
  // ---------------------------------------------------------------------------
  private playPercussion(timbre: TimbreInstrumento, midi: number, now: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.outputFor(timbre);
    if (timbre === 'snare' || timbre === 'tenor_drum') {
      const isTenor = timbre === 'tenor_drum';
      const isRim = midi >= 64;
      // Bordones (ruido) + cuerpo afinado
      const noise = this.noiseBuffer(ctx, 0.35, isTenor ? 0.05 : 0.035);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = isTenor ? 340 : 620;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gain * (isRim ? 1.5 : 1.35), now);
      ng.gain.exponentialRampToValueAtTime(0.0006, now + (isTenor ? 0.22 : 0.16));
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(out.dry);
      this.track(noise);
      noise.start(now);

      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(isTenor ? 240 : 320, now);
      body.frequency.exponentialRampToValueAtTime(isTenor ? 150 : 190, now + 0.1);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(gain * 0.85, now);
      bg.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
      body.connect(bg);
      bg.connect(out.dry);
      this.track(body);
      body.start(now);
      body.stop(now + 0.14);
      return;
    }
    if (timbre === 'bass_drum' || timbre === 'timpani') {
      const isTimp = timbre === 'timpani';
      const base = isTimp ? midiToPitchInfo(midi).frequencyHz : 88;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (isTimp ? 1.0 : 1.5), now);
      osc.frequency.exponentialRampToValueAtTime(base * (isTimp ? 0.97 : 0.62), now + (isTimp ? 0.35 : 0.22));
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 1.5, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (isTimp ? 0.9 : 0.3));
      osc.connect(g);
      g.connect(out.dry);
      this.track(osc);
      osc.start(now);
      osc.stop(now + (isTimp ? 1 : 0.35));

      // Golpe / mazo
      const slap = this.noiseBuffer(ctx, 0.05, 0.008);
      const sf = ctx.createBiquadFilter();
      sf.type = 'lowpass';
      sf.frequency.value = isTimp ? 900 : 420;
      const sg = ctx.createGain();
      sg.gain.value = gain * 0.7;
      slap.connect(sf);
      sf.connect(sg);
      sg.connect(out.dry);
      this.track(slap);
      slap.start(now);
      return;
    }
    if (timbre === 'cymbals' || timbre === 'triangle') {
      const isTri = timbre === 'triangle';
      const noise = this.noiseBuffer(ctx, isTri ? 1.2 : 0.8, isTri ? 0.5 : 0.16);
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = isTri ? 7200 : 4200;
      bp1.Q.value = 1.1;
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = isTri ? 9800 : 6800;
      bp2.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * (isTri ? 0.5 : 0.75), now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + (isTri ? 1.1 : 0.55));
      noise.connect(bp1);
      noise.connect(bp2);
      bp1.connect(g);
      bp2.connect(g);
      g.connect(out.dry);
      this.track(noise);
      noise.start(now);
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // API pública: una nota
  // ---------------------------------------------------------------------------
  public triggerInstrumentNote(
    midiConcierto: number,
    timbre: TimbreInstrumento,
    durationSec = 0.45,
    gainLevel = 0.18
  ) {
    try {
      const ctx = this.ensureContext();
      // Humanización: micro-variación de tiempo y dinámica (evita el sonido "midi")
      const now = ctx.currentTime + Math.random() * 0.006;
      const humanized = gainLevel * (0.94 + Math.random() * 0.12);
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
          this.playBrass(freq, now, dur, gain, { bright: 4.6, formant: 1250, attackNoise: 0.35 });
          break;
        case 'brass_low':
          this.playBrass(freq, now, dur, gain, { bright: 3.1, formant: 620, attackNoise: 0.28 });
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
  // Reproducción de la composición completa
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
    this.ensureContext();
    if (!this.isPaused) {
      const beatsPerMeasure = getBeatsPerMeasure(comp.indicacionCompas);
      const startMeasureIdx = Math.max(0, (options.startFromMeasure || 1) - 1);
      // Compensar la anacrusa: la obra arranca en el pulso que deja libre el primer compás
      const firstMeasureCapacity = getMeasureCapacityBeats(comp, 1);
      const anacrusaOffset = Math.max(
        0,
        beatsPerMeasure - firstMeasureCapacity
      );
      this.currentBeatGlobal = startMeasureIdx === 0 ? anacrusaOffset : startMeasureIdx * beatsPerMeasure;
      this.scheduledKeys.clear();
    }
    this.isPlaying = true;
    this.isPaused = false;
    const beatsPerMeasure = getBeatsPerMeasure(comp.indicacionCompas);
    const totalBeats = comp.compases.length * beatsPerMeasure;
    let lastPerf = performance.now();
    const hasSolo = comp.pentagramas.some((s) => s.solo);

    const loop = (nowPerf: number) => {
      if (!this.isPlaying) return;
      const dtSec = (nowPerf - lastPerf) / 1000;
      lastPerf = nowPerf;
      const activeBpm = Math.max(40, options.bpmOverride || comp.bpm || 120);
      const beatsPerSec = activeBpm / 60;
      const prevBeat = this.currentBeatGlobal;
      const nextBeat = prevBeat + dtSec * beatsPerSec;
      this.currentBeatGlobal = nextBeat;
      const currentMeasureIdx = Math.floor(nextBeat / beatsPerMeasure);
      const currentMeasureNum = currentMeasureIdx + 1;
      const beatInMeasure = nextBeat - currentMeasureIdx * beatsPerMeasure;
      options.onProgress(
        Math.min(comp.compases.length, currentMeasureNum),
        Number(beatInMeasure.toFixed(2)),
        nextBeat
      );
      comp.pentagramas.forEach((staff) => {
        if (options.onlyStaffId && staff.id !== options.onlyStaffId) return;
        if (!options.onlyStaffId) {
          if (staff.mute) return;
          if (hasSolo && !staff.solo) return;
        }
        const measureNotes: NotaEventoPartitura[] = staff.notasPorCompas[currentMeasureNum] || [];
        measureNotes.forEach((ev) => {
          if (ev.esSilencio) return;
          const noteGlobalBeat = currentMeasureIdx * beatsPerMeasure + ev.pulsoInicio;
          const key = `${staff.id}-${currentMeasureNum}-${ev.id}`;
          if (
            noteGlobalBeat >= prevBeat - 0.06 &&
            noteGlobalBeat <= nextBeat + 0.03 &&
            !this.scheduledKeys.has(key)
          ) {
            this.scheduledKeys.add(key);
            let durBeats = calculateEventDurationBeats(ev);
            // Ligadura: se prolonga la nota hasta el final de la siguiente si es contigua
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
            let baseGain = ev.dinamica ? DYNAMIC_GAIN[ev.dinamica] : 0.17;
            if (ev.articulacion === 'acento' || ev.articulacion === 'marcato') baseGain *= 1.28;
            if (ev.articulacion === 'tenuto') baseGain *= 1.06;
            const staffVolFactor = (staff.volumen ?? 90) / 100;
            this.triggerInstrumentNote(ev.midiConcierto, staff.timbre, durSec, baseGain * staffVolFactor);
          }
        });
      });
      if (nextBeat >= totalBeats) {
        this.stop();
        options.onEnded();
        return;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public pause() {
    this.isPlaying = false;
    this.isPaused = true;
    this.stopAllVoices();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public stop() {
    this.isPlaying = false;
    this.isPaused = false;
    this.currentBeatGlobal = 0;
    this.scheduledKeys.clear();
    this.stopAllVoices();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

export const scoreAudioPlayer = new ScoreMultiInstrumentPlayer();
