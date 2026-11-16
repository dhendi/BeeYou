import { AACItem, AACFolder, FavoriteSentence } from '../types';
import { GridStage, DwellMode, AACButtonSize } from '../types/aac';
import { getSmartFlowFrequencyStats } from './smartFlowFrequency';
import { getLocalDateKey } from './dateHelper';

export interface BeeYouAacBackupBundle {
  format: 'beeyou-aac-backup';
  version: number;
  exportedAt: string;
  childName: string;
  stats: {
    customItemCount: number;
    folderCount: number;
    favoriteSentencesCount: number;
    audioRecordingsCount: number;
    standardOverridesCount?: number;
  };
  customItems: AACItem[];
  standardItemOverrides?: Array<Partial<AACItem> & { id: string }>;
  folders: AACFolder[];
  favoriteSentences: FavoriteSentence[];
  audioRecordings: Record<string, string>; // Map of itemId/sentenceId -> audioDataUrl
  settings: {
    gridStage?: GridStage;
    dwellMode?: DwellMode;
    buttonSize?: AACButtonSize;
    aacButtonColorMode?: string;
    smartFlowAutoReturn?: boolean;
    language?: string;
  };
}

export interface AacRestoreResult {
  success: boolean;
  message: string;
  restoredCustomItems: number;
  restoredFolders: number;
  restoredSentences: number;
  restoredVoices: number;
}

/**
 * Creates and downloads a `.beeyou` portable backup archive file.
 */
export function exportAacBackupBundle(
  childName: string,
  aacItems: AACItem[],
  aacFolders: AACFolder[],
  favoriteSentences: FavoriteSentence[],
  settings?: any
): void {
  const customItems = (aacItems || []).filter((i) => i.isCustom);
  const audioRecordings: Record<string, string> = {};

  // Extract recorded audio data URLs from items
  (aacItems || []).forEach((item) => {
    if (item.audioDataUrl) {
      audioRecordings[item.id] = item.audioDataUrl;
    }
  });

  // Extract recorded audio from favorite sentences
  (favoriteSentences || []).forEach((fav) => {
    if (fav.audioDataUrl) {
      audioRecordings[fav.id] = fav.audioDataUrl;
    }
  });

  // Extract standard items with customizations or recordings
  const standardItemOverrides = (aacItems || [])
    .filter((i) => !i.isCustom && (i.audioDataUrl || i.photoUrl || i.customDrawingUrl || i.symbolId || i.isFavorite))
    .map((i) => ({
      id: i.id,
      label: i.label,
      category: i.category,
      colorType: i.colorType,
      audioDataUrl: i.audioDataUrl,
      audioRecordedBy: i.audioRecordedBy,
      audioRecordedAt: i.audioRecordedAt,
      photoUrl: i.photoUrl,
      symbolId: i.symbolId,
      customDrawingUrl: i.customDrawingUrl,
      isFavorite: i.isFavorite,
    }));

  let savedGridStage: GridStage = 3;
  let savedDwellMode: DwellMode = 'direct';
  let savedButtonSize: AACButtonSize = 'medium';

  try {
    const st = localStorage.getItem('beeyou_grid_stage');
    if (st) savedGridStage = Number(st) as GridStage;
    const dm = localStorage.getItem('beeyou_dwell_mode');
    if (dm) savedDwellMode = dm as DwellMode;
    const bs = localStorage.getItem('beeyou_aac_button_size');
    if (bs) savedButtonSize = bs as AACButtonSize;
  } catch {}

  const bundle: BeeYouAacBackupBundle = {
    format: 'beeyou-aac-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    childName: childName || 'Child',
    stats: {
      customItemCount: customItems.length,
      folderCount: (aacFolders || []).length,
      favoriteSentencesCount: (favoriteSentences || []).length,
      audioRecordingsCount: Object.keys(audioRecordings).length,
      standardOverridesCount: standardItemOverrides.length,
    },
    customItems,
    standardItemOverrides,
    folders: aacFolders || [],
    favoriteSentences: favoriteSentences || [],
    audioRecordings,
    settings: {
      gridStage: savedGridStage,
      dwellMode: savedDwellMode,
      buttonSize: savedButtonSize,
      aacButtonColorMode: settings?.aacButtonColorMode,
      smartFlowAutoReturn: settings?.smartFlowAutoReturn,
      language: settings?.language,
    },
  };

  const json = JSON.stringify(bundle, null, 2);
  const dateStr = getLocalDateKey(new Date());
  const safeName = (childName || 'child').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const filename = `beeyou-backup-${safeName}-${dateStr}.beeyou`;

  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to export .beeyou bundle:', err);
  }
}

/**
 * Validates and parses a `.beeyou` backup JSON string with strict structure checks.
 */
export function parseAacBackupJson(jsonString: string): BeeYouAacBackupBundle {
  if (!jsonString || typeof jsonString !== 'string') {
    throw new Error('Corrupt backup file: empty or invalid content.');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err: any) {
    throw new Error(`Corrupt backup file: Invalid JSON syntax (${err?.message || 'parse error'}).`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid BeeYou AAC backup archive: Root element must be an object.');
  }

  if (parsed.format && parsed.format !== 'beeyou-aac-backup') {
    throw new Error(`Invalid BeeYou AAC backup archive: Unsupported format "${parsed.format}".`);
  }

  if (parsed.customItems !== undefined && !Array.isArray(parsed.customItems)) {
    throw new Error('Corrupt backup file: customItems must be an array.');
  }

  if (parsed.folders !== undefined && !Array.isArray(parsed.folders)) {
    throw new Error('Corrupt backup file: folders must be an array.');
  }

  if (parsed.favoriteSentences !== undefined && !Array.isArray(parsed.favoriteSentences)) {
    throw new Error('Corrupt backup file: favoriteSentences must be an array.');
  }

  if (parsed.audioRecordings !== undefined && (typeof parsed.audioRecordings !== 'object' || Array.isArray(parsed.audioRecordings))) {
    throw new Error('Corrupt backup file: audioRecordings must be a key-value object.');
  }

  if (
    !parsed.format &&
    !Array.isArray(parsed.customItems) &&
    !Array.isArray(parsed.folders) &&
    !Array.isArray(parsed.favoriteSentences)
  ) {
    throw new Error('Invalid BeeYou AAC backup archive. File format not recognized.');
  }

  return {
    format: 'beeyou-aac-backup',
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    childName: parsed.childName || 'Child',
    stats: parsed.stats || {
      customItemCount: (parsed.customItems || []).length,
      folderCount: (parsed.folders || []).length,
      favoriteSentencesCount: (parsed.favoriteSentences || []).length,
      audioRecordingsCount: Object.keys(parsed.audioRecordings || {}).length,
      standardOverridesCount: (parsed.standardItemOverrides || []).length,
    },
    customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
    standardItemOverrides: Array.isArray(parsed.standardItemOverrides) ? parsed.standardItemOverrides : [],
    folders: Array.isArray(parsed.folders) ? parsed.folders : [],
    favoriteSentences: Array.isArray(parsed.favoriteSentences) ? parsed.favoriteSentences : [],
    audioRecordings: parsed.audioRecordings || {},
    settings: parsed.settings || {},
  };
}

/**
 * Validates and parses a `.beeyou` backup file from disk.
 */
export async function parseAacBackupFile(file: File): Promise<BeeYouAacBackupBundle> {
  const text = await file.text();
  return parseAacBackupJson(text);
}
