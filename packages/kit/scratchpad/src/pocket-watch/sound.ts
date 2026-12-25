/** Synthesised ticks and winding clicks. Silent until enabled by a gesture. */

export interface Sound {
  setEnabled: (enabled: boolean) => void;
  tick: (accent: boolean) => void;
  click: () => void;
  dispose: () => void;
}

export const createSound = (): Sound => {
  let context: AudioContext | undefined;
  let noise: AudioBuffer | undefined;
  let enabled = false;

  const burst = (
    delay: number,
    frequency: number,
    gain: number,
    decay: number,
  ) => {
    if (!context || !noise) return;
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 3.5;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(gain, at);
    envelope.gain.exponentialRampToValueAtTime(1e-4, at + decay);
    source.connect(filter).connect(envelope).connect(context.destination);
    source.start(at, Math.random() * 0.5, decay + 0.02);
  };

  return {
    setEnabled: (next) => {
      enabled = next;
      if (!next) return;
      if (!context) {
        context = new AudioContext();
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      void context.resume();
    },

    // A lever escapement makes three sounds per beat: the jewel striking the
    // fork, the tooth landing on the impulse face, then the drop to lock.
    tick: (accent) => {
      if (!enabled) return;
      const pitch = accent ? 1 : 0.9;
      burst(0, 3400 * pitch, 0.16, 0.012);
      burst(0.005, 5200 * pitch, 0.12, 0.01);
      burst(0.0115, 2500 * pitch, 0.42, 0.028);
    },

    click: () => {
      if (!enabled) return;
      burst(0, 1900, 0.5, 0.022);
      burst(0.004, 4200, 0.2, 0.012);
    },

    dispose: () => {
      void context?.close();
    },
  };
};
