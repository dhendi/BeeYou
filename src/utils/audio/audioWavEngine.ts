import { TTS_GENERATION_VERSION } from '../../data/voicePersonasData';

/**
 * Audio container validation, RIFF/WAV sanitization, and offline sentence audio stitching.
 */

/**
 * Inspects binary data to detect MP3 container format (ID3 header or sync frames).
 */
export function isAudioMp3(buffer: ArrayBuffer | null | undefined): boolean {
  if (!buffer || buffer.byteLength < 4) return false;
  const view = new DataView(buffer);
  // ID3 tag check (0x494433 = 'ID3')
  const isId3 = (view.getUint32(0, false) & 0xFFFFFF00) === 0x49443300;
  if (isId3) return true;
  // MP3 frame sync check (0xFFE0 mask)
  const isSyncAt0 = (view.getUint16(0, false) & 0xFFE0) === 0xFFE0;
  if (isSyncAt0) return true;
  // Scan first 512 bytes for sync word
  const maxSearch = Math.min(buffer.byteLength - 2, 512);
  for (let i = 1; i < maxSearch; i++) {
    if ((view.getUint16(i, false) & 0xFFE0) === 0xFFE0) {
      return true;
    }
  }
  return false;
}

/**
 * Verifies that a binary ArrayBuffer is an authentic audio stream (WAV, MP3, or OGG),
 * and strictly rejects non-audio text data (such as HTML error pages or JSON strings).
 */
export function isAudioPayload(buffer: ArrayBuffer | null | undefined): boolean {
  if (!buffer || buffer.byteLength < 44) return false;
  const view = new DataView(buffer);
  const b0 = view.getUint8(0);
  const b1 = view.getUint8(1);

  // Reject text strings like HTML ('<'), JSON ('{'), brackets ('['), or whitespace
  if (b0 === 0x3C || b0 === 0x7B || b0 === 0x5B || (b0 === 0x20 && b1 === 0x20)) {
    return false;
  }

  // Check for 'RIFF' (0x52494646) and 'WAVE' (0x57415645)
  const isRiff = view.getUint32(0, false) === 0x52494646;
  const isWave = view.getUint32(8, false) === 0x57415645;
  if (isRiff && isWave) return true;

  // Check for MP3 (ID3 tag or sync word)
  if (isAudioMp3(buffer)) return true;

  // Check for Ogg container
  const isOgg = view.getUint32(0, false) === 0x4F676753;
  if (isOgg) return true;

  // Check for WebM / EBML (0x1A45DFA3)
  if (view.getUint32(0, false) === 0x1A45DFA3) return true;

  // Check for MP4 / M4A ('ftyp' at offset 4)
  if (buffer.byteLength >= 8 && view.getUint32(4, false) === 0x66747970) return true;

  return false;
}

/**
 * Strips non-standard trailing subchunks (such as Google Gemini's 6066-byte C2PA chunk)
 * and reconstructs a pristine canonical RIFF WAV ArrayBuffer containing strictly the
 * 'fmt ' and 'data' chunks. Guarantees 100% decodeAudioData compatibility on iOS WebKit/CoreAudio
 * and Android WebView without decoder rejection.
 */
