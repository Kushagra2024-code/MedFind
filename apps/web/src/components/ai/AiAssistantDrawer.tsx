import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  X,
  ShieldAlert,
  Sparkles,
  User,
  RefreshCw,
  Database,
  ShoppingBag,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../lib/api';

interface ChatSourceCitation {
  name: string;
  detail: string;
  updatedAt: string;
}

interface ChatBasketCandidate {
  medicineId: string;
  brandName: string;
  genericLabel: string;
  mrpPaise: number;
  packSize: number;
}

interface ChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  isRefusal?: boolean;
  sources?: ChatSourceCitation[];
  basketCandidate?: ChatBasketCandidate;
}

export const AiAssistantDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Namaste! I am your MediFind Assistant connected to our live medicine, price, and PostGIS pharmacy database. Ask me to find generic substitutes, check PMBJP / PM-JAY schemes, or locate nearby verified stock.',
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

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({
        role: m.sender,
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await apiClient.post<{
        reply: string;
        isRefusal?: boolean;
        intent?: string;
        sources?: ChatSourceCitation[];
        basketCandidate?: ChatBasketCandidate;
      }>('/ai/chat', {
        message: query,
        history: historyPayload,
        context: {
          lat: 26.8467,
          lng: 80.9462,
          language: i18n.language === 'hi' ? 'hi' : 'en',
        },
      });

      const assistantMsg: ChatMsg = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: response.reply,
        isRefusal: response.isRefusal,
        sources: response.sources,
        basketCandidate: response.basketCandidate,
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

  const handleAddCandidateToBasket = (candidate: ChatBasketCandidate) => {
    setIsOpen(false);
    navigate('/calculator', {
      state: {
        prefillItems: [
          {
            ...candidate,
            monthlyUnits: 30,
          },
        ],
      },
    });
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white shadow-elevated transition-all hover:scale-105 min-h-[44px] border border-white/20"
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
          className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[430px] h-[600px] bg-white rounded-3xl border border-slate-200/90 shadow-elevated flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-200"
        >
          {/* Header */}
          <div className="bg-medical-hero text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 id="ai-chat-title" className="text-sm font-bold flex items-center gap-1.5">
                  MediFind Assistant <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <span className="text-[10px] text-emerald-200 font-medium">
                  Live DB Function Calling • Decisions Guarded
                </span>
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
                  <div className="max-w-[82%] space-y-1.5">
                    <div
                      className={`rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-slate-900 text-white rounded-tr-none'
                          : msg.isRefusal
                          ? 'bg-amber-100/80 border border-amber-300 text-amber-950 font-medium rounded-tl-none'
                          : 'bg-white border border-slate-200 text-slate-800 shadow-sm rounded-tl-none'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* Source Attribution */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-2.5 py-1.5 text-[10px] text-emerald-900 space-y-0.5">
                        <div className="font-bold flex items-center gap-1">
                          <Database className="w-3 h-3 text-emerald-700" />
                          <span>Verified Sources:</span>
                        </div>
                        {msg.sources.map((src, sIdx) => (
                          <div key={sIdx} className="text-emerald-800">
                            • {src.name} — {src.detail}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Direct Basket Optimizer Handoff */}
                    {msg.basketCandidate && !msg.isRefusal && (
                      <button
                        type="button"
                        onClick={() => handleAddCandidateToBasket(msg.basketCandidate!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add {msg.basketCandidate.brandName} to Basket Optimizer</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 italic p-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                Querying database &amp; verifying clinical safety...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] whitespace-nowrap">
            <button
              type="button"
              onClick={() => setInput('Find the cheapest verified generic for Glycomet 500 near me')}
              className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold transition-colors"
            >
              Cheapest Glycomet 500?
            </button>
            <button
              type="button"
              onClick={() => setInput('What is PMBJP Jan Aushadhi?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
            >
              What is PMBJP?
            </button>
            <button
              type="button"
              onClick={() => setInput('How to get Ayushman PM-JAY card?')}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition-colors"
            >
              PM-JAY Eligibility
            </button>
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about generics, nearby stock, or schemes..."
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
