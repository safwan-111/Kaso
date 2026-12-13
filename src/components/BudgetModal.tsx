import React, { useState } from 'react';
import { CategoryBudget, Transaction, TransactionCategory } from '../types';
import { copy, categoryLabels } from '../utils/translations';
import { X, PieChart, AlertTriangle, Check, Edit2 } from 'lucide-react';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  onSaveBudgets: (budgets: CategoryBudget[]) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  budgets,
  transactions,
  onSaveBudgets,
}) => {
  const [currentBudgets, setCurrentBudgets] = useState<CategoryBudget[]>(budgets);
  const [editingCategory, setEditingCategory] = useState<TransactionCategory | null>(null);
  const [editLimitValue, setEditLimitValue] = useState<string>('');

  if (!isOpen) return null;

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const currentMonthTransactions = transactions.filter((tx) => {
    if (tx.type !== 'EXPENSE') return false;
    const txDate = new Date(tx.createdAt);
    return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
  });

  const spentByCategory: Record<string, number> = {};
  currentMonthTransactions.forEach((tx) => {
    spentByCategory[tx.category] = (spentByCategory[tx.category] || 0) + tx.amount;
  });

  const handleStartEdit = (category: TransactionCategory, currentLimit: number) => {
    setEditingCategory(category);
    setEditLimitValue(currentLimit.toString());
  };

  const handleSaveEdit = (category: TransactionCategory) => {
    const val = parseFloat(editLimitValue);
    if (!isNaN(val) && val >= 0) {
      const updated = currentBudgets.map((b) =>
        b.category === category ? { ...b, monthlyLimit: val } : b
      );
      if (!updated.some((b) => b.category === category)) {
        updated.push({ category, monthlyLimit: val });
      }
      setCurrentBudgets(updated);
      onSaveBudgets(updated);
    }
    setEditingCategory(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <PieChart className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">{copy.budgetsTitle}</h3>
              <p className="text-xs text-slate-400">
                Track monthly limits and prevent overspending
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
          {currentBudgets.map((b) => {
            const catConfig = categoryLabels[b.category] || categoryLabels.Other;
            const spent = spentByCategory[b.category] || 0;
            const percent = b.monthlyLimit > 0 ? Math.min(Math.round((spent / b.monthlyLimit) * 100), 100) : 0;
            const isOver = spent > b.monthlyLimit;
            const isClose = !isOver && percent >= 75;
            const isEditing = editingCategory === b.category;

            return (
              <div
                key={b.category}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-200">{catConfig.label}</span>
                    {isOver && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1 font-semibold">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{copy.overBudget}</span>
                      </span>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={editLimitValue}
                        onChange={(e) => setEditLimitValue(e.target.value)}
                        className="w-24 px-2 py-1 text-xs bg-slate-900 border border-emerald-500 rounded-lg text-white font-bold"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSaveEdit(b.category)}
                        className="p-1 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        {copy.monthlyBudget}: <span className="text-slate-200 font-bold">₹{b.monthlyLimit.toLocaleString('en-IN')}</span>
                      </span>
                      <button
                        onClick={() => handleStartEdit(b.category, b.monthlyLimit)}
                        className="p-1 rounded-md text-slate-500 hover:text-slate-300 transition-colors"
                        title="Edit Limit"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOver ? 'bg-rose-500' : isClose ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span>
                      {copy.spent}: <strong className="text-slate-200">₹{spent.toLocaleString('en-IN')}</strong>
                    </span>
                    <span>
                      {isOver
                        ? `${copy.overBudget} (+₹${(spent - b.monthlyLimit).toLocaleString('en-IN')})`
                        : `${copy.remaining}: ₹${(b.monthlyLimit - spent).toLocaleString('en-IN')} (${100 - percent}%)`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            {copy.save}
          </button>
        </div>
      </div>
    </div>
  );
};
