import * as protocol from './protocol.js';

export async function createAudio({ fftSize, onMessage, onStatus }) {
  let debugMode = false;
  const audioContext = new AudioContext();

  const outputAnalyserNode = audioContext.createAnalyser();
  const outputGainNode = audioContext.createGain();
  const inputAnalyserNode = audioContext.createAnalyser();

  let userMedia = null;
  try {
    userMedia = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    })
  } catch {}

  const inputMediaStreamSource = userMedia ? audioContext.createMediaStreamSource(userMedia) : null;
  const inputHighpassFilter = audioContext.createBiquadFilter();
  const inputLowpassFilter = audioContext.createBiquadFilter();

  if (!inputMediaStreamSource) {
    toggleDebugMode();
  }

  await audioContext.audioWorklet.addModule('./js/goertzelToneDetectionProcessor.js');

  const goertzelWorkletNode = new AudioWorkletNode(audioContext, 'goertzel-tone-detection-processor', { processorOptions: {
    BAUD_RATE: protocol.BAUD_RATE,
    allFrequencies: protocol.allFrequencies,
    triggerFreq: protocol.triggerFreq
  }});

  let statusMap = [];
  let receivedBitCount = 0;

  goertzelWorkletNode.port.onmessage = function (message) {
    statusMap.push(protocol.frequencyMap[message.data.status]);

    if (message.data.status !== 'SILENCE') {
      receivedBitCount += 1;
      onStatus({
        state: 'RECEIVING',
        bitCount: receivedBitCount
      });
    }

    if (statusMap.slice(statusMap.length - 10).every(value => value === null) && statusMap.length >= 10) {
      const processedMessage = protocol.processFinishedStream([...statusMap]);

      if (processedMessage) {
        onStatus({
          state: processedMessage.isCrcValidated ? 'DECODED' : 'ERROR',
          bitCount: receivedBitCount
        });
        onMessage(processedMessage);
      }

      goertzelWorkletNode.port.postMessage('RESET');
      statusMap = [];
      onStatus({
        state: 'LISTENING',
        bitCount: 0
      });
      receivedBitCount = 0;
    }
  };

  inputHighpassFilter.type = 'highpass';
  inputHighpassFilter.frequency.value = 900;

  inputLowpassFilter.type = 'lowpass';
  inputLowpassFilter.frequency.value = 4000;

  inputAnalyserNode.minDecibels = -100;
  inputAnalyserNode.fftSize = fftSize;
  inputAnalyserNode.smoothingTimeConstant = 0;

  outputAnalyserNode.minDecibels = -50;
  outputAnalyserNode.fftSize = fftSize;
  outputAnalyserNode.smoothingTimeConstant = 0;
  outputGainNode.gain.value = 0.1;

  inputMediaStreamSource?.connect(inputHighpassFilter);

  inputHighpassFilter.connect(inputLowpassFilter);

  inputLowpassFilter.connect(goertzelWorkletNode);
  inputLowpassFilter.connect(inputAnalyserNode);

  outputGainNode
    .connect(outputAnalyserNode)
    .connect(audioContext.destination);

  function transmit (text, onEnded) {
    resume();

    onStatus({
      state: 'TRANSMITTING',
      bitCount: 0
    });

    const oscillatorNode = audioContext.createOscillator();

    oscillatorNode.type = "sine";

    const startTime = audioContext.currentTime + 0.1;
    let cursor = startTime;

    protocol
      .encodeMessageToFrequencies(text)
      .forEach(freq => {
        oscillatorNode.frequency.setValueAtTime(freq, cursor);
        cursor += protocol.toneInterval;
      });
    
    oscillatorNode.connect(outputGainNode);
    oscillatorNode.start(startTime);
    oscillatorNode.stop(cursor);
  
    oscillatorNode.onended = () => {
      onStatus({
        state: 'LISTENING',
        bitCount: 0
      });
      onEnded();
    };
  }

  // Debug Mode
  function toggleDebugMode () {
    debugMode = !debugMode;

    outputAnalyserNode.disconnect();

    if (debugMode) {
      inputMediaStreamSource?.disconnect();
      outputAnalyserNode.connect(inputHighpassFilter);
    } else {
      inputMediaStreamSource?.connect(inputHighpassFilter);
      outputAnalyserNode.connect(audioContext.destination);
    }

    return debugMode;
  }

  function resume () {
    audioContext.resume();
  }

  return {
    audioContext,
    inputAnalyserNode,
    outputAnalyserNode,
    transmit,
    toggleDebugMode,
    resume,
    hasMic: !!inputMediaStreamSource
  }
}