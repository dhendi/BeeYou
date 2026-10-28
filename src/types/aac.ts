/**
 * BeeYou AAC Architecture & Onboarding Types
 * Anti-Abandonment Motor Planning & Caregiver Support System
 */

export type GridStage = 1 | 2 | 3 | 4 | 5; // 1 = 4 tiles (Cause & Effect), 2 = 12 tiles (Motor Expansion), 3 = Standard (30 tiles), 4 = Pro 60 (60 tiles), 5 = Pro 84 (84 tiles)
export type DwellMode = 'direct' | 'dwell' | 'release'; // Touch ergonomic modes for tremors/involuntary motor patterns
export type AACButtonSize = 'small' | 'medium' | 'large'; // Standard clinical AAC density options (TouchChat, Proloquo2Go, TD Snap, LAMP)

export const STORAGE_KEYS = {
  ONBOARDING_COMPLETED: 'beeyou_onboarding_completed',
  GRID_STAGE: 'beeyou_grid_stage',
  DWELL_MODE: 'beeyou_dwell_mode',
  DWELL_DURATION_MS: 'beeyou_dwell_duration_ms',
  DWELL_REST_PAUSE_MS: 'beeyou_dwell_rest_pause_ms',
  AAC_KIOSK_ENABLED: 'beeyou_aac_kiosk_enabled',
  AAC_KIOSK_PIN: 'beeyou_aac_kiosk_pin',
  AAC_EXPERIENCE_KNOWN: 'beeyou_aac_experience_known',
  AAC_PROMPT_COMPLETED: 'beeyou_aac_prompt_completed',
  BUTTON_SIZE: 'beeyou_aac_button_size',
  SMARTFLOW_AUTO_RETURN: 'beeyou_smartflow_autoreturn',
  SMARTFLOW_DYNAMIC_CONJUGATION: 'beeyou_smartflow_dynamic_conjugation',
  SMARTFLOW_FREQUENCY_LEARNING: 'beeyou_smartflow_freq_learning',
  SWITCH_SCANNING_CONFIG: 'beeyou_switch_scanning_config',
} as const;

export type SwitchScanMode = 'auto' | 'step'; // auto = 1-switch timed scan; step = 2-switch (switch 1 steps, switch 2 selects)
export type SwitchScanPattern = 'row_column' | 'linear';

export interface SwitchScanningConfig {
  enabled: boolean;
  mode: SwitchScanMode;
  pattern: SwitchScanPattern;
  speedMs: number; // Interval in milliseconds (default 1200ms)
  auditoryCueing: boolean; // Soft whisper preview of tile before selection
  auditoryVolume: number; // Volume 0.1 to 1.0 (default 0.35)
  switch1Key: string; // Keycode for switch 1 (default 'Space')
  switch2Key: string; // Keycode for switch 2 (default 'Enter')
}

export interface OnboardingTourState {
  completed: boolean;
  currentStep: number;
  gridStage: GridStage;
  dwellMode: DwellMode;
}

export type GrammaticalCategory = 'subject' | 'verb' | 'noun' | 'adjective' | 'social' | 'emergency';

export interface AACTourTile {
  id: string;
  label: string;
  speechText: string;
  emoji: string;
  colorType: GrammaticalCategory;
  row: number;
  col: number;
  category?: string;
  photoUrl?: string;
  audioDataUrl?: string;
  audioRecordedBy?: string;
  isLockedOriginal?: boolean; // Highlight motor continuity for the first 4 words
  grammars?: {
    present: string;
    past: string;
    continuous: string;
    thirdPerson?: string;
  };
}

export type CaregiverHelpTopicId =
  | 'create_folder'
  | 'add_photo_tile'
  | 'custom_words_tts'
  | 'grammar_forms'
  | 'mask_dim_tiles'
  | 'touch_ergonomics'
  | 'smartflow_navigation';

export interface CaregiverHelpTopic {
  id: CaregiverHelpTopicId;
  title: string;
  shortLabel: string;
  iconName: string;
  summary: string;
  badge: string;
  keyTakeaway: string;
  steps: string[];
  targetSelector?: string;
  interactiveDemoType?: 'folder' | 'photo' | 'phonetic' | 'grammar' | 'mask' | 'ergonomics';
}
