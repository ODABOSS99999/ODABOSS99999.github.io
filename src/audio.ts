export type RoomSound = 'ring' | 'pickup' | 'whoosh';

const noteFrequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

function createAmbientLoop(context: AudioContext) {
  const sampleRate = context.sampleRate;
  const phraseLength = 7.2;
  const phrases = [
    { chord: [45, 52, 60, 64], notes: [[1.2, 71], [3.1, 72], [5.0, 67]] },
    { chord: [41, 48, 55, 60], notes: [[1.6, 69], [4.4, 64]] },
    { chord: [48, 55, 59, 62], notes: [[.9, 67], [2.9, 74], [5.3, 71]] },
    { chord: [43, 50, 57, 59], notes: [[1.1, 69], [4.0, 62]] },
    { chord: [45, 52, 59, 64], notes: [[1.7, 64], [3.8, 71], [5.6, 76]] },
    { chord: [41, 48, 55, 60], notes: [[1.4, 72], [3.2, 67], [5.1, 69]] },
    { chord: [38, 45, 53, 60], notes: [[2.3, 65], [4.1, 64]] },
    { chord: [43, 50, 57, 62], notes: [[1.0, 67], [3.4, 62], [5.1, 59]] },
  ];
  const length = Math.round(sampleRate * phraseLength * phrases.length);
  const buffer = context.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  // Soft piano partials and quiet reflections give sparse notes a longer tail.
  function strike(time: number, note: number, strength: number, pan: number) {
    const start = Math.round(time * sampleRate);
    const reflection = Math.round((.14 + pan * .04) * sampleRate);
    const radians = 2 * Math.PI * noteFrequency(note);
    const decay = note < 56 ? .81 : 1.04;
    for (let frame = 0; frame < sampleRate * 5.8; frame++) {
      const age = frame / sampleRate;
      const phase = radians * age;
      const envelope = Math.min(1, age / .022, (5.8 - age) / .6) * Math.exp(-age * decay);
      const fundamental = Math.sin(phase) + .13 * Math.sin(phase * 1.002);
      const overtones = .19 * Math.sin(phase * 2.004) + .063 * Math.sin(phase * 3.015);
      const value = strength * envelope * (fundamental + overtones * Math.exp(-age * 2.4));
      const direct = (start + frame) % length, echo = (start + frame + reflection) % length;
      left[direct] += value * (.76 - pan * .23);
      right[direct] += value * (.76 + pan * .23);
      left[echo] += value * (.14 + pan * .035);
      right[echo] += value * (.14 - pan * .035);
    }
  }
  const voicingOffsets = [0, .35, .86, 1.72];
  phrases.forEach(({chord, notes}, index) => {
    const onset = index * phraseLength;
    chord.forEach((note, voice) => strike(onset + voicingOffsets[voice], note, .088 - voice * .011, voice * .22 - .4));
    notes.forEach(([offset, note], voice) => strike(onset + offset, note, .11 - voice * .009, .19 + voice * .12));
  });
  return buffer;
}

/** Original, locally synthesized ambient music and room interaction sounds. */
export class RoomAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private sources: (AudioBufferSourceNode | OscillatorNode)[] = [];

  async start(volume: number) {
    const context = this.context ?? (this.context = new AudioContext());
    // Call resume directly in the gesture before rendering the loop.
    await context.resume();
    if (this.context !== context || context.state === 'closed') return;
    if (!this.master) {
      const master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      this.master = master;

      const music = context.createBufferSource();
      music.buffer = createAmbientLoop(context);
      music.loop = true;
      music.connect(master);
      music.start();
      this.sources.push(music);
    }
    this.volume(volume);
  }

  private lastRing = -Infinity;

  /** Effects share the existing volume control and never unlock audio on hover. */
  effect(kind: RoomSound) {
    const context = this.context;
    const master = this.master;
    if (!context || !master || context.state !== 'running' || master.gain.value < 0.001) return;
    const now = context.currentTime;
    if (kind === 'ring') {
      if (now - this.lastRing < 2) return;
      this.lastRing = now;
    }

    const envelope = context.createGain();
    envelope.connect(master);
    const duration = kind === 'whoosh' ? 0.55 : kind === 'ring' ? 0.38 : 0.12;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(kind === 'ring' ? 0.065 : 0.10, now + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (kind === 'ring') {
      for (const frequency of [660, 880]) {
        const tone = context.createOscillator();
        tone.frequency.value = frequency;
        tone.type = 'sine';
        tone.connect(envelope);
        tone.start(now);
        tone.stop(now + duration);
        tone.onended = () => {
          tone.disconnect();
          if (frequency === 880) envelope.disconnect();
        };
      }
    } else {
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.Q.value = kind === 'whoosh' ? 0.7 : 2;
      filter.frequency.setValueAtTime(kind === 'whoosh' ? 1100 : 1800, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + duration);
      source.connect(filter);
      filter.connect(envelope);
      source.start(now);
      source.stop(now + duration);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      };
    }
  }

  volume(value: number) {
    if (this.context && this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.08);
    }
  }

  async pause() {
    if (this.context) await this.context.suspend();
  }

  async dispose() {
    this.sources.forEach(source => source.stop());
    this.sources = [];
    await this.context?.close();
    this.context = undefined;
    this.master = undefined;
  }
}