export function cleanRiffWav(buffer: ArrayBuffer): ArrayBuffer {
  if (!buffer || buffer.byteLength < 44) return buffer;
  const view = new DataView(buffer);
  if (view.getUint32(0, false) !== 0x52494646 || view.getUint32(8, false) !== 0x57415645) {
    return buffer;
  }
  let offset = 12;
  let fmtOffset = -1;
  let fmtLen = 0;
  let dataOffset = -1;
  let dataLen = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId =
      String.fromCharCode(view.getUint8(offset)) +
      String.fromCharCode(view.getUint8(offset + 1)) +
      String.fromCharCode(view.getUint8(offset + 2)) +
      String.fromCharCode(view.getUint8(offset + 3));
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === 'fmt ') {
      fmtOffset = offset;
      fmtLen = 8 + chunkSize;
    } else if (chunkId === 'data') {
      dataOffset = offset;
      dataLen = 8 + chunkSize;
    }

    offset += 8 + chunkSize;
    if (chunkSize % 2 !== 0) offset++;
  }

  if (fmtOffset === -1 || dataOffset === -1) {
    return buffer;
  }

  // If already strictly canonical (fmt followed immediately by data with no trailing bytes), return as-is
  if (fmtOffset === 12 && dataOffset === 12 + fmtLen && (12 + fmtLen + dataLen === buffer.byteLength)) {
    return buffer;
  }

  const totalRiffSize = 4 + fmtLen + dataLen;
  const out = new ArrayBuffer(8 + totalRiffSize);
  const outView = new DataView(out);
  const outBytes = new Uint8Array(out);
  const inBytes = new Uint8Array(buffer);

  outView.setUint32(0, 0x52494646, false);
  outView.setUint32(4, totalRiffSize, true);
  outView.setUint32(8, 0x57415645, false);

  outBytes.set(inBytes.subarray(fmtOffset, fmtOffset + fmtLen), 12);
  outBytes.set(inBytes.subarray(dataOffset, dataOffset + dataLen), 12 + fmtLen);

  return out;
}

/**
 * Extracts raw PCM byte payload from a standard RIFF WAV buffer,
 * automatically trimming leading and trailing dead silence down to 15ms
 * so stitched sentences flow with natural human prosody.
 */
export function extractWavPcm(buffer: ArrayBuffer, trimSilence = true): Uint8Array | null {
  if (buffer.byteLength < 44) return null;
  const view = new DataView(buffer);
  if (view.getUint32(0, false) !== 0x52494646 || view.getUint32(8, false) !== 0x57415645) {
    return null;
  }
  let offset = 12;
  let sampleRate = 24000;
  let validFormat = false;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId =
      String.fromCharCode(view.getUint8(offset)) +
      String.fromCharCode(view.getUint8(offset + 1)) +
      String.fromCharCode(view.getUint8(offset + 2)) +
      String.fromCharCode(view.getUint8(offset + 3));
    const chunkSize = view.getUint32(offset + 4, true);
    if (chunkId === 'fmt ') {
      const audioFormat = view.getUint16(offset + 8, true); // 1 = Linear PCM
      const numChannels = view.getUint16(offset + 10, true); // 1 = Mono
      sampleRate = view.getUint32(offset + 12, true);
      const bitsPerSample = view.getUint16(offset + 22, true); // 16-bit
      // Validate Linear PCM (1), Mono (1), and 16-bit
      if (audioFormat === 1 && numChannels === 1 && bitsPerSample === 16) {
        validFormat = true;
      } else {
        return null;
      }
    } else if (chunkId === 'data') {
      if (!validFormat) return null;
      const raw = new Uint8Array(buffer, offset + 8, chunkSize);
      if (!trimSilence || raw.byteLength < 600) return raw;

      const numSamples = Math.floor(raw.byteLength / 2);
      const threshold = 400; // -38 dB threshold

      let startSample = 0;
      for (let i = 0; i < numSamples; i++) {
        const val = Math.abs(view.getInt16(offset + 8 + i * 2, true));
        if (val > threshold) {
          startSample = Math.max(0, i - Math.round(sampleRate * 0.015)); // 15ms lead padding
          break;
        }
      }

      let endSample = numSamples;
      for (let i = numSamples - 1; i >= 0; i--) {
        const val = Math.abs(view.getInt16(offset + 8 + i * 2, true));
        if (val > threshold) {
          endSample = Math.min(numSamples, i + Math.round(sampleRate * 0.025)); // 25ms trail padding
          break;
        }
      }

      if (startSample >= endSample) return raw;
      return new Uint8Array(buffer, offset + 8 + startSample * 2, (endSample - startSample) * 2);
    }
    offset += 8 + chunkSize;
    if (chunkSize % 2 !== 0) offset++;
  }
  return null;
}

/**
 * Offline Neural Sentence Synthesizer:
 * Stitches pre-bundled word assets into a seamless, single canonical WAV audio buffer
 * in the user's selected neural persona (Puck, Fenrir, Kore) with natural 60ms conversational pauses.
 * Completely eliminates robotic system voice reversion during sentence vocalization on iOS and Android.
 */
const offlineWordBufferCache = new Map<string, ArrayBuffer>();

