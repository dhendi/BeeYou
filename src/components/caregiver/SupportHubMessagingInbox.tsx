import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Check, CheckCheck, AlertTriangle, AlertCircle, RefreshCw, Trash2, Heart, Shield } from 'lucide-react';
import { 
  SupportChatFeedItem, 
  getSupportChatHistory, 
  saveSupportChatItem, 
  clearSupportChatHistory 
} from '../../services/caregiver/caregiverStorage';
import { onCaregiverMessage, onCaregiverAlert, clearFirebaseMessagesForProfile } from '../../services/caregiver/caregiverPeerChannel';
import { CaregiverAlert } from '../../types';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';

interface SupportHubMessagingInboxProps {
  childName: string;
  profileId?: string;
  pairingCode: string;
  isSendingMsg: boolean;
  onSendMessage: (text: string, existingId?: string) => Promise<any>;
  alertHistory?: CaregiverAlert[];
  className?: string;
}

const QUICK_ENCOURAGEMENTS = [
  { label: 'Proud of you', text: 'Proud of you. Keep going.' },
  { label: 'Great focus', text: 'Great focus. You are doing well.' },
  { label: 'Deep breath', text: 'Take a slow, gentle breath. You got this.' },
  { label: 'Water break', text: 'Remember to take a sip of water.' },
  { label: "I'm on my way", text: "I'm on my way right now. Hold tight." },
];

