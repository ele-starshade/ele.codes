import { startRendering } from "./renderer.js";
import * as funkyHouse from './synth/genres/funkyHouse.js'

const audioContext = new AudioContext();

const masterCompressor = audioContext.createDynamicsCompressor();
const masterGain = audioContext.createGain();

const deckAGain = audioContext.createGain();
const deckBGain = audioContext.createGain();

const deckAPanner = audioContext.createStereoPanner();
const deckBPanner = audioContext.createStereoPanner();

let deckASource;
let deckBSource;

let baseDrift = 0;
let pitchOffset = 0;
let nudgeOffset = 0;

let loopDuration = 0;
let deckAStartTime = 0;
let deckBPos = 0;
let deckBTime = 0;
let deckBRate = 0;
let roundBpm;

let _isSplitCueEnabled = false;
let _isPlaying = false;

/* Setup Variables */

masterGain.gain.value = 0.3;

/* Setup Connections */
deckAGain.connect(deckAPanner).connect(masterCompressor);
deckBGain.connect(deckBPanner).connect(masterCompressor);
masterCompressor.connect(masterGain).connect(audioContext.destination);

/* Start Playing Functions */
export async function startPlaying () {
  stopPlaying();

  await audioContext.resume();

  deckASource = audioContext.createBufferSource();
  deckBSource = audioContext.createBufferSource();

  pitchOffset = 0;
  nudgeOffset = 0;

  const baseDriftMagnitude = (getRandomOption(makeArrayBetweenNumbers(
    15,
    45
  )) / 1000);
  baseDrift = baseDriftMagnitude * (Math.random() < 0.5 ? -1 : 1);

  deckBSource.playbackRate.value = getDeckBRate();

  deckASource.loop = true;
  deckBSource.loop = true;

  deckASource.connect(deckAGain);
  deckBSource.connect(deckBGain);

  const roundConfig = {
    bpm: getRandomOption(makeArrayBetweenNumbers(
      funkyHouse.metadata.bpmRange[0],
      funkyHouse.metadata.bpmRange[1]
    )),
    key: getRandomOption(funkyHouse.metadata.keys)
  }

  const deckABuffer = await startRendering(
    audioContext,
    {
      genreMetadata: funkyHouse.metadata,
      track: funkyHouse.tracks[0],
      roundConfig
    }
  );

  const deckBBuffer = await startRendering(
    audioContext,
    {
      genreMetadata: funkyHouse.metadata,
      track: funkyHouse.tracks[1],
      roundConfig
    }
  );

  deckASource.buffer = deckABuffer;
  deckBSource.buffer = deckBBuffer;

  const startTime = audioContext.currentTime + 0.05;

  const offset = ((getRandomOption(makeArrayBetweenNumbers(
    15,
    85
  )) / 100) + getRandomOption(makeArrayBetweenNumbers(
    0,
    funkyHouse.metadata.bars * 4 - 1
  ))) * (60 / roundConfig.bpm);

  roundBpm = roundConfig.bpm;
  loopDuration = deckABuffer.duration;
  deckAStartTime = startTime;
  deckBPos = offset;
  deckBTime = startTime;
  deckBRate = getDeckBRate();

  deckBSource.start(startTime, offset);
  deckASource.start(startTime);
  _isPlaying = true;

  return {
    bpm: roundConfig.bpm,
    key: roundConfig.key,
    genre: funkyHouse.metadata.name,
    deckABuffer,
    deckBBuffer
  }
}

export function setCrossfade (val) {
  const normalisedVal = (val + 1) / 2;
  const gainA = Math.cos(normalisedVal * (Math.PI / 2));
  const gainB = Math.sin(normalisedVal * (Math.PI / 2));

  deckAGain.gain.setTargetAtTime(gainA, audioContext.currentTime, 0.015);
  deckBGain.gain.setTargetAtTime(gainB, audioContext.currentTime, 0.015);
}

export function setNudge (val) {
  checkpointDeckB();
  nudgeOffset = val;
  setDeckBRate();
}

export function getNudge () {
  return nudgeOffset;
}

export function setPitch (val) {
  checkpointDeckB();
  pitchOffset = val;
  setDeckBRate();
}

export function getLoopDuration () {
  return loopDuration;
}

export function getDeckBRate () {
  return calculatePlaybackRate(baseDrift, pitchOffset, nudgeOffset);
}

export function isPlaying () {
  return _isPlaying;
}

export function isSplitCueEnabled () {
  return _isSplitCueEnabled;
}

export function stopPlaying () {
  deckASource?.stop();
  deckBSource?.stop();
  deckASource = null;
  deckBSource = null;
  _isPlaying = false;
}

export function setDeckBRate () {
  if (!deckBSource) return;

  deckBSource.playbackRate.setTargetAtTime(
    calculatePlaybackRate(baseDrift, pitchOffset, nudgeOffset),
    audioContext.currentTime,
    0.015
  );
  deckBRate = getDeckBRate();
}

function calculatePlaybackRate (drift, pitchOffset, nudgeOffset) {
  return (1 + drift) * (1 + pitchOffset + nudgeOffset);
}

function getRandomOption (options) {
  return options[Math.floor(Math.random() * options.length)];
}

function makeArrayBetweenNumbers (first, last) {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function getDeckAPos (now = audioContext.currentTime) {
  if (!loopDuration) return 0;

  return Math.max(now - deckAStartTime, 0) % loopDuration;
}

export function getDeckBPos (now = audioContext.currentTime) {
  if (!loopDuration) return 0;

  return (deckBPos + (Math.max(now - deckBTime, 0) * deckBRate)) % loopDuration;
}

function checkpointDeckB () {
  if (_isPlaying) {
    const now = audioContext.currentTime;
    
    deckBPos = getDeckBPos(now);
    deckBTime = now;
  }
}

export function evaluateLock () {
  const now = audioContext.currentTime;
  const deckBBpm = calculatePlaybackRate(baseDrift, pitchOffset, 0) * roundBpm;
  const bpmDelta = deckBBpm - roundBpm;
  const beatSec = 60 / roundBpm;
  const beatPosA = getDeckAPos(now) % beatSec;
  const beatPosB = getDeckBPos(now) % beatSec;
  let phaseDiff = (beatPosB - beatPosA);

  if (phaseDiff > beatSec / 2) phaseDiff -= beatSec;
  if (phaseDiff < -(beatSec / 2)) phaseDiff += beatSec;

  return {
    deckABpm: roundBpm,
    deckBBpm,
    bpmDelta,
    phaseMs: phaseDiff * 1000
  }
}

export function toggleSplitCue () {
  _isSplitCueEnabled = !_isSplitCueEnabled;

  const targetA = _isSplitCueEnabled ? -1 : 0;
  const targetB = _isSplitCueEnabled ? 1 : 0;

  deckAPanner.pan.setTargetAtTime(targetA, audioContext.currentTime, 0.015);
  deckBPanner.pan.setTargetAtTime(targetB, audioContext.currentTime, 0.015);

}

