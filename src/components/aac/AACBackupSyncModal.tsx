import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Download,
  Upload,
  Check,
  FileCheck,
  AlertCircle,
  FolderArchive,
  Layers,
  Mic,
  Bookmark,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import {
  exportAacBackupBundle,
  parseAacBackupFile,
  BeeYouAacBackupBundle,
} from '../../utils/aacBackup';

interface AACBackupSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowNotification?: (msg: string) => void;
}

export const AACBackupSyncModal: React.FC<AACBackupSyncModalProps> = ({
  isOpen,
  onClose,
  onShowNotification,
}) => {
  const {
    childProfile,
    aacItems,
    aacFolders,
    favoriteSentences,
    settings,
    addAacItem,
    addAacFolder,
    addFavoriteSentence,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBundle, setParsedBundle] = useState<BeeYouAacBackupBundle | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const childName = childProfile?.name || 'Child';
  const customItems = (aacItems || []).filter((i) => i.isCustom);
  const recordedVoiceCount =
    (aacItems || []).filter((i) => i.audioDataUrl).length +
    (favoriteSentences || []).filter((f) => f.audioDataUrl).length;

  const handleExport = () => {
    exportAacBackupBundle(childName, aacItems, aacFolders, favoriteSentences, settings);
    playChime('complete');
    onShowNotification?.(t('.beeyou backup bundle exported successfully!'));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setParseError(null);
    setParsedBundle(null);
    setRestoreSuccess(null);

    try {
      const bundle = await parseAacBackupFile(file);
      setParsedBundle(bundle);
      playChime('tap');
    } catch (err: any) {
      setParseError(err.message || 'Failed to read backup file.');
    }
  };

  const handleRestore = async () => {
    if (!parsedBundle) return;
    setIsRestoring(true);

    try {
      let restoredItemsCount = 0;
      let restoredFoldersCount = 0;
      let restoredSentencesCount = 0;

      // Restore custom AAC items
      for (const item of parsedBundle.customItems) {
        // Reattach audio data URL if present in map
        const audioUrl = parsedBundle.audioRecordings[item.id] || item.audioDataUrl;
        const restoredItem = { ...item, audioDataUrl: audioUrl, isCustom: true };
        addAacItem(restoredItem);
        restoredItemsCount++;
      }

      // Restore standard item overrides & personal recordings on standard tiles
      if (Array.isArray(parsedBundle.standardItemOverrides)) {
        for (const override of parsedBundle.standardItemOverrides) {
          const audioUrl = parsedBundle.audioRecordings[override.id] || override.audioDataUrl;
          addAacItem({
            ...override,
            audioDataUrl: audioUrl,
          } as any);
        }
      } else if (parsedBundle.audioRecordings) {
        for (const [id, audioUrl] of Object.entries(parsedBundle.audioRecordings)) {
          const matchingStandard = (aacItems || []).find((i) => i.id === id && !i.isCustom);
          if (matchingStandard) {
            addAacItem({
              ...matchingStandard,
              audioDataUrl: audioUrl,
            });
          }
        }
      }

      // Restore folders (deduplicated automatically by id/name/category)
      for (const folder of parsedBundle.folders) {
        addAacFolder(folder);
        restoredFoldersCount++;
      }

      // Restore favorite sentences (deduplicated automatically, preserving audio recordings)
      for (const fav of parsedBundle.favoriteSentences) {
        const audioUrl = parsedBundle.audioRecordings[fav.id] || fav.audioDataUrl;
        addFavoriteSentence({
          ...fav,
          audioDataUrl: audioUrl,
        });
        restoredSentencesCount++;
      }

      // Restore grid stage if included
      if (parsedBundle.settings?.gridStage) {
        try {
          localStorage.setItem('beeyou_grid_stage', String(parsedBundle.settings.gridStage));
          window.dispatchEvent(
            new CustomEvent('beeyou_grid_stage_change', {
              detail: { stage: parsedBundle.settings.gridStage },
            })
          );
        } catch {}
      }

      playChime('complete');
      const successMsg = t(
        `Restored ${restoredItemsCount} custom words, ${restoredFoldersCount} folders, and ${restoredSentencesCount} sentences!`
      );
      setRestoreSuccess(successMsg);
      onShowNotification?.(successMsg);
      setIsRestoring(false);
    } catch (err: any) {
      setIsRestoring(false);
      setParseError(err.message || 'An error occurred while restoring data.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg bg-[#FCF9F2] rounded-3xl border-2 border-[#E0D8CB] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E0D8CB] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shadow-2xs">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg text-[#2D241E] leading-tight">
                {t('AAC Backup & Device Transfer')}
              </h3>
              <p className="text-xs text-[#7A6C60] font-semibold">
                {t('Save and restore your child’s personalized vocabulary (.beeyou)')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition active:scale-95"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 p-1.5 bg-[#EFE9DF] border-b border-[#E0D8CB] text-xs font-black">
          <button
            type="button"
            onClick={() => {
              setActiveTab('export');
              playChime('tap');
            }}
            className={`py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'export'
                ? 'bg-white text-amber-950 shadow-xs'
                : 'text-[#7A6C60] hover:text-[#2D241E]'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            <span>{t('Export Backup')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('import');
              playChime('tap');
            }}
            className={`py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'import'
                ? 'bg-white text-amber-950 shadow-xs'
                : 'text-[#7A6C60] hover:text-[#2D241E]'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('Restore / Import')}</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'export' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white border border-[#E0D8CB] space-y-3 shadow-2xs">
                <span className="font-black text-[#2D241E] text-xs sm:text-sm block">
                  {t('Current Vocabulary Assets to Package')}:
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-700 shrink-0" />
                    <div>
                      <span className="font-black text-amber-950 block">{customItems.length}</span>
                      <span className="text-[10px] text-amber-800 font-bold">{t('Custom Words')}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-2">
                    <FolderArchive className="w-4 h-4 text-teal-700 shrink-0" />
                    <div>
                      <span className="font-black text-teal-950 block">{aacFolders.length}</span>
                      <span className="text-[10px] text-teal-800 font-bold">{t('Folders')}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-purple-700 shrink-0" />
                    <div>
                      <span className="font-black text-purple-950 block">{favoriteSentences.length}</span>
                      <span className="text-[10px] text-purple-800 font-bold">{t('Saved Sentences')}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2">
                    <Mic className="w-4 h-4 text-rose-700 shrink-0" />
                    <div>
                      <span className="font-black text-rose-950 block">{recordedVoiceCount}</span>
                      <span className="text-[10px] text-rose-800 font-bold">{t('Recorded Voices')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-medium">
                  {t(
                    'Your .beeyou bundle packages custom words, motor-planning grids, category folders, and personal parent voice recordings into a single portable file that can be restored on any tablet or phone.'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleExport}
                className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>{t('Download .beeyou Backup File')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Upload Zone */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".beeyou,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-6 rounded-2xl border-2 border-dashed border-[#C5BBAA] hover:border-amber-500 bg-white text-center cursor-pointer transition hover:bg-amber-50/30 flex flex-col items-center justify-center gap-2"
              >
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-black text-sm text-[#2D241E] block">
                    {selectedFile ? selectedFile.name : t('Select .beeyou Backup File')}
                  </span>
                  <span className="text-[11px] text-[#7A6C60] font-semibold">
                    {t('Tap to browse from your device storage or Google Drive')}
                  </span>
                </div>
              </div>

              {parseError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {parsedBundle && (
                <div className="p-4 rounded-2xl bg-white border border-[#E0D8CB] space-y-2.5">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                    <span className="font-black text-xs uppercase tracking-wider text-stone-600">
                      {t('Archive Inspection Preview')}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-black text-[10px]">
                      {t('Valid Backup')}
                    </span>
                  </div>
                  <div className="text-xs space-y-1 font-semibold text-stone-700">
                    <div>
                      {t('Communicator')}: <strong>{parsedBundle.childName}</strong>
                    </div>
                    <div>
                      {t('Created')}: {new Date(parsedBundle.exportedAt).toLocaleDateString()}
                    </div>
                    <div className="flex gap-2 flex-wrap pt-1 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-stone-100">
                        {parsedBundle.customItems.length} {t('words')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-stone-100">
                        {parsedBundle.folders.length} {t('folders')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-stone-100">
                        {parsedBundle.favoriteSentences.length} {t('sentences')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-stone-100">
                        {Object.keys(parsedBundle.audioRecordings).length} {t('voices')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {restoreSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex items-center gap-2 text-xs font-bold animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{restoreSuccess}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleRestore}
                disabled={!parsedBundle || isRestoring}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition active:scale-95"
              >
                <FileCheck className="w-4 h-4" />
                <span>{isRestoring ? t('Restoring Assets...') : t('Restore Vocabulary Now')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
