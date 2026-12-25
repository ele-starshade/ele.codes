import * as protocol from './protocol.js'

export const FFT_SIZE = 2048;
const VISIBLE_BINS = 140;

let colorTheme = getActiveTheme();
const BAND_COLORS = {
  light: {
    data: '#176396',
    system: '#c86d1f',
    muted: '#7da3c0'
  },
  dark: {
    data: '#89cff0',
    system: '#f5a642',
    muted: '#3a6282'
  }
}

export function createVisualiser({ sampleRate }) {
  const newByteFrequencyData = new Uint8Array(VISIBLE_BINS);

  const inputPitchTimeCanvas = document.getElementById('input-canvas-pitchtime');
  const inputPitchTimeCanvasContext = inputPitchTimeCanvas.getContext("2d");
  const inputSpectrumCanvas = document.getElementById('input-canvas-spectrum');
  const inputSpectrumCanvasContext = inputSpectrumCanvas.getContext("2d");
  const inputBackgroundCanvas = document.getElementById('input-canvas-background');
  const inputBackgroundCanvasContext = inputBackgroundCanvas.getContext("2d");
  const outputCanvas = document.getElementById('output-canvas');
  const outputCanvasContext = outputCanvas.getContext("2d");

  const inputCanvasBackgroundWrapper = document.querySelector('.input-canvas-background');
  const inputCanvasWrapper = document.querySelector('.input-canvas-wrapper');
  const outputCanvasWrapper = document.querySelector('.output-canvas-wrapper');

  const themeObserver = new MutationObserver(themeCallback);
  const canvasResizeObserver = new ResizeObserver(() => {
    fitAllCanvasesToContainer();
    drawBackgroundCanvas();
  });

  let outputByteFrequencyData = [];
  let inputByteFrequencyData = [];
  let inputAnimationFrame = { id: null };
  let outputAnimationFrame = { id: null };

  function themeCallback () {
    colorTheme = getActiveTheme();
    drawBackgroundCanvas();

    if (outputByteFrequencyData.length > 0) {
      drawPitchTime(outputCanvasContext, outputByteFrequencyData);
    }
  }

  themeObserver.observe(
    document.querySelector('meta[name="color-scheme"]'),
    {
      attributes: true,
      attributeFilter: ['content']
    }
  );

  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', themeCallback);

  const carrierBins = protocol.allFrequencies
    .map(val => ({
      binIndex: hzToBin(val, sampleRate),
      frequency: val,
      band: protocol.frequencyMap[val].band
    }));

  fitAllCanvasesToContainer();

  canvasResizeObserver.observe(inputCanvasBackgroundWrapper);
  canvasResizeObserver.observe(inputCanvasWrapper);
  canvasResizeObserver.observe(outputCanvasWrapper);

  drawBackgroundCanvas();

  function drawBackgroundCanvas () {
    inputBackgroundCanvasContext.clearRect(0, 0, inputBackgroundCanvasContext.canvas.width, inputBackgroundCanvasContext.canvas.height);

    const pitchTimeFrequencyLineLocations = carrierBins.map(val => ({
      ...val,
      y: mapFrequencyRange(val.binIndex, 0, VISIBLE_BINS, inputPitchTimeCanvasContext.canvas.height, 0)
    }));

    
    pitchTimeFrequencyLineLocations.forEach(val => {
      const bandColor = BAND_COLORS[colorTheme][val.band];

      inputBackgroundCanvasContext.beginPath();

      // Horizontal Bars
      inputBackgroundCanvasContext.setLineDash([4, 4]);
      inputBackgroundCanvasContext.strokeStyle = bandColor;

      inputBackgroundCanvasContext.moveTo(0, val.y);
      inputBackgroundCanvasContext.lineTo(inputPitchTimeCanvasContext.canvas.width, val.y);

      inputBackgroundCanvasContext.font = '12px monospace';
      inputBackgroundCanvasContext.fillStyle = bandColor;
      inputBackgroundCanvasContext.textAlign = 'left';
      inputBackgroundCanvasContext.textBaseline = 'bottom';
      inputBackgroundCanvasContext.fillText(val.frequency + ' Hz', 5, val.y - 5);

      // Vertical Bars
      inputBackgroundCanvasContext.moveTo(val.binIndex * (inputSpectrumCanvasContext.canvas.width / VISIBLE_BINS), inputPitchTimeCanvasContext.canvas.height);
      inputBackgroundCanvasContext.lineTo(val.binIndex * (inputSpectrumCanvasContext.canvas.width / VISIBLE_BINS), inputBackgroundCanvasContext.canvas.height);

      inputBackgroundCanvasContext.textAlign = 'right';
      inputBackgroundCanvasContext.textBaseline = 'top';
      inputBackgroundCanvasContext.fillText(val.frequency + ' Hz', val.binIndex * (inputSpectrumCanvasContext.canvas.width / VISIBLE_BINS) - 5, inputPitchTimeCanvasContext.canvas.height + 5);
    
      inputBackgroundCanvasContext.stroke();
    });

  }

  function fitAllCanvasesToContainer () {
    fitCanvasToContainer(inputPitchTimeCanvas);
    fitCanvasToContainer(inputSpectrumCanvas);
    fitCanvasToContainer(outputCanvas);
    fitCanvasToContainer(inputBackgroundCanvas);
  }

  function stepAnimation (analyserNode, byteFrequencyData, canvasContext, animationFrame, spectrumCanvasContext) {
    analyserNode.getByteFrequencyData(newByteFrequencyData);
    
    const maxByteLoudness = Math.max(...newByteFrequencyData);
    const maxByteFrequency = newByteFrequencyData.indexOf(maxByteLoudness);
    const byteFrequency = {
      frequency: 0,
      band: null
    }

    if (maxByteLoudness >= 80) {
      byteFrequency.frequency = maxByteFrequency
      byteFrequency.band = getBandForBin(maxByteFrequency, carrierBins)
    }
  
    byteFrequencyData.push(byteFrequency);
  
    if (byteFrequencyData.length > (canvasContext.canvas.width - 20) / 2) byteFrequencyData.shift();
  
    drawPitchTime(canvasContext, byteFrequencyData);
  
    if (spectrumCanvasContext) {
      drawSpectrum(spectrumCanvasContext, newByteFrequencyData, carrierBins);
      drawLiveIndicator(canvasContext, byteFrequencyData);
    }
  
    animationFrame.id = window.requestAnimationFrame((_timestamp) => stepAnimation(analyserNode, byteFrequencyData, canvasContext, animationFrame, spectrumCanvasContext));
  }

  function startInputMonitor (analyserNode) {
    inputByteFrequencyData = [];
    inputAnimationFrame.id = window.requestAnimationFrame(() => stepAnimation(
      analyserNode,
      inputByteFrequencyData,
      inputPitchTimeCanvasContext,
      inputAnimationFrame,
      inputSpectrumCanvasContext
    ));
  }
  
  function startOutputMonitor (analyserNode) {
    outputCanvasContext.reset();
    stopOutputMonitor();
    outputByteFrequencyData = [];

    outputAnimationFrame.id = window.requestAnimationFrame(() => stepAnimation(
      analyserNode,
      outputByteFrequencyData,
      outputCanvasContext,
      outputAnimationFrame
    ));
  }

  function stopOutputMonitor () {
    window.cancelAnimationFrame(outputAnimationFrame.id);
  }

  return {
    startInputMonitor,
    startOutputMonitor,
    stopOutputMonitor
  }
}

