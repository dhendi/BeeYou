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
  };
  customItems: AACItem[];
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
    },
    customItems,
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
 * Validates and parses a `.beeyou` backup file from disk.
 */
export async function parseAacBackupFile(file: File): Promise<BeeYouAacBackupBundle> {
  const text = await file.text();
  const parsed = JSON.parse(text);

  if (!parsed || (parsed.format !== 'beeyou-aac-backup' && !parsed.customItems && !parsed.folders)) {
    throw new Error('Invalid BeeYou AAC backup archive. File format not recognized.');
  }

  return {
    format: 'beeyou-aac-backup',
    version: parsed.version || 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    childName: parsed.childName || 'Child',
    stats: parsed.stats || {
      customItemCount: (parsed.customItems || []).length,
      folderCount: (parsed.folders || []).length,
      favoriteSentencesCount: (parsed.favoriteSentences || []).length,
      audioRecordingsCount: Object.keys(parsed.audioRecordings || {}).length,
    },
    customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
    folders: Array.isArray(parsed.folders) ? parsed.folders : [],
    favoriteSentences: Array.isArray(parsed.favoriteSentences) ? parsed.favoriteSentences : [],
    audioRecordings: parsed.audioRecordings || {},
    settings: parsed.settings || {},
  };
}