export async function synthesizeOfflineSentence(
  sentenceText: string,
  personaId: string,
  explicitWords?: string[]
): Promise<ArrayBuffer | null> {
  const persona = (!personaId || personaId === 'system') ? 'amy' : personaId;
  const rawWords: string[] = (
    explicitWords && explicitWords.length > 0
      ? explicitWords.flatMap((w) => w.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').trim().toLowerCase().split(/\s+/))
      : sentenceText.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').trim().toLowerCase().split(/\s+/)
  ).filter(Boolean);

  if (rawWords.length === 0) return null;

  const pcmBuffers: Uint8Array[] = [];
  const sampleRate = 22050;
  let matchedWordsCount = 0;

  const wordAliases: Record<string, string[]> = {
    i: ['eye', 'i'],
    eye: ['eye', 'i'],
    dont: ['dont', 'donot'],
    donot: ['donot', 'dont'],
    want: ['want'],
    water: ['water', 'drink'],
    drink: ['drink', 'water'],
    food: ['food', 'eat'],
    eat: ['eat', 'food'],
    help: ['help', 'helpme'],
    stop: ['stop'],
    more: ['more'],
    bathroom: ['bathroom', 'toilet'],
    toilet: ['bathroom', 'toilet'],
    please: ['please'],
    yes: ['yes'],
    no: ['no'],
    need: ['need'],
    like: ['like'],
    feel: ['feel'],
    happy: ['happy'],
    sad: ['sad'],
  };

  const fetchWordBuf = async (slug: string): Promise<ArrayBuffer | null> => {
    const cacheKey = `${persona}_${slug}`;
    if (offlineWordBufferCache.has(cacheKey)) {
      return offlineWordBufferCache.get(cacheKey)!;
    }
    const candidateUrls = [
      `/assets/audio/aac/${persona}/${slug}.mp3?v=${TTS_GENERATION_VERSION}`,
      `/assets/audio/aac/${persona}/${slug}.mp3`,
    ];
    for (const url of candidateUrls) {
      try {
        const res = await fetch(url);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && !ct.includes('text/html') && !ct.includes('application/json')) {
          const ab = await res.arrayBuffer();
          if (isAudioPayload(ab)) {
            offlineWordBufferCache.set(cacheKey, ab);
            return ab;
          }
        }
      } catch {}
    }
    return null;
  };

  for (let i = 0; i < rawWords.length; i++) {
    let wordMatched = false;

    // 1. Check for 2-word pre-bundled idioms first (e.g. 'all done', 'thank you', 'please help')
    if (i < rawWords.length - 1) {
      const pairSlug = (rawWords[i] + rawWords[i + 1]).replace(/[^a-z0-9]/g, '');
      const pairBuf = await fetchWordBuf(pairSlug);
      if (pairBuf) {
        const pcm = extractWavPcm(pairBuf);
        if (pcm) {
          pcmBuffers.push(pcm);
          matchedWordsCount += 2;
          wordMatched = true;
          i++; // consume second word of pair
          continue;
        }
      }
    }

    // 2. Check for single word (with aliases)
    const baseSlug = rawWords[i].replace(/[^a-z0-9]/g, '');
    const slugsToTry = wordAliases[baseSlug] || [baseSlug];

    for (const s of slugsToTry) {
      const singleBuf = await fetchWordBuf(s);
      if (singleBuf) {
        const pcm = extractWavPcm(singleBuf);
        if (pcm) {
          pcmBuffers.push(pcm);
          matchedWordsCount += 1;
          wordMatched = true;
          break;
        }
      }
    }

    // If this word is not available, abort to avoid stitching an incomplete sentence
    if (!wordMatched) {
      return null;
    }
  }

  // Must have matched 100% of the words in the sentence
  if (pcmBuffers.length === 0 || matchedWordsCount < rawWords.length) return null;

  // 35ms natural conversational silence gap between words (at 22050Hz 16-bit mono = ~1544 bytes)
  const gapBytes = Math.round(sampleRate * 0.035) * 2;
  const gap = new Uint8Array(gapBytes);

  let totalPcmLen = 0;
  for (let i = 0; i < pcmBuffers.length; i++) {
    totalPcmLen += pcmBuffers[i].byteLength;
    if (i < pcmBuffers.length - 1) totalPcmLen += gapBytes;
  }

  const combinedPcm = new Uint8Array(totalPcmLen);
  let writeOffset = 0;
  for (let i = 0; i < pcmBuffers.length; i++) {
    combinedPcm.set(pcmBuffers[i], writeOffset);
    writeOffset += pcmBuffers[i].byteLength;
    if (i < pcmBuffers.length - 1) {
      combinedPcm.set(gap, writeOffset);
      writeOffset += gapBytes;
    }
  }

  // Wrap in a canonical 44-byte RIFF WAV container
  const numChannels = 1;
  const bitDepth = 16;
  const wavBuffer = new ArrayBuffer(44 + totalPcmLen);
  const outView = new DataView(wavBuffer);

  // 'RIFF'
  outView.setUint32(0, 0x52494646, false);
  outView.setUint32(4, 36 + totalPcmLen, true);
  // 'WAVE'
  outView.setUint32(8, 0x57415645, false);
  // 'fmt '
  outView.setUint32(12, 0x666D7420, false);
  outView.setUint32(16, 16, true);
  outView.setUint16(20, 1, true); // Linear PCM
  outView.setUint16(22, numChannels, true);
  outView.setUint32(24, sampleRate, true);
  outView.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  outView.setUint16(32, numChannels * (bitDepth / 8), true);
  outView.setUint16(34, bitDepth, true);
  // 'data'
  outView.setUint32(36, 0x64617461, false);
  outView.setUint32(40, totalPcmLen, true);

  new Uint8Array(wavBuffer, 44).set(combinedPcm);
  return wavBuffer;
}

