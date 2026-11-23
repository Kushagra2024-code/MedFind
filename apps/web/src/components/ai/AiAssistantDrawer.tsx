import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, ShieldAlert, Sparkles, User, RefreshCw } from 'lucide-react';
import { apiClient } from '../../lib/api';

interface ChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  isRefusal?: boolean;
}

export const AiAssistantDrawer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Namaste! I am your MediFind Assistant. Ask me anything about Jan Aushadhi Kendras (PMBJP), Ayushman Bharat (PM-JAY), or how to compare medicine generic alternatives.',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = input.trim();
    if (!query || loading) return;

    const userMsg: ChatMsg = {
      id: String(Date.now()),
      sender: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await apiClient.post<{
        reply: string;
        isRefusal?: boolean;
        intent?: string;
      }>('/ai/chat', { message: query });

      const assistantMsg: ChatMsg = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: response.reply,
        isRefusal: response.isRefusal,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: 'Jan Aushadhi Kendras (PMBJP) provide quality generic medicines at 50% to 90% cheaper rates than branded equivalents. You can search any medicine on MediFind to find validated substitutes.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl transition-all hover:scale-105 min-h-[44px]"
        aria-label="Open MediFind AI Assistant"
      >
        <Sparkles className="w-5 h-5 text-amber-300" />
        <span className="text-sm font-bold tracking-tight">AI Assistant</span>
      </button>

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-chat-title"
          className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[420px] h-[580px] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-200"
        >
          {/* Header */}
          <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 id="ai-chat-title" className="text-sm font-bold flex items-center gap-1.5">
                  MediFind Assistant <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <span className="text-[10px] text-emerald-300 font-medium">Grounded Healthcare & Scheme Guide</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close Assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Clinical Disclaimer Ribbon */}
          <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-1.5 text-[10px] text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
            <span>Informational only. Cannot diagnose medical conditions or prescribe dosages.</span>
          </div>

          {/* Message History */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs ${
                      isUser ? 'bg-slate-800 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div
                    className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-tr-none'
                        : msg.isRefusal
                        ? 'bg-amber-100/80 border border-amber-300 text-amber-950 font-medium rounded-tl-none'
                        : 'bg-white border border-slate-200 text-slate-800 shadow-sm rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 italic p-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                Assistant is thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] whitespace-nowrap">
            <button
              onClick={() => setInput('What is PMBJP Jan Aushadhi?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
            >
              What is PMBJP?
            </button>
            <button
              onClick={() => setInput('How to get Ayushman PM-JAY card?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
            >
              PM-JAY Eligibility
            </button>
            <button
              onClick={() => setInput('What does Tier A equivalence mean?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
            >
              Tier A Meaning
            </button>
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about schemes, generics, or prices..."
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center transition-colors min-w-[40px]"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
