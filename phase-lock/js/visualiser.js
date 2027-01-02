/* Canvases */
const waveformACanvas = document.getElementById('waveform-a-canvas');
const waveformBCanvas = document.getElementById('waveform-b-canvas');
const deckAJogCanvas = document.getElementById('deck-a-jog-canvas');
const deckBJogCanvas = document.getElementById('deck-b-jog-canvas');

/* Canvas Contexts */
const waveformACanvasContext = waveformACanvas.getContext('2d');
const waveformBCanvasContext = waveformBCanvas.getContext('2d');
const deckAJogCanvasContext = deckAJogCanvas.getContext('2d');
const deckBJogCanvasContext = deckBJogCanvas.getContext('2d');

/* Theme Variables */
let colorTheme = getActiveTheme();
const THEME_COLORS = {
  light: {
    primary: '#176396',
    accent: '#3bc81f',
    muted: '#7da3c0',
    red: '#c81f3b',
  },
  dark: {
    primary: '#89cff0',
    accent: '#42f587',
    muted: '#3a6282',
    red: '#f54251',
  }
}

/* Observers */
const themeObserver = new MutationObserver(themeCallback);

/* Fit Canvas to Containers */
fitAllCanvasesToContainer();

function fitAllCanvasesToContainer () {
  fitCanvasToContainer(waveformACanvas);
  fitCanvasToContainer(waveformBCanvas);
  fitCanvasToContainer(deckAJogCanvas);
  fitCanvasToContainer(deckBJogCanvas);
}

function fitCanvasToContainer (canvasElement) {
  canvasElement.style.width = '100%';
  canvasElement.style.height = '100%';
  canvasElement.width = canvasElement.offsetWidth;
  canvasElement.height = canvasElement.offsetHeight;
}

/** Deck A Jog */
drawJogWheel(deckAJogCanvasContext, -Math.PI / 2, false);

/** Deck B Jog */
drawJogWheel(deckBJogCanvasContext, -Math.PI / 2, false);

/* Theme Functionality */
function getActiveTheme() {
  const metaScheme = document.querySelector('meta[name="color-scheme"]');

  if (metaScheme?.content === 'light' || metaScheme?.content === 'dark') {
    return metaScheme.content;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function themeCallback () {
  colorTheme = getActiveTheme();
}

themeObserver.observe(
  document.querySelector('meta[name="color-scheme"]'),
  {
    attributes: true,
    attributeFilter: ['content']
  }
);

/**
 * Draw a Jog Wheel
 * @param {CanvasRenderingContext2D} ctx 
 * @param {number} angle 
 * @param {boolean} isNudging
 * @param {number} nudge
 */
function drawJogWheel (ctx, angle, isNudging, nudge = 0) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.fillStyle = THEME_COLORS[colorTheme].muted;
  ctx.strokeStyle = `color-mix(in oklab, ${isNudging ? THEME_COLORS[colorTheme].accent : THEME_COLORS[colorTheme].primary}, black 20%)`;
  ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, 120, 0, 2 * Math.PI)
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = THEME_COLORS[colorTheme].muted;
  ctx.strokeStyle = `color-mix(in oklab, ${THEME_COLORS[colorTheme].primary}, black 20%)`;
  ctx.lineWidth = 2;
  ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, 100, 0, 2 * Math.PI)
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = THEME_COLORS[colorTheme].primary;
  ctx.moveTo(ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.lineTo(
    (ctx.canvas.width / 2) + (95 * Math.cos(angle)),
    (ctx.canvas.height / 2) + (95 * Math.sin(angle))
  );
  ctx.stroke();

  ctx.beginPath();
  ctx.fillStyle = THEME_COLORS[colorTheme].muted;
  ctx.strokeStyle = THEME_COLORS[colorTheme].primary;
  ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, 10, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();

  if (Math.abs(nudge) >= 0.001) {
    const sweep = (nudge / 0.08) * (Math.PI / 2);
    const startAngle = -Math.PI / 2;
    const endAngle = (-Math.PI / 2) + sweep;

    ctx.save();
  
    ctx.beginPath();
    
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = sweep < 0 ? THEME_COLORS[colorTheme].red : THEME_COLORS[colorTheme].accent;
    ctx.shadowColor = `color-mix(in oklab, ${sweep < 0 ? THEME_COLORS[colorTheme].red : THEME_COLORS[colorTheme].accent}, white 20%)`;
    ctx.shadowBlur = 14;

    ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, 110, startAngle, endAngle, sweep < 0);

    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Draw a Waveform
 * @param {CanvasRenderingContext2D} ctx 
 * @param {Float32Array} peaks 
 * @param {number} currentPos
 * @param {number} loopDuration
 * @param {number} rate
 * @param {number} windowSec
 */
function drawWaveform (ctx, peaks, currentPos, loopDuration, rate, windowSec) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const centerY = height / 2;
  const centerX = width / 2;

  ctx.clearRect(0, 0, width, height);

  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = THEME_COLORS[colorTheme].muted;
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.stroke();

  if (!peaks || !loopDuration) return;

  ctx.fillStyle = THEME_COLORS[colorTheme].primary;

  for (let index = 0; index < width; index += 3) {
    const offsetRatio = (index - centerX) / width;
    const timestampRaw = currentPos + offsetRatio * windowSec * rate;
    const timestamp = ((timestampRaw % loopDuration) + loopDuration) % loopDuration;
    const bucketLookup = Math.floor((timestamp / loopDuration) * peaks.length) % peaks.length;

    const barHalfHeight = peaks[bucketLookup] * (height * 0.42);

    ctx.fillRect(index, centerY - barHalfHeight, 2, barHalfHeight * 2);
  }

  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = THEME_COLORS[colorTheme].red;
  ctx.moveTo(centerX, 0);
  ctx.lineTo(centerX, height);
  ctx.stroke();
}