function mapFrequencyRange (num, inMin = 0, inMax = VISIBLE_BINS, outMin = 500, outMax = 0) {
  return ((num - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
};

function numberInRange (num, low, high) {
  return num > low && num < high;
}

function hzToBin (hz, sampleRate) {
  return (hz * FFT_SIZE) / sampleRate;
}

function fitCanvasToContainer (canvasElement) {
  canvasElement.style.width = '100%';
  canvasElement.style.height = '100%';
  canvasElement.width = canvasElement.offsetWidth;
  canvasElement.height = canvasElement.offsetHeight;
}

// START Private Animation Helpers
function drawPitchTime (canvasContext, history) {
  canvasContext.lineCap = 'round';
  canvasContext.lineJoin = 'round';

  canvasContext.clearRect(0, 0, canvasContext.canvas.width, canvasContext.canvas.height);

  history.forEach((value, index) => {
    if (index === 0) return;

    canvasContext.strokeStyle = BAND_COLORS[colorTheme].muted;
    canvasContext.lineWidth = 1;

    canvasContext.beginPath();

    const prevValue = history[index - 1];
    // Pitch/Time

    if (value.band !== null && value.band === prevValue.band && value.frequency === prevValue.frequency) {
      canvasContext.strokeStyle = BAND_COLORS[colorTheme][value.band];
      canvasContext.lineWidth = 4;
    }

    canvasContext.moveTo((index - 1) * 2, mapFrequencyRange(prevValue.frequency, 0, VISIBLE_BINS, canvasContext.canvas.height, 0));
    canvasContext.lineTo(index * 2, mapFrequencyRange(value.frequency, 0, VISIBLE_BINS, canvasContext.canvas.height, 0));
    canvasContext.stroke();
  });

}

function drawSpectrum (canvasContext, frequencyBytes, carrierBins) {
  canvasContext.clearRect(0, 0, canvasContext.canvas.width, canvasContext.canvas.height);
  frequencyBytes.forEach((value, index) => {
    const slotWidth = canvasContext.canvas.width / VISIBLE_BINS;
    const bandForBin = getBandForBin(index, carrierBins);

    // Spectrum
    canvasContext.fillStyle = value >= 80
      ? BAND_COLORS[colorTheme][bandForBin ?? 'muted']
      : BAND_COLORS[colorTheme].muted;

    canvasContext.fillRect(index * slotWidth, canvasContext.canvas.height, slotWidth - 2, -mapFrequencyRange(value, 0, 255, 0, canvasContext.canvas.height));
  });
}

function drawLiveIndicator(canvasContext, history) {
  canvasContext.beginPath();
  const lastFreqIndex = history.length - 1;
  const lastFreq = history[lastFreqIndex];
  const bandColor = BAND_COLORS[colorTheme][lastFreq.band ?? 'muted'];

  canvasContext.arc(lastFreqIndex * 2, mapFrequencyRange(lastFreq.frequency, 0, VISIBLE_BINS, canvasContext.canvas.height, 0), 10, 0, 2 * Math.PI);

  canvasContext.lineWidth = 2;
  canvasContext.fillStyle = bandColor;
  canvasContext.strokeStyle = `color-mix(in oklab, ${bandColor}, black 20%)`;

  canvasContext.stroke();
  canvasContext.fill();
}
// END Private Animation Helpers

function getBandForBin(binIndex, carrierBins) {
  return carrierBins.find(carrierBin => {
    return numberInRange(binIndex, carrierBin.binIndex - 1, carrierBin.binIndex + 1);
  })?.band ?? null;
}

// START Theme Stuff
function getActiveTheme() {
  const metaScheme = document.querySelector('meta[name="color-scheme"]');

  if (metaScheme?.content === 'light' || metaScheme?.content === 'dark') {
    return metaScheme.content;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}