export const SupportHubMessagingInbox: React.FC<SupportHubMessagingInboxProps> = ({
  childName,
  profileId = 'default',
  pairingCode,
  isSendingMsg,
  onSendMessage,
  alertHistory = [],
  className = '',
}) => {
  const [filter, setFilter] = useState<'all' | 'chat' | 'alerts'>('all');
  const [inputVal, setInputVal] = useState('');
  const [feedItems, setFeedItems] = useState<SupportChatFeedItem[]>([]);
  const [sendErrorNotice, setSendErrorNotice] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load and sync chat history for this specific profile
  useEffect(() => {
    const history = getSupportChatHistory(profileId);
    setFeedItems(history);
  }, [profileId, childName]);

  // Listen for real-time incoming messages with truthful profile attribution
  useEffect(() => {
    const unsubMsg = onCaregiverMessage((newMsg) => {
      if (newMsg && newMsg.text) {
        // Authoritative profile attribution:
        // Messages with unknown or missing attribution remain unassigned, never silently credited to the active child
        const eventProfileId = (newMsg.childProfileId || newMsg.profileId || '').trim();
        const targetPid = eventProfileId || 'unassigned';

        const item: SupportChatFeedItem = {
          id: newMsg.id || 'msg-' + Date.now(),
          type: 'message',
          senderRole: newMsg.senderRole || 'child',
          senderName: newMsg.senderName || childName,
          text: newMsg.text,
          timestamp: newMsg.timestamp || new Date().toISOString(),
          childProfileId: eventProfileId || undefined,
          profileId: targetPid,
          deliveryStatus: newMsg.deliveryStatus || 'delivered',
        };

        // Persist strictly to originating child's profile chat history (or unassigned bucket)
        saveSupportChatItem(targetPid, item);

        // Update active feed ONLY if the message authoritatively belongs to the actively viewed profile
        if (targetPid === profileId) {
          setFeedItems((prev) => {
            if (prev.some((p) => p.id === item.id)) return prev;
            return [...prev, item];
          });
        }
      }
    });

    const unsubAlert = onCaregiverAlert((alert) => {
      if (alert) {
        // Authoritative alert attribution:
        const eventProfileId = (alert.childProfileId || alert.profileId || '').trim();
        const targetPid = eventProfileId || 'unassigned';

        const item: SupportChatFeedItem = {
          id: 'alert-' + alert.id,
          type: 'alert',
          senderRole: 'child',
          senderName: alert.childName || childName,
          text: `${alert.label || 'SOS Alert'}${alert.note ? ` — ${alert.note}` : ''}`,
          alertId: alert.id,
          alertStatus: alert.status || 'active',
          timestamp: alert.timestamp || new Date().toISOString(),
          childProfileId: eventProfileId || undefined,
          profileId: targetPid,
        };

        saveSupportChatItem(targetPid, item);

        if (targetPid === profileId) {
          setFeedItems((prev) => {
            if (prev.some((p) => p.id === item.id)) return prev;
            return [...prev, item];
          });
        }
      }
    });

    return () => {
      unsubMsg();
      unsubAlert();
    };
  }, [profileId, childName]);

  // Auto-scroll chat box when new items arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [feedItems, filter]);

  const handleSendText = async (text: string, existingId?: string) => {
    const clean = text.trim();
    if (!clean) return;

    setSendErrorNotice(null);
    playChime('tap');
    triggerHaptic(20);

    const messageId = existingId || ('msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7));

    const newItem: SupportChatFeedItem = {
      id: messageId,
      type: 'message',
      senderRole: 'caregiver',
      senderName: t('Support Hub'),
      text: clean,
      timestamp: new Date().toISOString(),
      childProfileId: profileId,
      profileId,
      deliveryStatus: 'sending',
    };

    // Update in-memory state with 'sending' indicator
    setFeedItems((prev) => {
      const filtered = prev.filter((p) => p.id !== messageId);
      return [...filtered, newItem];
    });
    if (!existingId) {
      setInputVal('');
    }

    try {
      const result = await onSendMessage(clean, messageId);
      const isSuccess = !!result && result.deliveryStatus !== 'failed' && (result.deliveryStatus === 'sent_to_server' || result.deliveryStatus === 'delivered' || result.ok === true || result.success === true);
      const deliveryStatus = isSuccess ? (result.deliveryStatus || 'sent_to_server') : 'failed';
      const updatedItem: SupportChatFeedItem = {
        ...newItem,
        deliveryStatus,
      };

      saveSupportChatItem(profileId, updatedItem);
      setFeedItems((prev) => prev.map((p) => (p.id === messageId ? updatedItem : p)));

      if (deliveryStatus === 'failed') {
        setSendErrorNotice(t('Message delivery failed. Tap retry to resend.'));
      } else {
        playChime('complete');
      }
    } catch {
      const failedItem: SupportChatFeedItem = {
        ...newItem,
        deliveryStatus: 'failed',
      };
      saveSupportChatItem(profileId, failedItem);
      setFeedItems((prev) => prev.map((p) => (p.id === messageId ? failedItem : p)));
      setSendErrorNotice(t('Message delivery failed. Tap retry to resend.'));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendText(inputVal);
  };

  const handleClearHistory = async () => {
    const displayName = childName || t('this profile');
    const confirmed = window.confirm(
      t('Are you sure you want to clear chat and alert history for {name}? Unrelated family profiles will not be deleted.').replace('{name}', displayName)
    );
    if (!confirmed) return;

    clearSupportChatHistory(profileId);
    setFeedItems([]);
    playChime('clear');
    try {
      if (pairingCode) {
        await clearFirebaseMessagesForProfile(pairingCode, profileId);
      }
    } catch (err) {
      console.warn('Failed to clear profile messages from cloud:', err);
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const filteredItems = feedItems.filter((item) => {
    if (filter === 'chat') return item.type === 'message';
    if (filter === 'alerts') return item.type === 'alert';
    return true;
  });

  return (
    <div className={`p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 shadow-sm space-y-4 ${className}`}>
      {/* Header with Title and Filtering */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <MessageSquare className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>{t('Support Hub Activity & Messaging')}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 font-extrabold">
                {childName}
              </span>
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-slate-400 font-medium">
              {t('Private two-way chat stream with')} {childName}
            </p>
          </div>
        </div>

        {/* Filter Pills & Clear Action */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <div className="flex p-1 rounded-xl bg-stone-100 dark:bg-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-2xs'
                  : 'text-stone-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t('All')}
            </button>
            <button
              type="button"
              onClick={() => setFilter('chat')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'chat'
                  ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-2xs'
                  : 'text-stone-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t('Chat')}
            </button>
            <button
              type="button"
              onClick={() => setFilter('alerts')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'alerts'
                  ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-2xs'
                  : 'text-stone-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {t('Alerts')}
            </button>
          </div>

          {feedItems.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-stone-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 transition cursor-pointer"
              title={t('Clear history for this profile')}
              aria-label={t('Clear history for this profile')}
            >
              <Trash2 className="w-4 h-4 stroke-[2]" />
            </button>
          )}
        </div>
      </div>

      {sendErrorNotice && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{sendErrorNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSendErrorNotice(null)}
            className="text-stone-400 hover:text-stone-600 font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Scrollable Conversation Stream */}
      <div
        ref={scrollRef}
        className="h-64 sm:h-72 overflow-y-auto p-4 bg-stone-50/70 dark:bg-slate-950/40 rounded-2xl border border-stone-200/80 dark:border-slate-800 space-y-3.5 scroll-smooth shadow-inner"
      >
        {filteredItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400 dark:text-slate-500">
            <MessageSquare className="w-10 h-10 opacity-30 mb-2 stroke-[1.5]" />
            <p className="text-xs sm:text-sm font-bold text-stone-600 dark:text-slate-300">
              {t('No messages or alerts in this view.')}
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-500 max-w-xs mt-1">
              {t('Send a quick reassurance below to start the conversation!')}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            // 1. Alert Item (Centered Banner Card)
            if (item.type === 'alert') {
              const isResolved = item.alertStatus === 'resolved';
              return (
                <div
                  key={item.id}
                  className="flex flex-col items-center my-2.5 p-3 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-400/40 text-center max-w-md mx-auto shadow-2xs"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{item.senderName} • {item.text}</span>
                  </div>
                  <div className="flex items-center justify-between w-full mt-2 pt-1.5 border-t border-amber-400/20 text-[10px] text-stone-500 dark:text-slate-400 font-bold px-1">
                    <span>{formatTime(item.timestamp)}</span>
                    <span className={`px-2 py-0.5 rounded-md font-black uppercase text-[9px] ${
                      isResolved
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                        : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 animate-pulse'
                    }`}>
                      {isResolved ? t('Resolved') : t('Active Alert')}
                    </span>
                  </div>
                </div>
              );
            }

            // 2. Support Hub Sent Bubble (Right Side)
            if (item.senderRole === 'caregiver') {
              const status = item.deliveryStatus || 'sent_to_server';
              return (
                <div key={item.id} className="flex flex-col items-end gap-1 max-w-[85%] sm:max-w-[75%] ml-auto">
                  <div className={`px-4 py-2.5 rounded-2xl rounded-br-xs text-slate-950 font-black text-xs sm:text-sm shadow-xs break-words text-left ${
                    status === 'failed'
                      ? 'bg-rose-100 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950'
                  }`}>
                    {item.text}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-stone-400 dark:text-slate-500 px-1">
                    <span>{formatTime(item.timestamp)}</span>
                    {status === 'sending' && (
                      <span className="text-amber-600 dark:text-amber-400 animate-pulse">
                        {t('Sending...')}
                      </span>
                    )}
                    {status === 'sent_to_server' && (
                      <span className="flex items-center gap-1 text-stone-500 dark:text-slate-400">
                        <Check className="w-3 h-3 text-stone-400 inline" />
                        <span>{t('Sent to server')}</span>
                      </span>
                    )}
                    {status === 'delivered' && (
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCheck className="w-3 h-3 text-emerald-600 inline" />
                        <span>{t('Delivered')}</span>
                      </span>
                    )}
                    {status === 'failed' && (
                      <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-extrabold">
                        <AlertCircle className="w-3 h-3 text-rose-600 inline" />
                        <span>{t('Failed')}</span>
                        <button
                          type="button"
                          onClick={() => handleSendText(item.text, item.id)}
                          className="ml-1 underline cursor-pointer text-amber-600 hover:text-amber-700 dark:text-amber-400"
                        >
                          {t('Retry')}
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            // 3. Learner / Incoming Bubble (Left Side)
            return (
              <div key={item.id} className="flex items-end gap-2 max-w-[85%] sm:max-w-[75%] mr-auto">
                <div className="w-8 h-8 rounded-2xl bg-amber-100 dark:bg-amber-950/70 border border-amber-400/80 flex items-center justify-center text-xs font-black text-amber-900 dark:text-amber-200 shrink-0 shadow-2xs">
                  {item.senderName.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col items-start gap-1">
                  <div className="px-4 py-2.5 rounded-2xl rounded-bl-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-stone-200/90 dark:border-slate-700 font-extrabold text-xs sm:text-sm shadow-2xs break-words">
                    {item.text}
                  </div>
                  <span className="text-[10px] font-bold text-stone-400 dark:text-slate-500 px-1">
                    {item.senderName} • {formatTime(item.timestamp)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 1-Tap Quick Encouragements Bar */}
      <div>
        <span className="text-[11px] font-black uppercase tracking-wider text-stone-500 dark:text-stone-400 block mb-2">
          {t('Send Quick Reassurance')}:
        </span>
        <div className="flex flex-wrap gap-2">
          {QUICK_ENCOURAGEMENTS.map((enc, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendText(enc.text)}
              disabled={isSendingMsg}
              className="px-3 py-1.5 rounded-xl bg-stone-50 hover:bg-amber-50 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700 text-xs font-extrabold text-slate-800 dark:text-slate-100 transition active:scale-95 cursor-pointer shadow-2xs hover:border-amber-400 disabled:opacity-50"
            >
              {enc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Chat Composer */}
      <form onSubmit={handleSubmit} className="flex gap-2 pt-1">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={`${t('Write a message to')} ${childName}...`}
          className="flex-1 px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button
          type="submit"
          disabled={!inputVal.trim() || isSendingMsg}
          className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-xs disabled:cursor-not-allowed"
        >
          <span>{t('Send')}</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
