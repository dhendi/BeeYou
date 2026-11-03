import React from 'react';

export interface AacVoiceLoadingScreenProps {
  isOpen: boolean;
  persona?: string;
  language?: string;
  onComplete?: () => void;
  canDismiss?: boolean;
}

/**
 * AacVoiceLoadingScreen is disabled since Piper TTS has been removed
 * in favor of zero-latency, instant on-device native system voice.
 */
export function AacVoiceLoadingScreen(_props: AacVoiceLoadingScreenProps): React.ReactElement | null {
  return null;
}
