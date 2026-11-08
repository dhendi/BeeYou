import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, CheckCheck, AlertTriangle, Trash2, Heart, Shield, Sparkles } from 'lucide-react';
import { 
  SupportChatFeedItem, 
  getSupportChatHistory, 
  saveSupportChatItem, 
  clearSupportChatHistory 
} from '../../services/caregiver/caregiverStorage';
import { onCaregiverMessage, onCaregiverAlert } from '../../services/caregiver/caregiverPeerChannel';
import { CaregiverAlert } from '../../types';
import { playChime } from '../../utils/audio';
import { triggerHaptic } from '../../services/haptics';
import { t } from '../../services/translator';

interface SupportHubMessagingInboxProps {
  childName: string;
  profileId?: string;
  pairingCode: string;
  isSendingMsg: boolean;
  onSendMessage: (text: string) => Promise<void>;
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
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load and sync chat history for this specific profile
  useEffect(() => {
    const history = getSupportChatHistory(profileId);
    if (history.length > 0) {
      setFeedItems(history);
    } else {
      // Seed initial welcoming entries if empty
      const initialItems: SupportChatFeedItem[] = [
        {
          id: 'welcome-alert-1',
          type: 'alert',
          senderRole: 'child',
          senderName: childName,
          text: `${t('Checked in')}: ${t('Comfort Zone')}`,
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          alertStatus: 'resolved',
        },
        {
          id: 'welcome-msg-1',
          type: 'message',
          senderRole: 'caregiver',
          senderName: t('Support Hub'),
          text: t('Proud of you. Keep going.'),
          timestamp: new Date(Date.now() - 3500000).toISOString(),
        },
      ];
      setFeedItems(initialItems);
      initialItems.forEach((it) => saveSupportChatItem(profileId, it));
    }
  }, [profileId, childName]);

  // Listen for real-time incoming messages from the learner
  useEffect(() => {
    const unsubMsg = onCaregiverMessage((newMsg) => {
      if (newMsg && newMsg.text) {
        const item: SupportChatFeedItem = {
          id: newMsg.id || 'msg-' + Date.now(),
          type: 'message',
          senderRole: newMsg.senderRole || 'child',
          senderName: newMsg.senderName || childName,
          text: newMsg.text,
          timestamp: newMsg.timestamp || new Date().toISOString(),
        };
        saveSupportChatItem(profileId, item);
        setFeedItems((prev) => {
          if (prev.some((p) => p.id === item.id)) return prev;
          return [...prev, item];
        });
      }
    });

    const unsubAlert = onCaregiverAlert((alert) => {
      if (alert) {
        const item: SupportChatFeedItem = {
          id: 'alert-' + alert.id,
          type: 'alert',
          senderRole: 'child',
          senderName: alert.childName || childName,
          text: `${alert.label || 'SOS Alert'}${alert.notes ? ` — ${alert.notes}` : ''}`,
          alertId: alert.id,
          alertStatus: alert.status || 'active',
          timestamp: alert.timestamp || new Date().toISOString(),
        };
        saveSupportChatItem(profileId, item);
        setFeedItems((prev) => {
          if (prev.some((p) => p.id === item.id)) return prev;
          return [...prev, item];
        });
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

  const handleSendText = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    playChime('complete');
    triggerHaptic(20);

    const newItem: SupportChatFeedItem = {
      id: 'msg-' + Date.now(),
      type: 'message',
      senderRole: 'caregiver',
      senderName: t('Support Hub'),
      text: clean,
      timestamp: new Date().toISOString(),
    };

    saveSupportChatItem(profileId, newItem);
    setFeedItems((prev) => [...prev, newItem]);
    setInputVal('');

    await onSendMessage(clean);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendText(inputVal);
  };

  const handleClearHistory = () => {
    if (window.confirm(t('Are you sure you want to clear chat and alert history for this profile?'))) {
      clearSupportChatHistory(profileId);
      setFeedItems([]);
      playChime('clear');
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

  const chatCount = feedItems.filter((it) => it.type === 'message').length;
  const alertCount = feedItems.filter((it) => it.type === 'alert').length;

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-stone-200/80 dark:border-slate-800 shadow-sm space-y-4 ${className}`}>
      
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-300/60 dark:border-amber-700/60 shadow-2xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {t('Support Hub Inbox')} • <span className="text-amber-600 dark:text-amber-400">{childName}</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t('Live')}
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">
              {t('History of chats, quick encouragements, and sensory alerts')}
            </p>
          </div>
        </div>

        {/* Filter Pills & Clear Action */}
        <div className="flex items-center gap-1.5 self-start sm:self-center">
          <div className="inline-flex items-center p-0.5 bg-stone-100 dark:bg-slate-800 rounded-xl text-xs font-bold border border-stone-200/60 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                  : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
              }`}
            >
              {t('All')} ({feedItems.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('chat')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                filter === 'chat'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                  : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
              }`}
            >
              {t('Chats')} ({chatCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('alerts')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                filter === 'alerts'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                  : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
              }`}
            >
              {t('Alerts')} ({alertCount})
            </button>
          </div>

          {feedItems.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-400 hover:text-rose-500 transition-colors cursor-pointer"
              title={t('Clear history')}
              aria-label={t('Clear history')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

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
              return (
                <div key={item.id} className="flex flex-col items-end gap-1 max-w-[85%] sm:max-w-[75%] ml-auto">
                  <div className="px-4 py-2.5 rounded-2xl rounded-br-xs bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs sm:text-sm shadow-xs break-words text-left">
                    {item.text}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-stone-400 dark:text-slate-500 px-1">
                    <span>{formatTime(item.timestamp)}</span>
                    <CheckCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 inline" />
                    <span>{t('Delivered')}</span>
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
          disabled={isSendingMsg || !inputVal.trim()}
          className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t('Send')}</span>
        </button>
      </form>

    </div>
  );
};
