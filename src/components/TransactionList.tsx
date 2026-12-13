import React, { useState } from 'react';
import { Transaction, TransactionCategory, TransactionType } from '../types';
import { copy, categoryLabels, paymentMethodLabels } from '../utils/translations';
import { speechService } from '../services/speechService';
import {
  Search,
  Trash2,
  Volume2,
  Plus,
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  HeartPulse,
  GraduationCap,
  Briefcase,
  Film,
  TrendingUp,
  MoreHorizontal,
} from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
  onOpenAddModal: () => void;
  soundEnabled: boolean;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  onDeleteTransaction,
  onOpenAddModal,
  soundEnabled,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const getCategoryIcon = (category: TransactionCategory) => {
    switch (category) {
      case 'Food':
        return <Utensils className="w-4 h-4" />;
      case 'Transport':
        return <Car className="w-4 h-4" />;
      case 'Shopping':
        return <ShoppingBag className="w-4 h-4" />;
      case 'Utilities':
        return <Zap className="w-4 h-4" />;
      case 'Health':
        return <HeartPulse className="w-4 h-4" />;
      case 'Education':
        return <GraduationCap className="w-4 h-4" />;
      case 'Salary':
        return <Briefcase className="w-4 h-4" />;
      case 'Entertainment':
        return <Film className="w-4 h-4" />;
      case 'Investments':
        return <TrendingUp className="w-4 h-4" />;
      default:
        return <MoreHorizontal className="w-4 h-4" />;
    }
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
    if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNote = tx.note.toLowerCase().includes(q);
      const matchCat = tx.category.toLowerCase().includes(q);
      const matchCatLabel = (categoryLabels[tx.category]?.label || '').toLowerCase().includes(q);
      const matchAmt = tx.amount.toString().includes(q);
      const matchMethod = tx.paymentMethod.toLowerCase().includes(q);
      return matchNote || matchCat || matchCatLabel || matchAmt || matchMethod;
    }

    return true;
  });

  const handleSpeakTransaction = (tx: Transaction) => {
    if (!soundEnabled) return;
    const catLabel = categoryLabels[tx.category]?.label || tx.category;
    const spokenText = `${tx.type === 'INCOME' ? 'Income' : 'Expense'} of ${tx.amount} rupees for ${catLabel}. ${tx.note}.`;
    speechService.speak(spokenText);
  };

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();

    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) {
      return `Today, ${timeStr}`;
    }
    return d.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 sm:p-5 shadow-xl">
      {/* List Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span>{copy.recentTransactions}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-normal">
              {filteredTransactions.length}
            </span>
          </h3>
        </div>

        <button
          onClick={onOpenAddModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors w-fit"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          <span>{copy.addTransaction}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950/70 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 self-start sm:self-auto overflow-x-auto">
          {(['ALL', 'EXPENSE', 'INCOME'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setTypeFilter(filter)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                typeFilter === filter
                  ? filter === 'EXPENSE'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : filter === 'INCOME'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {filter === 'ALL' ? copy.all : filter === 'EXPENSE' ? copy.expense : copy.income}
            </button>
          ))}
        </div>

        <div className="sm:w-44">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2.5 py-2 text-xs bg-slate-950/70 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Categories</option>
            {(Object.keys(categoryLabels) as TransactionCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {categoryLabels[cat].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transaction Items */}
      {filteredTransactions.length === 0 ? (
        <div className="py-12 text-center rounded-xl bg-slate-950/40 border border-dashed border-slate-800/80">
          <p className="text-sm text-slate-400 mb-2">{copy.noTransactions}</p>
          <p className="text-xs text-slate-500">
            Tap the microphone or Add button to log an entry
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {filteredTransactions.map((tx) => {
            const catConfig = categoryLabels[tx.category] || categoryLabels.Other;
            const isIncome = tx.type === 'INCOME';

            return (
              <div
                key={tx.id}
                className="group relative flex items-center justify-between p-3.5 rounded-xl bg-slate-950/50 hover:bg-slate-900/80 border border-slate-800/80 hover:border-slate-700/80 transition-all duration-200"
              >
                <div className="flex items-center gap-3 min-w-0 pr-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${catConfig.bg} ${catConfig.color}`}
                  >
                    {getCategoryIcon(tx.category)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-100 truncate">
                        {catConfig.label}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/60">
                        {paymentMethodLabels[tx.paymentMethod] || tx.paymentMethod}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 truncate mt-0.5">{tx.note}</p>

                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {formatDate(tx.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span
                      className={`text-sm sm:text-base font-bold flex items-center justify-end gap-0.5 ${
                        isIncome ? 'text-emerald-400' : 'text-slate-100'
                      }`}
                    >
                      {isIncome ? '+' : '-'} ₹{tx.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] text-slate-500 block capitalize">
                      {isIncome ? copy.income : copy.expense}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleSpeakTransaction(tx)}
                      title="Speak note"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteTransaction(tx.id)}
                      title={copy.deleteTransaction}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
