import React, { useState, useEffect } from 'react';
import { WifiOff, Database, CheckCircle2, ShieldCheck, RefreshCw, X, Star, Volume2, AlertTriangle, AlertCircle } from 'lucide-react';
import { verifyOfflineIntegrity, indexOfflineData } from '../utils/offlineStorage';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';

export type OfflineReadinessState = 'checking' | 'ready' | 'partial' | 'unavailable';

export function getOfflineReadinessState(status: any): OfflineReadinessState {
  if (!status) return 'checking';
  const hasStorage = status.indexedDbHealthy || status.localStorageHealthy;
  if (!hasStorage) return 'unavailable';

  const aac = status.aacCount || 0;
  const routines = status.routinesCount || 0;
  const stories = status.storiesCount || 0;

  if (status.passed && aac > 0 && routines > 0 && stories > 0) {
    return 'ready';
  }

  if (aac > 0 || routines > 0 || stories > 0) {
    return 'partial';
  }

  return 'unavailable';
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { aacItems, routines, socialStories, skills, habits, childProfile } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [integrityStatus, setIntegrityStatus] = useState<any>(null);

  const checkStatus = async () => {
    const res = await verifyOfflineIntegrity();
    setIntegrityStatus(res);
  };

  useEffect(() => {
    checkStatus();
  }, [aacItems.length, routines.length, socialStories.length]);

  const handleManualReindex = async () => {
    setReindexing(true);
    playChime('tap');
    try {
      await indexOfflineData({
        aacItems,
        routines,
        socialStories,
        skills,
        habits,
        childName: childProfile.name,
      });
      await checkStatus();
      playChime('star');
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setReindexing(false), 500);
    }
  };

  const readiness = getOfflineReadinessState(integrityStatus);

  return (
    <>
      {/* Offline banner at bottom left */}
      {!isOnline && (
        <button 
          type="button"
          aria-label={
            readiness === 'ready'
              ? 'Offline Mode active. All AAC, Schedules, and Stories verified ready. Tap to inspect offline storage status.'
              : readiness === 'partial'
              ? `Offline Mode active. Partial data cached (${integrityStatus?.aacCount || 0} AAC, ${integrityStatus?.routinesCount || 0} Schedules). Tap to inspect offline storage status.`
              : readiness === 'unavailable'
              ? 'Offline Mode active. Local cache unavailable. Tap to inspect offline storage status.'
              : 'Offline Mode active. Checking offline readiness...'
          }
          onClick={() => setShowModal(true)}
          className={`fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl px-3.5 py-2 min-h-[48px] text-xs font-bold shadow-xl transition-all active:scale-95 cursor-pointer border focus-visible:ring-4 focus-visible:outline-none text-left text-white ${
            readiness === 'ready' ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-400/40 focus-visible:ring-emerald-300' :
            readiness === 'partial' ? 'bg-amber-600 hover:bg-amber-700 border-amber-400/40 focus-visible:ring-amber-300' :
            readiness === 'unavailable' ? 'bg-rose-600 hover:bg-rose-700 border-rose-400/40 focus-visible:ring-rose-300' :
            'bg-slate-700 hover:bg-slate-800 border-slate-500/40 focus-visible:ring-slate-300'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              readiness === 'ready' ? 'bg-emerald-200' :
              readiness === 'partial' ? 'bg-amber-200' :
              readiness === 'unavailable' ? 'bg-rose-200' : 'bg-slate-200'
            }`}></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
          </span>

          {readiness === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-100 shrink-0" aria-hidden="true" />}
          {readiness === 'partial' && <AlertTriangle className="w-4 h-4 text-amber-100 shrink-0" aria-hidden="true" />}
          {readiness === 'unavailable' && <WifiOff className="w-4 h-4 text-rose-100 shrink-0" aria-hidden="true" />}
          {readiness === 'checking' && <RefreshCw className="w-4 h-4 text-slate-100 animate-spin shrink-0" aria-hidden="true" />}

          <span>
            {readiness === 'ready' && 'Offline Mode — All AAC, Schedules & Stories Verified'}
            {readiness === 'partial' && `Offline Mode — Partial Data (${integrityStatus?.aacCount || 0} AAC, ${integrityStatus?.routinesCount || 0} Schedules)`}
            {readiness === 'unavailable' && 'Offline Mode — Local Cache Unavailable'}
            {readiness === 'checking' && 'Offline Mode — Checking Storage Integrity...'}
          </span>
        </button>
      )}

      {/* Offline Status & Storage Inspection Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Offline Reliability Status</h3>
                  <p className="text-xs text-slate-500 font-medium">Service Worker &amp; Indexed Storage</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Online/Offline status card */}
              <div className={`p-3.5 rounded-2xl flex items-center justify-between border ${
                isOnline 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <div className="flex items-center gap-2.5">
                  {isOnline ? (
                    <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                  ) : (
                    <WifiOff className="w-4 h-4 text-amber-600" />
                  )}
                  <span className="text-sm font-black">
                    {isOnline ? 'Online Connection Active' : 'Device Completely Offline'}
                  </span>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/80">
                  {isOnline ? 'Connected' : 'Standalone'}
                </span>
              </div>

              {/* Overall Readiness Badge */}
              <div className={`p-3 rounded-2xl flex items-center justify-between border text-xs font-bold ${
                readiness === 'ready' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                readiness === 'partial' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                readiness === 'unavailable' ? 'bg-rose-50 border-rose-200 text-rose-900' :
                'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                <span className="flex items-center gap-1.5 font-black">
                  {readiness === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  {readiness === 'partial' && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                  {readiness === 'unavailable' && <AlertCircle className="w-4 h-4 text-rose-600" />}
                  {readiness === 'checking' && <RefreshCw className="w-4 h-4 text-slate-600 animate-spin" />}
                  Offline Readiness:
                </span>
                <span className="font-black uppercase tracking-wider text-[11px]">
                  {readiness === 'ready' ? '100% Ready' :
                   readiness === 'partial' ? 'Partially Ready' :
                   readiness === 'unavailable' ? 'Unavailable' : 'Checking...'}
                </span>
              </div>

              {/* Indexed Components Breakdown */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    AAC Speech Grid Tiles:
                  </span>
                  <span className={`font-black px-2 py-0.5 rounded-md border text-xs ${
                    (integrityStatus?.aacCount || 0) > 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {integrityStatus ? `${integrityStatus.aacCount} Verified Offline` : 'Checking...'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
                    Visual Schedules &amp; Routines:
                  </span>
                  <span className={`font-black px-2 py-0.5 rounded-md border text-xs ${
                    (integrityStatus?.routinesCount || 0) > 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {integrityStatus ? `${integrityStatus.routinesCount} Verified Offline` : 'Checking...'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-rose-500" />
                    Social Stories &amp; Scripts:
                  </span>
                  <span className={`font-black px-2 py-0.5 rounded-md border text-xs ${
                    (integrityStatus?.storiesCount || 0) > 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {integrityStatus ? `${integrityStatus.storiesCount} Verified Offline` : 'Checking...'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-blue-500" />
                    Offline Voice Synthesizer:
                  </span>
                  <span className="font-black text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                    Always Ready
                  </span>
                </div>
              </div>

              {/* Storage Engine Status */}
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/70 text-xs text-slate-600 font-medium">
                <span>Storage Engine:</span>
                <span className="font-bold text-slate-800">
                  {integrityStatus?.storageEngine || 'IndexedDB + LocalStorage Mirror'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={handleManualReindex}
                disabled={reindexing}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reindexing ? 'animate-spin' : ''}`} />
                <span>{reindexing ? 'Indexing Offline Cache...' : 'Verify &amp; Re-Index Data'}</span>
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
