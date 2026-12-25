import { createAudio } from './audio.js';
import { BAUD_RATE } from './protocol.js';
import { FFT_SIZE, createVisualiser } from './visualiser.js';

const pluralRules = new Intl.PluralRules('en-GB');

const textPlayForm = document.querySelector('#text-play-form');
const listenButton = document.getElementById('listen-button');
const debugModeButton = document.getElementById('debug-mode-button');
const debugModeSpanEl = document.getElementById('debug-mode-span');
const messageTemplate = document.getElementById('message-log-template');
const messageList = document.getElementById('message-log-list');

const inputMonitorLabel = document.querySelector('.input-monitor--label');
const inputStatus = inputMonitorLabel.querySelector('#input-status');
const inputBits = inputMonitorLabel.querySelector('#input-bits');
const inputBaud = inputMonitorLabel.querySelector('#input-baud');
const inputHz = inputMonitorLabel.querySelector('#input-hz');

const byteSuffixes = {
  one: 'byte',
  other: 'bytes'
}

const bitSuffixes = {
  one: 'bit',
  other: 'bits'
}

const audio = await createAudio({
  fftSize: FFT_SIZE,
  onMessage: messageHandler,
  onStatus: statusHandler
});

const visualiser = createVisualiser({
  sampleRate: audio.audioContext.sampleRate
});

if (!audio.hasMic) {
  debugModeSpanEl.textContent = '[On]';
}

visualiser.startInputMonitor(audio.inputAnalyserNode);

inputBaud.textContent = `${BAUD_RATE} baud`;
inputHz.textContent = `${Number(audio.audioContext.sampleRate / 1000).toFixed(2)} kHz`;

listenButton.addEventListener('click', () => {
  audio.resume();
});

textPlayForm.addEventListener('submit', (event) => {
  const textToTransmit = textPlayForm.querySelector('input').value;
  event.preventDefault();

  if (textToTransmit.length <= 0) return;
  if (textToTransmit.length > 255) return alert('No big string pls, make head hurt.');

  visualiser.startOutputMonitor(audio.outputAnalyserNode);

  audio.transmit(
    textToTransmit,
    visualiser.stopOutputMonitor
  );
})

debugModeButton.addEventListener('click', event => {
  event.preventDefault();
  const debugMode = audio.toggleDebugMode();

  if (debugMode) {
    debugModeSpanEl.textContent = '[On]';
  } else {
    debugModeSpanEl.textContent = '[Off]'
  }
});

function messageHandler (message) {
  const messageNode = messageTemplate.content.cloneNode(true);

  const messageWrapper = messageNode.querySelector('.message-wrapper');
  const timestamp = messageNode.querySelector('.message-log--timestamp');
  const crc = messageNode.querySelector('.message-log--crc');
  const content = messageNode.querySelector('.message-content');
  const byteLength = messageNode.querySelector('.message-log--byte-length');

  messageWrapper.setAttribute('data-ok', message.isCrcValidated.toString());
  timestamp.textContent = new Date().toLocaleTimeString();
  crc.textContent = message.isCrcValidated ? 'CRC OK' : 'CRC ERR';
  content.textContent = message.data;
  byteLength.textContent = formatIntl(message.header, byteSuffixes);

  messageList.prepend(messageNode);
}

function statusHandler ({ state, bitCount }) {
  inputMonitorLabel.setAttribute('data-state', state);
  inputStatus.textContent = state;
  inputBits.textContent = formatIntl(bitCount, bitSuffixes);
}

function formatIntl (count, suffixes) {
  const rule = pluralRules.select(count);

  return `${count} ${suffixes[rule]}`;
}
