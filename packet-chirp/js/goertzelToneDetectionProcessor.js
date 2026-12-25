class GoertzelToneDetectionProcessor extends AudioWorkletProcessor {
  constructor ({ processorOptions: { BAUD_RATE, allFrequencies, triggerFreq }}) {
    super();

    this.frequencies = allFrequencies.map(val => ({
      frequency: val,
      coefficient: 2 * Math.cos((2 * Math.PI * val) / sampleRate),
      power: null,
    }));
    this.triggerFreq = triggerFreq;
    this.inputBuffer = [];
    this.localInputBuffer = [];
    this.numberOfHuntingSamples = 256;
    this.samplesPerBit = sampleRate / BAUD_RATE;
    this.mode = 'HUNTING'; // Or 'LOCKED'

    this.port.onmessage = message => {
      if (message.data === 'RESET') {
        this.mode = 'HUNTING';
        this.inputBuffer = [];
        this.frequencies.forEach(val => {
          val.power = null;
        });
      }
    };

  }

  process(inputs, outputs, parameters) {
    if (!inputs[0]?.[0]) {
      return true;
    }

    const input = inputs[0][0]; // left most channel value

    this.inputBuffer.push(...input);

    if (this.mode === 'HUNTING') {
      if (this.inputBuffer.length >= this.numberOfHuntingSamples) {
        // Search for the Open Tone
        this.localInputBuffer = this.inputBuffer;

        this.calculateGoertzel();

        const winningFrequency = this.calculateWinningFrequency()?.frequency;
        // If the freqnecy is found and is the only high spike, trigger locked mode.
        if (winningFrequency === this.triggerFreq) {
          this.mode = 'LOCKED';
        } else {
          this.inputBuffer = [];
        }
      }
    } else if (this.mode === 'LOCKED') {
      if (this.inputBuffer.length >= this.samplesPerBit) {
        const trimCount = Math.round(this.samplesPerBit * 0.15);

        this.localInputBuffer = this.inputBuffer.slice(
          trimCount,
          this.samplesPerBit - Math.round(this.samplesPerBit * 0.25)
        );

        this.calculateGoertzel();
        
        const winningFrequency = this.calculateWinningFrequency(0.15, 0);

        this.port.postMessage({ status: winningFrequency?.frequency ?? 'SILENCE', frequencies: this.frequencies, purity: winningFrequency?.purity });

        this.inputBuffer = this.inputBuffer.slice(this.samplesPerBit);
      }
    }

    return true;
  };

  calculateGoertzel () {
    this.frequencies.forEach(frequency => {
      let s1 = 0;
      let s2 = 0;

      this.localInputBuffer.forEach(value => {
        const s0 = value + frequency.coefficient * s1 - s2;

        s2 = s1;
        s1 = s0;
      })

      frequency.power = (s1 * s1) + (s2 * s2) - frequency.coefficient * s1 * s2;
    });
  };

  calculateWinningFrequency (minPurity = 0.45, minRatio = 2) {
    const minFloor = 1e-5;

    const chunkLength = this.localInputBuffer.length;
    const totalChunkEnergy = this.localInputBuffer.reduce((acc, val) => acc + (val * val), 0);

    if (totalChunkEnergy === 0) return;

    const sortedFrequencies = this.frequencies.toSorted((a, b) => b.power - a.power);

    const winningFrequency = sortedFrequencies[0];
    const runnerUpFrequency = sortedFrequencies[1];

    const purity = 2 * winningFrequency.power / (chunkLength * totalChunkEnergy);

    if (totalChunkEnergy / chunkLength >= minFloor && purity >= minPurity) {
      const isDominant = winningFrequency.power >= runnerUpFrequency.power * minRatio;

      if (isDominant) {
        return { ...winningFrequency, purity };
      }
    }

    return;
  }
}

registerProcessor('goertzel-tone-detection-processor', GoertzelToneDetectionProcessor)