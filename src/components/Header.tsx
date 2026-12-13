import React from 'react';
import { User } from '../types';
import { copy } from '../utils/translations';
import { Volume2, VolumeX, Sparkles, PieChart, Download, Mic, LogOut, User as UserIcon } from 'lucide-react';

interface HeaderProps {
  user: User;
  onLogout: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenAdvisor: () => void;
  onOpenBudgets: () => void;
  onExportCsv: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  soundEnabled,
  onToggleSound,
  onOpenAdvisor,
  onOpenBudgets,
  onExportCsv,
}) => {
  return (
    <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-amber-400 p-[2px] shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <span className="font-extrabold text-xl text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-amber-300">
                  ₹
                </span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                  <span>KASO</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-medium inline-flex items-center gap-1">
                    <Mic className="w-3 h-3" />
                    <span>English Voice</span>
                  </span>
                </h1>
              </div>
              <p className="text-xs text-slate-400">{copy.appSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end overflow-x-auto pb-1 sm:pb-0">
          {/* Signed-in User Chip */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 max-w-[190px]"
            title={user.email}
          >
            <UserIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{user.email}</span>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? copy.soundEnabled : copy.soundDisabled}
            className={`p-2 rounded-xl border transition-all ${
              soundEnabled
                ? 'bg-slate-800/80 border-slate-700 text-emerald-400 hover:bg-slate-800'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Budgets Modal Button */}
          <button
            type="button"
            onClick={onOpenBudgets}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 transition-all"
          >
            <PieChart className="w-4 h-4 text-teal-400" />
            <span className="hidden md:inline">{copy.budgetsTitle}</span>
            <span className="md:hidden">Budgets</span>
          </button>

          {/* AI Advisor Modal Button */}
          <button
            type="button"
            onClick={onOpenAdvisor}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-teal-600/20 via-emerald-600/20 to-amber-500/20 hover:from-teal-600/30 hover:to-amber-500/30 border border-emerald-500/40 text-xs font-medium text-emerald-300 shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>AI Advisor</span>
          </button>

          {/* Export CSV */}
          <button
            type="button"
            onClick={onExportCsv}
            title={copy.exportCsv}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition-all"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Sign Out */}
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 border border-slate-700/80 hover:border-rose-500/40 text-xs font-medium text-slate-300 hover:text-rose-300 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
