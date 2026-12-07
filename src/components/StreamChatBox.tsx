import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ChevronDown, ChevronUp, Eye, Users } from 'lucide-react';
import type { StreamChatMessage } from '../types/game';
import type { TranslationDict } from '../i18n/translations';
import { sanitizeChatInput, MAX_CHAT_LENGTH } from '../utils/security';

interface StreamChatBoxProps {
  messages: StreamChatMessage[];
  onSendMessage: (text: string) => void;
  pvpActive: boolean;
  racersCount?: number;
  spectatorsCount?: number;
  t: TranslationDict;
}

const QUICK_REACTIONS = ['🦎', '🚀', '🔥', '💎', '💀'];

export const StreamChatBox: React.FC<StreamChatBoxProps> = ({
  messages,
  onSendMessage,
  pvpActive,
  racersCount = 1,
  spectatorsCount = 0,
  t,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastSentAtRef = useRef<number>(0);

  useEffect(() => {
    if (listRef.current && !collapsed) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, collapsed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sanitizeChatInput(input, lastSentAtRef.current, Date.now());
    if (!res.ok) return;
    lastSentAtRef.current = Date.now();
    onSendMessage(res.text);
    setInput('');
  };

  const getRoleBadge = (role: StreamChatMessage['role']) => {
    switch (role) {
      case 'HOST':
        return {
          label: t.chat.hostBadge,
          cls: 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]',
        };
      case 'RACER':
        return {
          label: t.chat.racerBadge,
          cls: 'bg-[#9333ea]/25 border-purple-400 text-purple-200',
        };
      case 'SPECTATOR':
        return {
          label: t.chat.spectatorBadge,
          cls: 'bg-cyan-500/20 border-cyan-400 text-cyan-300',
        };
      default:
        return {
          label: t.chat.systemBadge,
          cls: 'bg-amber-500/20 border-amber-400 text-amber-300',
        };
    }
  };

  return (
    <section className="pixel-box bg-[#0f172a] border-2 border-[#22c55e]/60 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#090d16] border-b border-slate-800">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#22c55e]" />
          <span className="font-pixel text-[10px] sm:text-[11px] text-white">
            {t.chat.title}
          </span>
          <span className="px-1.5 py-0.5 text-[9px] font-bold bg-rose-600/90 text-white flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            {t.chat.live}
          </span>
          {pvpActive && (
            <div className="flex items-center gap-2 text-[10px] text-slate-300 ml-1">
              <span className="flex items-center gap-1 text-[#22c55e] font-bold">
                <Users className="h-3 w-3" /> {racersCount}/5
              </span>
              <span className="flex items-center gap-1 text-cyan-300 font-bold">
                <Eye className="h-3 w-3" /> {spectatorsCount}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://t.me/geckodashdotfun"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1 text-[10px] font-bold border border-sky-500/50 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 hover:text-sky-200 transition shrink-0"
          >
            {t.community.findRivalsTg} ↗
          </a>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="px-2 py-1 text-[10px] font-bold border border-slate-700 bg-slate-900 text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>{t.chat.expand}</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>{t.chat.collapse}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3 space-y-2.5">
          {/* Messages Feed */}
          <div
            ref={listRef}
            className="h-40 sm:h-44 overflow-y-auto bg-[#090d16] border border-slate-800 p-2 space-y-1.5 text-xs"
          >
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[11px] text-slate-500">
                {t.chat.empty}
              </div>
            ) : (
              messages.map((msg) => {
                const badge = getRoleBadge(msg.role);
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-1.5 leading-snug ${
                      msg.role === 'SYSTEM'
                        ? 'bg-amber-500/5 border-l-2 border-amber-400 pl-1.5 py-0.5'
                        : ''
                    }`}
                  >
                    <span
                      className={`px-1 py-0.2 text-[8px] font-bold border shrink-0 mt-0.5 ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    <span
                      className="font-bold shrink-0"
                      style={{ color: msg.geckoColor || '#22c55e' }}
                    >
                      {msg.sender}:
                    </span>
                    <span className="text-slate-200 break-words">{msg.text}</span>
                  </div>
                );
              })
            )}
          </div>

          {/* 1-Click Reactions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  const res = sanitizeChatInput(emoji, lastSentAtRef.current, Date.now());
                  if (!res.ok) return;
                  lastSentAtRef.current = Date.now();
                  onSendMessage(res.text);
                }}
                className="px-2 py-1 text-xs bg-[#090d16] border border-slate-700 hover:border-[#22c55e] hover:bg-emerald-950/30 transition cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              maxLength={MAX_CHAT_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chat.placeholder}
              className="flex-1 bg-[#090d16] border-2 border-slate-700 focus:border-[#22c55e] outline-none px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-3 py-1.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t.chat.send}</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
