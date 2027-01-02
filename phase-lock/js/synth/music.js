export const camelotKeyTable = {
  // Minor Keys (A) - Centered around Octave 2/3 (G2 = 43 to F#3 = 54)
  "1A":  { key: "G# minor",  pitchClass: 8,  midiRoot: 44 }, // G#2 / Ab2
  "2A":  { key: "D# minor",  pitchClass: 3,  midiRoot: 51 }, // D#3 / Eb3
  "3A":  { key: "A# minor",  pitchClass: 10, midiRoot: 46 }, // A#2 / Bb2
  "4A":  { key: "F minor",   pitchClass: 5,  midiRoot: 53 }, // F3
  "5A":  { key: "C minor",   pitchClass: 0,  midiRoot: 48 }, // C3
  "6A":  { key: "G minor",   pitchClass: 7,  midiRoot: 43 }, // G2
  "7A":  { key: "D minor",   pitchClass: 2,  midiRoot: 50 }, // D3
  "8A":  { key: "A minor",   pitchClass: 9,  midiRoot: 45 }, // A2
  "9A":  { key: "E minor",   pitchClass: 4,  midiRoot: 52 }, // E3
  "10A": { key: "B minor",   pitchClass: 11, midiRoot: 47 }, // B2
  "11A": { key: "F# minor",  pitchClass: 6,  midiRoot: 54 }, // F#3 / Gb3
  "12A": { key: "C# minor",  pitchClass: 1,  midiRoot: 49 }, // C#3 / Db3

  // Major Keys (B)
  "1B":  { key: "B major",   pitchClass: 11, midiRoot: 47 }, // B2
  "2B":  { key: "F# major",  pitchClass: 6,  midiRoot: 54 }, // F#3 / Gb3
  "3B":  { key: "Db major",  pitchClass: 1,  midiRoot: 49 }, // C#3 / Db3
  "4B":  { key: "Ab major",  pitchClass: 8,  midiRoot: 44 }, // G#2 / Ab2
  "5B":  { key: "Eb major",  pitchClass: 3,  midiRoot: 51 }, // D#3 / Eb3
  "6B":  { key: "Bb major",  pitchClass: 10, midiRoot: 46 }, // A#2 / Bb2
  "7B":  { key: "F major",   pitchClass: 5,  midiRoot: 53 }, // F3
  "8B":  { key: "C major",   pitchClass: 0,  midiRoot: 48 }, // C3
  "9B":  { key: "G major",   pitchClass: 7,  midiRoot: 43 }, // G2
  "10B": { key: "D major",   pitchClass: 2,  midiRoot: 50 }, // D3
  "11B": { key: "A major",   pitchClass: 9,  midiRoot: 45 }, // A2
  "12B": { key: "E major",   pitchClass: 4,  midiRoot: 52 }  // E3
};

/**
 * Converts a midi root to raw Hz
 * @param {number} midi 
 * @returns {number}
 */
export function midiToHz (midi) {
  return 440 * (2 ** ((midi - 69) / 12));
}

/**
 * Converts a 16th-note step index into seconds based on BPM
 * @param {number} step 16th-note step index
 * @param {number} bpm song BPM
 * @param {number} swing adds variance to odd-numbered 16th steps
 */
export function stepToTime (step, bpm, swing) {
  const stepSec = 15 / bpm;
  let swingOffset = 0;

  if (step % 2 === 1) {
    swingOffset = swing * stepSec;
  }
  
  return step * stepSec + swingOffset;
}
