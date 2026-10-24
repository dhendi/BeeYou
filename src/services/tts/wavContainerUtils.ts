/**
 * Wraps raw linear PCM (e.g. Gemini 2.5) into a standard 44-byte RIFF WAV container
 * so all modern browsers can decode and play the audio seamlessly.
 */
export function pcmToWav(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1, bitDepth = 16): Buffer {
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * numChannels * (bitDepth / 8), 28); // ByteRate
  header.writeUInt16LE(numChannels * (bitDepth / 8), 32); // BlockAlign
  header.writeUInt16LE(bitDepth, 34); // BitsPerSample
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Strips non-standard trailing subchunks (such as Google Gemini's 6066-byte C2PA chunk)
 * and reconstructs a pristine, strictly compliant RIFF WAV container containing only
 * the 'fmt ' and 'data' chunks. This ensures 100% audio compatibility with Apple CoreAudio
 * on iOS and WebKit/Chromium on Android without decoder rejection or static.
 */
export function cleanRiffWavBuffer(buffer: Buffer): Buffer {
  if (!buffer || buffer.length < 44) return buffer;
  if (buffer.subarray(0, 4).toString('ascii') !== 'RIFF' || buffer.subarray(8, 12).toString('ascii') !== 'WAVE') {
    return buffer;
  }
  let offset = 12;
  let fmtSubchunk: Buffer | null = null;
  let dataSubchunk: Buffer | null = null;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ') {
      fmtSubchunk = buffer.subarray(offset, offset + 8 + chunkSize);
    } else if (chunkId === 'data') {
      dataSubchunk = buffer.subarray(offset, offset + 8 + chunkSize);
    }
    offset += 8 + chunkSize;
    if (chunkSize % 2 !== 0) offset++;
  }
  if (!fmtSubchunk || !dataSubchunk) return buffer;
  const riffSize = 4 + fmtSubchunk.length + dataSubchunk.length;
  const out = Buffer.alloc(8 + riffSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(riffSize, 4);
  out.write('WAVE', 8);
  fmtSubchunk.copy(out, 12);
  dataSubchunk.copy(out, 12 + fmtSubchunk.length);
  return out;
}

/**
 * Checks whether an audio buffer already contains a valid RIFF WAVE container.
 */
export function isValidRiffWav(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 44) return false;
  const isRiff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
  const isWave = buffer.subarray(8, 12).toString('ascii') === 'WAVE';
  const isFmt = buffer.subarray(12, 16).toString('ascii') === 'fmt ';
  return isRiff && isWave && isFmt;
}

/**
 * Inspects audio buffer and MIME metadata. If the buffer is raw PCM (missing RIFF WAVE header),
 * parses sample rate from MIME or metadata and wraps it into a complete, standard 44-byte RIFF WAV container.
 * Also cleans any trailing metadata subchunks (such as C2PA) to guarantee Apple CoreAudio compliance.
 */
export function ensureValidWavContainer(
  buffer: Buffer,
  rawMime?: string,
  metadataSampleRate?: number
): { buffer: Buffer; sampleRate: number; isNativeWav: boolean } {
  // If already a valid RIFF WAV, clean any trailing non-standard chunks (C2PA) and return native sample rate
  if (isValidRiffWav(buffer)) {
    const cleaned = cleanRiffWavBuffer(buffer);
    const sampleRate = cleaned.readUInt32LE(24) || 24000;
    return { buffer: cleaned, sampleRate, isNativeWav: true };
  }

  // Parse sample rate from MIME string (e.g. "audio/L16;rate=24000" or "audio/pcm;rate=16000")
  let sampleRate = metadataSampleRate || 24000;
  if (rawMime) {
    const rateMatch = rawMime.match(/rate[=:]\s*(\d+)/i);
    if (rateMatch) {
      sampleRate = parseInt(rateMatch[1], 10);
    }
  }

  let numChannels = 1;
  if (rawMime) {
    const channelMatch = rawMime.match(/channels[=:]\s*(\d+)/i);
    if (channelMatch) {
      numChannels = parseInt(channelMatch[1], 10);
    }
  }

  const wavBuffer = pcmToWav(buffer, sampleRate, numChannels, 16);
  return { buffer: wavBuffer, sampleRate, isNativeWav: false };
}
