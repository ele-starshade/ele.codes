/**
 * Create a club kick
 * @param {BaseAudioContext} ctx AudioContext
 * @param {AudioNode} destination
 * @param {number} time
 * @param {number} startFreq Default 150
 * @param {number} endFreq Default 48
 */
export function clubKick (ctx, destination, time, startFreq = 150, endFreq = 48) {
  const osc = ctx.createOscillator();
  const envelope = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.value = startFreq;
  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05);

  envelope.gain.setValueAtTime(0.7, time);
  envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

  osc.connect(envelope).connect(destination);

  osc.start(time);
  osc.stop(time + 0.35);
}

/**
 * Create a open or closed hi hat
 * @param {BaseAudioContext} ctx AudioContext
 * @param {AudioNode} destination
 * @param {number} time
 * @param {number} isOpen is an open high hat
 */
export function hiHat (ctx, destination, time, isOpen, noiseBuffer = whiteNoiseBuffer(ctx)) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const envelope = ctx.createGain();

  source.buffer = noiseBuffer;
  filter.type = 'highpass';
  filter.frequency.value = 10_000;
  envelope.gain.value = 0;

  if (isOpen) {
    envelope.gain.setValueAtTime(0.5, time);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    source.start(time);
    source.stop(time + 0.25);
  } else {
    envelope.gain.setValueAtTime(0.35, time);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    source.start(time);
    source.stop(time + 0.05);
  }

  source.connect(filter).connect(envelope).connect(destination);
}

/**
 * Create a house clap
 * @param {BaseAudioContext} ctx AudioContext
 * @param {AudioNode} destination
 * @param {number} time
 */
export function houseClap (ctx, destination, time, noiseBuffer = whiteNoiseBuffer(ctx)) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const envelope = ctx.createGain();

  source.buffer = noiseBuffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2_000;
  filter.Q.value = 2.0;
  envelope.gain.value = 0;

  envelope.gain.setValueAtTime(0.45, time);
  envelope.gain.exponentialRampToValueAtTime(0.3, time + 0.010);
  envelope.gain.setValueAtTime(0.45, time + 0.011);
  envelope.gain.exponentialRampToValueAtTime(0.3, time + 0.021);
  envelope.gain.setValueAtTime(0.45, time + 0.022);
  envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

  source.start(time);
  source.stop(time + 0.22);

  source.connect(filter).connect(envelope).connect(destination);
}

/**
 * Create a bass pluck
 * @param {BaseAudioContext} ctx AudioContext
 * @param {AudioNode} destination
 * @param {number} time
 * @param {number} frequency Hz
 * @param {number} duration Default 0.22
 * @param {OscillatorType} waveform Default 'sawtooth'
 */
export function bassPluck (ctx, destination, time, frequency, duration = 0.22, waveform = 'sawtooth') {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const envelope = ctx.createGain();

  osc.type = waveform;
  osc.frequency.value = frequency;
  filter.type = 'lowpass';
  filter.Q.value = 5.0;
  filter.frequency.value = 1_400;
  envelope.gain.value = 0;

  filter.frequency.setValueAtTime(1_400, time);
  filter.frequency.exponentialRampToValueAtTime(250, time + 0.14);

  envelope.gain.setValueAtTime(0.001, time);
  envelope.gain.linearRampToValueAtTime(0.4, time + 0.005);
  envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc.start(time);
  osc.stop(time + duration + 0.03);

  osc.connect(filter).connect(envelope).connect(destination);
}

/** Utils */

/**
 * Create a white noise buffer
 * @param {BaseAudioContext} ctx AudioContext
 * @returns {AudioBuffer}
 */
export function whiteNoiseBuffer (ctx) {
  // ctx.sampleRate * 0.5 = 0.5 seconds~?
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.5), ctx.sampleRate)
  const leftChannel = buffer.getChannelData(0);

  for (let index = 0; index < leftChannel.length; index++) {
    leftChannel[index] = Math.random() * 2 - 1;
  }

  return buffer;
}
