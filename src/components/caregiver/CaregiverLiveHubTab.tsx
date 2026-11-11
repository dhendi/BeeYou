import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, FileText, CheckCircle2, AlertTriangle, Award } from 'lucide-react';
import { RoutineStickerIcon } from '../icons/JournalStickers';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { getQuickRepliesForAlert } from '../../utils/alertResponses';
import { 
  getPairingCode, 
  sendCaregiverMessage, 
  acknowledgeCaregiverAlert,
  sendTestCaregiverAlert,
  getAlertHistory,
  resolveCaregiverAlert
} from '../../services/caregiverSync';
import { resolveEmergencyAlert } from '../../services/familySync';
import { getStoredFamilyAccount } from '../../services/authService';
import { CaregiverAlert } from '../../types';
import { CaregiverProfileManagerCard } from './CaregiverProfileManagerCard';

interface CaregiverLiveHubTabProps {
  activeAlerts: CaregiverAlert[];
  setActiveAlerts: React.Dispatch<React.SetStateAction<CaregiverAlert[]>>;
  liveChildStatus: any;
  setAlertHistoryList: React.Dispatch<React.SetStateAction<CaregiverAlert[]>>;
  setShowFamilyAuthModal: (show: boolean) => void;
  setActiveTab: (tab: any) => void;
  showNotification: (msg: string) => void;
  onStartTour?: () => void;
}

