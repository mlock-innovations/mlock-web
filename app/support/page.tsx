'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { api } from '@/lib/api';
import {


  ArrowLeft,
  Send,
  Loader2,
  Bot,
  Sparkles,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Message {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ChatResponse {
  response: string;
  conversation_id: string;
}

interface HistoryResponse {
  conversation_id: string;
  messages: Message[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-end',
      gap: '8px',
      marginBottom: '12px',
    }}>
      {/* Avatar — only for assistant */}
      {!isUser && (
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '10px',
          background: 'var(--blue)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Bot size={14} color="#fff" />
        </div>
      )}

      <div style={{ maxWidth: '75%' }}>
        {/* Bubble */}
        <div style={{
          padding: '10px 14px',
          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          background: isUser ? 'var(--blue)' : '#fff',
          border: isUser ? 'none' : '1px solid rgba(0,0,0,0.07)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          <p style={{
            fontSize: '13px',
            lineHeight: 1.5,
            color: isUser ? '#fff' : 'var(--black)',
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}>
            {message.content}
          </p>
        </div>
        {/* Time */}
        <p style={{
          fontSize: '10px',
          color: '#9ca3af',
          marginTop: '3px',
          textAlign: isUser ? 'right' : 'left',
          paddingLeft: isUser ? 0 : '4px',
          paddingRight: isUser ? '4px' : 0,
        }}>
          {formatTime(message.created_at)}
        </p>
      </div>
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', marginBottom: '12px' }}>
      <div style={{
        width: '28px', height: '28px', borderRadius: '10px',
        background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Bot size={14} color="#fff" />
      </div>
      <div style={{
        padding: '12px 16px',
        borderRadius: '18px 18px 18px 4px',
        background: '#fff',
        border: '1px solid rgba(0,0,0,0.07)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: '#9ca3af',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}

// ─── Quick replies ────────────────────────────────────────────────────────────

const QUICK_REPLIES = [
  'What is my wallet balance?',
  'Show my active booking',
  'How do I unlock my locker?',
  'I need a refund',
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SupportPage() {
  const router = useRouter();
  const { token, userId, ready } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  // Load conversation history from sessionStorage (per-session conversation)
  const loadHistory = useCallback(async () => {
    if (!token || !userId) return;
    const savedConvId = sessionStorage.getItem('mlock_conv_id');
    if (!savedConvId) {
      setLoadingHistory(false);
      return;
    }
    try {
      const data = await api.get<HistoryResponse>(
        `/api/v1/ai/chat/history?conversation_id=${savedConvId}`,
        token ?? undefined
      );
      if (data.messages && data.messages.length > 0) {
        // Deduplicate — backend sometimes stores duplicates
        const seen = new Set<string>();
        const deduped = data.messages.filter(m => {
          const key = `${m.role}:${m.content}:${m.created_at}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setMessages(deduped);
        setConversationId(savedConvId);
      }
    } catch {
      // History unavailable — start fresh
    } finally {
      setLoadingHistory(false);
    }
  }, [token, userId]);

  useEffect(() => {
    if (ready && token && userId) {
      loadHistory();
    }
  }, [ready, token, userId, loadHistory]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending || !token || !userId) return;

    const userMessage: Message = {
      role: 'user',
      content: text.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setSending(true);

    try {
      const body: { message: string; conversation_id?: string } = {
        message: text.trim(),
      };
      if (conversationId) body.conversation_id = conversationId;

      const data = await api.post<ChatResponse>(
        '/api/v1/ai/chat',
        body,
        token ?? undefined
      );

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        created_at: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
        sessionStorage.setItem('mlock_conv_id', data.conversation_id);
      }
    } catch {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I am having trouble connecting right now. Please try again in a moment.',
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = () => sendMessage(input);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--gray-light)' }}>
        <Loader2 size={20} color="#9ca3af" style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--gray-light)', maxWidth: '560px', margin: '0 auto' }}>

      {/* Header */}
      <div style={{
        background: '#fff',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
        flexShrink: 0,
        zIndex: 10,
      }}>
        <div style={{ padding: '0 20px', height: '56px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => router.back()}
            style={{ width: '32px', height: '32px', borderRadius: '50%', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
          >
            <ArrowLeft size={16} color="#6b7280" />
          </button>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Sparkles size={16} color="#fff" />
          </div>
          <div>
            <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--black)', lineHeight: 1.2 }}>MLock Assistant</p>
            <p style={{ fontSize: '11px', color: '#10b981' }}>Online</p>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px' }}>

        {loadingHistory && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
            <Loader2 size={16} color="#9ca3af" style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        )}

        {/* Welcome message if no history */}
        {!loadingHistory && messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 16px 24px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '18px', background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Sparkles size={24} color="#fff" />
            </div>
            <p style={{ fontSize: '16px', fontWeight: 600, color: 'var(--black)', marginBottom: '6px' }}>Hi, I am your MLock Assistant</p>
            <p style={{ fontSize: '13px', color: 'var(--gray)', lineHeight: 1.5 }}>
              I can help you with bookings, payments, wallet balance, and locker access.
            </p>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}

        {/* Typing indicator */}
        {sending && <TypingIndicator />}

        <div ref={bottomRef} />
      </div>

      {/* Quick replies — show only when no messages yet */}
      {!loadingHistory && messages.length === 0 && (
        <div style={{ padding: '0 16px 12px', display: 'flex', gap: '8px', overflowX: 'auto', flexShrink: 0 }}>
          {QUICK_REPLIES.map(q => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              style={{
                padding: '8px 14px',
                borderRadius: '20px',
                border: '1px solid rgba(0,113,227,0.2)',
                background: 'rgba(0,113,227,0.04)',
                color: 'var(--blue)',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div style={{
        background: '#fff',
        borderTop: '1px solid rgba(0,0,0,0.06)',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexShrink: 0,
      }}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask me anything..."
          disabled={sending}
          style={{
            flex: 1,
            padding: '10px 16px',
            borderRadius: '24px',
            border: '1px solid rgba(0,0,0,0.1)',
            background: 'var(--gray-light)',
            fontSize: '13px',
            color: 'var(--black)',
            outline: 'none',
            opacity: sending ? 0.6 : 1,
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={sending || !input.trim()}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: input.trim() && !sending ? 'var(--blue)' : 'rgba(0,0,0,0.08)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: input.trim() && !sending ? 'pointer' : 'default',
            flexShrink: 0,
            transition: 'background 0.15s',
          }}
        >
          {sending
            ? <Loader2 size={16} color="#9ca3af" style={{ animation: 'spin 1s linear infinite' }} />
            : <Send size={16} color={input.trim() ? '#fff' : '#9ca3af'} />
          }
        </button>
      </div>

      {/* Bounce animation */}
      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
      `}</style>
    </div>
  );
}
