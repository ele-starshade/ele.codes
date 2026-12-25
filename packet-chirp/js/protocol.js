const openTone = ['1','0','1','0','1','0','1','0','0','0','0','0','0','0','0','0']; // 10101010 00000000
const endTone = ['1','0','1','0','1','0','1','0','1','1','1','1','1','1','1','1']; // 10101010 11111111
const systemFreq = {
  0: 1600,
  1: 2700
};
const dataFreq = {
  0: 1200,
  1: 2200
};
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const BAUD_RATE = 20;
export const toneInterval = 1 / BAUD_RATE;
export const allFrequencies = [
  ...Object.values(systemFreq),
  ...Object.values(dataFreq)
];
export const frequencyMap = {
  [systemFreq[0]]: { band: 'system', bit: 0 },
  [systemFreq[1]]: { band: 'system', bit: 1 },
  [dataFreq[0]]: { band: 'data', bit: 0 },
  [dataFreq[1]]: { band: 'data', bit: 1 },
  'SILENCE': null
}
export const triggerFreq = systemFreq[1];

export function processFinishedStream (stream) {
  const sanitisedStream = stream.map(val => val === null ? '_' : val);
  const indexOfOpenTone = sanitisedStream.map(val => val?.bit).join('').indexOf(openTone.join(''));

  if (indexOfOpenTone === -1) return;

  const streamInitial16Bits = sanitisedStream.slice(indexOfOpenTone, indexOfOpenTone + 16);

  const isStreamInitial16BitsOpenTone = streamInitial16Bits.every(val => val?.band === 'system');

  if (isStreamInitial16BitsOpenTone) {
    // const indexOfEndingTone = sanitisedStream.map(val => val.bit).join('').indexOf(endTone.join(''));
    const crcBits = sanitisedStream.slice(indexOfOpenTone + 16, indexOfOpenTone + 16 + 8).map(val => val.bit);
    const headerBits = sanitisedStream.slice(indexOfOpenTone + 16 + 8, indexOfOpenTone + 16 + 8 + 8).map(val => val.bit);

    const crcDecoded = bitArrayToUint8Array(crcBits)[0];
    const headerDecoded = bitArrayToUint8Array(headerBits)[0];

    const dataBits = sanitisedStream.slice(indexOfOpenTone + 16 + 8 + 8, indexOfOpenTone + 16 + 8 + 8 + (headerDecoded * 8)).map(val => val.bit);
    const dataArray = bitArrayToUint8Array(dataBits)
    const dataDecoded = textDecoder.decode(dataArray);

    const isCrcValidated = crcDecoded === calculateCrc(dataArray);

    console.log('We in business sausage!', crcBits, headerBits, dataBits, crcDecoded, headerDecoded, dataDecoded, calculateCrc(textEncoder.encode(dataDecoded)), isCrcValidated);
    
    return {
      crc: crcDecoded,
      header: headerDecoded,
      data: dataDecoded,
      isCrcValidated
    }
  } else {
    // Do nothing, stream didn't start with an open tone :(
    return;
  }
}

export function encodeMessageToFrequencies (text) {
  const encodedText = textEncoder.encode(text);
  const textDataTone = convertTextToBinary(encodedText).split('');
  const headerTone = convertNumberToBinary(textDataTone.length / 8).split('')
  const crcTone = convertNumberToBinary(calculateCrc(encodedText)).split('');
  
  const prefix = [...openTone, ...crcTone, ...headerTone]
    .map(val => systemFreq[val]);
  const payload = textDataTone
    .map(val => dataFreq[val]);
  const suffix = endTone
    .map(val => systemFreq[val]);

  return [
    ...prefix,
    ...payload,
    ...suffix
  ]
}

function convertTextToBinary(encodedText) {
  return Array.from(encodedText)
    .map(convertNumberToBinary)
    .join('');
}

function convertNumberToBinary(number) {
  if (number > 255) {
    throw new TypeError('Can not have more than 255 characters in your message.');
  }

  return number.toString(2).padStart(8, '0');
}

function calculateCrc (encodedText) {
  let crc = 0x00;

  encodedText.forEach((value) => {
    crc ^= value;

    for (let n = 0; n < 8; n++) {
      const topIsOn = crc & 0x80;

      crc <<= 1;
      crc &= 0xFF;

      if (topIsOn) {
        crc ^= 0x07;
      }
    }
  })

  return crc;
}

function bitArrayToUint8Array (bitArray) {
  const bits = bitArray.join('');
  const byteCount = bits.length / 8;
  const bytes = new Uint8Array(byteCount);

  for (let i = 0; i < byteCount; i++) {
    const chunk = bits.slice(i * 8, i * 8 + 8).padEnd(8, '0');
    bytes[i] = parseInt(chunk, 2);
  }

  return bytes;
}