// Loop
const loopState = {
  angleA: -Math.PI / 2,
  angleB: -Math.PI / 2,
  lastFrameTime: null,
  displayNudge: 0,
  peaksA: null,
  peaksB: null
};
const animationFrame = { id: null };

export function startLoop (getState) {
  animationFrame.id = window.requestAnimationFrame((time) => stepAnimation(time, getState));
}

export function reset () {
  loopState.angleA = -Math.PI / 2;
  loopState.angleB = -Math.PI / 2;
  loopState.lastFrameTime = null;
  loopState.displayNudge = 0;
  loopState.peaksA = null;
  loopState.peaksB = null;

  drawJogWheel(deckAJogCanvasContext, loopState.angleA);
  drawJogWheel(deckBJogCanvasContext, loopState.angleB);
}

function stepAnimation (
  time,
  getState
) {
  let deltaT = 0;

  if (loopState.lastFrameTime !== null) {
    deltaT = Math.min((time - loopState.lastFrameTime) / 1000, 0.1);
  }

  loopState.lastFrameTime = time;

  const {
    isPlaying,
    deckBRate,
    isNudging,
    nudge,
    deckAPos,
    deckBPos,
    loopDuration
  } = getState();
  const windowSec = 2;
  const speedConstant = 15;

  loopState.displayNudge = loopState.displayNudge + (nudge - loopState.displayNudge) * (1 - Math.exp(-speedConstant * deltaT));

  if (isPlaying) {
    loopState.angleA = (loopState.angleA + (Math.PI * deltaT)) % (Math.PI * 2);
    loopState.angleB = (loopState.angleB + (Math.PI * (deckBRate + (loopState.displayNudge * 8)) * deltaT)) % (Math.PI * 2);
  }

  drawJogWheel(deckAJogCanvasContext, loopState.angleA, false);
  drawJogWheel(deckBJogCanvasContext, loopState.angleB, isNudging, loopState.displayNudge);
  drawWaveform(waveformACanvasContext, loopState.peaksA, deckAPos, loopDuration, 1, windowSec);
  drawWaveform(waveformBCanvasContext, loopState.peaksB, deckBPos, loopDuration, deckBRate - nudge, windowSec);

  animationFrame.id = window.requestAnimationFrame((time) => stepAnimation(time, getState));
}

/**
 * Commpress an audio channels data into 800 peak amplitudes
 * @param {AudioBuffer} buffer
 * 
 * @returns {Float32Array}
 */
export function compressBuffer (buffer) {
  const bucketCount = 800;
  const channelData = buffer.getChannelData(0);
  const samplesPerBucket = Math.floor(channelData.length / bucketCount);
  const floats = new Float32Array(bucketCount);
  
  for (let index = 0; index < bucketCount; index++) {
    const samples = channelData.subarray(index * samplesPerBucket, (index + 1) * samplesPerBucket)
    const peakAmplitude = samples.reduce((accu, value) => Math.max(Math.abs(accu), Math.abs(value)), 0);
    
    floats[index] = peakAmplitude;
  }

  return floats;
}

export function setWaveforms (bufferA, bufferB) {
  loopState.peaksA = compressBuffer(bufferA);
  loopState.peaksB = compressBuffer(bufferB);
}
