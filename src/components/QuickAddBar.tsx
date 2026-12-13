import React from 'react';
import { Transaction } from '../types';
import { copy } from '../utils/translations';
import { Mic, Plus, Coffee, Car, Utensils, ShoppingCart } from 'lucide-react';
import confetti from 'canvas-confetti';
import { speechService } from '../services/speechService';

interface QuickAddBarProps {
  onOpenVoiceModal: () => void;
  onOpenAddModal: () => void;
  onSaveTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  soundEnabled: boolean;
}

export const QuickAddBar: React.FC<QuickAddBarProps> = ({
  onOpenVoiceModal,
  onOpenAddModal,
  onSaveTransaction,
  soundEnabled,
}) => {
  const presets = [
    {
      label: 'Coffee',
      amount: 15,
      category: 'Food' as const,
      icon: <Coffee className="w-3.5 h-3.5 text-amber-400" />,
      note: 'Coffee & Snack',
    },
    {
      label: 'Cab',
      amount: 40,
      category: 'Transport' as const,
      icon: <Car className="w-3.5 h-3.5 text-blue-400" />,
      note: 'Cab Fare',
    },
    {
      label: 'Lunch',
      amount: 120,
      category: 'Food' as const,
      icon: <Utensils className="w-3.5 h-3.5 text-emerald-400" />,
      note: 'Lunch Meals',
    },
    {
      label: 'Groceries',
      amount: 450,
      category: 'Shopping' as const,
      icon: <ShoppingCart className="w-3.5 h-3.5 text-purple-400" />,
      note: 'Daily Groceries',
    },
  ];

  const handleQuickPreset = (p: (typeof presets)[0]) => {
    onSaveTransaction({
      amount: p.amount,
      type: 'EXPENSE',
      category: p.category,
      paymentMethod: 'UPI',
      note: p.note,
    });

    if (soundEnabled) {
      speechService.playChime('success');
      speechService.speak(`Recorded ${p.amount} rupees for ${p.label}.`);
    }

    try {
      confetti({
        particleCount: 25,
        spread: 40,
        origin: { y: 0.8 },
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-40">
      <div className="rounded-3xl bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 shadow-2xl p-2.5 flex items-center justify-between gap-2">
        <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto py-0.5">
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleQuickPreset(p)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium transition-all shrink-0 cursor-pointer"
              title={`Quick add ₹${p.amount}`}
            >
              {p.icon}
              <span>{p.label}</span>
              <span className="text-[11px] text-slate-400 font-bold">₹{p.amount}</span>
            </button>
          ))}
        </div>

        <button
          onClick={onOpenVoiceModal}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <div className="w-5 h-5 rounded-full bg-slate-950 text-emerald-400 flex items-center justify-center">
            <Mic className="w-3.5 h-3.5" />
          </div>
          <span>{copy.voiceButtonText}</span>
        </button>

        <button
          onClick={onOpenAddModal}
          title={copy.addTransaction}
          className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 transition-all hover:scale-105 active:scale-95 shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
