import React, { useState } from 'react';
import { Transaction } from '../types';
import { copy } from '../utils/translations';
import { getFinancialAdvice } from '../services/geminiService';
import { X, Sparkles, Send, Loader2, Bot, User, HelpCircle } from 'lucide-react';

interface FinancialAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  authToken: string;
}

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export const FinancialAdvisorModal: React.FC<FinancialAdvisorModalProps> = ({
  isOpen,
  onClose,
  transactions,
  authToken,
}) => {
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: "Hello! I am your KASO Financial Advisor. Based on your logged transactions, I can offer personalized budgeting tips, spending audits, and savings advice. What's on your mind?",
    },
  ]);

  if (!isOpen) return null;

  const quickQuestions = [
    'How can I optimize my monthly spending?',
    'Analyze my Food & Dining expenses',
    'Am I spending more than I earn?',
    'Suggest realistic saving goals for next month',
  ];

  const handleSend = async (queryToSend?: string) => {
    const q = (queryToSend || inputQuery).trim();
    if (!q || loading) return;

    setInputQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const advice = await getFinancialAdvice(transactions, q, authToken);
      setMessages((prev) => [...prev, { role: 'assistant', text: advice }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Sorry, could not generate advice at this moment. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 flex flex-col h-[600px] max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-amber-400 p-[1px]">
              <div className="w-full h-full bg-slate-950 rounded-[11px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-emerald-400" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-white text-base">{copy.advisorTitle}</h3>
              <p className="text-xs text-slate-400">Powered by Gemini AI Intelligence</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-xs'
                    : 'bg-slate-950/80 border border-slate-800 text-slate-200 rounded-tl-xs whitespace-pre-line'
                }`}
              >
                {msg.text}
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2.5 text-slate-400 text-xs py-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span className="animate-pulse">Analyzing your financial data...</span>
            </div>
          )}
        </div>

        <div className="py-2 border-t border-slate-800 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-slate-400 text-[11px]">
            <HelpCircle className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            {quickQuestions.map((qq, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(qq)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 whitespace-nowrap transition-colors text-left"
              >
                {qq}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={copy.askAdvisorPlaceholder}
              disabled={loading}
              className="flex-1 px-4 py-2.5 text-xs sm:text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || loading}
              className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 disabled:opacity-40 font-bold transition-all hover:scale-105 active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