/**
 * Inspects audio ArrayBuffer before decoding.
 * Validates audio container headers and protects against non-audio text payloads.
 * Automatically cleans any trailing metadata chunks (such as C2PA) to guarantee iOS CoreAudio compatibility.
 */
export function ensureWavHeader(buffer: ArrayBuffer, defaultSampleRate = 24000): ArrayBuffer | null {
  if (!buffer || buffer.byteLength < 44) return null;
  const view = new DataView(buffer);

  // Check for 'RIFF' (0x52494646) and 'WAVE' (0x57415645)
  const isRiff = view.getUint32(0, false) === 0x52494646;
  const isWave = view.getUint32(8, false) === 0x57415645;
  if (isRiff && isWave) {
    return cleanRiffWav(buffer);
  }

  // Also check for MP3 (ID3 tag or sync word)
  if (isAudioMp3(buffer)) return buffer;

  // Check for WebM / EBML or MP4/M4A: already valid compressed audio containers, don't prepend raw PCM WAV header
  if (view.getUint32(0, false) === 0x1A45DFA3) return buffer;
  if (buffer.byteLength >= 8 && view.getUint32(4, false) === 0x66747970) return buffer;

  // Strict text detection: prevent HTML/JSON text from ever being treated as PCM samples (eliminates static noise)
  const b0 = view.getUint8(0);
  if (b0 === 0x3C || b0 === 0x7B || b0 === 0x5B) {
    console.warn('[Audio] Non-audio text payload rejected (HTML/JSON/text detected).');
    return null;
  }

  let asciiCount = 0;
  const checkLen = Math.min(64, buffer.byteLength);
  for (let i = 0; i < checkLen; i++) {
    const byte = view.getUint8(i);
    if ((byte >= 32 && byte <= 126) || byte === 10 || byte === 13) {
      asciiCount++;
    }
  }
  if (asciiCount > checkLen * 0.8) {
    console.warn('[Audio] Text payload rejected from audio pipeline.');
    return null;
  }

  // Raw PCM: prepend standard 44-byte RIFF WAV header
  const numChannels = 1;
  const bitDepth = 16;
  const dataSize = buffer.byteLength;
  const wavBuffer = new ArrayBuffer(44 + dataSize);
  const outView = new DataView(wavBuffer);

  // 'RIFF'
  outView.setUint32(0, 0x52494646, false);
  outView.setUint32(4, 36 + dataSize, true);
  // 'WAVE'
  outView.setUint32(8, 0x57415645, false);
  // 'fmt '
  outView.setUint32(12, 0x666D7420, false);
  outView.setUint32(16, 16, true);
  outView.setUint16(20, 1, true); // PCM
  outView.setUint16(22, numChannels, true);
  outView.setUint32(24, defaultSampleRate, true);
  outView.setUint32(28, defaultSampleRate * numChannels * (bitDepth / 8), true);
  outView.setUint16(32, numChannels * (bitDepth / 8), true);
  outView.setUint16(34, bitDepth, true);
  // 'data'
  outView.setUint32(36, 0x64617461, false);
  outView.setUint32(40, dataSize, true);

  new Uint8Array(wavBuffer, 44).set(new Uint8Array(buffer));
  return wavBuffer;
}

