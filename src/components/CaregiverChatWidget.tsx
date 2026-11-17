import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  Send,
  Zap,
  AlertCircle,
  Wind,
  CheckCircle2,
  Heart,
  ArrowRight,
  Check,
} from 'lucide-react';
import {
  sendCaregiverAlert,
  sendCaregiverMessage,
  getPairingCode,
  getSupportChatHistory,
  saveSupportChatItem,
  onCaregiverMessage,
  onCaregiverAlert,
  SupportChatFeedItem,
} from '../services/caregiverSync';
import { playChime } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { t } from '../services/translator';

interface CaregiverChatWidgetProps {
  isFullWidth?: boolean;
  cardClass?: string;
  onOpenHub: () => void;
}

export const CaregiverChatWidget: React.FC<CaregiverChatWidgetProps> = ({
  isFullWidth = false,
  cardClass = '',
  onOpenHub,
}) => {
  const { childProfile, activeProfileId } = useApp();

  const profileId = activeProfileId || (childProfile as any)?.id || undefined;
  const childName = childProfile?.name || 'Child';

  // Load chat history
  const [chatFeed, setChatFeed] = useState<SupportChatFeedItem[]>(() => {
    try {
      const history = getSupportChatHistory(profileId || 'unassigned');
      if (history && history.length > 0) return history;
    } catch {}
    return [];
  });

  // Reload history whenever profileId switches to prevent cross-profile message persistence
  useEffect(() => {
    try {
      const history = getSupportChatHistory(profileId || 'unassigned');
      setChatFeed(history && history.length > 0 ? history : []);
    } catch {
      setChatFeed([]);
    }
  }, [profileId]);

  const [chatInput, setChatInput] = useState('');
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll when chat messages update
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatFeed]);

  // Sync incoming caregiver messages, alerts, and local events
  useEffect(() => {
    const unsubMsg = onCaregiverMessage((msg) => {
      if (!msg || !msg.text) return;
      const msgPid = msg.childProfileId || (msg as any).profileId || undefined;
      // Multi-child isolation: ignore messages intended for another sibling
      if (profileId && msgPid && msgPid !== profileId) {
        return;
      }
      const targetStoreId = msgPid || 'unassigned';
      const timeStr = msg.timestamp
        ? new Date(msg.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        : new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const newItem: SupportChatFeedItem = {
        id: msg.id || `msg-${Date.now()}`,
        type: 'message',
        senderRole: msg.senderRole || 'caregiver',
        senderName: msg.senderName || 'Caregiver',
        text: msg.text,
        timestamp: timeStr,
        childProfileId: msgPid || undefined,
        profileId: msgPid || undefined,
      };
      saveSupportChatItem(targetStoreId, newItem);
      // Strict child feed filtering: unattributed events do not enter a child-specific feed
      if (profileId ? msgPid === profileId : !msgPid) {
        setChatFeed((prev) => {
          if (prev.some((p) => p.id === newItem.id || (p.text === newItem.text && p.senderRole === newItem.senderRole))) return prev;
          return [...prev, newItem];
        });
      }
    });

    const unsubAlert = onCaregiverAlert((alert) => {
      if (!alert) return;
      const alertPid = alert.childProfileId || alert.profileId || undefined;
      // Multi-child isolation: ignore alerts for another sibling
      if (profileId && alertPid && alertPid !== profileId) {
        return;
      }
      const targetStoreId = alertPid || 'unassigned';
      const timeStr = alert.timestamp
        ? new Date(alert.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        : new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const alertItem: SupportChatFeedItem = {
        id: alert.id ? `alert-${alert.id}` : `alert-${Date.now()}`,
        type: 'alert',
        senderRole: 'child',
        senderName: alert.childName || childName || 'Child',
        text: `${alert.emoji ? alert.emoji + ' ' : '🚨 '}${alert.label || 'Help Alert'}${alert.location ? ` (📍 ${alert.location.charAt(0).toUpperCase() + alert.location.slice(1)})` : ''}`,
        timestamp: timeStr,
        alertId: alert.alertId || alert.id,
        alertStatus: alert.status || 'active',
        childProfileId: alertPid || undefined,
        profileId: alertPid || undefined,
      };
      saveSupportChatItem(targetStoreId, alertItem);
      // Strict child feed filtering: unattributed events do not enter a child-specific feed
      if (profileId ? alertPid === profileId : !alertPid) {
        setChatFeed((prev) => {
          if (prev.some((p) => p.id === alertItem.id || (p.alertId && p.alertId === alertItem.alertId && p.timestamp === alertItem.timestamp))) return prev;
          return [...prev, alertItem];
        });
      }
    });

    const handleChatUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<SupportChatFeedItem>;
      if (customEvent.detail) {
        const itemPid = customEvent.detail.childProfileId || customEvent.detail.profileId || undefined;
        // Strict child feed filtering for local custom events
        if (profileId ? itemPid === profileId : !itemPid) {
          setChatFeed((prev) => {
            if (prev.some((p) => p.id === customEvent.detail.id)) return prev;
            return [...prev, customEvent.detail];
          });
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beeyou_support_chat_updated', handleChatUpdated);
    }

    return () => {
      unsubMsg();
      unsubAlert();
      if (typeof window !== 'undefined') {
        window.removeEventListener('beeyou_support_chat_updated', handleChatUpdated);
      }
    };
  }, [profileId, childName]);

  // Send 1-tap quick alert
  const handleSendAlert = async (
    alertType: 'need_help' | 'need_break' | 'all_done' | 'love_you',
    messageText: string,
    sound: 'alert' | 'tap' | 'complete' = 'tap'
  ) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const code = getPairingCode();

    playChime(sound);
    triggerHaptic(alertType === 'need_help' ? 'warning' : 'light', true);

    const chatItem: SupportChatFeedItem = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: alertType === 'need_help' ? 'alert' : 'message',
      senderRole: 'child',
      senderName: childName,
      text: messageText,
      timestamp: timeStr,
      alertId: alertType,
      childProfileId: profileId,
      profileId: profileId,
    };

    setChatFeed((prev) => {
      const updated = [...prev, chatItem];
      saveSupportChatItem(profileId || 'unassigned', chatItem);
      return updated;
    });

    if (alertType === 'need_help') {
      await sendCaregiverAlert({
        id: `alert-${Date.now()}`,
        childName,
        childProfileId: profileId,
        profileId: profileId,
        emotion: 'overwhelmed' as any,
        alertId: 'need_help',
        label: messageText,
        emoji: '',
        note: '1-Tap Help Alert from Chat Widget',
      });
      setSentNotice(t('Help SOS alert sent to Caregiver!'));
    } else {
      await sendCaregiverMessage(code, messageText, childName, '', undefined, 'child', profileId);
      setSentNotice(t('Message delivered to Support Hub!'));
    }

    setTimeout(() => setSentNotice(null), 3000);
  };

  // Send custom typed chat message
  const handleSendCustomMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    await handleSendAlert('love_you', text, 'tap');
  };

  return (
    <div
      className={`w-full h-full ${cardClass} flex flex-col justify-between gap-3 text-left p-3.5 sm:p-4 rounded-3xl transition-all hover:shadow-md overflow-hidden bg-white/90 dark:bg-slate-900/90`}
    >
      {/* 1. Header: Chat Identity, Status & Full Hub Link */}
      <div className="flex items-center justify-between w-full gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 dark:bg-rose-400/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-2xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            {/* Live pulsing online dot */}
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white dark:border-slate-900" />
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-sm sm:text-base leading-snug truncate text-slate-900 dark:text-slate-100">
              {t('Caregiver Chat')}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 truncate">
                {t('Support Hub Connected')}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenHub}
          className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-900 dark:text-amber-200 text-xs font-black transition-all active:scale-95 cursor-pointer shrink-0 flex items-center gap-1 shadow-2xs"
          title={t('Open full messaging and alert history')}
        >
          <span>{t('Open Hub')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Interactive Chat Stream (Feed) */}
      <div className="w-full bg-slate-100/70 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2 max-h-[160px] overflow-y-auto no-scrollbar shadow-inner">
        {chatFeed.length === 0 ? (
          <div className="py-4 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
            {t('No messages yet. Send a quick note below!')}
          </div>
        ) : (
          chatFeed.slice(-10).map((msg) => {
            const isCaregiver = msg.senderRole === 'caregiver' || msg.senderRole === 'system';
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${
                  isCaregiver ? 'items-start self-start' : 'items-end self-end'
                } animate-in fade-in duration-150`}
              >
                <span className="text-[9.5px] font-bold text-slate-400 dark:text-slate-500 mb-0.5 px-1">
                  {isCaregiver ? `${msg.senderName} • ${msg.timestamp}` : `${msg.timestamp} • ✓✓`}
                </span>
                <div
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold shadow-2xs leading-relaxed ${
                    isCaregiver
                      ? 'rounded-tl-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/60 dark:border-slate-700/60'
                      : msg.alertId === 'need_help'
                      ? 'rounded-tr-xs bg-rose-600 text-white border border-rose-700 shadow-rose-200 dark:shadow-none'
                      : msg.alertId === 'need_break'
                      ? 'rounded-tr-xs bg-purple-600 text-white border border-purple-700'
                      : msg.alertId === 'all_done'
                      ? 'rounded-tr-xs bg-emerald-600 text-white border border-emerald-700'
                      : 'rounded-tr-xs bg-indigo-600 text-white border border-indigo-700'
                  }`}
                >
                  {t(msg.text)}
                </div>
              </div>
            );
          })
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* 3. Instant 1-Tap Alerts Bar */}
      <div className="w-full space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-500" />
            <span>{t('Instant 1-Tap Alerts')}</span>
          </span>
          {sentNotice && (
            <span className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 animate-in fade-in duration-150">
              <Check className="w-3 h-3 stroke-[3]" />
              <span>{sentNotice}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {/* 1. Need Help (Urgent SOS) */}
          <button
            type="button"
            onClick={() => handleSendAlert('need_help', 'I need help right now!', 'alert')}
            className="px-2.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-2xs"
            title={t('Send emergency SOS alert to caregiver')}
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span className="truncate">{t('Need Help')}</span>
          </button>

          {/* 2. Need Break */}
          <button
            type="button"
            onClick={() => handleSendAlert('need_break', 'I need a quiet break.', 'tap')}
            className="px-2.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-2xs"
            title={t('Request a calming sensory break')}
          >
            <Wind className="w-3.5 h-3.5 text-purple-600 shrink-0" />
            <span className="truncate">{t('Need Break')}</span>
          </button>

          {/* 3. All Done */}
          <button
            type="button"
            onClick={() => handleSendAlert('all_done', 'All done with current task!', 'complete')}
            className="px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-2xs"
            title={t('Notify that task is finished')}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{t('All Done')}</span>
          </button>

          {/* 4. Love You */}
          <button
            type="button"
            onClick={() => handleSendAlert('love_you', 'Thinking of you! Love you.', 'tap')}
            className="px-2.5 py-2 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-300 dark:border-pink-800 text-pink-700 dark:text-pink-300 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-2xs"
            title={t('Send a sweet check-in note')}
          >
            <Heart className="w-3.5 h-3.5 text-pink-600 shrink-0" />
            <span className="truncate">{t('Love You')}</span>
          </button>
        </div>
      </div>

      {/* 4. Quick Chat Input Bar */}
      <form onSubmit={handleSendCustomMessage} className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={t('Type a quick message...')}
          className="flex-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
        />
        <button
          type="submit"
          disabled={!chatInput.trim()}
          className="w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all shadow-xs"
          title={t('Send message')}
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
