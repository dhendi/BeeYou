import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RotateCcw, Trash2, X, Check, AlertCircle, Volume2 } from 'lucide-react';
import { RoutineStickerIcon } from '../icons/JournalStickers';
import { t } from '../../services/translator';
import { playChime, playAudioUrl } from '../../utils/audio';

interface AACQuickRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  tileId: string;
  tileLabel: string;
  tileEmoji?: string;
  initialAudioDataUrl?: string;
  initialRecordedBy?: string;
  onSaveVoice: (audioDataUrl: string | undefined, recordedBy?: string) => void;
  subtitle?: string;
}

const SPEAKER_PRESETS = [
  { id: 'Mom', label: 'Mom' },
  { id: 'Dad', label: 'Dad' },
  { id: 'Child', label: 'Child' },
  { id: 'SLP', label: 'SLP / Therapist' },
  { id: 'Grandma', label: 'Grandma' },
  { id: 'Grandpa', label: 'Grandpa' },
  { id: 'Sibling', label: 'Sibling' },
  { id: 'Teacher', label: 'Teacher' },
  { id: 'Custom', label: 'Other...' },
];

/**
 * Trims leading and trailing silence (< -40dB) from an audio blob using Web Audio API
 * to ensure AAC tile voice vocalizes with 0ms dead-air latency.
 */
