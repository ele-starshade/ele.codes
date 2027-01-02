import { bassPluck, clubKick, hiHat, houseClap, whiteNoiseBuffer } from "./synth/voices.js";
import { camelotKeyTable, midiToHz, stepToTime } from "./synth/music.js";

/**
 * Create a club kick
 * @param {BaseAudioContext} ctx AudioContext
 * 
 * @returns {Promise<AudioBuffer>}
 */
export async function startRendering (ctx, {
  genreMetadata,
  track,
  roundConfig
}) {
  const bpm = roundConfig.bpm ?? 120;
  const swing = genreMetadata.swing ?? 0;
  const rootMidi = camelotKeyTable[roundConfig.key ?? '8A'].midiRoot;

  const loopSec = genreMetadata.bars * 4 * (60 / bpm);
  const offlineCtx = new OfflineAudioContext(2, Math.round(loopSec * ctx.sampleRate), ctx.sampleRate);

  const noiseBuffer = whiteNoiseBuffer(offlineCtx);

  track.kick?.forEach(step => {
    clubKick(
      offlineCtx,
      offlineCtx.destination,
      stepToTime(step, bpm, swing),
      track.timbre?.kick?.startFreq,
      track.timbre?.kick?.endFreq
    );
  });

  track.openHat?.forEach(step => {
    hiHat(
      offlineCtx,
      offlineCtx.destination,
      stepToTime(step, bpm, swing),
      true,
      noiseBuffer
    );
  });

  track.closedHat?.forEach(step => {
    hiHat(
      offlineCtx,
      offlineCtx.destination,
      stepToTime(step, bpm, swing),
      false,
      noiseBuffer
    );
  });

  track.clap?.forEach(step => {
    houseClap(
      offlineCtx,
      offlineCtx.destination,
      stepToTime(step, bpm, swing),
      noiseBuffer
    );
  });

  track.bass?.forEach(([step, semiOffset, duration]) => {
    bassPluck(
      offlineCtx,
      offlineCtx.destination,
      stepToTime(step, bpm, swing),
      midiToHz(rootMidi + semiOffset),
      duration,
      track?.timbre?.bass?.waveform
    );
  });

  const audioBuffer = await offlineCtx.startRendering();
  
  return audioBuffer;
}