export const CaregiverLiveHubTab: React.FC<CaregiverLiveHubTabProps> = ({
  activeAlerts,
  setActiveAlerts,
  liveChildStatus,
  setAlertHistoryList,
  setShowFamilyAuthModal,
  setActiveTab,
  showNotification,
  onStartTour,
}) => {
  const { 
    childProfile, 
    connectionStatus, 
    currentMood, 
    routines, 
    activeTheme,
    caregiverResponses,
    addCaregiverResponse,
    deleteCaregiverResponse,
    openPrintSchedule,
    getRoutineAdherenceStats,
    routineStreakStats,
  } = useApp();
  const [customMsgText, setCustomMsgText] = useState('');
  const [typedAlertReplies, setTypedAlertReplies] = useState<Record<string, string>>({});
  const [showAddQuickReplyForAlertId, setShowAddQuickReplyForAlertId] = useState<string | null>(null);
  const [newReplyLabel, setNewReplyLabel] = useState('');
  const [newReplyText, setNewReplyText] = useState('');

  const handleResolveAlert = (alertId: string) => {
    resolveEmergencyAlert(alertId, getPairingCode());
    resolveCaregiverAlert(getPairingCode(), alertId);
    acknowledgeCaregiverAlert(getPairingCode(), 'Caregiver', 'Resolved by Caregiver', 'im_here', alertId);
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alertId));
    setAlertHistoryList(getAlertHistory());
    showNotification('Alert marked as resolved.');
    playChime('tap');
  };

  const handleAcknowledgeAlert = (alertId: string, replyText: string, replyId?: any) => {
    acknowledgeCaregiverAlert(getPairingCode(), 'Caregiver', replyText, replyId, alertId);
    sendCaregiverMessage(getPairingCode(), replyText, 'Caregiver', '', replyId, 'caregiver');
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alertId));
    setAlertHistoryList(getAlertHistory());
    showNotification(`Sent reassurance reply: "${replyText}"`);
    playChime('star');
  };

  const handleSendQuickNudge = (title: string, text: string, iconSrc?: string) => {
    sendCaregiverMessage(getPairingCode(), text, 'Caregiver', iconSrc || '', undefined, 'caregiver');
    showNotification(`Sent nudge to child: "${title}"`);
    playChime('tap');
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMsgText.trim()) return;
    sendCaregiverMessage(getPairingCode(), customMsgText.trim(), 'Caregiver', '', undefined, 'caregiver');
    showNotification(`Sent message: "${customMsgText.trim()}"`);
    setCustomMsgText('');
    playChime('tap');
  };

  const handleTriggerTestAlert = () => {
    sendTestCaregiverAlert(getPairingCode(), childProfile.name || 'Child');
    showNotification('Test alert dispatched to this hub!');
    playChime('tap');
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-10">
      {/* 0. ACTIVE PROFILE SWITCHER, BACKUP & QR TRANSFER */}
      <CaregiverProfileManagerCard onShowNotification={showNotification} />

      {/* 1. HERO LIVE CONNECTION & CHILD SNAPSHOT CARD */}
      <div
        data-tour="caregiver-live-card"
        className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-indigo-500/10 border border-amber-200/80 shadow-xs relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {childProfile.name ? <span className="whitespace-nowrap">{childProfile.name}'s </span> : null}
                  <span>{t("Caregiver Command Hub")}</span>
                </h2>
                <span
                  data-tour="status-connection-badge"
                  className={`px-2 py-0.5 rounded-full text-[11px] font-black flex items-center gap-1.5 shrink-0 ${
                    connectionStatus.isConnected 
                      ? 'bg-emerald-500 text-white shadow-xs' 
                      : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${connectionStatus.isConnected ? 'bg-white animate-pulse' : 'bg-amber-500'}`} />
                  <span>{connectionStatus.isConnected ? `${t("Connected:")} ${connectionStatus.peerName || t("Child Device")}` : t("Waiting for Connection")}</span>
                </span>
              </div>
            </div>
          </div>

          <div
            data-tour="caregiver-quick-actions"
            className="flex items-center gap-1.5 w-full lg:w-auto shrink-0 flex-wrap"
          >
            <button
              type="button"
              onClick={() => {
                setShowFamilyAuthModal(true);
                playChime('tap');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-2xs cursor-pointer active:scale-95 transition"
              title={t("Family Account & Cloud Sync")}
            >
              <span>{getStoredFamilyAccount() ? t("Family Account") : t("Sign In")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                openPrintSchedule({ mode: 'iep-report', iepFormat: 'brief' });
                playChime('tap');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs cursor-pointer active:scale-95 transition flex items-center gap-1.5"
              title={t("Open 1-Page Printable IEP & Clinical Progress Brief")}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t("1-Page IEP Brief")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('caregiver');
                playChime('tap');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-200 shadow-2xs cursor-pointer active:scale-95 transition"
            >
              <span>{t("Pairing & QR")}</span>
            </button>

            {onStartTour && (
              <button
                type="button"
                onClick={() => {
                  onStartTour();
                  playChime('tap');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs shadow-2xs cursor-pointer active:scale-95 transition"
                title={t("Launch Interactive Coachmark Feature Tour")}
              >
                <span>{t("Feature Tour")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Snapshot Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-amber-200/60 text-xs">
          <div data-tour="status-mood-pill" className="bg-white/90 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-amber-200/70 flex items-center justify-between gap-1.5 min-w-0 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 truncate">{t("Mood")}</span>
            <span className="text-xs font-black text-slate-900 capitalize shrink-0">
              {currentMood ? t(currentMood) : t("Happy")}
            </span>
          </div>

          <div data-tour="status-activity-pill" className="bg-white/90 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-amber-200/70 flex items-center justify-between gap-1.5 min-w-0 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 truncate">{t("View")}</span>
            <span className="text-xs font-black text-slate-900 truncate" title={liveChildStatus?.currentActivity}>
              {liveChildStatus?.currentActivity ? t(liveChildStatus.currentActivity) : t("In BeeYou")}
            </span>
          </div>

          <div data-tour="status-routines-pill" className="bg-white/90 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-amber-200/70 flex items-center justify-between gap-1.5 min-w-0 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 truncate">{t("Routines")}</span>
            <span className="text-xs font-black text-slate-900 shrink-0">
              {routines.filter(r => r.steps && r.steps.length > 0 && r.steps.every(s => s.completed)).length} / {routines.length}
            </span>
          </div>

          <div data-tour="status-pairing-code-pill" className="bg-white/90 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-amber-200/70 flex items-center justify-between gap-1.5 min-w-0 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 truncate">{t("Pairing Code")}</span>
            <span className="text-xs font-black text-indigo-700 font-mono tracking-wider shrink-0 select-all">
              {getPairingCode()}
            </span>
          </div>
        </div>
      </div>

      {/* 2. REAL-TIME SAFETY & ALERT CENTER */}
      <div data-tour="caregiver-alert-center" className="space-y-3">
        {activeAlerts.length > 0 ? (
          <div className="p-5 rounded-3xl bg-rose-50 border-2 border-rose-300 shadow-md space-y-3 animate-in fade-in ring-2 ring-rose-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-900 font-black text-sm">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600"></span>
                </span>
                <span>{t("Live Emergency Alert from")} {childProfile.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {activeAlerts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      activeAlerts.forEach((a) => {
                        resolveEmergencyAlert(a.id, getPairingCode());
                      });
                      acknowledgeCaregiverAlert(getPairingCode(), 'Caregiver', 'All resolved', 'im_here');
                      setActiveAlerts([]);
                      try { localStorage.removeItem('beeyou_active_caregiver_alert'); } catch {}
                      setAlertHistoryList(getAlertHistory());
                      showNotification(t('All active alerts marked resolved.'));
                      playChime('tap');
                    }}
                    className="text-xs font-bold text-rose-800 bg-rose-200 hover:bg-rose-300 px-2.5 py-1 rounded-full cursor-pointer transition active:scale-95"
                  >
                    {t("Resolve All")} ({activeAlerts.length})
                  </button>
                )}
                <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full">
                  {t("Action Required")}
                </span>
              </div>
            </div>

            {activeAlerts.map((alert) => (
              <div key={alert.id} className="bg-white p-4 rounded-2xl border border-rose-200 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">{alert.label}</h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {alert.location ? `${t("Location:") || 'Location:'} ${alert.location}` : (alert.note || t('Help requested'))}
                      {alert.note && !alert.note.toLowerCase().includes('location') ? ` • ${alert.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400">
                      {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResolveAlert(alert.id)}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg transition"
                      title={t("Dismiss / Mark Resolved")}
                    >
                      {t("Resolve")}
                    </button>
                  </div>
                </div>

                {/* Delivery & Pipeline Status Badge */}
                <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-1.5 text-blue-700 font-bold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                    </span>
                    <span>{t("Delivered to Hub • Pending Caregiver Response")}</span>
                  </div>
                  <span className="text-slate-400 font-medium">{t("Auto-synced")}</span>
                </div>

                {/* Quick Reply & Custom Quick Replies */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-500">{t("Quick Reply:")}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddQuickReplyForAlertId(showAddQuickReplyForAlertId === alert.id ? null : alert.id);
                        setNewReplyLabel('');
                        setNewReplyText('');
                      }}
                      className="text-xs font-bold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 px-2.5 py-1 rounded-lg flex items-center justify-center cursor-pointer transition active:scale-95 shadow-2xs"
                    >
                      <span>{t("Add quick reply")}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Contextual quick replies */}
                    {getQuickRepliesForAlert(alert, t).map((reply) => {
                      const cleanLabel = reply.label.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\s]+/u, '');
                      return (
                        <button
                          key={reply.id}
                          type="button"
                          onClick={() => handleAcknowledgeAlert(alert.id, reply.text, reply.id)}
                          className={`px-3 py-1.5 rounded-xl font-black text-xs shadow-2xs cursor-pointer active:scale-95 transition flex items-center justify-center ${reply.className}`}
                        >
                          <span>{cleanLabel || reply.label}</span>
                        </button>
                      );
                    })}

                    {/* Custom quick replies */}
                    {caregiverResponses.filter((r) => r.isCustom).map((customResp) => (
                      <div key={customResp.id} className="inline-flex items-center bg-amber-50 hover:bg-amber-100/80 border border-amber-300 rounded-xl shadow-2xs overflow-hidden transition">
                        <button
                          type="button"
                          onClick={() => handleAcknowledgeAlert(alert.id, customResp.text, customResp.id)}
                          className="px-3 py-1.5 font-black text-xs text-amber-950 flex items-center justify-center cursor-pointer active:scale-95"
                          title={customResp.text}
                        >
                          <span>{customResp.label}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCaregiverResponse(customResp.id);
                            showNotification(t("Quick reply removed."));
                          }}
                          className="px-1.5 py-1.5 text-amber-600 hover:text-rose-600 hover:bg-rose-50 border-l border-amber-200 cursor-pointer transition"
                          title={t("Delete quick reply")}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Inline Add Quick Reply Panel */}
                  {showAddQuickReplyForAlertId === alert.id && (
                    <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200/90 space-y-2 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-amber-950">
                          {t("New Custom Quick Reply")}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddQuickReplyForAlertId(null)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">
                            {t("Button Short Label")}
                          </label>
                          <input
                            type="text"
                            value={newReplyLabel}
                            onChange={(e) => setNewReplyLabel(e.target.value)}
                            placeholder={t("e.g. 10 Minutes, On The Porch")}
                            className="w-full px-3 py-1.5 rounded-xl border border-amber-200 bg-white text-xs text-slate-900 outline-hidden focus:ring-2 focus:ring-amber-300 font-medium"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">
                            {t("Spoken Message (Sent to Child)")}
                          </label>
                          <input
                            type="text"
                            value={newReplyText}
                            onChange={(e) => setNewReplyText(e.target.value)}
                            placeholder={t("e.g. I am 10 minutes away, stay calm.")}
                            className="w-full px-3 py-1.5 rounded-xl border border-amber-200 bg-white text-xs text-slate-900 outline-hidden focus:ring-2 focus:ring-amber-300 font-medium"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddQuickReplyForAlertId(null)}
                          className="px-3 py-1 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                        >
                          {t("Cancel")}
                        </button>
                        <button
                          type="button"
                          disabled={!newReplyLabel.trim()}
                          onClick={() => {
                            if (!newReplyLabel.trim()) return;
                            addCaregiverResponse({
                              label: newReplyLabel.trim(),
                              text: (newReplyText.trim() || newReplyLabel.trim()),
                              emoji: '',
                              isCustom: true,
                            });
                            showNotification(t("New quick reply added."));
                            setNewReplyLabel('');
                            setNewReplyText('');
                            setShowAddQuickReplyForAlertId(null);
                            playChime('complete');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-black shadow-2xs active:scale-95 transition cursor-pointer"
                        >
                          {t("Save Quick Reply")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Direct Type Area */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = typedAlertReplies[alert.id]?.trim();
                    if (!text) return;
                    handleAcknowledgeAlert(alert.id, text, 'custom_typed');
                    setTypedAlertReplies((prev) => {
                      const next = { ...prev };
                      delete next[alert.id];
                      return next;
                    });
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-slate-100"
                >
                  <input
                    type="text"
                    value={typedAlertReplies[alert.id] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTypedAlertReplies((prev) => ({ ...prev, [alert.id]: val }));
                    }}
                    placeholder={`${t("Type a reply to")} ${alert.childName || childProfile.name || 'Child'}...`}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 outline-hidden focus:ring-2 focus:ring-amber-300 font-medium transition"
                  />
                  <button
                    type="submit"
                    disabled={!typedAlertReplies[alert.id]?.trim()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black flex items-center justify-center cursor-pointer shadow-2xs active:scale-95 transition shrink-0"
                  >
                    <span>{t("Send Reply")}</span>
                  </button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 sm:p-5 rounded-3xl bg-emerald-50/70 border-2 border-emerald-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-emerald-950">
                  {t("Real-Time Safety & Alert Center: All Clear")}
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-black uppercase tracking-wider">
                  {t("Active Listening")}
                </span>
              </div>
              <p className="text-xs text-emerald-800/80 font-medium mt-0.5">
                {connectionStatus.isConnected
                  ? `${t("Connected to")} ${childProfile.name} (${getPairingCode()}). ${t("Any urgent SOS or sensory alert will appear and sound here instantly.")}`
                  : `${t("Listening on code")} ${getPairingCode()}. ${t("Ready to receive instant help calls from")} ${childProfile.name}.`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleTriggerTestAlert}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs flex items-center justify-center cursor-pointer shadow-2xs active:scale-95 transition"
                title={t("Simulate receiving an alert immediately")}
              >
                <span>{t("Send Test Alert")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('alerts');
                  playChime('tap');
                }}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-100/50 text-emerald-900 border border-emerald-300 font-bold text-xs flex items-center justify-center cursor-pointer shadow-2xs active:scale-95 transition"
              >
                <span>{t("Alert Inbox & Log")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2.5 ROUTINE STEP ADHERENCE & TRANSITION TRACKING */}
      {(() => {
        const stats = getRoutineAdherenceStats ? getRoutineAdherenceStats() : null;
        if (!stats) return null;
        return (
          <div className="p-5 sm:p-6 rounded-3xl bg-white border-2 border-amber-200/90 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-600" />
                  <span>{t('Routine Adherence & Transition Tracking')}</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {t('Real-time step completion, low-spoon rest deferrals, and weekly momentum trends.')}
                </p>
              </div>

              {openPrintSchedule && (
                <button
                  type="button"
                  onClick={() => openPrintSchedule({ mode: 'iep-report', iepFormat: 'brief' })}
                  className="self-start sm:self-center px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black text-xs flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t('1-Page IEP Brief')}</span>
                </button>
              )}
            </div>

            {/* Adherence Metric Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200/80">
                <div className="text-[10px] uppercase font-black text-amber-800">{t('Today Completion')}</div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{stats.completionRatePercent}%</div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5">{stats.completedStepsToday} / {stats.totalStepsToday} {t('steps done')}</div>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-200/80">
                <div className="text-[10px] uppercase font-black text-emerald-800">{t('Weekly Momentum')}</div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  {routineStreakStats?.completedDaysThisWeek ?? 0} <span className="text-xs font-bold text-slate-400">/ 7 {t('days')}</span>
                </div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                  {routineStreakStats?.currentStreakDays ? `${routineStreakStats.currentStreakDays}-${t('day streak')}` : t('Building habit')}
                </div>
              </div>

              <div className="p-3 bg-sky-50/60 rounded-2xl border border-sky-200/80">
                <div className="text-[10px] uppercase font-black text-sky-800">{t('Routines Active')}</div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  {routines.filter((r) => r.steps && r.steps.length > 0 && r.steps.every((s) => s.completed)).length} / {routines.length}
                </div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5">{t('Daily schedules active')}</div>
              </div>

              <div className="p-3 bg-indigo-50/60 rounded-2xl border border-indigo-200/80">
                <div className="text-[10px] uppercase font-black text-indigo-800">{t('Rest Deferrals')}</div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{stats.skippedForRestStepsToday}</div>
                <div className="text-[10px] font-bold text-slate-500 mt-0.5">{t('Low-spoon deferred')}</div>
              </div>
            </div>

            {/* Skipped / Rest-Flagged Step Insights (For OTs & Caregivers) */}
            {stats.skippedStepsList.length > 0 ? (
              <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-rose-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>{t('Rest-Flagged Transitions Today')} ({stats.skippedStepsList.length})</span>
                </div>
                <p className="text-[11px] text-rose-800/80 font-medium">
                  {t('These steps were deferred to protect sensory spoons. Useful for speech therapists & occupational therapists to identify high-friction demands.')}
                </p>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {stats.skippedStepsList.map((item, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-rose-200 text-xs font-bold text-slate-800 shadow-2xs"
                    >
                      <RoutineStickerIcon emoji={item.stepEmoji} className="w-3.5 h-3.5 object-contain" />
                      <span>{item.stepTitle}</span>
                      <span className="text-[10px] font-semibold text-slate-400">({item.routineTitle})</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-[11px] font-medium text-slate-600 flex items-center justify-between">
                <span>{t('No steps flagged for rest fatigue today. Smooth executive functioning transitions observed.')}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. REMOTE ALERT & NUDGE DISPATCHER (CAREGIVER -> CHILD TABLET) */}
      <div data-tour="caregiver-nudges-grid" className="p-5 sm:p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">
              <span>{t("Send Instant Alert or Message to")} {childProfile.name}</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {t("Triggers an immediate spoken toast and visual alert card on the child's screen in real time.")}
            </p>
          </div>
        </div>

        {/* 1-Tap Quick Nudges Grid */}
        <div data-tour="nudges-grid-buttons" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { title: t('5-Min Warning'), text: t('5 minutes until we leave or change activity!'), iconSrc: '/assets/stickers/wall_clock.webp', bg: 'hover:bg-amber-50/70 border-amber-200' },
            { title: t('Meal / Snack Time'), text: t('Time for food or snack!'), iconSrc: '/assets/stickers/fork_knife.webp', bg: 'hover:bg-emerald-50/70 border-emerald-200' },
            { title: t('Medicine Time'), text: t('Time to take your scheduled medicine'), iconSrc: '/assets/stickers/pill_capsule.webp', bg: 'hover:bg-rose-50/70 border-rose-200' },
            { title: t("I'm On My Way"), text: t("Caregiver is on the way to pick you up"), iconSrc: '/assets/stickers/car_ride.webp', bg: 'hover:bg-indigo-50/70 border-indigo-200' },
            { title: t('Calm Breathing'), text: t("Let's take 3 slow, deep breaths together"), iconSrc: '/assets/stickers/wind_breeze.webp', bg: 'hover:bg-sky-50/70 border-sky-200' },
            { title: t('Proud of You'), text: t('Super proud of you! You are doing awesome'), iconSrc: '/assets/stickers/high_five_hands.webp', bg: 'hover:bg-purple-50/70 border-purple-200' },
            { title: t('Plans Changed'), text: t('Quick reminder: Our plans changed a little today'), iconSrc: '/assets/stickers/circular_arrow.webp', bg: 'hover:bg-amber-200 border-amber-200' },
            { title: t('Check In'), text: t('How are you feeling right now? Tap your feelings!'), iconSrc: '/assets/stickers/speech_bubble.webp', bg: 'hover:bg-blue-50/70 border-blue-200' },
          ].map((nudge, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendQuickNudge(nudge.title, nudge.text, nudge.iconSrc)}
              className={`p-3.5 rounded-2xl border text-left transition active:scale-95 cursor-pointer flex flex-col justify-between gap-2 shadow-2xs ${nudge.bg}`}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center p-0.5 shadow-2xs shrink-0">
                <img src={nudge.iconSrc} alt="" className="w-full h-full object-contain drop-shadow-2xs" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-900">{nudge.title}</h4>
                <p className="text-[11px] text-slate-500 font-medium leading-tight line-clamp-2 mt-0.5">{nudge.text}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Custom Caregiver Message Input */}
        <form data-tour="nudges-custom-input" onSubmit={handleSendCustomMessage} className="pt-2 flex items-center gap-2">
          <input
            type="text"
            value={customMsgText}
            onChange={(e) => setCustomMsgText(e.target.value)}
            placeholder={`${t("Type a custom spoken message to send to")} ${childProfile.name}${t("'s tablet...")}`}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 font-medium text-xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
          <button
            type="submit"
            disabled={!customMsgText.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center cursor-pointer shadow-xs active:scale-95 transition"
          >
            <span>{t("Send Alert")}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