async function autoTrimSilence(blob: Blob): Promise<string> {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return blobToBase64(blob);

    const ctx = new AudioContextClass();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;

    // Threshold ~ -42dB
    const threshold = 0.015;
    let startIndex = 0;
    while (startIndex < channelData.length && Math.abs(channelData[startIndex]) < threshold) {
      startIndex++;
    }

    let endIndex = channelData.length - 1;
    while (endIndex > startIndex && Math.abs(channelData[endIndex]) < threshold) {
      endIndex--;
    }

    // Keep 20ms padding at start and 40ms at end to avoid harsh clicks
    startIndex = Math.max(0, startIndex - Math.floor(sampleRate * 0.02));
    endIndex = Math.min(channelData.length, endIndex + Math.floor(sampleRate * 0.04));

    if (startIndex >= endIndex || endIndex - startIndex < sampleRate * 0.1) {
      // Audio too short or silent, fallback to original
      ctx.close().catch(() => {});
      return blobToBase64(blob);
    }

    const trimmedLength = endIndex - startIndex;
    const offlineCtx = new OfflineAudioContext(
      audioBuffer.numberOfChannels,
      trimmedLength,
      sampleRate
    );

    const newBuffer = offlineCtx.createBuffer(
      audioBuffer.numberOfChannels,
      trimmedLength,
      sampleRate
    );

    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
      const src = audioBuffer.getChannelData(c);
      const dest = newBuffer.getChannelData(c);
      for (let i = 0; i < trimmedLength; i++) {
        dest[i] = src[startIndex + i];
      }
    }

    const source = offlineCtx.createBufferSource();
    source.buffer = newBuffer;
    source.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    ctx.close().catch(() => {});

    // Encode to persistent Base64 WAV data URI
    return await audioBufferToWavDataUrl(rendered);
  } catch (err) {
    console.warn('[AAC Record] Audio auto-trimming fallback to raw blob:', err);
    return blobToBase64(blob);
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function audioBufferToWavDataUrl(buffer: AudioBuffer): Promise<string> {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const out = new DataView(new ArrayBuffer(length));
  const channels: Float32Array[] = [];
  let sampleRate = buffer.sampleRate;
  let offset = 0;
  let pos = 0;

  function writeString(str: string) {
    for (let i = 0; i < str.length; i++) {
      out.setUint8(pos++, str.charCodeAt(i));
    }
  }

  function setUint16(data: number) {
    out.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    out.setUint32(pos, data, true);
    pos += 4;
  }

  // RIFF identifier
  writeString('RIFF');
  setUint32(length - 8);
  writeString('WAVE');
  writeString('fmt ');
  setUint32(16); // subchunk1size
  setUint16(1);  // PCM
  setUint16(numOfChan);
  setUint32(sampleRate);
  setUint32(sampleRate * 2 * numOfChan); // byte rate
  setUint16(numOfChan * 2); // block align
  setUint16(16); // bits per sample
  writeString('data');
  setUint32(length - pos - 4);

  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (offset < buffer.length) {
    for (let i = 0; i < numOfChan; i++) {
      let sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
      out.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  const blob = new Blob([out.buffer], { type: 'audio/wav' });
  return blobToBase64(blob);
}

export const AACQuickRecordModal: React.FC<AACQuickRecordModalProps> = ({
  isOpen,
  onClose,
  tileLabel,
  tileEmoji,
  initialAudioDataUrl,
  initialRecordedBy = 'Mom',
  onSaveVoice,
  subtitle,
}) => {
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>(initialAudioDataUrl);
  const [recordedBy, setRecordedBy] = useState<string>(initialRecordedBy || 'Mom');
  const [customSpeaker, setCustomSpeaker] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [micVolumeLevel, setMicVolumeLevel] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setAudioDataUrl(initialAudioDataUrl);
    setRecordedBy(initialRecordedBy || 'Mom');
    setMicError(null);
    setIsRecording(false);
  }, [initialAudioDataUrl, initialRecordedBy, isOpen]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleStartRecording = async () => {
    setMicError(null);
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
      setIsPlaying(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Visual volume meter via Web Audio Analyser
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateMeter = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setMicVolumeLevel(Math.min(100, Math.round((avg / 128) * 100)));
          animFrameRef.current = requestAnimationFrame(updateMeter);
        };
        updateMeter();
      } catch (e) {
        console.warn('Audio analyser unavailable:', e);
      }

      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : undefined;

      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mr.onstop = async () => {
        setIsProcessing(true);
        const rawBlob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        try {
          const processedDataUrl = await autoTrimSilence(rawBlob);
          setAudioDataUrl(processedDataUrl);
          playChime('complete');
        } catch {
          const fallback = await blobToBase64(rawBlob);
          setAudioDataUrl(fallback);
        } finally {
          setIsProcessing(false);
        }

        // Cleanup stream
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close().catch(() => {});
        }
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
        setIsRecording(false);
        setMicVolumeLevel(0);
      };

      mediaRecorderRef.current = mr;
      mr.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);
      playChime('tap');

      const startTime = Date.now();
      recordingTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        setRecordingSeconds(elapsed);
        if (elapsed >= 15) {
          handleStopRecording();
        }
      }, 250);
    } catch (err: any) {
      console.warn('Microphone access denied:', err);
      setMicError(t('Microphone permission denied. Please allow microphone access in your browser or device settings.'));
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const handlePlayPreview = async () => {
    if (!audioDataUrl) return;
    if (isPlaying) {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    await playAudioUrl(audioDataUrl, tileLabel);
    setIsPlaying(false);
  };

  const handleDeleteRecording = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setAudioDataUrl(undefined);
    setIsPlaying(false);
    playChime('clear');
  };

  const handleSave = () => {
    const finalSpeaker = recordedBy === 'Custom' ? (customSpeaker.trim() || 'Caregiver') : recordedBy;
    onSaveVoice(audioDataUrl, audioDataUrl ? finalSpeaker : undefined);
    playChime('complete');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-purple-200 overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-record-title"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 id="quick-record-title" className="text-base font-black tracking-tight leading-tight">
                {t('Record Authentic Voice')}
              </h3>
              <p className="text-xs text-purple-200 font-medium">
                {subtitle || t('Attach your voice directly to this word or routine step')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4">
          {/* Tile Preview Badge */}
          <div className="p-3.5 bg-amber-50/80 rounded-2xl border-2 border-amber-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-amber-300 flex items-center justify-center p-1.5">
                <RoutineStickerIcon emoji={tileEmoji || 'message'} className="w-8 h-8 object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-200 px-2 py-0.5 rounded-full">
                  {subtitle || t('AAC Word')}
                </span>
                <h4 className="text-base font-black text-slate-800 mt-0.5">
                  {tileLabel}
                </h4>
              </div>
            </div>

            {audioDataUrl && (
              <span className="text-[11px] font-bold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-purple-600" />
                <span>{t('Voice Ready')}</span>
              </span>
            )}
          </div>

          {/* Speaker Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              {t('Who is speaking this word?')}
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {SPEAKER_PRESETS.map((spk) => (
                <button
                  key={spk.id}
                  type="button"
                  onClick={() => {
                    setRecordedBy(spk.id);
                    playChime('tap');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    recordedBy === spk.id
                      ? 'bg-purple-600 text-white shadow-xs font-black scale-102'
                      : 'bg-slate-100 hover:bg-purple-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  {t(spk.label)}
                </button>
              ))}
            </div>

            {recordedBy === 'Custom' && (
              <input
                type="text"
                value={customSpeaker}
                onChange={(e) => setCustomSpeaker(e.target.value)}
                placeholder={t('e.g. Grandma Rose, Aunt Maya')}
                className="mt-1.5 px-3 py-2 rounded-xl border border-purple-300 text-xs bg-white w-full font-medium outline-none focus:ring-2 focus:ring-purple-400"
              />
            )}
          </div>

          {/* Mic Error Alert */}
          {micError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{micError}</span>
            </div>
          )}

          {/* Main Recording Surface */}
          {isRecording ? (
            <div className="p-5 bg-rose-50/80 rounded-2xl border-2 border-rose-400 flex flex-col items-center justify-center gap-3 animate-pulse">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-rose-600 animate-ping" />
                <span className="text-xs font-black text-rose-950 uppercase tracking-wider">
                  {t('Recording in progress...')}
                </span>
                <span className="font-mono text-xs font-bold text-rose-700 bg-rose-200/80 px-2 py-0.5 rounded-md">
                  0:{String(recordingSeconds).padStart(2, '0')} / 0:15
                </span>
              </div>

              {/* Animated Waveform Bars */}
              <div className="flex items-center gap-1.5 h-10 w-full justify-center">
                {[...Array(16)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1.5 bg-rose-500 rounded-full transition-all duration-75"
                    style={{
                      height: `${Math.max(6, Math.min(36, (micVolumeLevel * ((i % 4) + 1.2)) / 7))}px`,
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleStopRecording}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center gap-2 shadow-md cursor-pointer active:scale-95 transition"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>{t('Finish Recording')}</span>
              </button>
            </div>
          ) : isProcessing ? (
            <div className="p-5 bg-purple-50 rounded-2xl border border-purple-200 flex flex-col items-center justify-center gap-2">
              <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-bold text-purple-900">
                {t('Optimizing & trimming voice audio for 0ms speech...')}
              </span>
            </div>
          ) : audioDataUrl ? (
            <div className="p-4 bg-purple-50/80 rounded-2xl border border-purple-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePlayPreview}
                    className="w-11 h-11 rounded-full bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center shadow-md cursor-pointer active:scale-95 transition"
                    title={isPlaying ? t('Stop Playing') : t('Listen to recording')}
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-white" />
                    ) : (
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    )}
                  </button>
                  <div>
                    <div className="text-xs font-black text-purple-950">
                      {t('Voice Clip Recorded')}
                    </div>
                    <div className="text-[11px] text-purple-700 font-medium">
                      {t('Speaker')}: {recordedBy === 'Custom' ? (customSpeaker || 'Custom') : recordedBy} • {t('Ready to speak')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleStartRecording}
                    className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('Re-record')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteRecording}
                    className="px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('Delete')}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartRecording}
              className="w-full py-5 px-4 rounded-2xl bg-purple-50/80 hover:bg-purple-100/80 border-2 border-dashed border-purple-300 text-purple-950 font-black text-sm flex flex-col items-center justify-center gap-2 shadow-2xs transition-all active:scale-98 cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Mic className="w-6 h-6" />
              </div>
              <div className="text-center">
                <div className="font-black text-xs text-purple-950">
                  {t('Tap to Record Your Voice')}
                </div>
                <div className="text-[11px] text-purple-700 font-medium">
                  {t('Up to 15s • Auto-silence trimmed for instant vocalization')}
                </div>
              </div>
            </button>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md cursor-pointer active:scale-95 transition flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{t('Save Voice to Tile')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
