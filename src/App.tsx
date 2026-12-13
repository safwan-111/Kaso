import React, { useState, useEffect } from 'react';
import { CategoryBudget, Transaction, User } from './types';
import {
  loadTransactions,
  saveTransactions,
  loadBudgets,
  saveBudgets,
  exportTransactionsToCsv,
} from './services/storage';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { TransactionList } from './components/TransactionList';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { AddTransactionModal } from './components/AddTransactionModal';
import { BudgetModal } from './components/BudgetModal';
import { FinancialAdvisorModal } from './components/FinancialAdvisorModal';
import { QuickAddBar } from './components/QuickAddBar';
import { LoginScreen } from './components/LoginScreen';
import { copy } from './utils/translations';
import { Mic, Sparkles, MessageSquare } from 'lucide-react';

export default function App() {
  // Keep session Bearer token and user in React memory only
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('kaso_sound');
    return saved !== null ? saved === 'true' : true;
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<CategoryBudget[]>([]);

  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdvisorModalOpen, setIsAdvisorModalOpen] = useState(false);
  const [isBudgetsModalOpen, setIsBudgetsModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('kaso_sound', soundEnabled.toString());
  }, [soundEnabled]);

  useEffect(() => {
    if (user?.email) {
      setTransactions(loadTransactions(user.email));
      setBudgets(loadBudgets(user.email));
    } else {
      setTransactions([]);
      setBudgets([]);
    }
  }, [user?.email]);

  const handleLoginSuccess = (token: string, loggedInUser: User) => {
    setAuthToken(token);
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setIsVoiceModalOpen(false);
    setIsAddModalOpen(false);
    setIsAdvisorModalOpen(false);
    setIsBudgetsModalOpen(false);
    setAuthToken(null);
    setUser(null);
  };

  if (!authToken || !user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const handleSaveTransaction = (newTx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const created: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: Date.now(),
    };
    const updated = [created, ...transactions];
    setTransactions(updated);
    saveTransactions(updated, user.email);
  };

  const handleDeleteTransaction = (id: string) => {
    const updated = transactions.filter((tx) => tx.id !== id);
    setTransactions(updated);
    saveTransactions(updated, user.email);
  };

  const handleSaveBudgets = (newBudgets: CategoryBudget[]) => {
    setBudgets(newBudgets);
    saveBudgets(newBudgets, user.email);
  };

  const handleExportCsv = () => {
    exportTransactionsToCsv(transactions);
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans pb-28">
      <Header
        user={user}
        onLogout={handleLogout}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onOpenAdvisor={() => setIsAdvisorModalOpen(true)}
        onOpenBudgets={() => setIsBudgetsModalOpen(true)}
        onExportCsv={handleExportCsv}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8">
        {/* Hero Interactive Voice Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-teal-950/40 border border-emerald-500/30 p-5 sm:p-6 mb-6 shadow-2xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>English Voice-Activated Expense Tracker</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Say “I spent 120 on lunch” or “Got 5000 salary”
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                KASO parses your spoken English in real-time with automated categorization and smart insights.
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <button
                onClick={() => setIsVoiceModalOpen(true)}
                className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm shadow-xl shadow-emerald-500/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{copy.voiceButtonText}</span>
              </button>

              <button
                onClick={() => setIsAdvisorModalOpen(true)}
                className="p-3.5 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                title={copy.advisorTitle}
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <StatsOverview transactions={transactions} />

        <TransactionList
          transactions={transactions}
          onDeleteTransaction={handleDeleteTransaction}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          soundEnabled={soundEnabled}
        />
      </main>

      <QuickAddBar
        onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onSaveTransaction={handleSaveTransaction}
        soundEnabled={soundEnabled}
      />

      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onSaveTransaction={handleSaveTransaction}
        soundEnabled={soundEnabled}
        authToken={authToken}
      />

      <AddTransactionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSaveTransaction={handleSaveTransaction}
        soundEnabled={soundEnabled}
      />

      <BudgetModal
        isOpen={isBudgetsModalOpen}
        onClose={() => setIsBudgetsModalOpen(false)}
        budgets={budgets}
        transactions={transactions}
        onSaveBudgets={handleSaveBudgets}
      />

      <FinancialAdvisorModal
        isOpen={isAdvisorModalOpen}
        onClose={() => setIsAdvisorModalOpen(false)}
        transactions={transactions}
        authToken={authToken}
      />
    </div>
  );
}
