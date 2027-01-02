import * as visualiser from './visualiser.js'
import * as audio from './audio.js';

const playRevealButton = document.getElementById('reveal');
const resetButton = document.getElementById('reset');
const splitCueButton = document.getElementById('split-cue');
const crossfaderInput = document.getElementById('crossfader-input');
const crossfaderValue = document.getElementById('crossfader-value');
const deckBCanvas = document.getElementById('deck-b-jog-canvas');
const deckBPitchSlider = document.getElementById('deck-b-pitch-slider');

const statusCaptionEl = document.getElementById('status-caption');
const bpmCaptionEl = document.getElementById('bpm-caption');
const keyCaptionEl = document.getElementById('key-caption');
const genreCaptionEl = document.getElementById('genre-caption');
const difficultyCaptionEl = document.getElementById('difficulty-caption');
const waveformVeilEl = document.getElementById('waveform-veil');

const playButtonStatusAttr = 'data-status';

playRevealButton.addEventListener('click', async event => {
  event.preventDefault();

  const status = playRevealButton.getAttribute(playButtonStatusAttr);

  if (!status || status === 'WAITING' || status === 'REVEALED') {
    // Start
    const {
      bpm,
      key,
      genre,
      deckABuffer,
      deckBBuffer
    } = await audio.startPlaying();

    visualiser.setWaveforms(deckABuffer, deckBBuffer);
    audio.setCrossfade(crossfaderInput.valueAsNumber);

    deckBPitchSlider.value = 0;
    bpmCaptionEl.textContent = bpm;
    keyCaptionEl.textContent = key;
    genreCaptionEl.textContent = genre;
    playRevealButton.textContent = 'Reveal';
    playRevealButton.setAttribute(playButtonStatusAttr, 'PLAYING');
    statusCaptionEl.textContent = 'Match by Ear';

    waveformVeilEl.style.opacity = '1';
    waveformVeilEl.ariaHidden = false;
  } else if (status === 'PLAYING') {
    // Reveal
    const {
      deckABpm,
      deckBBpm,
      bpmDelta,
      phaseMs
    } = audio.evaluateLock();
    playRevealButton.setAttribute(playButtonStatusAttr, 'REVEALED');
    playRevealButton.textContent = 'Next Round';
    const grade = Math.abs(bpmDelta) <= 0.25 && Math.abs(phaseMs) <= 20
      ? 'Locked In'
      : Math.abs(bpmDelta) < 0.6 && Math.abs(phaseMs) <= 45
        ? 'Close'
        : 'Trainwreck';

    statusCaptionEl.textContent = `${grade} (BPMd: ${bpmDelta.toFixed(2)} - PhaseMs: ${Math.round(phaseMs)})`;
    
    waveformVeilEl.style.opacity = '0';
    waveformVeilEl.ariaHidden = true;
  }
});

crossfaderInput.addEventListener('input', event => {
  const val = event.target.valueAsNumber;

  audio.setCrossfade(val);
  crossfaderValue.textContent = Number(val).toFixed(2);
});

crossfaderInput.addEventListener('dblclick', event => {
  event.preventDefault();

  audio.setCrossfade(0);
  crossfaderInput.value = 0;
  crossfaderValue.textContent = Number(0).toFixed(2);
});

const deckRadius = 124; // 120px + 4px for border?
let nudging = false;
let prevAngle;
let prevTime;

deckBCanvas.addEventListener('pointerdown', event => {
  event.preventDefault();

  const clientRect = deckBCanvas.getBoundingClientRect();
  const pointerPos = calculatePointerPos(clientRect, event.clientX, event.clientY);

  if (pointerPos.hypot >= deckRadius) return;

  deckBCanvas.setPointerCapture(event.pointerId);

  prevAngle = Math.atan2(pointerPos.driftY, pointerPos.driftX);
  prevTime = performance.now();
  nudging = true;
});

deckBCanvas.addEventListener('pointermove', event => {
  if (!nudging) return;

  event.preventDefault();

  const clientRect = deckBCanvas.getBoundingClientRect();
  const pointerPos = calculatePointerPos(clientRect, event.clientX, event.clientY);
  const angle = Math.atan2(pointerPos.driftY, pointerPos.driftX);
  let changeInAngle = angle - prevAngle;
  const time = performance.now();

  if (changeInAngle > Math.PI) changeInAngle -= Math.PI * 2;
  if (changeInAngle < -Math.PI) changeInAngle += Math.PI * 2;

  const elapsedSeconds = (time - prevTime) / 1000;

  if (elapsedSeconds === 0) return;

  const nudge = clamp(
    (changeInAngle / elapsedSeconds) / 50,
    -0.08,
    0.08
  );

  prevAngle = angle;
  prevTime = time;

  audio.setNudge(nudge);
});

deckBCanvas.addEventListener('pointerup', event => {
  nudging = false;
  audio.setNudge(0);
});

deckBCanvas.addEventListener('pointercancel', event => {
  nudging = false;
  audio.setNudge(0);
})

deckBPitchSlider.addEventListener('input', event => {
  event.preventDefault();

  audio.setPitch(event.target.valueAsNumber);
});

deckBPitchSlider.addEventListener('dblclick', event => {
  event.preventDefault();

  audio.setPitch(0);
  deckBPitchSlider.value = 0;
});

resetButton.addEventListener('click', event => {
  playRevealButton.setAttribute(playButtonStatusAttr, 'WAITING');
  playRevealButton.textContent = 'Play';
  statusCaptionEl.textContent = 'Waiting';

  audio.stopPlaying();
  visualiser.reset();
  audio.setPitch(0);
  deckBPitchSlider.value = 0;

  bpmCaptionEl.textContent = '-';
  keyCaptionEl.textContent = '-';
  genreCaptionEl.textContent = '-';
});

function calculatePointerPos (clientRect, clientX, clientY) {
  const canvasX =  clientX - clientRect.x;
  const canvasY = clientY - clientRect.y;
  const canvasCenterX = clientRect.width / 2;
  const canvasCenterY = clientRect.height / 2;

  const driftX = canvasCenterX - canvasX;
  const driftY = canvasCenterY - canvasY;

  return {
    driftX,
    driftY,
    hypot: Math.hypot(driftX, driftY)
  }
}

function clamp (val, min, max) {
  return Math.max(
    Math.min(
      val,
      max
    ),
    min
  );
}

visualiser.startLoop(() => {
  if (nudging && (performance.now() - prevTime) > 50) {
    audio.setNudge(0);
  }

  return {
    isPlaying: audio.isPlaying(),
    deckBRate: audio.getDeckBRate(),
    nudge: audio.getNudge(),
    isNudging: nudging,
    deckAPos: audio.getDeckAPos(),
    deckBPos: audio.getDeckBPos(),
    loopDuration: audio.getLoopDuration()
  }
});

splitCueButton.addEventListener('click', event => {
  audio.toggleSplitCue();

  const isSplitCueEnabled = audio.isSplitCueEnabled();

  splitCueButton.setAttribute('aria-pressed', isSplitCueEnabled.toString());
  splitCueButton.textContent = `Split Cue [${isSplitCueEnabled ? 'On' : 'Off'}]`
});
