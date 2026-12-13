import React from 'react';
import { Transaction } from '../types';
import { copy, categoryLabels } from '../utils/translations';
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp } from 'lucide-react';

interface StatsOverviewProps {
  transactions: Transaction[];
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ transactions }) => {
  const income = transactions
    .filter((tx) => tx.type === 'INCOME')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const expense = transactions
    .filter((tx) => tx.type === 'EXPENSE')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const balance = income - expense;
  const savingsRate = income > 0 ? Math.max(0, Math.round(((income - expense) / income) * 100)) : 0;

  const categoryTotals: Record<string, number> = {};
  transactions
    .filter((tx) => tx.type === 'EXPENSE')
    .forEach((tx) => {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    });

  const sortedCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {/* Balance Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-emerald-950/40 p-5 border border-emerald-500/30 shadow-xl shadow-black/40">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {copy.availableBalance}
            </span>
          </div>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              balance >= 0
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}
          >
            {balance >= 0 ? `${savingsRate}% Saved` : 'Deficit'}
          </span>
        </div>

        <div className="mb-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white flex items-baseline gap-1">
            <span className="text-emerald-400 text-2xl font-normal">₹</span>
            <span>{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </h2>
        </div>

        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span>{transactions.length} total transactions logged</span>
        </p>
      </div>

      {/* Income & Expense Duo Card */}
      <div className="grid grid-cols-2 gap-3 md:col-span-1">
        {/* Income */}
        <div className="rounded-2xl bg-slate-900/80 p-4 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">{copy.totalIncome}</span>
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <span className="text-lg sm:text-xl font-bold text-emerald-400">
              ₹{income.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </span>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {transactions.filter((tx) => tx.type === 'INCOME').length} entries
            </p>
          </div>
        </div>

        {/* Expenses */}
        <div className="rounded-2xl bg-slate-900/80 p-4 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">{copy.totalExpenses}</span>
            <div className="w-6 h-6 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <ArrowDownRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <span className="text-lg sm:text-xl font-bold text-rose-400">
              ₹{expense.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </span>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {transactions.filter((tx) => tx.type === 'EXPENSE').length} entries
            </p>
          </div>
        </div>
      </div>

      {/* Top Spending Categories breakdown */}
      <div className="rounded-2xl bg-slate-900/80 p-4 border border-slate-800 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-300">Top Spending Categories</span>
          <span className="text-[11px] text-slate-500">
            {expense > 0 ? `₹${expense.toLocaleString('en-IN')}` : '₹0'}
          </span>
        </div>

        {sortedCategories.length === 0 ? (
          <div className="text-xs text-slate-500 italic py-2">No expenses recorded yet</div>
        ) : (
          <div className="space-y-2 mt-1">
            {sortedCategories.map(([category, amt]) => {
              const catConfig = categoryLabels[category as keyof typeof categoryLabels] || categoryLabels.Other;
              const percentage = expense > 0 ? Math.round((amt / expense) * 100) : 0;
              return (
                <div key={category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 flex items-center gap-1.5 truncate max-w-[150px]">
                      <span className={`w-2 h-2 rounded-full ${catConfig.color.replace('text-', 'bg-')}`} />
                      <span>{catConfig.label}</span>
                    </span>
                    <span className="text-slate-400 font-medium">
                      ₹{amt.toLocaleString('en-IN')} <span className="text-[10px] text-slate-500">({percentage}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${catConfig.color.replace('text-', 'bg-')}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