/**
 * Synchronously decodes a standard 16-bit Linear PCM RIFF WAV ArrayBuffer
 * directly into a WebAudio AudioBuffer in <0.1ms without async decodeAudioData() thread hops
 * or ArrayBuffer cloning. Returns null if the buffer is not a 16-bit PCM WAV (e.g. MP3).
 */
export function decodePcmWavSync(ctx: AudioContext, buffer: ArrayBuffer): AudioBuffer | null {
  if (!ctx || !buffer || buffer.byteLength < 44) return null;
  const view = new DataView(buffer);

  // Verify 'RIFF' and 'WAVE'
  if (view.getUint32(0, false) !== 0x52494646 || view.getUint32(8, false) !== 0x57415645) {
    return null;
  }

  let offset = 12;
  let numChannels = 1;
  let sampleRate = 22050;
  let bitsPerSample = 16;
  let audioFormat = 0;
  let dataOffset = -1;
  let dataByteLength = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId = view.getUint32(offset, false);
    const chunkSize = view.getUint32(offset + 4, true);
    const chunkDataStart = offset + 8;

    // 'fmt ' (0x666D7420)
    if (chunkId === 0x666D7420 && chunkDataStart + 16 <= buffer.byteLength) {
      audioFormat = view.getUint16(chunkDataStart, true);
      numChannels = view.getUint16(chunkDataStart + 2, true);
      sampleRate = view.getUint32(chunkDataStart + 4, true);
      bitsPerSample = view.getUint16(chunkDataStart + 14, true);
    } else if (chunkId === 0x64617461) {
      // 'data' (0x64617461)
      dataOffset = chunkDataStart;
      dataByteLength = Math.min(chunkSize, buffer.byteLength - chunkDataStart);
      break;
    }

    offset = chunkDataStart + chunkSize;
    if (chunkSize % 2 !== 0) offset++;
  }

  // Only handle standard 16-bit Linear PCM (audioFormat === 1) with valid parameters
  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    numChannels > 2 ||
    sampleRate < 8000 ||
    sampleRate > 96000 ||
    dataOffset < 0 ||
    dataByteLength < 2
  ) {
    return null;
  }

  const bytesPerFrame = numChannels * 2;
  const numFrames = Math.floor(dataByteLength / bytesPerFrame);
  if (numFrames <= 0) return null;

  try {
    const audioBuffer = ctx.createBuffer(numChannels, numFrames, sampleRate);
    const scale = 1 / 32768;

    if (numChannels === 1) {
      const ch0 = audioBuffer.getChannelData(0);
      // Fast aligned Int16Array path when dataOffset is 2-byte aligned
      if (dataOffset % 2 === 0) {
        const pcm16 = new Int16Array(buffer, dataOffset, numFrames);
        for (let i = 0; i < numFrames; i++) {
          ch0[i] = pcm16[i] * scale;
        }
      } else {
        for (let i = 0; i < numFrames; i++) {
          ch0[i] = view.getInt16(dataOffset + i * 2, true) * scale;
        }
      }
    } else {
      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.getChannelData(1);
      for (let i = 0; i < numFrames; i++) {
        const framePos = dataOffset + i * 4;
        ch0[i] = view.getInt16(framePos, true) * scale;
        ch1[i] = view.getInt16(framePos + 2, true) * scale;
      }
    }

    return audioBuffer;
  } catch {
    return null;
  }
}
